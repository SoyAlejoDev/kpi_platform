# KPI Platform - Especificación de API

## 1. Contratos OpenAPI

### 1.1 Información General
- **Base URL:** `http://localhost:3000/api/v1`
- **Auth Base URL:** `http://localhost:3000/api/v1/auth`
- **Content-Type:** `application/json`
- **Authentication:** JWT Bearer Token

---

## 2. Endpoints de Autenticación

### 2.1 Registro de Usuario
```
POST /auth/register
```

**Request Body:**
```json
{
  "email": "usuario@empresa.com",
  "password": "contraseña123",
  "nombre": "Juan Pérez",
  "unidad_operativa_id": 1
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Usuario registrado exitosamente",
  "data": {
    "id": 1,
    "email": "usuario@empresa.com",
    "nombre": "Juan Pérez",
    "unidad_operativa_id": 1,
    "created_at": "2026-03-28T10:00:00Z"
  }
}
```

---

### 2.2 Inicio de Sesión
```
POST /auth/login
```

**Request Body:**
```json
{
  "email": "usuario@empresa.com",
  "password": "contraseña123",
  "captcha_token": "hCaptcha_token_aqui"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Login exitoso",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1...",
    "expires_in": 900,
    "token_type": "Bearer"
  }
}
```

**Cookies (HttpOnly):**
```
Set-Cookie: refresh_token=...; HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh
```

---

### 2.3 Refresh Token
```
POST /auth/refresh
```

**Request:** Solo cookie `refresh_token`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "access_token": "nuevo_token...",
    "expires_in": 900
  }
}
```

---

### 2.4 Cerrar Sesión
```
POST /auth/logout
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Sesión cerrada exitosamente"
}
```

---

## 3. Endpoints de KPIs

### 3.1 Listar KPIs
```
GET /kpis
```

**Query Parameters:**
| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `page` | integer | No | Página (default: 1) |
| `limit` | integer | No | Items por página (default: 20) |
| `activo` | boolean | No | Filtrar por estado |
| `categoria_id` | integer | No | Filtrar por categoría |

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "codigo": "VENTAS_NETAS",
        "nombre": "Ventas Netas",
        "descripcion": "Total de ventas menos devoluciones",
        "formula": "SUM(ventas) - SUM(devoluciones)",
        "unidad_medida": "currency",
        "tipo_grafico_default": "line",
        "activo": true,
        "created_at": "2026-03-28T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 15,
      "total_pages": 1
    }
  }
}
```

---

### 3.2 Crear KPI
```
POST /kpis
```

**Request Body:**
```json
{
  "codigo": "MARGEN_BENEFICIO",
  "nombre": "Margen de Beneficio",
  "descripcion": "Porcentaje de beneficio sobre ventas",
  "formula": "(ventas_netas - costo_ventas) / ventas_netas * 100",
  "unidad_medida": "percentage",
  "tipo_grafico_default": "bar",
  "categoria_id": 1
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "KPI creado exitosamente",
  "data": {
    "id": 2,
    "codigo": "MARGEN_BENEFICIO",
    "nombre": "Margen de Beneficio",
    "activo": true,
    "created_at": "2026-03-28T10:00:00Z"
  }
}
```

---

### 3.3 Obtener KPI por ID
```
GET /kpis/:id
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "codigo": "VENTAS_NETAS",
    "nombre": "Ventas Netas",
    "descripcion": "Total de ventas menos devoluciones",
    "formula": "SUM(ventas) - SUM(devoluciones)",
    "unidad_medida": "currency",
    "tipo_grafico_default": "line",
    "activo": true,
    "categoria_id": 1,
    "created_at": "2026-03-28T10:00:00Z"
  }
}
```

---

### 3.4 Actualizar KPI
```
PUT /kpis/:id
```

