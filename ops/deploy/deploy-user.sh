#!/usr/bin/env bash
# Deploy Capy Build with a user-owned checkout. No sudo, no root paths.
set -euo pipefail

LIVE="${CAPY_BUILD_LIVE:-$HOME/capy-build-live}"
PORT="${CAPY_BUILD_PORT:-3000}"
LOG_DIR="${CAPY_BUILD_LOG_DIR:-$HOME/.local/state/capy-build}"
ENV_FILE="${CAPY_BUILD_ENV:-$HOME/.local/state/capy-build/env}"

mkdir -p "$LOG_DIR"
[ -f "$ENV_FILE" ] && set -a && . "$ENV_FILE" && set +a

cd "$LIVE"
echo "==> fetching main"
git fetch --quiet origin main
git reset --quiet --hard origin/main

echo "==> installing"
if [ -f web/package-lock.json ]; then
  (cd web && npm ci --no-audit --no-fund)
else
  (cd web && npm install --no-audit --no-fund)
fi

echo "==> building"
(cd web && NODE_ENV=production npx next build)

echo "==> restarting"
if [ -f "$LOG_DIR/next.pid" ]; then
  kill "$(cat "$LOG_DIR/next.pid")" 2>/dev/null || true
fi
sleep 1
if ! pgrep -f "next start -p $PORT" >/dev/null; then
  setsid nohup "$LIVE/ops/deploy/supervise.sh" >>"$LOG_DIR/supervisor.log" 2>&1 &
fi

for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:$PORT/login" >/dev/null 2>&1; then
    echo "==> deployed $(git rev-parse --short HEAD) on :$PORT"
    exit 0
  fi
  sleep 1
done

echo "!! deploy finished but :$PORT is not answering — see $LOG_DIR/next.log" >&2
exit 1
