```markdown
# GUÍA TÉCNICA DE DESARROLLO

## Plataforma de Integración y Visualización de KPIs Institucionales

### Metodología Stack Tecnológico

**AUP-UCI** — Ágil Incremental · Python · Node.js · React · PostgreSQL

| Versión del Documento | Audiencia                   |
| --------------------- | --------------------------- |
| 1.0 — Marzo 2025      | Equipo de Desarrollo Senior |

---

## Propósito del Documento

Esta guía técnica define, fase a fase, todos los artefactos, decisiones de arquitectura, tareas de desarrollo y criterios de aceptación necesarios para construir la plataforma de KPIs desde cero. Está diseñada para ser tomada directamente por el equipo y ejecutada sin ambigüedad.

---

## Tabla de Contenidos

1. [Contexto y Problema](#1-contexto-y-problema)
2. [Arquitectura General del Sistema](#2-arquitectura-general-del-sistema)
3. [Diagrama Reproducible en Draw.io](#3-diagrama-de-arquitectura-para-drawio)
4. [Fase 0 — Infraestructura y Configuración Base](#fase-0)
5. [Fase 1 — Modelo de Datos y Esquema PostgreSQL](#fase-1)
6. [Fase 2 — Autenticación de Usuarios](#fase-2)
7. [Fase 3 — ETL: Conectores e Ingesta de Datos](#fase-3)
8. [Fase 4 — Transformación, Homogenización y Trazabilidad](#fase-4)
9. [Fase 5 — API REST (Node.js + Express + TypeScript)](#fase-5)
10. [Fase 6 — Frontend: Dashboard y Visualizaciones](#fase-6)
11. [Fase 7 — Funcionalidades Avanzadas (Drill-down y Exportación)](#fase-7)
12. [Fase 8 — Integración Metabase y QA](#fase-8)
13. [Criterios de Aceptación Consolidados](#13-criterios-de-aceptación-consolidados-por-requisito-funcional)
14. [Dependencias y Orden de Implementación](#14-dependencias-y-orden-de-implementación)
15. [Glosario Técnico](#15-glosario-técnico)

---

## 1. Contexto y Problema

Las instituciones que gestionan múltiples unidades operativas enfrentan un problema recurrente: la información reside en silos heterogéneos —hojas de cálculo, bases de datos departamentales, APIs externas y archivos planos— sin un punto único de verdad. Esto produce tres consecuencias críticas:

- **Cálculo manual de KPIs** propenso a errores humanos y discrepancias entre reportes.
- **Decisiones tomadas con datos desactualizados** o parcialmente consolidados.
- **Ausencia de trazabilidad** en el origen y transformación de los datos.

### Solución Propuesta

Construir una plataforma ETL + Data Mart + API + Dashboard que:

- Extraiga datos de fuentes heterogéneas (CSV, APIs REST, bases de datos externas).
- Normalice, transforme y cargue los datos en un data mart PostgreSQL centralizado.
- Calcule KPIs automáticamente con trazabilidad completa de cada ejecución.
- Exponga los KPIs mediante una API REST consumida por dashboards React interactivos.
- Permita filtrado temporal, drill-down y exportación a PDF/imagen.

---

## 2. Arquitectura General del Sistema

El sistema se organiza en cinco capas lógicas desacopladas mediante contratos bien definidos. Cada capa puede desarrollarse, probarse y desplegarse de forma independiente.

| Capa         | Componentes                          | Responsabilidad                              | Tecnología                     |
| ------------ | ------------------------------------ | -------------------------------------------- | ------------------------------ |
| 1. Fuentes   | CSV, APIs REST, BD externas          | Datos brutos en formatos heterogéneos        | —                              |
| 2. ETL       | Extractors, Transformers, Loaders    | Ingerir, normalizar y cargar al data mart    | Python · Pandas · SQLAlchemy   |
| 3. Data Mart | Esquema estrella PostgreSQL          | Almacenar KPIs calculados y datos históricos | PostgreSQL 15+                 |
| 4. API REST  | Controladores, Servicios, Middleware | Exponer datos con autenticación y filtros    | Node.js · Express · TypeScript |
| 5. Frontend  | Dashboard, Gráficos, Filtros, Export | Visualizar y exportar KPIs                   | React · Recharts / Visx        |
| 6. BI (opt.) | Dashboards operativos                | Reportes ad-hoc sin código                   | Metabase                       |

### 2.1 Principios de Diseño

- **Separación de concerns:** cada capa solo conoce la interfaz de la capa adyacente, nunca detalles internos.
- **Contract-first API:** el contrato OpenAPI se define antes de implementar controladores y consumidores.
- **Idempotencia ETL:** ejecutar el mismo pipeline dos veces produce el mismo resultado en el data mart.
- **Trazabilidad completa:** cada registro en el data mart lleva metadata de origen, timestamp y versión del pipeline.
- **Fail-fast + alertas:** cualquier error en ETL se registra en la tabla `etl_log` y puede notificarse vía webhook.

### 2.2 Flujo de Datos End-to-End

El flujo sigue el siguiente recorrido unidireccional:
```

Fuentes Externas (CSV / API / BD)
│
▼ [Python ETL Pipeline]
┌─────────────────────────────────────────────────────────────┐
│ Extractor → Validator → Transformer → Loader │
│ (pandas) (schemas) (normalize) (SQLAlchemy) │
└─────────────────────────────────────────┬───────────────────┘
│ (upsert)
▼
┌──────────────────────┐
│ PostgreSQL Data Mart │
│ (esquema estrella) │
└──────────┬───────────┘
│ (query)
▼
┌────────────────────────────┐
│ API REST Node.js/Express │
│ /api/v1/kpis /auth etc. │
└──────────────┬─────────────┘
│ (HTTP/JSON)
▼
┌────────────────────────────┐
│ React Dashboard │
│ Recharts · Filtros · PDF │
└────────────────────────────┘

```

---

## 3. Diagrama de Arquitectura para Draw.io

A continuación se describe el diagrama de arquitectura en formato textual estructurado para ser reproducido en Draw.io. Utiliza el modo de importación XML o construye manualmente siguiendo la especificación de capas.

### 3.1 Capas y Componentes (reproducir en Draw.io)

> **INSTRUCCIONES DRAW.IO**
> En Draw.io: `File > Import From > Text`. Pegar el XML generado, o construir manualmente:
> Usar swimlanes horizontales para cada capa. Flechas con etiquetas de protocolo.
> Colores recomendados: Azul `#1B4F8A` (headers), Gris claro `#F2F4F8` (contenedores), Verde `#1A6B3C` (BD).

### 3.2 Especificación Textual del Diagrama

