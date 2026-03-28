# ===========================================
# Dockerfile - API Backend (Node.js + TypeScript)
# ===========================================

# -------------------
# Stage 1: Dependencias
# -------------------
FROM node:18-alpine AS deps

WORKDIR /app

# Instalar pnpm globalmente
RUN npm install -g pnpm

# Copiar archivos de package
COPY package.json pnpm-lock.yaml* ./

# Instalar dependencias
RUN if [ -f pnpm-lock.yaml ]; then \
      pnpm install --frozen-lockfile; \
    else \
      npm install; \
    fi

# -------------------
# Stage 2: Build
# -------------------
FROM node:18-alpine AS builder

WORKDIR /app

# Instalar pnpm
RUN npm install -g pnpm

# Copiar dependencias del stage anterior
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Copiar package files
COPY package.json pnpm-lock.yaml* ./

# Build de TypeScript
RUN pnpm run build

# -------------------
# Stage 3: Producción
# -------------------
FROM node:18-alpine AS runner

WORKDIR /app

# Crear usuario no-root para seguridad
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nodejs

# Copiar archivos del stage de build
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# Variables de entorno para producción
ENV NODE_ENV=production

# Cambiar ownership al usuario
RUN chown -R nodejs:nodejs /app

# Cambiar al usuario no-root
USER nodejs

# Exponer puerto
EXPOSE 3000

# Comando inicial
CMD ["node", "dist/main.js"]
