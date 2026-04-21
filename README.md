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
curl http://localhost:3000/health

# Frontend: http://localhost:5173
# Metabase: http://localhost:3001
```

### 🔧 ¿Problemas con la base de datos vacía?

Si ves que no hay datos, inicializala manualmente:

```bash
# Copiar schema y seed a la carpeta de init
mkdir -p database/init
cp database/schema.sql database/init/
cp database/seed.sql database/init/

# O ejecutar manualmente en el contenedor
docker exec -i kpi-postgres psql -U kpi_user -d kpi_platform < database/schema.sql
docker exec -i kpi-postgres psql -U kpi_user -d kpi_platform < database/seed.sql

# Verificar datos
docker exec kpi-postgres psql -U kpi_user -d kpi_platform -c "SELECT COUNT(*) FROM fact_kpi"
```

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

### Solución de problemas

#### Ver logs en tiempo real
```bash
docker compose logs -f          # Todos los servicios
docker compose logs -f api     # Solo API
docker compose logs -f etl     # Solo ETL
```

#### Reiniciar un servicio específico
```bash
docker compose restart api
docker compose restart frontend
```

#### Ver dati en la base de datos
```bash
# VerificarKPIs
docker exec kpi-postgres psql -U kpi_user -d kpi_platform -c "SELECT COUNT(*) FROM kpi_definicion"

# Verificar valores
docker exec kpi-postgres psql -U kpi_user -d kpi_platform -c "SELECT COUNT(*) FROM fact_kpi"
```

#### Errores comunes

| Error | Solución |
|-------|----------|
| "Token requerido" | Hacer login primero en el frontend |
| "Endpoint no encontrado" | Verificar que el endpoint sea `/health` no `/api/v1/health` |
| "Connection refused" | Verificar que PostgreSQL esté corriendo: `docker compose ps` |

## 🚀 Desarrollo Local (Sin Docker)

### Prerrequisitos

| Componente | Versión mínima |
|-----------|----------------|
| Node.js | 18+ |
| PostgreSQL | 15+ |
| Python | 3.10+ |
| npm | 9+ |

### Pasos

#### 1. Base de datos PostgreSQL

```bash
# Instalar PostgreSQL (macOS)
brew install postgresql@15
brew services start postgresql@15

# Instalar PostgreSQL (Ubuntu/Debian)
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Crear la base de datos
createdb kpi_platform

# O desde psql
sudo -u postgres createdb kpi_platform
```

#### 2. API Backend

```bash
cd api

# Instalar dependencias
npm install

# Crear archivo .env
cat > .env << EOF
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=$(whoami)
DB_PASSWORD=kpi_pass
DB_NAME=kpi_platform
JWT_SECRET=tu-jwt-secret-minimo-32-caracteres
REFRESH_TOKEN_SECRET=tu-refresh-secret-minimo-32-caracteres
CORS_ORIGIN=http://localhost:5173
EOF

# Ejecutar schema y seed
psql -d kpi_platform -f ../database/schema.sql
psql -d kpi_platform -f ../database/seed.sql

# Iniciar en desarrollo
npm run dev
```

La API estará disponible en `http://localhost:3000`

#### 3. Frontend (React)

```bash
cd frontend

# Instalar dependencias
npm install

# Crear archivo .env
cat > .env << EOF
VITE_API_URL=http://localhost:3000/api/v1
EOF

# Iniciar en desarrollo (con hot-reload)
npm run dev
```

El frontend estará disponible en `http://localhost:5173`

#### 4. ETL (Python) - Opcional

```bash
cd etl

# Crear entorno virtual
python -m venv venv
source venv/bin/activate  # Linux/macOS
# venv\Scripts\activate  # Windows

# Instalar dependencias
pip install -r requirements.txt

# Crear archivo .env
cat > .env << EOF
DB_CONNECTION_STRING=postgresql://user:password@localhost:5432/kpi_platform
LOG_LEVEL=INFO
EOF

# Ejecutar pipeline (ejemplo)
python -m src.main
```

### Comandos útiles

```bash
# API
cd api
npm run dev      # Desarrollo con hot-reload
npm run build    # Compilar a JavaScript
npm run test    # Tests

# Frontend
cd frontend
npm run dev     # Desarrollo con hot-reload
npm run build   # Build de producción
npm run test   # Tests

# Base de datos
psql -d kpi_platform -c "SELECT * FROM kpi_definicion LIMIT 5"
```

### Puertos por defecto

| Servicio | Puerto |
|----------|--------|
| API | 3000 |
| Frontend | 5173 |
| PostgreSQL | 5432 |
| Metabase | 3001 |

### 🆘 Solución de problemas local

| Problema | Solución |
|----------|---------|
| "Role does not exist" | Crear el usuario: `createuser -s user` o `CREATE USER user WITH SUPERUSER;` |
| "Database does not exist" | `createdb kpi_platform` |
| "Permission denied" | Dar permisos: `GRANT ALL ON DATABASE kpi_platform TO user;` |
| "Connection refused" | Verificar PostgreSQL corriendo: `pg_isready` o `sudo systemctl status postgresql` |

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
