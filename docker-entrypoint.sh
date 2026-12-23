#!/bin/sh
set -eu

if [ "$(id -u)" -ne 0 ]; then
  exec /app/curricle "$@"
fi

PUID="${PUID:-1000}"
PGID="${PGID:-1000}"

case "$PUID" in
  ''|*[!0-9]*) echo "error: PUID must be a non-negative integer, got '$PUID'" >&2; exit 1 ;;
esac
case "$PGID" in
  ''|*[!0-9]*) echo "error: PGID must be a non-negative integer, got '$PGID'" >&2; exit 1 ;;
esac

# Ensure writable data directories exist and match PUID:PGID.
# Never touch /data/curriculum (mounted read-only).
for dir in /data/db "${CURRICULUM_REMOTE_DIR:-/data/remote-curriculum}"; do
  mkdir -p "$dir"
  find "$dir" \( ! -user "$PUID" -o ! -group "$PGID" \) -exec chown "${PUID}:${PGID}" {} +
done

exec su-exec "${PUID}:${PGID}" /app/curricle "$@"
