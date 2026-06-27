# syntax=docker/dockerfile:1

###############################################################################
# Stage 1 — build the Vite production bundle
###############################################################################
FROM node:22-alpine AS build

WORKDIR /app

# Install dependencies first so this layer is cached unless the lockfile changes.
COPY package*.json ./
RUN npm ci

# Copy the rest of the source and build.
COPY . .
RUN npm run build

###############################################################################
# Stage 2 — serve the static bundle with nginx
###############################################################################
FROM nginx:1.27-alpine AS production

# SPA-aware nginx config (history-API fallback + asset caching).
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Static assets produced by `vite build`.
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

# Basic container healthcheck.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost/ >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
