FROM node:24-bookworm-slim AS app
ENV ASTRO_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY astro.config.mjs ./
COPY src ./src
COPY public ./public
COPY content ./content
COPY data ./data
COPY scripts ./scripts
RUN npm run build && npm run verify \
    && mkdir -p /var/sundas /app/.astro /app/node_modules/.astro /app/node_modules/.vite \
    && chown node:node /app \
    && chown -R node:node /var/sundas /app/.astro /app/node_modules/.astro /app/node_modules/.vite
USER node
ENV BIND=0.0.0.0 PORT=8080 DIST_DIR=/app/dist
CMD ["node", "scripts/serve.mjs"]