**Request Body:** (campos opcionales)
```json
{
  "nombre": "Ventas Netas Actualizado",
  "descripcion": "Nueva descripción",
  "activo": false
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "KPI actualizado exitosamente",
  "data": {
    "id": 1,
    "codigo": "VENTAS_NETAS",
    "nombre": "Ventas Netas Actualizado",
    ...
  }
}
```

---

### 3.5 Eliminar KPI
```
DELETE /kpis/:id
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "KPI eliminado exitosamente"
}
```

---

## 4. Endpoints de Datos de KPIs

### 4.1 Obtener Valores de KPI
```
GET /kpis/:id/valores
```

**Query Parameters:**
| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `fecha_inicio` | date | Sí | Fecha inicial |
| `fecha_fin` | date | Sí | Fecha final |
| `unidad_id` | integer | No | Filtrar por unidad |
| `categoria_id` | integer | No | Filtrar por categoría |
| `agrupacion` | string | No | `diario`, `semanal`, `mensual`, `anual` |

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "kpi": {
      "id": 1,
      "codigo": "VENTAS_NETAS",
      "nombre": "Ventas Netas"
    },
    "periodo": {
      "fecha_inicio": "2026-01-01",
      "fecha_fin": "2026-03-31"
    },
    "valores": [
      {
        "fecha": "2026-01-31",
        "valor": 150000.00,
        "meta": 140000.00,
        "unidad": "Sucursal Centro",
        "variacion": 7.14
      },
      {
        "fecha": "2026-02-28",
        "valor": 165000.00,
        "meta": 145000.00,
        "unidad": "Sucursal Centro",
        "variacion": 13.79
      }
    ],
    "totales": {
      "valor": 315000.00,
      "meta": 285000.00,
      "variacion_promedio": 10.47
    }
  }
}
```

---

### 4.2 Drill-down: Obtener Detalle
```
GET /kpis/:id/detalle
```

**Query Parameters:**
| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `fecha` | date | Sí | Fecha específica |
| `unidad_id` | integer | No | Unidad operativa |
| `nivel` | integer | No | Nivel de detalle (1-5) |

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "kpi_id": 1,
    "fecha": "2026-01-31",
    "valor_total": 150000.00,
    "desglose": [
      {
        "categoria": "Producto A",
        "valor": 50000.00,
        "porcentaje": 33.33,
        "subcategorias": [
          {
            "categoria": "Subproducto A1",
            "valor": 25000.00,
            "porcentaje": 16.67
          }
        ]
      }
    ]
  }
}
```

---

## 5. Endpoints de Dimensiones

### 5.1 Listar Unidades Operativas
```
GET /unidades
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "nombre": "Empresa Principal",
      "nivel": 0,
      "hijos": [
        {
          "id": 2,
          "nombre": "Sucursal Centro",
          "nivel": 1
        },
        {
          "id": 3,
          "nombre": "Sucursal Norte",
          "nivel": 1
        }
      ]
    }
  ]
}
```

---

### 5.2 Listar Categorías
```
GET /categorias
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "nombre": "Financieros",
      "padre_id": null
    },
    {
      "id": 2,
      "nombre": "Ventas",
      "padre_id": 1
    }
  ]
}
```

---

### 5.3 Listar Períodos de Tiempo
```
GET /tiempo/periodos
```

**Query Parameters:**
| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `anio` | integer | No | Filtrar por año |
| `tipo` | string | No | `mensual`, `trimestral`, `anual` |

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "fecha": "2026-01-01",
      "anio": 2026,
      "mes": 1,
      "trimestre": 1,
      "descripcion": "Enero 2026"
    }
  ]
}
```

---

## 6. Endpoints de ETL

### 6.1 Listar Ejecuciones ETL
```
GET /etl/ejecuciones
```

**Query Parameters:**
| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `page` | integer | No | Página |
| `limit` | integer | No | Items por página |
| `estado` | string | No | `RUNNING`, `COMPLETED`, `FAILED` |
| `proceso` | string | No | Nombre del proceso |

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "nombre_proceso": "etl_ventas_diarias",
        "fecha_inicio": "2026-03-28T02:00:00Z",
        "fecha_fin": "2026-03-28T02:05:00Z",
        "registros_leidos": 1000,
        "registros_insertados": 980,
        "registros_actualizados": 20,
        "errores": null,
        "estado": "COMPLETED"
      }
    ],
    "pagination": { ... }
  }
}
```

