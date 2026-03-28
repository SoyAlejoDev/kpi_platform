-- ===============================================================
-- KPI Platform - Seed Data (Datos de Prueba)
-- ===============================================================

-- ---------------------------------------------------------------
-- Poblar dimensión tiempo (2024-2026)
-- ---------------------------------------------------------------
SELECT populate_dim_tiempo('2024-01-01', '2026-12-31');

-- ---------------------------------------------------------------
-- Poblar dimensión unidad operativa (jerárquica)
-- ---------------------------------------------------------------
ALTER TABLE dim_unidad DROP CONSTRAINT dim_unidad_padre_id_fkey;
ALTER TABLE dim_unidad ADD CONSTRAINT dim_unidad_padre_id_fkey 
    FOREIGN KEY (padre_id) REFERENCES dim_unidad(id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;

INSERT INTO dim_unidad (id, codigo, nombre, descripcion, padre_id, nivel, orden) VALUES
-- Nivel 0 - Empresa raíz
(1, 'EMP001', 'Empresa Principal', 'Casa matriz', NULL, 0, 1),

-- Nivel 1 - Regiones
(2, 'REG001', 'Norte', 'Región Norte', 1, 1, 1),
(3, 'REG002', 'Sur', 'Región Sur', 1, 1, 2),
(4, 'REG003', 'Este', 'Región Este', 1, 1, 3),
(5, 'REG004', 'Oeste', 'Región Oeste', 1, 1, 4),

-- Nivel 2 - Sucursales
(6, 'SUC001', 'Sucursal Centro', 'Centro urbano', 2, 2, 1),
(7, 'SUC002', 'Sucursal Norte 1', 'Norte ciudad', 2, 2, 2),
(8, 'SUC003', 'Sucursal Norte 2', 'Norte expandido', 2, 2, 3),
(9, 'SUC004', 'Sucursal Sur 1', 'Sur ciudad', 3, 2, 1),
(10, 'SUC005', 'Sucursal Sur 2', 'Sur expandido', 3, 2, 2),
(11, 'SUC006', 'Sucursal Este 1', 'Este ciudad', 4, 2, 1),
(12, 'SUC007', 'Sucursal Oeste 1', 'Oeste ciudad', 5, 2, 1),

-- Nivel 3 - Departamentos
(13, 'DEP001', 'Ventas', 'Departamento de ventas', 6, 3, 1),
(14, 'DEP002', 'Marketing', 'Departamento de marketing', 6, 3, 2),
(15, 'DEP003', 'Finanzas', 'Departamento de finanzas', 6, 3, 3),
(16, 'DEP004', 'Operaciones', 'Departamento de operaciones', 7, 3, 1);

-- ---------------------------------------------------------------
-- Poblar dimensión categoría
-- ---------------------------------------------------------------
ALTER TABLE dim_categoria DROP CONSTRAINT dim_categoria_padre_id_fkey;
ALTER TABLE dim_categoria ADD CONSTRAINT dim_categoria_padre_id_fkey 
    FOREIGN KEY (padre_id) REFERENCES dim_categoria(id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;

INSERT INTO dim_categoria (id, codigo, nombre, descripcion, padre_id, color_hex, icono, orden) VALUES
-- Categorías principales
(1, 'CAT_FIN', 'Financieros', 'KPIs relacionados con finanzas', NULL, '#10B981', 'dollar-sign', 1),
(2, 'CAT_VEN', 'Ventas', 'KPIs de ventas', NULL, '#3B82F6', 'trending-up', 2),
(3, 'CAT_OPE', 'Operacionales', 'KPIs operativos', NULL, '#F59E0B', 'activity', 3),
(4, 'CAT_RRHH', 'Recursos Humanos', 'KPIs de RRHH', NULL, '#8B5CF6', 'users', 4),
(5, 'CAT_MKT', 'Marketing', 'KPIs de marketing', NULL, '#EC4899', 'target', 5),

-- Subcategorías financieras
(6, 'CAT_FIN_01', 'Rentabilidad', 'KPIs de rentabilidad', 1, '#34D399', 'percent', 1),
(7, 'CAT_FIN_02', 'Liquidez', 'KPIs de liquidez', 1, '#6EE7B7', 'droplet', 2),

-- Subcategorías de ventas
(8, 'CAT_VEN_01', 'Ingresos', 'KPIs de ingresos', 2, '#60A5FA', 'plus-circle', 1),
(9, 'CAT_VEN_02', 'Conversion', 'KPIs de conversión', 2, '#93C5FD', 'refresh-cw', 2);

-- ---------------------------------------------------------------
-- Poblar definiciones de KPIs
-- ---------------------------------------------------------------
INSERT INTO kpi_definicion (
    codigo, 
    nombre, 
    descripcion, 
    formula, 
    unidad_medida, 
    tipo_grafico_default,
    categoria_id,
    fuente_datos,
    frecuencia_actualizacion,
    activo
) VALUES
-- KPIs Financieros
('VENTAS_NETAS', 'Ventas Netas', 'Total de ventas menos devoluciones y descuentos',
 'SUM(ventas) - SUM(devoluciones) - SUM(descuentos)', 
 'currency', 'line', 2, 'sistema_ventas', 'diaria', true),

('MARGEN_BRUTO', 'Margen Bruto', 'Porcentaje de ganancia sobre ventas',
 '(ventas_netas - costo_ventas) / ventas_netas * 100', 
 'percentage', 'line', 1, 'sistema_ventas', 'diaria', true),

('MARGEN_NETO', 'Margen Neto', 'Porcentaje de ganancia neta',
 '(ingresos_totales - gastos_totales) / ingresos_totales * 100', 
 'percentage', 'line', 1, 'contabilidad', 'mensual', true),

('EBITDA', 'EBITDA', 'Ganancias antes de intereses, impuestos, depreciación y amortización',
 'ingresos - gastos_operativos', 
 'currency', 'line', 1, 'contabilidad', 'mensual', true),

-- KPIs de Ventas
('FACTURACION', 'Facturación', 'Monto total facturado',
 'SUM(monto_facturado)', 
 'currency', 'bar', 2, 'sistema_ventas', 'diaria', true),

('CANTIDAD_VENTAS', 'Cantidad de Ventas', 'Número de transacciones',
 'COUNT(id_transaccion)', 
 'units', 'bar', 2, 'sistema_ventas', 'diaria', true),

('TICKET_PROMEDIO', 'Ticket Promedio', 'Valor promedio por transacción',
 'SUM(monto) / COUNT(id_transaccion)', 
 'currency', 'line', 2, 'sistema_ventas', 'diaria', true),

('TASA_CONVERSION', 'Tasa de Conversión', 'Porcentaje de leads que compran',
 '(clientes_nuevos / leads_totales) * 100', 
 'percentage', 'line', 7, 'crm', 'diaria', true),

-- KPIs Operacionales
('DISPONIBILIDAD', 'Disponibilidad', 'Porcentaje de tiempo operativo',
 '(tiempo_operativo / tiempo_total) * 100', 
 'percentage', 'gauge', 3, 'sistema_monitoreo', 'tiempo_real', true),

('TIEMPO_RESPUESTA', 'Tiempo de Respuesta', 'Tiempo promedio de respuesta',
 'SUM(tiempo_respuesta) / COUNT(requests)', 
 'seconds', 'line', 3, 'sistema_monitoreo', 'tiempo_real', true),

('ERROR_RATE', 'Tasa de Errores', 'Porcentaje de requests con error',
 '(requests_erroneos / requests_totales) * 100', 
 'percentage', 'line', 3, 'sistema_monitoreo', 'tiempo_real', true),

-- KPIs de RRHH
('ROTACION_PERSONAL', 'Rotación de Personal', 'Porcentaje de personal que sale',
 '(empleados_salidos / promedio_empleados) * 100', 
 'percentage', 'bar', 4, 'rrhh', 'mensual', true),

('SATISFACCION_EMPLEADOS', 'Satisfacción de Empleados', 'Puntaje promedio de encuesta',
 'AVG(puntaje_encuesta)', 
 'score', 'gauge', 4, 'rrhh', 'trimestral', true),

-- KPIs de Marketing
('LEADS_GENERADOS', 'Leads Generados', 'Número de leads captados',
 'COUNT(lead_id)', 
 'units', 'bar', 5, 'crm', 'diaria', true),

('COSTO_ADQUISICION', 'Costo de Adquisición', 'Costo por nuevo cliente',
 'gastos_marketing / clientes_nuevos', 
 'currency', 'line', 5, 'crm', 'mensual', true),

('ROI_MARKETING', 'ROI Marketing', 'Retorno de inversión en marketing',
 '((ingresos_atribuibles - gastos_marketing) / gastos_marketing) * 100', 
 'percentage', 'line', 5, 'crm', 'mensual', true);

-- ---------------------------------------------------------------
-- Poblar usuarios (password: 'password123' - hashbcrypt)
-- ---------------------------------------------------------------
INSERT INTO usuarios (email, password_hash, nombre, unidad_operativa_id, rol, activo) VALUES
('admin@kpiplatform.com', '$2a$10$rKY5vZ5QxFHJqjLXJ1E4XeFJ7WJFJ5mXQJZQ5kxFPJFJ5mXQJZQ5K', 'Administrador', 1, 'admin', true),
('manager@norte.kpiplatform.com', '$2a$10$rKY5vZ5QxFHJqjLXJ1E4XeFJ7WJFJ5mXQJZQ5kxFPJFJ5mXQJZQ5K', 'Gerente Norte', 2, 'user', true),
('analist@kpiplatform.com', '$2a$10$rKY5vZ5QxFHJqjLXJ1E4XeFJ7WJFJ5mXQJZQ5kxFPJFJ5mXQJZQ5K', 'Analista de Datos', 6, 'viewer', true),
('ventas@kpiplatform.com', '$2a$10$rKY5vZ5QxFHJqjLXJ1E4XeFJ7WJFJ5mXQJZQ5kxFPJFJ5mXQJZQ5K', 'Responsable Ventas', 6, 'user', true);

-- ---------------------------------------------------------------
-- Poblar datos de prueba en fact_kpi (valores aleatorios)
-- ---------------------------------------------------------------
INSERT INTO fact_kpi (
    kpi_definicion_id,
    dim_tiempo_id,
    dim_unidad_id,
    valor_numerico,
    valor_meta,
    valor_anterior,
    etl_batch_id,
    fuente_original
)
SELECT 
    k.id AS kpi_definicion_id,
    t.id AS dim_tiempo_id,
    u.id AS dim_unidad_id,
    -- Generar valores aleatorios basados en el KPI
    CASE 
        WHEN k.codigo = 'VENTAS_NETAS' THEN (RANDOM() * 100000 + 50000)::DECIMAL(18,2)
        WHEN k.codigo = 'MARGEN_BRUTO' THEN (RANDOM() * 30 + 20)::DECIMAL(18,2)
        WHEN k.codigo = 'MARGEN_NETO' THEN (RANDOM() * 15 + 5)::DECIMAL(18,2)
        WHEN k.codigo = 'EBITDA' THEN (RANDOM() * 50000 + 20000)::DECIMAL(18,2)
        WHEN k.codigo = 'FACTURACION' THEN (RANDOM() * 80000 + 40000)::DECIMAL(18,2)
        WHEN k.codigo = 'CANTIDAD_VENTAS' THEN (RANDOM() * 100 + 50)::INTEGER
        WHEN k.codigo = 'TICKET_PROMEDIO' THEN (RANDOM() * 500 + 200)::DECIMAL(18,2)
        WHEN k.codigo = 'TASA_CONVERSION' THEN (RANDOM() * 10 + 2)::DECIMAL(18,2)
        WHEN k.codigo = 'DISPONIBILIDAD' THEN (RANDOM() * 5 + 95)::DECIMAL(18,2)
        WHEN k.codigo = 'TIEMPO_RESPUESTA' THEN (RANDOM() * 2 + 0.5)::DECIMAL(18,2)
        WHEN k.codigo = 'ERROR_RATE' THEN (RANDOM() * 2)::DECIMAL(18,2)
        WHEN k.codigo = 'ROTACION_PERSONAL' THEN (RANDOM() * 5)::DECIMAL(18,2)
        WHEN k.codigo = 'SATISFACCION_EMPLEADOS' THEN (RANDOM() * 2 + 3)::DECIMAL(18,2)
        WHEN k.codigo = 'LEADS_GENERADOS' THEN (RANDOM() * 50 + 10)::INTEGER
        WHEN k.codigo = 'COSTO_ADQUISICION' THEN (RANDOM() * 100 + 50)::DECIMAL(18,2)
        WHEN k.codigo = 'ROI_MARKETING' THEN (RANDOM() * 200 + 50)::DECIMAL(18,2)
        ELSE (RANDOM() * 1000)::DECIMAL(18,2)
    END AS valor_numerico,
    -- Meta ligeramente menor al valor (para que haya variabilidad)
    (CASE 
        WHEN k.codigo = 'VENTAS_NETAS' THEN 70000
        WHEN k.codigo = 'MARGEN_BRUTO' THEN 30
        WHEN k.codigo = 'MARGEN_NETO' THEN 10
        WHEN k.codigo = 'EBITDA' THEN 30000
        WHEN k.codigo = 'FACTURACION' THEN 60000
        WHEN k.codigo = 'CANTIDAD_VENTAS' THEN 80
        WHEN k.codigo = 'TICKET_PROMEDIO' THEN 500
        WHEN k.codigo = 'TASA_CONVERSION' THEN 5
        WHEN k.codigo = 'DISPONIBILIDAD' THEN 98
        WHEN k.codigo = 'TIEMPO_RESPUESTA' THEN 2
        WHEN k.codigo = 'ERROR_RATE' THEN 1
        WHEN k.codigo = 'ROTACION_PERSONAL' THEN 3
        WHEN k.codigo = 'SATISFACCION_EMPLEADOS' THEN 4
        WHEN k.codigo = 'LEADS_GENERADOS' THEN 40
        WHEN k.codigo = 'COSTO_ADQUISICION' THEN 120
        WHEN k.codigo = 'ROI_MARKETING' THEN 150
        ELSE 500
    END)::DECIMAL(18,2) AS valor_meta,
    -- Valor anterior (menos que el actual para mostrar crecimiento)
    (CASE 
        WHEN k.codigo = 'VENTAS_NETAS' THEN 60000
        WHEN k.codigo = 'MARGEN_BRUTO' THEN 28
        WHEN k.codigo = 'MARGEN_NETO' THEN 8
        ELSE 500
    END)::DECIMAL(18,2) AS valor_anterior,
    1 AS etl_batch_id,
    'seed_data' AS fuente_original
FROM kpi_definicion k
CROSS JOIN dim_tiempo t
CROSS JOIN dim_unidad u
WHERE 
    t.fecha BETWEEN '2026-01-01' AND '2026-03-31'
    AND u.nivel <= 2  -- Solo unidades hasta nivel 2
    AND k.activo = true
LIMIT 500;  -- Limitar para no saturar

-- ---------------------------------------------------------------
-- Poblar algunos logs de ETL
-- ---------------------------------------------------------------
ALTER TABLE fact_kpi DROP CONSTRAINT fact_kpi_etl_batch_id_fkey;
ALTER TABLE fact_kpi ADD CONSTRAINT fact_kpi_etl_batch_id_fkey 
    FOREIGN KEY (etl_batch_id) REFERENCES etl_log(id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;

INSERT INTO etl_log (
    id,
    nombre_proceso,
    fuente_datos,
    fecha_inicio,
    fecha_fin,
    registros_leidos,
    registros_insertados,
    registros_actualizados,
    estado,
    metadata
) VALUES
(1, 'etl_ventas_diarias', 'sistema_ventas', '2026-03-28 02:00:00', '2026-03-28 02:05:00', 1000, 980, 20, 'COMPLETED', '{"origen": "csv"}'::jsonb),
(2, 'etl_financieros', 'contabilidad', '2026-03-28 03:00:00', '2026-03-28 03:02:00', 500, 500, 0, 'COMPLETED', '{"origen": "api"}'::jsonb),
(3, 'etl_rrhh', 'rrhh', '2026-03-27 02:00:00', '2026-03-27 02:01:00', 100, 100, 0, 'COMPLETED', '{"origen": "csv"}'::jsonb),
(4, 'etl_marketing', 'crm', '2026-03-26 02:00:00', '2026-03-26 02:01:00', 50, 50, 0, 'COMPLETED', '{"origen": "api"}'::jsonb);

-- ---------------------------------------------------------------
-- Verificar datos插入ados
-- ---------------------------------------------------------------
SELECT 'dim_tiempo' AS tabla, COUNT(*) AS registros FROM dim_tiempo
UNION ALL
SELECT 'dim_unidad', COUNT(*) FROM dim_unidad
UNION ALL
SELECT 'dim_categoria', COUNT(*) FROM dim_categoria
UNION ALL
SELECT 'kpi_definicion', COUNT(*) FROM kpi_definicion
UNION ALL
SELECT 'usuarios', COUNT(*) FROM usuarios
UNION ALL
SELECT 'fact_kpi', COUNT(*) FROM fact_kpi
UNION ALL
SELECT 'etl_log', COUNT(*) FROM etl_log;
