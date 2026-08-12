# --- build stage -------------------------------------------------------------
FROM node:22-alpine AS build

WORKDIR /app

ENV NPM_CONFIG_FETCH_RETRIES=5 \
    NPM_CONFIG_FETCH_RETRY_MINTIMEOUT=20000 \
    NPM_CONFIG_FETCH_RETRY_MAXTIMEOUT=120000 \
    NPM_CONFIG_FETCH_TIMEOUT=300000 \
    NPM_CONFIG_MAXSOCKETS=10

COPY package.json package-lock.json .npmrc ./
# Retry once: WSL/Docker occasionally hits ETXTBSY on esbuild postinstall.
RUN npm ci || (sleep 2 && npm ci)

COPY tsconfig.json drizzle.config.ts ./
COPY src ./src
COPY database ./database
RUN npm run build \
    && npm prune --omit=dev \
    && npm cache clean --force

# --- runtime stage -----------------------------------------------------------
FROM node:22-alpine AS runtime

ENV NODE_ENV=production

WORKDIR /app

RUN apk add --no-cache dumb-init

COPY package.json package-lock.json .npmrc ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY database ./database
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh && chown -R node:node /app

USER node

EXPOSE 3000

ENTRYPOINT ["dumb-init", "--", "./docker-entrypoint.sh"]
CMD ["node", "dist/index.js"]
