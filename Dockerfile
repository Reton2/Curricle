# Stage 1: Build Angular SPA
FROM node:24-alpine AS web-builder
WORKDIR /web
ENV CI=true
COPY web/package*.json ./
RUN --mount=type=secret,id=npm_token \
  printf "@reton2:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=%s\n" "$(cat /run/secrets/npm_token)" > .npmrc \
  && npm ci --no-audit --no-fund \
  && rm -f .npmrc
COPY web/ ./
RUN npm run build

# Stage 2: Build static Go binary (pure Go, no CGO)
FROM golang:1.27.5-alpine AS go-builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY cmd/ ./cmd/
COPY pkg/ ./pkg/
COPY rest/ ./rest/
COPY examples/ ./examples/
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/curricle ./cmd/curricle

# Stage 3: Minimal runtime image
FROM alpine:3.21 AS runner
RUN apk add --no-cache ca-certificates tzdata su-exec \
  && addgroup -S -g 1000 curricle && adduser -S -u 1000 -G curricle curricle \
  && mkdir -p /app/web /data/db /data/curriculum /data/remote-curriculum \
  && chown -R curricle:curricle /app /data

WORKDIR /app
ENV PUID=1000
ENV PGID=1000
ENV TZ=UTC
ENV APP_BIND=0.0.0.0
ENV APP_PORT=4321
ENV STATIC_DIR=/app/web
ENV CURRICULUM_DIR=/data/curriculum
ENV CURRICULUM_REMOTE_DIR=/data/remote-curriculum
ENV DATABASE_URL=file:/data/db/curricle.db
ENV LOG_FORMAT=json

COPY --from=go-builder /out/curricle /app/curricle
COPY --from=web-builder /web/dist/curricle-web/browser /app/web
COPY examples/ /app/examples/
COPY --chmod=755 docker-entrypoint.sh /app/docker-entrypoint.sh

EXPOSE 4321
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4321/api/v1/health || exit 1

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["serve"]
