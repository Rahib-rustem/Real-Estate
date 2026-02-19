# =============================================================================
# Multi-stage Dockerfile for the Apartments monorepo
# =============================================================================
# Stages:
#   1. deps    — install all workspace dependencies
#   2. builder — build shared, database, api, public (Next.js), admin (Vite)
#   3. api     — production NestJS API image
#   4. public  — production Next.js image (standalone output)
#   5. admin   — production admin SPA served via nginx
# =============================================================================

# ---- Base Node image shared by all Node stages ----
FROM node:18-alpine AS base
RUN apk add --no-cache libc6-compat python3 make g++
WORKDIR /app

# =============================================================================
# Stage 1: deps — Install all dependencies (with cache mount support)
# =============================================================================
FROM base AS deps

# Copy workspace manifests for dependency resolution
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/database/package.json ./packages/database/
COPY apps/api/package.json ./apps/api/
COPY apps/public/package.json ./apps/public/
COPY apps/admin/package.json ./apps/admin/

# Install all dependencies (including devDependencies needed for build)
RUN npm ci --prefer-offline

# =============================================================================
# Stage 2: builder — Build all packages and apps
# =============================================================================
FROM base AS builder

# Copy installed node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules 2>/dev/null || true
COPY --from=deps /app/packages/database/node_modules ./packages/database/node_modules 2>/dev/null || true
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules 2>/dev/null || true
COPY --from=deps /app/apps/public/node_modules ./apps/public/node_modules 2>/dev/null || true
COPY --from=deps /app/apps/admin/node_modules ./apps/admin/node_modules 2>/dev/null || true

# Copy all source files
COPY . .

# 1. Build @apartments/shared (ESM + CJS)
RUN npm run build --workspace=@apartments/shared

# 2. Build @apartments/database
RUN npm run build --workspace=@apartments/database

# 3. Build NestJS API
RUN npm run build --workspace=@apartments/api

# 4. Build Next.js public app (produces .next/standalone)
# Set NEXT_TELEMETRY_DISABLED to avoid telemetry during build
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build --workspace=@apartments/public

# 5. Build admin Vite SPA
RUN npm run build --workspace=@apartments/admin

# =============================================================================
# Stage 3: api — Production NestJS API
# =============================================================================
FROM node:18-alpine AS api

# Security: run as non-root user
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup

WORKDIR /app

# Install only runtime system deps (sharp needs libvips, bcrypt needs python/make)
# sharp is bundled with pre-built binaries in alpine; ffmpeg for video processing
RUN apk add --no-cache \
    dumb-init \
    ffmpeg \
    curl

# Copy root package manifest for workspace resolution
COPY --from=builder --chown=appuser:appgroup /app/package.json ./
COPY --from=builder --chown=appuser:appgroup /app/package-lock.json ./

# Copy workspace package manifests
COPY --from=builder --chown=appuser:appgroup /app/packages/shared/package.json ./packages/shared/
COPY --from=builder --chown=appuser:appgroup /app/packages/database/package.json ./packages/database/
COPY --from=builder --chown=appuser:appgroup /app/apps/api/package.json ./apps/api/

# Copy built artifacts
COPY --from=builder --chown=appuser:appgroup /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder --chown=appuser:appgroup /app/packages/database/dist ./packages/database/dist
COPY --from=builder --chown=appuser:appgroup /app/apps/api/dist ./apps/api/dist

# Copy production node_modules (prune dev deps)
COPY --from=deps --chown=appuser:appgroup /app/node_modules ./node_modules

# Remove devDependencies from node_modules for a slimmer image
RUN npm prune --omit=dev --workspaces --if-present 2>/dev/null || true

# Create log directory
RUN mkdir -p /app/logs && chown appuser:appgroup /app/logs

USER appuser

EXPOSE 9002

ENV NODE_ENV=production \
    PORT=9002 \
    API_HOST=0.0.0.0

# dumb-init handles PID 1 signal forwarding for graceful shutdown
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "apps/api/dist/main.js"]

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:9002/api/v1/health || exit 1

# =============================================================================
# Stage 4: public — Production Next.js (standalone output)
# =============================================================================
FROM node:18-alpine AS public

RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup

WORKDIR /app

RUN apk add --no-cache dumb-init curl

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=9005 \
    HOSTNAME=0.0.0.0

# Next.js standalone output includes its own server.js and bundled node_modules.
# We only need to copy: standalone/ + static assets + public folder.
COPY --from=builder --chown=appuser:appgroup /app/apps/public/.next/standalone ./
COPY --from=builder --chown=appuser:appgroup /app/apps/public/.next/static ./apps/public/.next/static
COPY --from=builder --chown=appuser:appgroup /app/apps/public/public ./apps/public/public

USER appuser

EXPOSE 9005

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "apps/public/server.js"]

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:9005/ || exit 1

# =============================================================================
# Stage 5: admin — Production React+Vite SPA served via nginx
# =============================================================================
FROM nginx:1.27-alpine AS admin

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy our custom nginx config for the admin SPA
COPY apps/admin/nginx.conf /etc/nginx/conf.d/admin.conf

# Copy built static assets from builder
COPY --from=builder /app/apps/admin/dist /usr/share/nginx/html

# Create cache directory for nginx and fix permissions
RUN mkdir -p /var/cache/nginx /var/log/nginx /tmp/nginx && \
    chown -R nginx:nginx /var/cache/nginx /var/log/nginx /tmp/nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html

EXPOSE 9001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://localhost:9001/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
