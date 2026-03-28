# ===========================================
# Dockerfile - Frontend (React + Vite)
# ===========================================

# -------------------
# Stage 1: Dependencias
# -------------------
FROM node:18-alpine AS deps

WORKDIR /app

# Instalar pnpm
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

# Build de Vite
RUN pnpm run build

# -------------------
# Stage 3: Producción con Nginx
# -------------------
FROM nginx:alpine AS runner

# Copiar configuración de nginx
COPY --from=builder /app/nginx.conf /etc/nginx/conf.d/default.conf

# Copiar archivos estáticos del build
COPY --from=builder /app/dist /usr/share/nginx/html

# Crear usuario no-root para seguridad
RUN adduser -D -g '' nodejs && \
    chown -R nodejs:nodejs /usr/share/nginx/html && \
    chown -R nodejs:nodejs /var/cache/nginx && \
    chown -R nodejs:nodejs /var/log/nginx && \
    chown -R nodejs:nodejs /etc/nginx/conf.d && \
    touch /var/run/nginx.pid && \
    chown -R nodejs:nodejs /var/run/nginx.pid

# Cambiar a usuario no-root
USER nodejs

# Exponer puerto
EXPOSE 5173

# Puerto por defecto de nginx
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
