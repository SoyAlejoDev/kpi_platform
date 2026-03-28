# ===========================================
# Dockerfile - ETL Pipeline (Python + Pandas)
# ===========================================

# -------------------
# Stage 1: Base
# -------------------
FROM python:3.11-slim AS base

# Instalar dependencias del sistema
RUN apt-get update && apt-get install -y \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Crear usuario no-root
RUN useradd -m -u 1000 etl_user

# Definir directorio de trabajo
WORKDIR /app

# Establecer variables de entorno
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# -------------------
# Stage 2: Dependencias
# -------------------
FROM base AS deps

# Copiar requirements primero para cache
COPY requirements.txt .

# Instalar dependencias de Python
RUN pip install --no-cache-dir -r requirements.txt

# -------------------
# Stage 3: Producción
# -------------------
FROM base AS production

# Copiar usuario del base
COPY --from=base /etc/passwd /etc/passwd
COPY --from=base /etc/group /etc/group

# Copiar dependencias instaladas
COPY --from=deps /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
COPY --from=deps /usr/local/bin /usr/local/bin

# Copiar código de la aplicación
COPY --chown=etl_user:etl_user . .

# Cambiar al usuario no-root
USER etl_user

# --------------------------------
# Comando por defecto (puede ser sobrescrito)
# --------------------------------
CMD ["python", "--version"]
