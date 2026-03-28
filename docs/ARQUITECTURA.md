# KPI Platform - Documentación Técnica

## 1. Visión General del Proyecto

Plataforma web para la gestión, cálculo y visualización de KPIs organizacionales. El sistema sigue una arquitectura desacoplada de 5 capas con flujo de datos unidireccional desde las fuentes hasta la interfaz de usuario.

**Meta del proyecto:** Permitir que las organizaciones configuren, calculen y visualicen KPIs de manera configurable sin hardcodear lógica de negocio.

---

## 2. Arquitectura del Sistema

### 2.1 Arquitectura de 5 Capas

```
┌─────────────────────────────────────────────────────────────────┐
│                         CAPA 5: UI                              │
│              Frontend React + Recharts/Visx                      │
│                  Dashboard interactivo                           │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                       CAPA 4: API                               │
│              Node.js + Express + TypeScript                     │
│                  OpenAPI Contract-first                        │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                    CAPA 3: DATA MART                            │
│              PostgreSQL 15 (Esquema Estrella)                   │
│              Hechos + Dimensiones + Metadatos                   │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                    CAPA 2: ETL ENGINE                            │
│              Python 3.x + Pandas + Pandera                      │
│              Extracción → Validación → Transformación → Carga   │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                    CAPA 1: FUENTES DE DATOS                      │
│              CSV | APIs REST | Oracle/MySQL/MSSQL               │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 Principios Arquitectónicos

- **Idempotencia:** Los procesos ETL deben ser idempotentes (ejecutar múltiples veces produce el mismo resultado).
- **Trazabilidad:** Cada registro en el Data Mart lleva un `etl_batch_id` para auditar el origen.
- **Contract-first:** La API se diseña primero con OpenAPI, luego se implementa.
- **Esquema Estrella:** Optimizado para consultas analíticas.

---

## 3. Stack Tecnológico

### 3.1 Backend API
| Tecnología | Propósito |
|------------|-----------|
| Node.js | Runtime |
| Express | Framework web |
| TypeScript | Tipado estático |
| JWT | Autenticación stateless |
| Refresh Tokens | Sesiones seguras |

### 3.2 ETL Pipeline
| Tecnología | Propósito |
|------------|-----------|
| Python 3.x | Lenguaje del pipeline |
| Pandas | Procesamiento de datos |
| SQLAlchemy | ORM para PostgreSQL |
| Pandera | Validación de esquemas |

### 3.3 Base de Datos
| Tecnología | Propósito |
|------------|-----------|
| PostgreSQL 15+ | Data Mart |
| Esquema Estrella | Modelo dimensional |

### 3.4 Frontend
| Tecnología | Propósito |
|------------|-----------|
| React | Framework UI |
| Recharts/Visx | Visualizaciones |
| Zustand/Redux | Estado global |
| Tailwind CSS | Estilos |

### 3.5 Infraestructura
| Tecnología | Propósito |
|------------|-----------|
| Docker | Contenedores |
| Docker Compose | Orquestación |
| GitHub Actions | CI/CD |
| Husky | Git hooks |
| ESLint/Prettier | Linting (JS/TS) |
| Black | Linting (Python) |

---

## 4. Modelo de Datos (Esquema Estrella)

### 4.1 Tabla de Hechos

```sql
-- Tabla principal de hechos
CREATE TABLE fact_kpi (
    id SERIAL PRIMARY KEY,
    kpi_definicion_id INTEGER NOT NULL,
    dim_tiempo_id INTEGER NOT NULL,
    dim_unidad_id INTEGER NOT NULL,
    dim_categoria_id INTEGER,
    valor_numerico DECIMAL(18, 4),
    valor_texto TEXT,
    valor_meta DECIMAL(18, 4),
    etl_batch_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (kpi_definicion_id) REFERENCES kpi_definicion(id),
    FOREIGN KEY (dim_tiempo_id) REFERENCES dim_tiempo(id),
    FOREIGN KEY (dim_unidad_id) REFERENCES dim_unidad(id),
    FOREIGN KEY (dim_categoria_id) REFERENCES dim_categoria(id),
    FOREIGN KEY (etl_batch_id) REFERENCES etl_log(id)
);
```

### 4.2 Dimensiones

```sql
-- Dimensión Tiempo
CREATE TABLE dim_tiempo (
    id SERIAL PRIMARY KEY,
    fecha DATE NOT NULL,
    anio INTEGER NOT NULL,
    mes INTEGER NOT NULL,
    dia INTEGER NOT NULL,
    trimestre INTEGER NOT NULL,
    semana_anio INTEGER NOT NULL,
    UNIQUE(fecha)
);

-- Dimensión Unidad (jerárquica)
CREATE TABLE dim_unidad (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    padre_id INTEGER,
    nivel INTEGER NOT NULL,
    FOREIGN KEY (padre_id) REFERENCES dim_unidad(id)
);

