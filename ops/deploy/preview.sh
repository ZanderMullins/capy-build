#!/usr/bin/env bash
# Keeps the design preview (:3101) and its demo API (:8787) running without root.
# Same shape as supervise.sh for the live client, with its own state directory so
# the two never touch each other's lock or pid files.
set -uo pipefail

ROOT="${CAPY_PREVIEW_ROOT:-$HOME/.capy/worktrees/jam_01M9Q7W9KVWMDXY0AADX19XPTB}"
PORT="${CAPY_PREVIEW_PORT:-3101}"
DEMO_PORT="${CAPY_PREVIEW_DEMO_PORT:-8787}"
LOG_DIR="${CAPY_PREVIEW_LOG_DIR:-$HOME/.local/state/capy-build-preview}"
PID_FILE="$LOG_DIR/next.pid"
DEMO_PID_FILE="$LOG_DIR/demo.pid"
LOCK="$LOG_DIR/supervise.lock"
ENV_FILE="$LOG_DIR/env"

mkdir -p "$LOG_DIR"

exec 9>"$LOCK"
if ! flock -n 9; then
  echo "preview supervisor already running"
  exit 0
fi

[ -f "$ENV_FILE" ] && set -a && . "$ENV_FILE" && set +a
export NODE_ENV=production
export PORT
export CAPY_COOKIE_SECURE=true

cd "$ROOT" || { echo "no checkout at $ROOT"; exit 1; }

# The demo API is the workspace the preview log-in leads to. It is a local
# stand-in that replays a short agent run; nothing leaves the machine.
if [ -f scripts/mock-api.mjs ]; then
  MOCK_PORT="$DEMO_PORT" node scripts/mock-api.mjs 9>&- >>"$LOG_DIR/demo.log" 2>&1 &
  echo $! >"$DEMO_PID_FILE"
  echo "$(date -Is) started demo api pid $(cat "$DEMO_PID_FILE") on :$DEMO_PORT" >>"$LOG_DIR/supervisor.log"
fi

cd "$ROOT/web" || { echo "no client at $ROOT/web"; exit 1; }

while true; do
  # 9>&- keeps the child from inheriting the supervisor lock.
  node_modules/.bin/next start -p "$PORT" -H 0.0.0.0 9>&- >>"$LOG_DIR/next.log" 2>&1 &
  echo $! >"$PID_FILE"
  echo "$(date -Is) started next pid $(cat "$PID_FILE") on :$PORT" >>"$LOG_DIR/supervisor.log"
  wait $!
  echo "$(date -Is) next exited, restarting in 3s" >>"$LOG_DIR/supervisor.log"
  sleep 3
done
