#!/usr/bin/env bash
# Keeps the live client running without root. Started by @reboot cron and by deploy-user.sh.
set -uo pipefail

LIVE="${CAPY_BUILD_LIVE:-$HOME/capy-build-live}"
PORT="${CAPY_BUILD_PORT:-3000}"
LOG_DIR="${CAPY_BUILD_LOG_DIR:-$HOME/.local/state/capy-build}"
PID_FILE="$LOG_DIR/next.pid"
LOCK="$LOG_DIR/supervise.lock"
ENV_FILE="${CAPY_BUILD_ENV:-$HOME/.local/state/capy-build/env}"

mkdir -p "$LOG_DIR"

exec 9>"$LOCK"
if ! flock -n 9; then
  echo "supervisor already running"
  exit 0
fi

[ -f "$ENV_FILE" ] && set -a && . "$ENV_FILE" && set +a
export NODE_ENV=production
export PORT

cd "$LIVE/web" || { echo "no checkout at $LIVE/web"; exit 1; }

while true; do
  # 9>&- keeps the child from inheriting the supervisor lock; otherwise the
  # lock outlives the supervisor and a redeploy cannot take over cleanly.
  node_modules/.bin/next start -p "$PORT" -H 0.0.0.0 9>&- >>"$LOG_DIR/next.log" 2>&1 &
  echo $! >"$PID_FILE"
  echo "$(date -Is) started next pid $(cat "$PID_FILE") on :$PORT" >>"$LOG_DIR/supervisor.log"
  wait $!
  echo "$(date -Is) next exited, restarting in 3s" >>"$LOG_DIR/supervisor.log"
  sleep 3
done