-- Dimensión Categoría
CREATE TABLE dim_categoria (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    padre_id INTEGER,
    FOREIGN KEY (padre_id) REFERENCES dim_categoria(id)
);
```

### 4.3 Metadatos y Trazabilidad

```sql
-- Definiciones de KPIs (configurable)
CREATE TABLE kpi_definicion (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) UNIQUE NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    formula TEXT NOT NULL,
    unidad_medida VARCHAR(50),
    tipo_grafico_default VARCHAR(50),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Log de ejecuciones ETL
CREATE TABLE etl_log (
    id SERIAL PRIMARY KEY,
    nombre_proceso VARCHAR(255) NOT NULL,
    fecha_inicio TIMESTAMP NOT NULL,
    fecha_fin TIMESTAMP,
    registros_leidos INTEGER DEFAULT 0,
    registros_insertados INTEGER DEFAULT 0,
    registros_actualizados INTEGER DEFAULT 0,
    errores TEXT,
    estado VARCHAR(20) NOT NULL, -- 'RUNNING', 'COMPLETED', 'FAILED'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Requisitos Funcionales

### 5.1 Gestión de KPIs
- [ ] Crear nuevas definiciones de KPIs (código, nombre, fórmula, unidad)
- [ ] Editar definiciones existentes
- [ ] Activar/desactivar KPIs
- [ ] Definir tipo de gráfico por defecto

### 5.2 Proceso ETL
- [ ] Extraer datos de CSV, APIs o bases de datos
- [ ] Validar esquemas con Pandera
- [ ] Transformar datos según reglas del KPI
- [ ] Cargar en el Data Mart
- [ ] Registrar cada ejecución en `etl_log` (trazabilidad)
- [ ] Soportar idempotencia (re-ejecutar sin duplicados)

### 5.3 Seguridad
- [ ] Autenticación JWT stateless
- [ ] Refresh Tokens en cookies HttpOnly
- [ ] Integración con hCaptcha en login
- [ ] Rate limiting en endpoints de autenticación

### 5.4 Visualización
- [ ] Dashboard con gráficos interactivos
- [ ] Filtros por período de tiempo
- [ ] Filtros por unidad operativa
- [ ] Drill-down (navegar de resumen a detalle)
- [ ] Exportar a PDF y PNG

### 5.5 BI Complementario
- [ ] Integración nativa con Metabase
- [ ] Conexión directa al Data Mart

---

## 6. Plan de Implementación por Fases

### Fase 0: Infraestructura (Semana 1)
- [ ] Configurar Docker y Docker Compose
- [ ] Crear red de contenedores
- [ ] Configurar volúmenes para persistencia
- [ ] Establecer variables de entorno

### Fase 1: Base de Datos (Semana 1-2)
- [ ] Implementar esquema estrella
- [ ] Crear índices optimizados
- [ ] Definir funciones de carga de dimensiones
- [ ] Configurar backups

### Fase 2: API Backend (Semana 2-3)
- [ ] Definir contratos OpenAPI
- [ ] Implementar autenticación JWT
- [ ] Crear endpoints de KPIs
- [ ] Crear endpoints de consulta de datos
- [ ] Implementar Rate Limiting

### Fase 3: ETL Pipeline (Semana 3-4)
- [ ] Desarrollar módulo de extracción
- [ ] Implementar validación con Pandera
- [ ] Crear transformaciones de datos
- [ ] Desarrollar módulo de carga
- [ ] Implementar logging y trazabilidad

### Fase 4: Frontend Dashboard (Semana 4-5)
- [ ] Configurar proyecto React
- [ ] Implementar autenticación
- [ ] Crear componentes de gráficos
- [ ] Implementar filtros temporales
- [ ] Agregar funcionalidad de drill-down
- [ ] Exportar PDF/PNG

### Fase 5: Integración y Testing (Semana 5-6)
- [ ] Integrar todas las capas
- [ ] Pruebas unitarias
- [ ] Pruebas de integración
- [ ] Pruebas E2E
- [ ] Configurar CI/CD

### Fase 6: Documentación y Deploy (Semana 6-7)
- [ ] Documentar API
- [ ] Manual de usuario
- [ ] Deploy a producción
- [ ] Configurar monitoreo

---

## 7. Convenciones de Código

### 7.1 Git
- Conventional Commits (`feat:`, `fix:`, `docs:`, etc.)
- Ramas: `feature/`, `fix/`, `hotfix/`

### 7.2 TypeScript
- ESLint + Prettier
- Tipos explícitos siempre

### 7.3 Python
- Black para formateo
- type hints obligatorios

---

## 8. Referencias

- Guía Técnica: `guia_tecnica_kpi_platform.docx`
- Estándar OpenAPI: https://swagger.io/specification/
- Pandera: https://pandera.readthedocs.io/
- PostgreSQL Schema Design: https://www.postgresql.org/docs/

---

*Documento generado para el proyecto de Tesis - KPI Platform*
