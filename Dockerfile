FROM node:22-alpine AS builder
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1
RUN apk add --no-cache zip unzip
COPY package*.json ./
RUN npm ci --maxsockets=4 --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000
COPY . .
RUN npm run test && npm run build && npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321
ENV CURRICULUM_DIR=/data/curriculum
ENV CURRICULUM_REMOTE_DIR=/data/remote-curriculum
ENV DATABASE_URL=file:/data/db/curricle.db

COPY package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/examples ./examples

RUN apk add --no-cache unzip && mkdir -p /data/db /data/curriculum /data/remote-curriculum && chown node:node /data/db /data/curriculum /data/remote-curriculum
USER node
EXPOSE 4321
CMD ["sh", "-c", "node ./scripts/fetch-curriculum.mjs && node ./scripts/migrate.mjs && node ./dist/server/entry.mjs"]