---

### 6.2 Obtener Detalle de Ejecución
```
GET /etl/ejecuciones/:id
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "nombre_proceso": "etl_ventas_diarias",
    "fecha_inicio": "2026-03-28T02:00:00Z",
    "fecha_fin": "2026-03-28T02:05:00Z",
    "registros_leidos": 1000,
    "registros_insertados": 980,
    "registros_actualizados": 20,
    "errores": "Registro con ID 456: valor inválido en campo 'monto'",
    "estado": "COMPLETED",
    "detalle": [
      { "tipo": "INFO", "mensaje": "Iniciando proceso ETL" },
      { "tipo": "INFO", "mensaje": "Conectando a fuente de datos..." },
      { "tipo": "WARNING", "mensaje": "Registro 456: monto negativo, se ajusta a 0" },
      { "tipo": "INFO", "mensaje": "Proceso completado exitosamente" }
    ]
  }
}
```

---

### 6.3 Trigger Manual de ETL
```
POST /etl/ejecutar
```

**Request Body:**
```json
{
  "proceso": "etl_ventas_diarias",
  "parametros": {
    "fecha": "2026-03-28",
    "force": false
  }
}
```

**Response (202 Accepted):**
```json
{
  "success": true,
  "message": "Ejecución iniciada",
  "data": {
    "ejecution_id": 2,
    "status_url": "/api/v1/etl/ejecuciones/2"
  }
}
```

---

## 7. Endpoints de Reportes

### 7.1 Exportar Dashboard a PDF
```
GET /reportes/dashboard
```

**Query Parameters:**
| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `fecha_inicio` | date | Sí | Fecha inicial |
| `fecha_fin` | date | Sí | Fecha final |
| `unidad_id` | integer | No | Filtrar por unidad |
| `kpi_ids` | string | No | Comma-separated IDs |

**Response:** `application/pdf`

---

### 7.2 Exportar Gráfico a PNG
```
GET /reportes/grafico/:kpi_id
```

**Query Parameters:**
| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `tipo_grafico` | string | No | `line`, `bar`, `pie` |
| `width` | integer | No | Ancho (default: 800) |
| `height` | integer | No | Alto (default: 600) |

**Response:** `image/png`

---

## 8. Códigos de Error

| Código | Significado |
|--------|-------------|
| 400 | Bad Request - Parámetros inválidos |
| 401 | Unauthorized - Token inválido o expirado |
| 403 | Forbidden - Sin permisos |
| 404 | Not Found - Recurso no existe |
| 429 | Too Many Requests - Rate limit excedido |
| 500 | Internal Server Error - Error del servidor |

---

## 9. Rate Limiting

- **Login:** 5 intentos por minuto por IP
- **API General:** 100 requests por minuto por usuario
- **ETL Trigger:** 10 ejecuciones por hora por usuario

---

## 10. Autenticación JWT

### Access Token
- **Expiración:** 15 minutos (900 segundos)
- **Algoritmo:** HS256
- **Payload:**
```json
{
  "sub": "user_id",
  "email": "usuario@empresa.com",
  "unidad_operativa_id": 1,
  "iat": 1234567890,
  "exp": 1234568790
}
```

### Refresh Token
- **Expiración:** 7 días
- **Storage:** Cookie HttpOnly, Secure, SameSite=Strict
- **Rotación:** Nuevo refresh token en cada refresh

---

*Documento generado para el proyecto de Tesis - KPI Platform*