```

DIAGRAMA: Plataforma KPI Institucional
Orientación: Vertical (top→bottom) | Herramienta: Draw.io

┌─ CAPA 0: FUENTES DE DATOS ────────────────────────────────────┐
│ [CSV Files] [REST APIs Externas] [BD Oracle/MySQL/MSSQL] │
│ (color: #F2F4F8, borde: #D9DCE3) │
└───────────────────────────────┬───────────────────────────────┘
│ File I/O / HTTP / JDBC
┌─ CAPA 1: ETL ENGINE (Python) ─┼───────────────────────────────┐
│ ┌──────────┐ ┌────────────┐ ┌┴──────────┐ ┌─────────────┐ │
│ │Extractor │→│ Validator │→│Transformer│→│ Loader │ │
│ │(readers) │ │(pandera) │ │(pandas) │ │(SQLAlchemy) │ │
│ └──────────┘ └────────────┘ └───────────┘ └─────────────┘ │
│ ┌────────────────────────────────────────────────────────┐ │
│ │ ETL Log / Trazabilidad │ │
│ └────────────────────────────────────────────────────────┘ │
└────────────────────────────────┬──────────────────────────────┘
│ SQLAlchemy ORM / psycopg2
┌─ CAPA 2: DATA MART (PostgreSQL)┼──────────────────────────────┐
│ ┌──────────┐ ┌────────────┐ ┌┴──────────┐ ┌─────────────┐ │
│ │dim_tiempo│ │dim_unidad │ │ fact_kpi │ │ etl_log │ │
│ └──────────┘ └────────────┘ └───────────┘ └─────────────┘ │
│ ┌───────────────┐ ┌───────────────┐ ┌────────────────────┐ │
│ │ dim_categoria │ │kpi_definicion│ │ audit_trail │ │
│ └───────────────┘ └───────────────┘ └────────────────────┘ │
│ (color: #D4EDDA, borde: #1A6B3C) │
└────────────────────────────────┬──────────────────────────────┘
│ SQL queries (pool)
┌─ CAPA 3: API REST (Node.js) ───┼──────────────────────────────┐
│ ┌──────────┐ ┌────────────┐ ┌┴──────────┐ ┌─────────────┐ │
│ │ /auth │ │/api/v1/kpis│ │/api/v1/ │ │ Middleware │ │
│ │(JWT+CSRF)│ │(GET,filter)│ │ /export │ │(rate-lmt) │ │
│ └──────────┘ └────────────┘ └───────────┘ └─────────────┘ │
└────────────────────────────────┬──────────────────────────────┘
│ REST/JSON (HTTPS)
┌─ CAPA 4: FRONTEND (React) ─────┼──────────────────────────────┐
│ ┌──────────┐ ┌────────────┐ ┌┴──────────┐ ┌─────────────┐ │
│ │ AuthPage │ │ Dashboard │ │ KPICharts │ │ DrillDown │ │
│ │(login+ │ │(layout, │ │(Recharts/ │ │(DataTable) │ │
│ │ captcha) │ │ filtros) │ │ Visx) │ │ │ │
│ └──────────┘ └────────────┘ └───────────┘ └─────────────┘ │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ ExportManager (PDF / PNG via html2canvas) │ │
│ └──────────────────────────────────────────────────────┘ │
└────────────────────────────────┬──────────────────────────────┘
│ SQL directo (opcional)
┌─ CAPA 5: BI COMPLEMENTARIO ────┴──────────────────────────────┐
│ [ Metabase ] → PostgreSQL Data Mart │
└────────────────────────────────────────────────────────────────┘

```

---

## Fase 0

### Sprint 0 — Semana 1-2
### Infraestructura y Configuración Base

> **Objetivo:** Establecer la infraestructura de desarrollo compartida, estándares de código y entornos reproducibles antes de escribir lógica de negocio.

### Estructura de Carpetas del Proyecto

