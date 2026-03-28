-- ===============================================================
-- KPI Platform - Esquema Estrella (Star Schema)
-- PostgreSQL 15+
-- ===============================================================

-- ---------------------------------------------------------------
-- Extensiones necesarias
-- ---------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ---------------------------------------------------------------
-- Tabla: dim_tiempo
-- Dimensión tiempo para análisis temporal
-- ---------------------------------------------------------------
CREATE TABLE dim_tiempo (
    id SERIAL PRIMARY KEY,
    fecha DATE NOT NULL UNIQUE,
    anio INTEGER NOT NULL CHECK (anio >= 2020 AND anio <= 2030),
    mes INTEGER NOT NULL CHECK (mes >= 1 AND mes <= 12),
    dia INTEGER NOT NULL CHECK (dia >= 1 AND dia <= 31),
    trimestre INTEGER NOT NULL CHECK (trimestre >= 1 AND trimestre <= 4),
    semana_anio INTEGER NOT NULL CHECK (semana_anio >= 1 AND semana_anio <= 53),
    dia_semana INTEGER NOT NULL CHECK (dia_semana >= 1 AND dia_semana <= 7),
    nombre_dia VARCHAR(20),
    nombre_mes VARCHAR(20),
    es_fin_de_semana BOOLEAN DEFAULT FALSE,
    es_dia_laboral BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para dim_tiempo
CREATE INDEX idx_dim_tiempo_fecha ON dim_tiempo(fecha);
CREATE INDEX idx_dim_tiempo_anio_mes ON dim_tiempo(anio, mes);
CREATE INDEX idx_dim_tiempo_trimestre ON dim_tiempo(anio, trimestre);

-- ---------------------------------------------------------------
-- Tabla: dim_unidad
-- Dimensión unidad operativa (jerárquica)
-- ---------------------------------------------------------------
CREATE TABLE dim_unidad (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    padre_id INTEGER REFERENCES dim_unidad(id) ON DELETE SET NULL,
    nivel INTEGER NOT NULL DEFAULT 0 CHECK (nivel >= 0 AND nivel <= 5),
    activo BOOLEAN DEFAULT TRUE,
    orden INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para dim_unidad
CREATE INDEX idx_dim_unidad_padre ON dim_unidad(padre_id);
CREATE INDEX idx_dim_unidad_nivel ON dim_unidad(nivel);
CREATE INDEX idx_dim_unidad_codigo ON dim_unidad(codigo);

-- ---------------------------------------------------------------
-- Tabla: dim_categoria
-- Dimensión categoría para clasificar KPIs
-- ---------------------------------------------------------------
CREATE TABLE dim_categoria (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    padre_id INTEGER REFERENCES dim_categoria(id) ON DELETE SET NULL,
    color_hex VARCHAR(7),
    icono VARCHAR(50),
    activo BOOLEAN DEFAULT TRUE,
    orden INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para dim_categoria
CREATE INDEX idx_dim_categoria_padre ON dim_categoria(padre_id);
CREATE INDEX idx_dim_categoria_codigo ON dim_categoria(codigo);

-- ---------------------------------------------------------------
-- Tabla: kpi_definicion
-- Definiciones de KPIs (metadatos)
-- ---------------------------------------------------------------
CREATE TABLE kpi_definicion (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    formula TEXT NOT NULL,
    unidad_medida VARCHAR(50) NOT NULL,
    tipo_grafico_default VARCHAR(50) DEFAULT 'line',
    categoria_id INTEGER REFERENCES dim_categoria(id) ON DELETE SET NULL,
    fuente_datos VARCHAR(100),
    frecuencia_actualizacion VARCHAR(20) DEFAULT 'diaria',
    activo BOOLEAN DEFAULT TRUE,
    requiere_contexto BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para kpi_definicion
CREATE INDEX idx_kpi_definicion_codigo ON kpi_definicion(codigo);
CREATE INDEX idx_kpi_definicion_categoria ON kpi_definicion(categoria_id);
CREATE INDEX idx_kpi_definicion_activo ON kpi_definicion(activo);

-- ---------------------------------------------------------------
-- Tabla: etl_log
-- Log de ejecuciones ETL (trazabilidad)
-- ---------------------------------------------------------------
CREATE TABLE etl_log (
    id SERIAL PRIMARY KEY,
    nombre_proceso VARCHAR(255) NOT NULL,
    fuente_datos VARCHAR(100),
    fecha_inicio TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_fin TIMESTAMP,
    registros_leidos INTEGER DEFAULT 0,
    registros_insertados INTEGER DEFAULT 0,
    registros_actualizados INTEGER DEFAULT 0,
    registros_errores INTEGER DEFAULT 0,
    errores TEXT,
    warnings TEXT,
    estado VARCHAR(20) NOT NULL DEFAULT 'RUNNING' 
        CHECK (estado IN ('RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED')),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para etl_log
CREATE INDEX idx_etl_log_fecha_inicio ON etl_log(fecha_inicio);
CREATE INDEX idx_etl_log_estado ON etl_log(estado);
CREATE INDEX idx_etl_log_proceso ON etl_log(nombre_proceso);

-- ---------------------------------------------------------------
-- Tabla: fact_kpi
-- Tabla principal de hechos
-- ---------------------------------------------------------------
CREATE TABLE fact_kpi (
    id SERIAL PRIMARY KEY,
    kpi_definicion_id INTEGER NOT NULL REFERENCES kpi_definicion(id) ON DELETE CASCADE,
    dim_tiempo_id INTEGER NOT NULL REFERENCES dim_tiempo(id) ON DELETE RESTRICT,
    dim_unidad_id INTEGER NOT NULL REFERENCES dim_unidad(id) ON DELETE RESTRICT,
    dim_categoria_id INTEGER REFERENCES dim_categoria(id) ON DELETE SET NULL,
    
    -- Valores
    valor_numerico DECIMAL(18, 6),
    valor_texto TEXT,
    valor_meta DECIMAL(18, 6),
    valor_anterior DECIMAL(18, 6),
    
    -- Metadatos
    etl_batch_id INTEGER REFERENCES etl_log(id) ON DELETE SET NULL,
    fuente_original VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT uq_fact_kpi_unique UNIQUE (kpi_definicion_id, dim_tiempo_id, dim_unidad_id)
);

-- Índices para fact_kpi (importante para consultas analíticas)
CREATE INDEX idx_fact_kpi_kpi_tiempo ON fact_kpi(kpi_definicion_id, dim_tiempo_id);
CREATE INDEX idx_fact_kpi_unidad_tiempo ON fact_kpi(dim_unidad_id, dim_tiempo_id);
CREATE INDEX idx_fact_kpi_tiempo ON fact_kpi(dim_tiempo_id);
CREATE INDEX idx_fact_kpi_kpi_unidad ON fact_kpi(kpi_definicion_id, dim_unidad_id);
CREATE INDEX idx_fact_kpi_etl_batch ON fact_kpi(etl_batch_id);
CREATE INDEX idx_fact_kpi_valor_numerico ON fact_kpi(valor_numerico);

-- ---------------------------------------------------------------
-- Tabla: usuarios
-- Usuarios del sistema
-- ---------------------------------------------------------------
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    unidad_operativa_id INTEGER REFERENCES dim_unidad(id) ON DELETE SET NULL,
    rol VARCHAR(50) DEFAULT 'user' CHECK (rol IN ('admin', 'user', 'viewer')),
    activo BOOLEAN DEFAULT TRUE,
    ultimo_login TIMESTAMP,
    intentos_login INTEGER DEFAULT 0,
    bloqueado_hasta TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para usuarios
CREATE INDEX idx_usuarios_email ON usuarios(email);
CREATE INDEX idx_usuarios_unidad ON usuarios(unidad_operativa_id);
CREATE INDEX idx_usuarios_rol ON usuarios(rol);

-- ---------------------------------------------------------------
-- Tabla: refresh_tokens
-- Tokens de refresh para JWT
-- ---------------------------------------------------------------
CREATE TABLE refresh_tokens (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token VARCHAR(500) NOT NULL UNIQUE,
    expira_en TIMESTAMP NOT NULL,
    usado BOOLEAN DEFAULT FALSE,
    revoked BOOLEAN DEFAULT FALSE,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para refresh_tokens
CREATE INDEX idx_refresh_tokens_usuario ON refresh_tokens(usuario_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);
CREATE INDEX idx_refresh_tokens_expira ON refresh_tokens(expira_en);

-- ---------------------------------------------------------------
-- Funciones auxiliares
-- ---------------------------------------------------------------

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_dim_tiempo_updated_at 
    BEFORE UPDATE ON dim_tiempo 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dim_unidad_updated_at 
    BEFORE UPDATE ON dim_unidad 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dim_categoria_updated_at 
    BEFORE UPDATE ON dim_categoria 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_kpi_definicion_updated_at 
    BEFORE UPDATE ON kpi_definicion 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_usuarios_updated_at 
    BEFORE UPDATE ON usuarios 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_fact_kpi_updated_at 
    BEFORE UPDATE ON fact_kpi 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ---------------------------------------------------------------
-- Función: populate_dim_tiempo
-- Pobla la dimensión tiempo con fechas
-- ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION populate_dim_tiempo(
    fecha_inicio DATE,
    fecha_fin DATE
)
RETURNS void AS $$
DECLARE
    fecha_actual DATE;
BEGIN
    fecha_actual := fecha_inicio;
    
    WHILE fecha_actual <= fecha_fin LOOP
        INSERT INTO dim_tiempo (
            fecha,
            anio,
            mes,
            dia,
            trimestre,
            semana_anio,
            dia_semana,
            nombre_dia,
            nombre_mes,
            es_fin_de_semana,
            es_dia_laboral
        )
        VALUES (
            fecha_actual,
            EXTRACT(YEAR FROM fecha_actual)::INTEGER,
            EXTRACT(MONTH FROM fecha_actual)::INTEGER,
            EXTRACT(DAY FROM fecha_actual)::INTEGER,
            EXTRACT(QUARTER FROM fecha_actual)::INTEGER,
            EXTRACT(WEEK FROM fecha_actual)::INTEGER,
            EXTRACT(DOW FROM fecha_actual)::INTEGER + 1,
            CASE EXTRACT(DOW FROM fecha_actual)
                WHEN 0 THEN 'Domingo'
                WHEN 1 THEN 'Lunes'
                WHEN 2 THEN 'Martes'
                WHEN 3 THEN 'Miércoles'
                WHEN 4 THEN 'Jueves'
                WHEN 5 THEN 'Viernes'
                WHEN 6 THEN 'Sábado'
            END,
            CASE EXTRACT(MONTH FROM fecha_actual)
                WHEN 1 THEN 'Enero'
                WHEN 2 THEN 'Febrero'
                WHEN 3 THEN 'Marzo'
                WHEN 4 THEN 'Abril'
                WHEN 5 THEN 'Mayo'
                WHEN 6 THEN 'Junio'
                WHEN 7 THEN 'Julio'
                WHEN 8 THEN 'Agosto'
                WHEN 9 THEN 'Septiembre'
                WHEN 10 THEN 'Octubre'
                WHEN 11 THEN 'Noviembre'
                WHEN 12 THEN 'Diciembre'
            END,
            EXTRACT(DOW FROM fecha_actual) IN (0, 6),
            EXTRACT(DOW FROM fecha_actual) NOT IN (0, 6)
        )
        ON CONFLICT (fecha) DO NOTHING;
        
        fecha_actual := fecha_actual + 1;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------
-- Vistas útiles para consultas analíticas
-- ---------------------------------------------------------------

-- Vista: Resumen de KPIs por período
CREATE OR REPLACE VIEW v_kpi_resumen_periodo AS
SELECT 
    k.codigo AS kpi_codigo,
    k.nombre AS kpi_nombre,
    k.unidad_medida,
    t.anio,
    t.mes,
    t.trimestre,
    t.fecha,
    u.nombre AS unidad_nombre,
    f.valor_numerico,
    f.valor_meta,
    CASE 
        WHEN f.valor_meta > 0 THEN ((f.valor_numerico - f.valor_meta) / f.valor_meta * 100)::DECIMAL(5,2)
        ELSE NULL 
    END AS variacion_porcentaje
FROM fact_kpi f
JOIN kpi_definicion k ON f.kpi_definicion_id = k.id
JOIN dim_tiempo t ON f.dim_tiempo_id = t.id
JOIN dim_unidad u ON f.dim_unidad_id = u.id
WHERE k.activo = TRUE;

-- Vista: KPIs por unidad operativa
CREATE OR REPLACE VIEW v_kpi_por_unidad AS
SELECT 
    u.codigo AS unidad_codigo,
    u.nombre AS unidad_nombre,
    u.nivel,
    k.codigo AS kpi_codigo,
    k.nombre AS kpi_nombre,
    COUNT(f.id) AS cantidad_registros,
    AVG(f.valor_numerico) AS promedio,
    MIN(f.valor_numerico) AS minimo,
    MAX(f.valor_numerico) AS maximo
FROM dim_unidad u
LEFT JOIN fact_kpi f ON u.id = f.dim_unidad_id
LEFT JOIN kpi_definicion k ON f.kpi_definicion_id = k.id
WHERE u.activo = TRUE
GROUP BY u.codigo, u.nombre, u.nivel, k.codigo, k.nombre
ORDER BY u.nivel, u.nombre;

-- Vista: Estado de ejecuciones ETL
CREATE OR REPLACE VIEW v_etl_estado AS
SELECT 
    nombre_proceso,
    estado,
    fecha_inicio,
    fecha_fin,
    registros_leidos,
    registros_insertados,
    registros_actualizados,
    errores,
    EXTRACT(EPOCH FROM (fecha_fin - fecha_inicio)) AS duracion_segundos
FROM etl_log
WHERE fecha_inicio >= CURRENT_DATE - INTERVAL '30 days'
ORDER BY fecha_inicio DESC;

-- ---------------------------------------------------------------
-- Permisos (para seguridad)
-- ---------------------------------------------------------------

-- Nota: En producción, crear un usuario específico para la aplicación
-- con permisos仅限于 SELECT, INSERT, UPDATE, DELETE en estas tablas

COMMENT ON TABLE dim_tiempo IS 'Dimensión tiempo para análisis temporal';
COMMENT ON TABLE dim_unidad IS 'Dimensión unidad operativa con jerarquía';
COMMENT ON TABLE dim_categoria IS 'Dimensión categoría para clasificar KPIs';
COMMENT ON TABLE kpi_definicion IS 'Definiciones de KPIs (metadatos)';
COMMENT ON TABLE fact_kpi IS 'Tabla de hechos principal - valores de KPIs';
COMMENT ON TABLE etl_log IS 'Log de ejecuciones ETL para trazabilidad';
COMMENT ON TABLE usuarios IS 'Usuarios del sistema';
COMMENT ON TABLE refresh_tokens IS 'Tokens de refresh para JWT';
