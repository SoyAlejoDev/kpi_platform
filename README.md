# KPI Platform

Plataforma web para la gestión, cálculo y visualización de KPIs organizacionales.

## 📋 Descripción

KPI Platform es una aplicación full-stack desarrollada como trabajo de tesis. Permite definir, calcular y visualizar indicadores clave de rendimiento (KPIs) de una organización con arquitectura de 5 capas.

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                      FRONTEND (React)                       │
│              Vite + Zustand + Recharts + Tailwind          │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     API (Node.js + Express)                 │
│                  TypeScript + JWT Auth                      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    ETL (Python + Pandas)                    │
│            Extract → Validate → Load (Pandera)             │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 DATABASE (PostgreSQL 15)                     │
│                    Star Schema                              │
└─────────────────────────────────────────────────────────────┘
```

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
|------|------------|
| Frontend | React 18, Vite, Zustand, Recharts, Tailwind CSS |
| API | Node.js, Express, TypeScript, JWT |
| ETL | Python, Pandas, Pandera |
| Base de Datos | PostgreSQL 15 (Star Schema) |
| Contenedores | Docker, Docker Compose |
| BI | Metabase |

## 📦 Estructura del Proyecto

```
tesis_aliannet/
├── api/                    # Backend Node.js + Express
│   ├── src/
│   │   ├── controllers/    # Controladores de API
│   │   ├── middleware/     # Middleware (auth)
│   │   ├── routes/        # Rutas REST
│   │   ├── config/        # Configuración DB
│   │   └── types/         # Tipos TypeScript
│   └── Dockerfile
│
├── etl/                    # Pipeline ETL Python
│   ├── src/
│   │   ├── extract/       # Extracción (CSV, API, DB)
│   │   ├── validate/     # Validación (Pandera)
│   │   ├── load/         # Carga (PostgreSQL)
│   │   └── main.py       # Pipeline principal
│   ├── pipelines/         # Pipelines específicos
│   └── Dockerfile
│
├── frontend/              # Frontend React
│   ├── src/
│   │   ├── components/   # Componentes React
│   │   │   ├── common/   # Button, Card, Input, Modal
│   │   │   ├── layout/   # Header, Sidebar, Layout
│   │   │   ├── charts/   # Gráficos (Recharts)
│   │   │   └── dashboard/# KPICard, DateRangePicker
│   │   ├── pages/        # Páginas (Login, Dashboard)
│   │   ├── store/        # Estado (Zustand)
│   │   ├── services/     # Servicios API
│   │   └── utils/        # Utilidades
│   ├── Dockerfile
│   └── nginx.conf
│
├── database/
│   ├── schema.sql         # Esquema Star Schema
│   └── seed.sql           # Datos de prueba
│
├── docs/                  # Documentación
│   ├── ARQUITECTURA.md
│   ├── API_SPEC.md
│   ├── ETL_PIPELINE.md
│   └── FRONTEND_COMPONENTS.md
│
└── docker-compose.yml     # Orquestación
```

## 🚀 Inicio Rápido

### Prerrequisitos
- Docker Desktop
- Docker Compose

### Pasos

1. **Clonar el proyecto**
```bash
git clone <repo-url>
cd tesis_aliannet
```

2. **Configurar variables de entorno**
```bash
cp .env.example .env
# Editar .env con los valores deseados
```

3. **Iniciar los servicios**
```bash
docker compose up -d
```

4. **Verificar que todo funcione**
```bash
# API: http://localhost:3000
curl http://localhost:3000/api/v1/health

# Frontend: http://localhost:5173
# Metabase: http://localhost:3001
```

> **Nota**: El frontend puede correr fuera de Docker para desarrollo con hot-reload:
> ```bash
> cd frontend
> npm install
> npm run dev
> ```

### Credenciales por defecto
- **Email:** admin@kpiplatform.com
- **Password:** password123

## 📡 API Endpoints

### Autenticación
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/auth/login` | Iniciar sesión |
| POST | `/api/v1/auth/register` | Registrarse |
| POST | `/api/v1/auth/refresh` | Refresh token |
| POST | `/api/v1/auth/logout` | Cerrar sesión |
| GET | `/api/v1/auth/me` | Usuario actual |

### KPIs
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/kpis` | Listar KPIs |
| GET | `/api/v1/kpis/:id` | Obtener KPI |
| POST | `/api/v1/kpis` | Crear KPI |
| PUT | `/api/v1/kpis/:id` | Actualizar KPI |
| DELETE | `/api/v1/kpis/:id` | Eliminar KPI |
| GET | `/api/v1/kpis/:id/valores` | Obtener valores |

### Unidades
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/unidades` | Listar unidades |
| GET | `/api/v1/unidades/:id` | Obtener unidad |

### ETL
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/etl/ejecuciones` | Listar ejecuciones |
| GET | `/api/v1/etl/ejecuciones/:id` | Obtener ejecución |
| POST | `/api/v1/etl/ejecutar` | Ejecutar pipeline |

## 🗄️ Esquema de Base de Datos

### Tablas Dimensión
- `dim_tiempo` - Dimensión temporal
- `dim_unidad` - Unidades organizacionales
- `dim_categoria` - Categorías de KPIs
- `kpi_definicion` - Definiciones de KPIs
- `usuarios` - Usuarios del sistema

### Tablas de Hechos
- `fact_kpi` - Valores de KPIs (tabla principal)

### Tablas de Auditoría
- `etl_log` - Log de ejecuciones ETL
- `refresh_tokens` - Tokens de sesión

## 🧪 Testing

### Frontend Tests
```bash
cd frontend
npm test
```

### API Tests
```bash
cd api
DB_HOST=localhost DB_PASSWORD=kpi_pass_dev npm test
```

### ETL Tests (Docker)
```bash
docker run --rm -i --network tesis_aliannet_kpi-network \
  -e DB_CONNECTION_STRING="postgresql://kpi_user:kpi_pass_dev@postgres:5432/kpi_platform" \
  tesis_aliannet-etl python -m pytest tests/ -v --no-cov
```

## 🔧 Desarrollo

### Construir imágenes
```bash
docker compose build
```

### Ver logs
```bash
docker compose logs -f api
docker compose logs -f etl
```

### Detener servicios
```bash
docker compose down
```

### Reiniciar servicios
```bash
docker compose restart
```

## 📊 Características

- ✅ Autenticación JWT con refresh tokens
- ✅ Dashboard interactivo con gráficos
- ✅ Gestión de KPIs (CRUD)
- ✅ Sistema de unidades organizacionales
- ✅ Pipeline ETL configurable
- ✅ Visualizaciones (Líneas, Barras)
- ✅ Metabase integrado para BI
- ✅ Validación de datos con Pandera
- ✅ Exportación de reportes (PDF, Excel, PNG, CSV)
- ✅ Página de reportes con gráficos y resumen

## 📝 Licencia

Este proyecto es para fines educativos - Tesis de grado.