```

kpi-platform/
├── etl/ # Pipeline ETL (Python)
│ ├── src/
│ │ ├── extractors/ # Lectores por tipo de fuente
│ │ ├── transformers/ # Reglas de normalización
│ │ ├── loaders/ # Writers a PostgreSQL
│ │ ├── validators/ # Schemas con pandera
│ │ └── utils/ # Helpers, logging, config
│ ├── tests/
│ ├── config/ # .env, settings.py
│ ├── requirements.txt
│ └── Dockerfile
├── api/ # API REST (Node.js + TypeScript)
│ ├── src/
│ │ ├── controllers/ # Request handlers
│ │ ├── services/ # Lógica de negocio
│ │ ├── models/ # Tipos TypeScript
│ │ ├── middleware/ # Auth, rate-limit, errors
│ │ ├── routes/ # Definición de rutas
│ │ └── db/ # Pool PostgreSQL, queries
│ ├── tests/
│ ├── tsconfig.json
│ ├── package.json
│ └── Dockerfile
├── frontend/ # React Dashboard
│ ├── src/
│ │ ├── components/ # Componentes reutilizables
│ │ ├── pages/ # Dashboard, Login, Detail
│ │ ├── hooks/ # useKPIs, useAuth, useFilters
│ │ ├── services/ # Axios client, API calls
│ │ ├── store/ # Zustand o Redux Toolkit
│ │ └── types/ # Tipos compartidos
│ ├── public/
│ └── package.json
├── db/ # Migrations y seeds
│ ├── migrations/ # Archivos .sql ordenados
│ └── seeds/ # Datos de prueba
├── docker-compose.yml # Orquestación local
└── docs/ # Esta guía + OpenAPI spec

````

### Tareas de la Fase 0

#### T0.1 — Repositorio y Control de Versiones

- Crear repositorio Git con ramas: `main` (producción), `develop` (integración), `feature/*` (trabajo).
- Configurar `.gitignore` para Python, Node.js y variables de entorno (`.env`).
- Instalar Husky + lint-staged para pre-commit hooks: Black (Python), ESLint + Prettier (TypeScript).
- Establecer convención de commits: Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`).

#### T0.2 — Docker Compose para Desarrollo Local

Crear `docker-compose.yml` con los siguientes servicios:

```yaml
version: '3.9'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: kpi_datamart
      POSTGRES_USER: kpi_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./db/migrations:/docker-entrypoint-initdb.d
    ports: ['5432:5432']

  etl:
    build: ./etl
    depends_on: [postgres]
    env_file: .env
    volumes: ['./etl:/app', './data:/data']

  api:
    build: ./api
    depends_on: [postgres]
    ports: ['3001:3001']
    env_file: .env

  frontend:
    build: ./frontend
    ports: ['3000:3000']
    depends_on: [api]

  metabase:
    image: metabase/metabase:latest
    ports: ['3002:3000']
    depends_on: [postgres]

volumes:
  pgdata:
````

#### T0.3 — Variables de Entorno y Secretos

- Crear `.env.example` con todas las variables necesarias documentadas (nunca commitear `.env` real).
- Variables requeridas: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRY`, `CAPTCHA_SECRET_KEY`, `API_PORT`, `CORS_ORIGINS`, `LOG_LEVEL`.

### Criterios de Aceptación — Fase 0

| Criterio                                             | Verificación                                    |
| ---------------------------------------------------- | ----------------------------------------------- |
| Todos los servicios arrancan con `docker-compose up` | `docker ps` muestra 5 contenedores healthy      |
| Pipeline CI ejecuta linters sin errores              | GitHub Actions badge verde en develop           |
| Husky bloquea commits con formato incorrecto         | Probar commit con mensaje 'wip' — debe fallar   |
| PostgreSQL accesible en localhost:5432               | `psql -h localhost -U kpi_user -d kpi_datamart` |

---

## Fase 1

### Sprint 1 — Semana 2-3

### Modelo de Datos y Esquema PostgreSQL

> **Objetivo:** Diseñar e implementar el data mart en PostgreSQL con esquema estrella, migraciones versionadas y políticas de índices.

### Decisión de Arquitectura: Esquema Estrella

Se adopta esquema estrella sobre esquema normalizado (3NF) por las siguientes razones:

- **Consultas analíticas simples:** JOINs directos de fact → dim sin múltiples niveles de join.
- **Compatibilidad nativa con Metabase** y herramientas BI que esperan modelos dimensionales.
- **Rendimiento:** menor cantidad de JOINs para queries de agregación por periodo y unidad.
- **Flexibilidad:** nuevas dimensiones se agregan sin refactorizar la tabla de hechos.

### Diagrama del Esquema Estrella

```
┌─────────────────┐
│  dim_tiempo     │
│  PK: tiempo_id  │
│  fecha          │
│  año, mes, trim.│
└────────┬────────┘
│
┌──────────────┐     │     ┌──────────────────┐
│  dim_unidad  │     │     │  dim_categoria   │
│  PK: unidad_id│     │     │  PK: categoria_id│
│  nombre       │◄────┼─────►│  nombre, tipo    │
│  codigo, tipo │     │     └──────────────────┘
└───────────────┘     │
                      ▼
           ┌─────────────────────┐
           │     fact_kpi        │ ← Tabla central
           │  PK: kpi_id         │
           │  FK: kpi_def_id     │
           │  FK: tiempo_id      │
           │  FK: unidad_id      │
           │  FK: categoria_id   │
           │  valor_num          │
           │  valor_texto        │
           │  meta_valor         │
           │  etl_batch_id       │
           │  created_at         │
           └──────────┬──────────┘
                      │
           ┌──────────▼──────────┐
           │  kpi_definicion     │
           │  PK: kpi_def_id     │
           │  nombre, descripcion│
           │  unidad_medida      │
           │  formula_calculo    │
           │  categoria_id       │
           └─────────────────────┘
```

### T1.1 — Migraciones SQL

Crear archivos de migración numerados en `db/migrations/`. Cada archivo es idempotente (`CREATE IF NOT EXISTS`, `ALTER IF NOT EXISTS`).

```sql
-- 001_create_dimensions.sql

CREATE TABLE IF NOT EXISTS dim_tiempo (
    tiempo_id SERIAL PRIMARY KEY,
    fecha DATE NOT NULL UNIQUE,
    año SMALLINT NOT NULL,
    mes SMALLINT NOT NULL CHECK (mes BETWEEN 1 AND 12),
    trimestre SMALLINT NOT NULL CHECK (trimestre BETWEEN 1 AND 4),
    semana SMALLINT,
    nombre_mes VARCHAR(20),
    es_fin_mes BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS dim_unidad (
    unidad_id SERIAL PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    tipo VARCHAR(50),
    padre_id INT REFERENCES dim_unidad(unidad_id),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dim_categoria (
    categoria_id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    tipo VARCHAR(50),
    descripcion TEXT
);
```

```sql
-- 002_create_kpi_definition.sql

CREATE TABLE IF NOT EXISTS kpi_definicion (
    kpi_def_id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    unidad_medida VARCHAR(30) NOT NULL, -- '%', 'USD', 'unidades'
    formula_calculo TEXT,
    categoria_id INT REFERENCES dim_categoria(categoria_id),
    tipo_grafico VARCHAR(20) DEFAULT 'bar', -- bar|line|gauge
    meta_global NUMERIC(15,4),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

```sql
-- 003_create_fact_kpi.sql

CREATE TABLE IF NOT EXISTS fact_kpi (
    kpi_id BIGSERIAL PRIMARY KEY,
    kpi_def_id INT NOT NULL REFERENCES kpi_definicion,
    tiempo_id INT NOT NULL REFERENCES dim_tiempo,
    unidad_id INT NOT NULL REFERENCES dim_unidad,
    categoria_id INT REFERENCES dim_categoria,
    valor_num NUMERIC(15,4),
    valor_texto TEXT,
    meta_valor NUMERIC(15,4),
    variacion_pct NUMERIC(8,4), -- vs periodo anterior
    etl_batch_id UUID NOT NULL, -- FK a etl_log
    fuente_origen VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (kpi_def_id, tiempo_id, unidad_id) -- upsert key
);

-- Índices para filtros frecuentes
CREATE INDEX idx_fact_tiempo ON fact_kpi (tiempo_id);
CREATE INDEX idx_fact_kpi_def ON fact_kpi (kpi_def_id);
CREATE INDEX idx_fact_unidad ON fact_kpi (unidad_id);
CREATE INDEX idx_fact_batch ON fact_kpi (etl_batch_id);
CREATE INDEX idx_fact_fecha ON fact_kpi (tiempo_id, kpi_def_id);
```

```sql
-- 004_create_etl_log.sql

CREATE TABLE IF NOT EXISTS etl_log (
    batch_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pipeline_nombre VARCHAR(100) NOT NULL,
    fuente_tipo VARCHAR(20) NOT NULL, -- 'csv'|'api'|'db'
    fuente_detalle TEXT,
    inicio TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fin TIMESTAMPTZ,
    duracion_seg NUMERIC(10,2),
    registros_leidos INT DEFAULT 0,
    registros_insertados INT DEFAULT 0,
    registros_actualizados INT DEFAULT 0,
    registros_error INT DEFAULT 0,
    estado VARCHAR(20) DEFAULT 'running',
    -- 'running'|'success'|'error'|'partial'
    mensaje_error TEXT,
    metadata JSONB DEFAULT '{}',
    created_by VARCHAR(50) DEFAULT 'system'
);

-- Tabla de errores detallados por batch
CREATE TABLE IF NOT EXISTS etl_error_detail (
    error_id BIGSERIAL PRIMARY KEY,
    batch_id UUID REFERENCES etl_log(batch_id),
    fila_numero INT,
    campo VARCHAR(100),
    valor_raw TEXT,
    mensaje TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(20) DEFAULT 'viewer',
    -- 'admin'|'editor'|'viewer'
    activo BOOLEAN DEFAULT TRUE,
    ultimo_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Criterios de Aceptación — Fase 1

| Criterio                                 | Verificación                                     |
| ---------------------------------------- | ------------------------------------------------ |
| Todas las tablas creadas sin errores     | `\dt` en psql muestra 7+ tablas                  |
| Constraint UNIQUE en fact_kpi funciona   | INSERT duplicado lanza conflict                  |
| Índices creados correctamente            | `\di` muestra 5+ índices en fact_kpi             |
| UUID generado automáticamente en etl_log | INSERT sin batch_id genera UUID válido           |
| Migración reversible (rollback)          | Script `004_rollback.sql` restaura estado previo |

---

## Fase 2

### Sprint 2 — Semana 3-4

### Autenticación de Usuarios

> **Objetivo:** Implementar autenticación segura con usuario/contraseña, CAPTCHA y JWT, cubriendo el Requisito Funcional #1.

### Decisiones de Arquitectura — Autenticación

- **JWT stateless:** tokens firmados con HS256, expiración configurable (default 8h). No se usa sesión de servidor.
- **Refresh tokens:** almacenados en cookie HttpOnly + Secure para renovación transparente.
- **CAPTCHA:** integración con hCaptcha (privacy-first). En desarrollo usar bypass con token especial.
- **Bcrypt:** costo factor 12 para hashing de contraseñas. Mínimo 12 caracteres, 1 mayúscula, 1 número.
- **Rate limiting en /auth/login:** máximo 5 intentos por IP en 15 minutos (express-rate-limit).

### T2.1 — Endpoints de Autenticación (API)

```typescript
// api/src/routes/auth.routes.ts

router.post(
  "/auth/login",
  rateLimiter({ windowMs: 15 * 60 * 1000, max: 5 }),
  validateBody(loginSchema),
  AuthController.login,
);

router.post("/auth/logout", authenticate, AuthController.logout);
router.post("/auth/refresh", AuthController.refresh);
router.get("/auth/me", authenticate, AuthController.me);
```

### T2.2 — Lógica del Controlador de Login

```typescript
// api/src/controllers/auth.controller.ts

export const login = async (req: Request, res: Response) => {
  const { username, password, captchaToken } = req.body;

  // 1. Verificar CAPTCHA
  const captchaValid = await verifyCaptcha(captchaToken);
  if (!captchaValid)
    return res.status(400).json({
      error: "CAPTCHA inválido",
    });

  // 2. Buscar usuario
  const user = await UserService.findByUsername(username);
  if (!user || !user.activo)
    return res.status(401).json({
      error: "Credenciales incorrectas",
    });

  // 3. Verificar contraseña
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid)
    return res.status(401).json({
      error: "Credenciales incorrectas",
    });

  // 4. Generar tokens
  const accessToken = signJWT({ userId: user.user_id, rol: user.rol }, "8h");
  const refreshToken = signJWT({ userId: user.user_id }, "7d");

  // 5. Refresh en cookie HttpOnly
  res.cookie("refresh_token", refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  // 6. Actualizar ultimo_login
  await UserService.updateLastLogin(user.user_id);

  return res.json({
    accessToken,
    user: {
      id: user.user_id,
      username: user.username,
      rol: user.rol,
    },
  });
};
```

### T2.3 — Middleware de Autenticación

```typescript
// api/src/middleware/authenticate.ts

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer "))
    return res.status(401).json({ error: "Token requerido" });

  const token = header.split(" ")[1];
  try {
    const payload = verifyJWT(token) as JWTPayload;
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido" });
  }
};

// Middleware de roles (RBAC)
export const requireRole =
  (...roles: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(req.user.rol))
      return res.status(403).json({ error: "Sin permisos" });
    next();
  };
```

### T2.4 — Componente de Login (Frontend React)

```tsx
// frontend/src/pages/LoginPage.tsx

export default function LoginPage() {
  const [form, setForm] = useState({ username: '', password: '' });
  const [captchaToken, setCaptchaToken] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captchaToken) {
      setError('Complete el CAPTCHA');
      return;
    }
    try {
      await login({ ...form, captchaToken });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Error de login');
    }
  };

  return (
    <div className='login-container'>
      <form onSubmit={handleSubmit}>
        <Input name='username' ... />
        <Input name='password' type='password' ... />
        <HCaptcha sitekey={SITE_KEY}
          onVerify={setCaptchaToken} />
        <Button type='submit'>Iniciar Sesión</Button>
        {error && <ErrorAlert>{error}</ErrorAlert>}
      </form>
    </div>
  );
}
```

### Criterios de Aceptación — Requisito Funcional #1 (Autenticación)

| #    | Criterio                                                 | Test Case                                                  |
| ---- | -------------------------------------------------------- | ---------------------------------------------------------- |
| CA-1 | Login exitoso retorna accessToken y cookie refresh_token | `POST /auth/login` con credenciales válidas → 200 + token  |
| CA-2 | Login con contraseña incorrecta retorna 401              | `POST /auth/login` password='wrong' → 401, sin token       |
| CA-3 | Login sin CAPTCHA retorna 400                            | `POST /auth/login` sin captchaToken → 400                  |
| CA-4 | Ruta protegida sin token retorna 401                     | `GET /api/v1/kpis` sin Bearer → 401                        |
| CA-5 | Rate limit bloquea tras 5 intentos                       | 6to intento → 429 Too Many Requests                        |
| CA-6 | Refresh token renueva accessToken                        | `POST /auth/refresh` con cookie válida → 200 + nuevo token |
| CA-7 | Usuario viewer no puede acceder a ruta admin             | `GET /api/v1/admin` con rol viewer → 403                   |

---

## Fase 3

### Sprint 3 — Semana 4-6

### ETL: Conectores e Ingesta de Datos

> **Objetivo:** Implementar los conectores de extracción para CSV, APIs REST y bases de datos externas (RF #2), con validación de esquemas.

### Arquitectura del Pipeline ETL

```python
# etl/src/pipeline.py — Orquestador principal

class ETLPipeline:
    def __init__(self, config: PipelineConfig):
        self.extractor = ExtractorFactory.create(config.source)
        self.validator = SchemaValidator(config.schema)
        self.transformer = Transformer(config.transforms)
        self.loader = DataMartLoader(config.target)
        self.logger = ETLLogger(config.pipeline_name)

    def run(self) -> ETLResult:
        batch_id = self.logger.start()
        try:
            raw_df = self.extractor.extract()
            valid_df = self.validator.validate(raw_df, batch_id)
            clean_df = self.transformer.transform(valid_df)
            result = self.loader.load(clean_df, batch_id)
            self.logger.success(batch_id, result)
            return result
        except Exception as e:
            self.logger.error(batch_id, str(e))
            raise
```

### T3.1 — Extractor CSV

```python
# etl/src/extractors/csv_extractor.py

import pandas as pd
from pathlib import Path
from .base import BaseExtractor, ExtractionError

class CSVExtractor(BaseExtractor):
    def __init__(self, file_path: str, encoding: str = 'utf-8',
                 delimiter: str = ',', skip_rows: int = 0):
        self.file_path = Path(file_path)
        self.encoding = encoding
        self.delimiter = delimiter
        self.skip_rows = skip_rows

    def extract(self) -> pd.DataFrame:
        if not self.file_path.exists():
            raise ExtractionError(f'Archivo no encontrado: {self.file_path}')
        try:
            df = pd.read_csv(
                self.file_path,
                encoding=self.encoding,
                sep=self.delimiter,
                skiprows=self.skip_rows,
                dtype=str,  # Leer todo como string primero
                na_values=['', 'N/A', 'NA', 'null', 'NULL'],
            )
            df.columns = df.columns.str.strip().str.lower()
            return df
        except Exception as e:
            raise ExtractionError(f'Error leyendo CSV: {e}')

    def get_metadata(self) -> dict:
        return {'file': str(self.file_path),
                'size_bytes': self.file_path.stat().st_size,
                'type': 'csv'}
```

### T3.2 — Extractor de API REST Externa

```python
# etl/src/extractors/api_extractor.py

import requests, pandas as pd
from typing import Optional

class APIExtractor(BaseExtractor):
    def __init__(self, url: str, headers: dict = {},
                 auth_token: Optional[str] = None,
                 pagination: Optional[dict] = None):
        self.url = url
        self.headers = headers
        self.pagination = pagination
        if auth_token:
            self.headers['Authorization'] = f'Bearer {auth_token}'

    def extract(self) -> pd.DataFrame:
        records = []
        url = self.url
        while url:
            resp = requests.get(url, headers=self.headers,
                                timeout=30)
            resp.raise_for_status()
            data = resp.json()
            # Soportar respuestas paginadas: {data:[], next: url}
            if isinstance(data, list):
                records.extend(data); break
            elif isinstance(data, dict):
                items_key = self.pagination.get('items_key','data')
                next_key = self.pagination.get('next_key','next')
                records.extend(data.get(items_key, []))
                url = data.get(next_key)  # None termina el loop
        return pd.json_normalize(records)
```

### T3.3 — Extractor de Base de Datos Externa

```python
# etl/src/extractors/db_extractor.py

from sqlalchemy import create_engine, text
import pandas as pd

class DBExtractor(BaseExtractor):
    SUPPORTED_DRIVERS = {
        'postgresql': 'postgresql+psycopg2',
        'mysql': 'mysql+pymysql',
        'oracle': 'oracle+cx_oracle',
        'mssql': 'mssql+pyodbc',
    }

    def __init__(self, db_type: str, host: str, port: int,
                 db_name: str, user: str, password: str,
                 query: str):
        driver = self.SUPPORTED_DRIVERS.get(db_type)
        if not driver:
            raise ValueError(f'BD no soportada: {db_type}')
        self.conn_str = f'{driver}://{user}:{password}@{host}:{port}/{db_name}'
        self.query = query

    def extract(self) -> pd.DataFrame:
        engine = create_engine(self.conn_str,
                               pool_pre_ping=True)
        with engine.connect() as conn:
            return pd.read_sql(text(self.query), conn)
```

### T3.4 — Factory de Extractores

```python
# etl/src/extractors/__init__.py

class ExtractorFactory:
    @staticmethod
    def create(config: SourceConfig) -> BaseExtractor:
        match config.type:
            case 'csv': return CSVExtractor(**config.params)
            case 'api': return APIExtractor(**config.params)
            case 'db':  return DBExtractor(**config.params)
            case _:     raise ValueError(f'Tipo desconocido: {config.type}')
```

### Criterios de Aceptación — RF #2 (Extracción)

| #     | Criterio                                                 | Test                                          |
| ----- | -------------------------------------------------------- | --------------------------------------------- |
| CA-8  | CSVExtractor lee archivo con encoding UTF-8 y Latin-1    | `test_csv_encoding.py`                        |
| CA-9  | CSVExtractor normaliza columnas a lowercase sin espacios | Columna 'Mes Año' → 'mes_año'                 |
| CA-10 | APIExtractor pagina correctamente (>1 página)            | Mock server con 3 páginas → 300 registros     |
| CA-11 | APIExtractor reintenta 3 veces ante error 5xx            | Mock 503 × 3 → éxito en 4to intento           |
| CA-12 | DBExtractor soporta PostgreSQL y MySQL                   | Tests con contenedor Docker cada BD           |
| CA-13 | Factory lanza ValueError con tipo desconocido            | `ExtractorFactory.create('xml')` → ValueError |

---

## Fase 4

### Sprint 4 — Semana 6-7

### Transformación, Homogenización y Trazabilidad

> **Objetivo:** Implementar las reglas de normalización de datos (RF #3) y el sistema de trazabilidad ETL (RF #4).

### T4.1 — Módulo de Transformación y Normalización

```python
# etl/src/transformers/transformer.py

import pandas as pd
from datetime import datetime

class Transformer:
    # Formatos de fecha soportados (orden de intento)
    DATE_FORMATS = ['%Y-%m-%d','%d/%m/%Y','%m/%d/%Y',
                    '%d-%m-%Y','%Y%m%d','%d %b %Y']

    def normalize_dates(self, df: pd.DataFrame,
                        date_cols: list[str]) -> pd.DataFrame:
        for col in date_cols:
            df[col] = df[col].apply(self._parse_date)
        return df

    def _parse_date(self, val: str) -> datetime | None:
        if pd.isna(val): return None
        for fmt in self.DATE_FORMATS:
            try: return datetime.strptime(str(val).strip(), fmt)
            except ValueError: continue
        return None  # Registrar como error en validación

    def normalize_numerics(self, df: pd.DataFrame,
                           num_cols: list[str]) -> pd.DataFrame:
        for col in num_cols:
            df[col] = (df[col]
                .str.replace(',', '', regex=False)  # 1,234 → 1234
                .str.replace('%', '', regex=False)   # 45% → 45
                .str.strip()
                .apply(pd.to_numeric, errors='coerce'))
        return df

    def rename_columns(self, df: pd.DataFrame,
                       mapping: dict[str, str]) -> pd.DataFrame:
        return df.rename(columns=mapping)

    def add_dim_tiempo(self, df: pd.DataFrame,
                       date_col: str) -> pd.DataFrame:
        df['año'] = df[date_col].dt.year
        df['mes'] = df[date_col].dt.month
        df['trimestre'] = df[date_col].dt.quarter
        return df

    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        # Aplicar todas las reglas configuradas en secuencia
        for rule in self.rules:
            df = rule.apply(df)
        return df
```

### T4.2 — Sistema de Trazabilidad ETL (RF #4)

```python
# etl/src/utils/etl_logger.py

import uuid, logging
from datetime import datetime, timezone
from sqlalchemy.orm import Session

class ETLLogger:
    def __init__(self, pipeline_nombre: str, session: Session):
        self.pipeline_nombre = pipeline_nombre
        self.session = session
        self.logger = logging.getLogger(pipeline_nombre)

    def start(self, fuente_tipo: str,
              fuente_detalle: str = '') -> str:
        batch_id = str(uuid.uuid4())
        self.session.execute(text('''
            INSERT INTO etl_log
            (batch_id, pipeline_nombre, fuente_tipo,
             fuente_detalle, estado)
            VALUES (:bid, :pn, :ft, :fd, 'running')
        '''), {'bid': batch_id, 'pn': self.pipeline_nombre,
               'ft': fuente_tipo, 'fd': fuente_detalle})
        self.session.commit()
        self.logger.info(f'[{batch_id}] Pipeline iniciado')
        return batch_id

    def log_error(self, batch_id: str, fila: int,
                  campo: str, valor: str, mensaje: str):
        self.session.execute(text('''
            INSERT INTO etl_error_detail
            (batch_id, fila_numero, campo, valor_raw, mensaje)
            VALUES (:bid, :fila, :campo, :valor, :msg)
        '''), {'bid': batch_id, 'fila': fila,
               'campo': campo, 'valor': valor, 'msg': mensaje})
        self.session.commit()

    def success(self, batch_id: str, result: ETLResult):
        fin = datetime.now(timezone.utc)
        self.session.execute(text('''
            UPDATE etl_log SET
            fin=:fin, estado='success',
            registros_leidos=:leidos,
            registros_insertados=:ins,
            registros_actualizados=:upd,
            registros_error=:err,
            duracion_seg=:dur
            WHERE batch_id=:bid
        '''), {**result.as_dict(), 'fin': fin, 'bid': batch_id})
        self.session.commit()
        self.logger.info(f'[{batch_id}] Completado: {result}')

    def error(self, batch_id: str, mensaje: str):
        self.session.execute(text('''
            UPDATE etl_log SET estado='error',
            fin=NOW(), mensaje_error=:msg
            WHERE batch_id=:bid
        '''), {'msg': mensaje, 'bid': batch_id})
        self.session.commit()
        self.logger.error(f'[{batch_id}] Error: {mensaje}')
```

### T4.3 — Validador de Esquemas con Pandera

```python
# etl/src/validators/schema_validator.py

import pandera as pa
from pandera import Column, DataFrameSchema, Check

# Esquema ejemplo para un KPI de ventas
ventas_schema = DataFrameSchema({
    'fecha': Column(pa.DateTime, nullable=False),
    'unidad_cod': Column(str, Check.str_length(2, 20)),
    'monto': Column(float, Check.greater_than_or_equal_to(0)),
    'kpi_codigo': Column(str, Check.isin(['VENTAS_NETAS',
                                           'MARGEN_BRUTO'])),
})

class SchemaValidator:
    def validate(self, df, batch_id: str) -> pd.DataFrame:
        try:
            return self.schema.validate(df, lazy=True)
        except pa.errors.SchemaErrors as e:
            # Registrar errores en etl_error_detail
            for _, row in e.failure_cases.iterrows():
                self.logger.log_error(
                    batch_id, row['index'],
                    row['column'], str(row['failure_case']),
                    row['check'])
            # Retornar solo filas válidas (modo soft-fail)
            return self._filter_valid_rows(df, e.failure_cases)
```

### Criterios de Aceptación — RF #3 y RF #4

| RF  | Criterio                                                                 | Evidencia                                       |
| --- | ------------------------------------------------------------------------ | ----------------------------------------------- |
| #3  | Fechas en formatos DD/MM/YYYY y YYYY-MM-DD se convierten a DATE estándar | Test con 6 formatos diferentes                  |
| #3  | Valores numéricos con comas y signos % se convierten a NUMERIC           | '1,234.56' → 1234.56                            |
| #3  | Columnas se renombran según mapeo de configuración                       | Mapping YAML validado                           |
| #4  | Cada ejecución genera un batch_id único en etl_log                       | `SELECT COUNT(DISTINCT batch_id) = ejecuciones` |
| #4  | Errores de validación se registran con número de fila y campo            | etl_error_detail tiene registros                |
| #4  | Estado cambia a 'success' o 'error' al finalizar                         | No queda ningún registro en 'running' > 1h      |
| #4  | Duración en segundos registrada correctamente                            | Verificar duracion_seg > 0                      |

---

## Fase 5

### Sprint 5 — Semana 7-9

### API REST — Node.js + Express + TypeScript

> **Objetivo:** Construir la capa de API que expone los KPIs del data mart con filtros temporales, paginación y control de acceso.

### Contrato de API — OpenAPI Summary

| Método | Endpoint                    | Auth           | Descripción                             |
| ------ | --------------------------- | -------------- | --------------------------------------- |
| POST   | `/auth/login`               | Público        | Login con usuario, contraseña y CAPTCHA |
| POST   | `/auth/logout`              | Bearer JWT     | Invalidar sesión actual                 |
| POST   | `/auth/refresh`             | Cookie         | Renovar access token                    |
| GET    | `/api/v1/kpis`              | Bearer JWT     | Listar KPIs con filtros temporales      |
| GET    | `/api/v1/kpis/:id`          | Bearer JWT     | Detalle de un KPI                       |
| GET    | `/api/v1/kpis/:id/detalle`  | Bearer JWT     | Tabla drill-down de un KPI              |
| GET    | `/api/v1/kpis/definiciones` | Bearer JWT     | Catálogo de KPIs disponibles            |
| GET    | `/api/v1/unidades`          | Bearer JWT     | Listado de unidades organizativas       |
| GET    | `/api/v1/etl/logs`          | Bearer + admin | Historial de ejecuciones ETL            |
| POST   | `/api/v1/etl/run`           | Bearer + admin | Disparar pipeline ETL manualmente       |
| GET    | `/api/v1/export/pdf`        | Bearer JWT     | Exportar dashboard en PDF               |
| GET    | `/health`                   | Público        | Health check (uptime, DB status)        |

### T5.1 — Tipos TypeScript Compartidos

```typescript
// api/src/models/kpi.types.ts

export interface KPIFiltros {
  kpi_def_id?: number;
  unidad_id?: number;
  año?: number;
  mes?: number; // 1–12
  trimestre?: number; // 1–4
  fecha_desde?: string; // ISO 8601
  fecha_hasta?: string;
  page?: number; // default 1
  page_size?: number; // default 50, max 500
}

export interface KPIResponse {
  kpi_id: number;
  kpi_codigo: string;
  kpi_nombre: string;
  unidad_nombre: string;
  fecha: string;
  año: number;
  mes: number;
  trimestre: number;
  valor_num: number | null;
  meta_valor: number | null;
  variacion_pct: number | null;
  cumplimiento_pct: number | null; // valor/meta * 100
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
```

### T5.2 — Servicio de KPIs con Queries Dinámicas

```typescript
// api/src/services/kpi.service.ts

export class KPIService {
  async getKPIs(filtros: KPIFiltros): Promise<PaginatedResponse<KPIResponse>> {
    const { where, params } = this.buildWhereClause(filtros);
    const { limit, offset } = this.paginate(filtros);

    const query = `
      SELECT
        fk.kpi_id, kd.codigo as kpi_codigo, kd.nombre as kpi_nombre,
        du.nombre as unidad_nombre,
        dt.fecha, dt.año, dt.mes, dt.trimestre,
        fk.valor_num, fk.meta_valor, fk.variacion_pct,
        ROUND((fk.valor_num / NULLIF(fk.meta_valor,0)) * 100, 2)
        AS cumplimiento_pct
      FROM fact_kpi fk
      JOIN kpi_definicion kd ON kd.kpi_def_id = fk.kpi_def_id
      JOIN dim_tiempo dt ON dt.tiempo_id = fk.tiempo_id
      JOIN dim_unidad du ON du.unidad_id = fk.unidad_id
      ${where}
      ORDER BY dt.fecha DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const [rows, countRow] = await Promise.all([
      db.query(query, [...params, limit, offset]),
      db.query(`SELECT COUNT(*) FROM fact_kpi fk ${where}`, params),
    ]);
    const total = parseInt(countRow.rows[0].count);
    return {
      data: rows.rows,
      total,
      page: filtros.page || 1,
      page_size: limit,
      total_pages: Math.ceil(total / limit),
    };
  }

  private buildWhereClause(filtros: KPIFiltros) {
    const conditions: string[] = [];
    const params: any[] = [];
    if (filtros.kpi_def_id) {
      params.push(filtros.kpi_def_id);
      conditions.push(`fk.kpi_def_id = $${params.length}`);
    }
    if (filtros.año) {
      params.push(filtros.año);
      conditions.push(`dt.año = $${params.length}`);
    }
    if (filtros.mes) {
      params.push(filtros.mes);
      conditions.push(`dt.mes = $${params.length}`);
    }
    if (filtros.trimestre) {
      params.push(filtros.trimestre);
      conditions.push(`dt.trimestre = $${params.length}`);
    }
    const where =
      conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";
    return { where, params };
  }
}
```

### Criterios de Aceptación — API REST

| #     | Criterio                                                 | Verificación                            |
| ----- | -------------------------------------------------------- | --------------------------------------- |
| CA-14 | GET /api/v1/kpis sin filtros retorna paginación correcta | total_pages = ceil(total/page_size)     |
| CA-15 | Filtro por año=2024 retorna solo KPIs de ese año         | Todos los registros.año === 2024        |
| CA-16 | Filtro combinado año + trimestre funciona                | año=2024, trimestre=3 → solo Q3 2024    |
| CA-17 | cumplimiento_pct se calcula correctamente                | valor=80, meta=100 → cumplimiento=80.00 |
| CA-18 | Paginación: page=2, page_size=10 retorna registros 11-20 | data.length === 10                      |
| CA-19 | Endpoint /health retorna 200 con DB connected            | health.db === 'connected'               |
| CA-20 | POST /api/v1/etl/run solo accesible con rol admin        | viewer → 403                            |

---

## Fase 6

### Sprint 6 — Semana 9-11

### Frontend: Dashboard y Visualizaciones de KPIs

> **Objetivo:** Construir el dashboard React con gráficos interactivos (RF #5), filtrado temporal (RF #6) y medidores de cumplimiento.

### T6.1 — Arquitectura de Componentes React

```
frontend/src/
├── pages/
│   ├── LoginPage.tsx        # Autenticación
│   ├── DashboardPage.tsx    # Layout principal con filtros
│   └── KPIDetailPage.tsx    # Vista drill-down
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx      # Navegación lateral
│   │   └── TopBar.tsx       # Filtros globales + user info
│   ├── kpi/
│   │   ├── KPICard.tsx      # Tarjeta resumen de un KPI
│   │   ├── KPIBarChart.tsx  # Gráfico de barras (Recharts)
│   │   ├── KPILineChart.tsx # Gráfico de línea temporal
│   │   ├── KPIGauge.tsx     # Medidor de cumplimiento %
│   │   └── KPIDataTable.tsx # Tabla detalle para drill-down
│   ├── filters/
│   │   ├── PeriodFilter.tsx # Selector mes/trimestre/año
│   │   └── UnitFilter.tsx   # Selector de unidad organizativa
│   └── export/
│       └── ExportButton.tsx # PDF / PNG export
├── hooks/
│   ├── useKPIs.ts           # Fetch + cache con React Query
│   ├── useFilters.ts        # Estado global de filtros
│   └── useAuth.ts           # Manejo de sesión
├── services/
│   ├── api.client.ts        # Axios con interceptors JWT
│   └── kpi.service.ts       # Funciones de llamada a la API
└── store/
    └── useAppStore.ts       # Zustand store global
```

### T6.2 — Hook useKPIs con React Query

```typescript
// frontend/src/hooks/useKPIs.ts

import { useQuery } from "@tanstack/react-query";
import { kpiService } from "../services/kpi.service";
import { useFilters } from "./useFilters";

export function useKPIs(kpiDefId?: number) {
  const { filters } = useFilters();
  return useQuery({
    queryKey: ["kpis", kpiDefId, filters],
    queryFn: () => kpiService.getKPIs({ ...filters, kpiDefId }),
    staleTime: 5 * 60 * 1000, // 5 minutos de caché
    retry: 2,
    refetchOnWindowFocus: false,
  });
}

// Uso en componente:
// const { data, isLoading, error } = useKPIs(KPI_VENTAS_ID);
```

### T6.3 — Gráfico de Barras con Recharts (RF #5)

```tsx
// frontend/src/components/kpi/KPIBarChart.tsx

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { KPIResponse } from "../../types/kpi.types";

interface Props {
  data: KPIResponse[];
  kpiNombre: string;
  unidadMedida: string;
  onBarClick?: (record: KPIResponse) => void; // Para drill-down
}

export default function KPIBarChart({
  data,
  kpiNombre,
  unidadMedida,
  onBarClick,
}: Props) {
  const metaPromedio =
    data.reduce((s, d) => s + (d.meta_valor || 0), 0) / data.length;

  return (
    <ResponsiveContainer width="100%" height={340}>
      <BarChart
        data={data}
        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
        onClick={(e) =>
          e?.activePayload && onBarClick?.(e.activePayload[0].payload)
        }
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis
          dataKey="mes"
          tickFormatter={(m) =>
            new Date(0, m - 1).toLocaleString("es", { month: "short" })
          }
          tick={{ fontSize: 12 }}
        />
        <YAxis
          tick={{ fontSize: 12 }}
          tickFormatter={(v) => `${v} ${unidadMedida}`}
        />
        <Tooltip content={<CustomTooltip unidad={unidadMedida} />} />
        <Legend />
        <ReferenceLine
          y={metaPromedio}
          stroke="#EF4444"
          strokeDasharray="5 5"
          label="Meta"
        />
        <Bar
          dataKey="valor_num"
          name={kpiNombre}
          fill="#2E75B6"
          radius={[4, 4, 0, 0]}
          cursor="pointer"
        />
        <Bar
          dataKey="meta_valor"
          name="Meta"
          fill="#D1D5DB"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
```

### T6.4 — Filtros Temporales (RF #6)

```tsx
// frontend/src/components/filters/PeriodFilter.tsx

export default function PeriodFilter() {
  const { filters, setFilter } = useFilters();
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  return (
    <div className="flex gap-3 items-center">
      {/* Selector de Año */}
      <Select
        value={filters.año}
        onValueChange={(v) => setFilter("año", Number(v))}
      >
        {years.map((y) => (
          <SelectItem key={y} value={y}>
            {y}
          </SelectItem>
        ))}
      </Select>

      {/* Modo: Mes | Trimestre | Año completo */}
      <ToggleGroup
        value={filters.modo}
        onValueChange={(v) => setFilter("modo", v)}
      >
        <ToggleGroupItem value="mes">Mensual</ToggleGroupItem>
        <ToggleGroupItem value="trimestre">Trimestral</ToggleGroupItem>
        <ToggleGroupItem value="anual">Anual</ToggleGroupItem>
      </ToggleGroup>

      {/* Selector condicional */}
      {filters.modo === "mes" && (
        <Select
          value={filters.mes}
          onValueChange={(v) => setFilter("mes", Number(v))}
        >
          {MESES.map((m) => (
            <SelectItem key={m.v} value={m.v}>
              {m.label}
            </SelectItem>
          ))}
        </Select>
      )}
      {filters.modo === "trimestre" && (
        <Select
          value={filters.trimestre}
          onValueChange={(v) => setFilter("trimestre", Number(v))}
        >
          {[1, 2, 3, 4].map((q) => (
            <SelectItem key={q} value={q}>
              Q{q}
            </SelectItem>
          ))}
        </Select>
      )}
    </div>
  );
}
```

### Criterios de Aceptación — RF #5 y RF #6

| RF  | Criterio                                                    | Verificación                               |
| --- | ----------------------------------------------------------- | ------------------------------------------ |
| #5  | Gráfico de barras renderiza con datos reales de la API      | Cypress E2E: barras visibles en dashboard  |
| #5  | Gráfico de línea muestra tendencia temporal correcta        | Eje X ordenado cronológicamente            |
| #5  | Medidor (gauge) muestra % de cumplimiento en color semáforo | verde>100%, amarillo 80-99%, rojo<80%      |
| #5  | Tooltip muestra valor exacto y meta al hacer hover          | Hover en barra → tooltip con ambos valores |
| #6  | Cambiar año recarga datos automáticamente                   | Sin botón 'Buscar': reactive update        |
| #6  | Filtro mensual muestra solo 1 mes de datos                  | data.length = 1 por unidad                 |
| #6  | Filtro trimestral agrupa meses 1-3, 4-6, 7-9, 10-12         | Q1 → meses 1,2,3 confirmados en gráfico    |

---

## Fase 7

### Sprint 7 — Semana 11-12

### Funcionalidades Avanzadas: Drill-down y Exportación

> **Objetivo:** Implementar navegación drill-down desde gráficos a tablas de detalle (RF #7) y exportación PDF/imagen (RF #8).

### T7.1 — Drill-down: Click en Gráfico → Tabla de Detalle (RF #7)

```tsx
// frontend/src/components/kpi/KPIDataTable.tsx

import { useKPIDetalle } from "../../hooks/useKPIs";

interface Props {
  kpiDefId: number;
  año: number;
  mes: number;
  onClose: () => void;
}

export default function KPIDataTable({ kpiDefId, año, mes, onClose }: Props) {
  const { data, isLoading } = useKPIDetalle(kpiDefId, { año, mes });
  const [sortCol, setSortCol] = useState("unidad_nombre");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const sorted = [...(data?.data || [])].sort((a, b) => {
    const v = a[sortCol] > b[sortCol] ? 1 : -1;
    return sortDir === "asc" ? v : -v;
  });

  return (
    <Modal onClose={onClose} title={`Detalle — ${mes}/${año}`}>
      {isLoading ? (
        <Spinner />
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr>
              {["Unidad", "Valor", "Meta", "Cumplimiento %", "Variación"].map(
                (col) => (
                  <th
                    key={col}
                    onClick={() => toggleSort(col)}
                    className="cursor-pointer p-2 bg-blue-50"
                  >
                    {col} <SortIcon col={col} sortCol={sortCol} />
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.kpi_id} className="hover:bg-gray-50">
                <td>{row.unidad_nombre}</td>
                <td>{fmt(row.valor_num)}</td>
                <td>{fmt(row.meta_valor)}</td>
                <td>
                  <Badge pct={row.cumplimiento_pct} />
                </td>
                <td>
                  <Trend pct={row.variacion_pct} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  );
}
```

### T7.2 — Exportación a PDF e Imagen (RF #8)

> **Estrategia:** Exportación client-side con `html2canvas` + `jsPDF`. Sin dependencia de servidor para el render.

```tsx
// frontend/src/components/export/ExportButton.tsx
// Instalar: npm install html2canvas jspdf

import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export function ExportButton({ targetRef, filename }: Props) {
  const [exporting, setExporting] = useState(false);

  const exportToPDF = async () => {
    setExporting(true);
    try {
      const canvas = await html2canvas(targetRef.current, {
        scale: 2, // Alta resolución
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = (canvas.height * pdfW) / canvas.width;

      // Header del PDF
      pdf.setFontSize(14);
      pdf.text(`Dashboard KPIs — ${filename}`, 10, 10);
      pdf.setFontSize(9);
      pdf.text(`Generado: ${new Date().toLocaleString("es")}`, 14, 16);

      pdf.addImage(imgData, "PNG", 0, 20, pdfW, pdfH - 20);
      pdf.save(`${filename}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  const exportToImage = async () => {
    setExporting(true);
    const canvas = await html2canvas(targetRef.current, { scale: 2 });
    const link = document.createElement("a");
    link.download = `${filename}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    setExporting(false);
  };

  return (
    <div className="flex gap-2">
      <Button onClick={exportToPDF} disabled={exporting}>
        {exporting ? "Generando..." : "Exportar PDF"}
      </Button>
      <Button onClick={exportToImage} variant="outline">
        Exportar Imagen
      </Button>
    </div>
  );
}
```

### Criterios de Aceptación — RF #7 y RF #8

| RF  | Criterio                                                   | Verificación                               |
| --- | ---------------------------------------------------------- | ------------------------------------------ |
| #7  | Click en barra del gráfico abre modal con tabla de detalle | E2E Cypress: click → modal visible         |
| #7  | Tabla drill-down permite ordenar por cualquier columna     | Click en cabecera → inversión de orden     |
| #7  | Tabla muestra todos los registros de la unidad/período     | COUNT en BD = filas en tabla               |
| #7  | Modal se cierra con ESC y con botón cerrar                 | Accesibilidad: focus trap en modal         |
| #8  | PDF generado incluye header con nombre y fecha             | Abrir PDF → verificar header visible       |
| #8  | PDF captura todos los gráficos visibles en pantalla        | Gráficos de barras, líneas y gauge en PDF  |
| #8  | Imagen PNG exportada con resolución 2x (retina)            | canvas.scale = 2, ancho > 2000px           |
| #8  | Exportación funciona sin conexión a servidor               | Desconectar red → export sigue funcionando |

---

## Fase 8

### Sprint 8 — Semana 12-13

### Integración Metabase y QA Final

> **Objetivo:** Conectar Metabase al data mart, ejecutar suite de QA completa y preparar entorno de producción.

### T8.1 — Configuración de Metabase

- Acceder a Metabase en `localhost:3002` → Admin → Databases → Add Database.
- Tipo: PostgreSQL. Host: `postgres` (nombre del servicio Docker). DB: `kpi_datamart`. User: `kpi_user`.
- Configurar modelos semánticos en Metabase apuntando a las vistas (crear vistas SQL sobre `fact_kpi`).
- Crear dashboard de operaciones con preguntas sobre: KPIs por unidad, evolución temporal, alertas de bajo cumplimiento.

### T8.2 — Vistas SQL para Metabase

```sql
-- db/migrations/010_create_views.sql

CREATE OR REPLACE VIEW v_kpi_resumen AS
SELECT
    kd.codigo, kd.nombre AS kpi,
    du.nombre AS unidad,
    dt.año, dt.mes, dt.trimestre,
    fk.valor_num AS valor,
    fk.meta_valor AS meta,
    ROUND((fk.valor_num / NULLIF(fk.meta_valor,0)) * 100, 2)
        AS cumplimiento_pct,
    CASE
        WHEN (fk.valor_num / NULLIF(fk.meta_valor,0)) >= 1.0 THEN 'verde'
        WHEN (fk.valor_num / NULLIF(fk.meta_valor,0)) >= 0.8 THEN 'amarillo'
        ELSE 'rojo'
    END AS semaforo,
    fk.variacion_pct,
    dt.fecha
FROM fact_kpi fk
JOIN kpi_definicion kd ON kd.kpi_def_id = fk.kpi_def_id
JOIN dim_tiempo dt ON dt.tiempo_id = fk.tiempo_id
JOIN dim_unidad du ON du.unidad_id = fk.unidad_id;
```

### T8.3 — Estrategia de Testing

| Tipo            | Herramienta           | Cobertura | Qué validar                          | Estado |
| --------------- | --------------------- | --------- | ------------------------------------ | ------ |
| Unit Tests ETL  | pytest                | > 80%     | Transformers, validators, extractors | ✅ Implementado |
| Unit Tests API  | Vitest + Supertest   | > 80%     | Controllers, services, middleware    | ✅ Implementado |
| Unit Tests Frontend | Vitest + jsdom    | > 80%     | Components, pages, store             | ✅ Implementado |
| Integration ETL | pytest + Docker       | Críticos  | Pipeline completo con BD real        | ✅ Implementado |
| Integration API | Vitest + Docker DB   | Críticos  | Endpoints con PostgreSQL real        | ✅ Implementado |
| E2E Frontend   | Playwright            | Flujos    | Login, filtros, drill-down, export   | Pendiente |
| Performance DB  | pgbench / EXPLAIN     | Queries   | Tiempo query < 200ms con 100k filas  | Pendiente |
| Security        | OWASP ZAP (básico)    | Auth      | SQLi, XSS, CSRF en endpoints auth    | Pendiente |

### Comandos de Testing

```bash
# Frontend
cd frontend && npm test

# API (requiere PostgreSQL de Docker)
cd api && DB_HOST=localhost DB_PASSWORD=kpi_pass_dev npm test

# ETL (Docker)
docker run --rm -i --network tesis_aliannet_kpi-network \
  -e DB_CONNECTION_STRING="postgresql://kpi_user:kpi_pass_dev@postgres:5432/kpi_platform" \
  tesis_aliannet-etl python -m pytest tests/ -v --no-cov
```

---

## 13. Criterios de Aceptación Consolidados por Requisito Funcional

| RF   | Requisito      | Criterios de Aceptación                                                                                                    | Fase   |
| ---- | -------------- | -------------------------------------------------------------------------------------------------------------------------- | ------ |
| RF-1 | Autenticación  | Login con usuario/contraseña/CAPTCHA retorna JWT; rate-limit 5 intentos; refresh token en cookie HttpOnly; RBAC por rol    | Fase 2 |
| RF-2 | Extracción     | CSVExtractor + APIExtractor + DBExtractor; Factory pattern; reintentos ante error 5xx; metadatos de fuente registrados     | Fase 3 |
| RF-3 | Homogenización | Fechas normalizadas a DATE; numéricos sin formato; columnas renombradas según mapping; sin pérdida de registros válidos    | Fase 4 |
| RF-4 | Trazabilidad   | batch_id UUID único por ejecución; volumen, errores y duración en etl_log; detalle de errores por fila en etl_error_detail | Fase 4 |
| RF-5 | Visualización  | Gráficos de barras, líneas y gauge; tooltip con valor/meta; colores semáforo en gauge; Recharts responsive                 | Fase 6 |
| RF-6 | Filtrado       | Filtro por mes, trimestre y año; reactivo sin botón buscar; URL actualiza con filtros (deep linking)                       | Fase 6 |

---

## 14. Dependencias y Orden de Implementación

```
Fase 0 (Infra)
    │
    ▼
Fase 1 (Data Mart)
    │
    ├─► Fase 2 (Auth) ──────────────────────┐
    │                                        │
    ▼                                        │
Fase 3 (Extractores)                        │
    │                                        │
    ▼                                        │
Fase 4 (Transform + Trazabilidad)           │
    │                                        │
    ▼                                        │
Fase 5 (API REST) ◄─────────────────────────┘
    │
    ▼
Fase 6 (Frontend Dashboard)
    │
    ▼
Fase 7 (Drill-down + Export)
    │
    ▼
Fase 8 (Metabase + QA)
```

---

## 15. Glosario Técnico

| Término              | Definición                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------- |
| **Data Mart**        | Subconjunto de un data warehouse optimizado para consultas analíticas específicas.       |
| **Esquema Estrella** | Modelo dimensional con una tabla de hechos central rodeada de tablas de dimensión.       |
| **ETL**              | Proceso de Extracción, Transformación y Carga de datos entre sistemas.                   |
| **Upsert**           | Operación que inserta un registro o lo actualiza si ya existe (INSERT ON CONFLICT).      |
| **JWT**              | JSON Web Token — estándar para transmisión segura de claims entre partes.                |
| **RBAC**             | Role-Based Access Control — control de acceso basado en roles.                           |
| **Idempotencia**     | Propiedad de una operación que produce el mismo resultado al ejecutarse múltiples veces. |
| **Pandera**          | Librería Python para validación de schemas de DataFrames pandas.                         |
| **React Query**      | Librería para manejo de estado asíncrono (fetching, caching) en React.                   |
| **Recharts**         | Librería de gráficos React construida sobre D3.js.                                       |
| **Zustand**          | Librería de manejo de estado global para React, alternativa ligera a Redux.              |
| **Drill-down**       | Acción de navegar desde un resumen agregado hacia el detalle granular.                   |
| **Swimlane**         | Diagrama que divide el flujo en carriles por responsabilidad o capa.                     |

```

```
