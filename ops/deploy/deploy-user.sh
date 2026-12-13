#!/usr/bin/env bash
# Deploy Capy Build with a user-owned checkout. No sudo, no root paths.
#
# Idempotent: run it from any state (running, stopped, stuck) and it converges
# on "the checkout at origin/main is built and served on :$PORT".
set -euo pipefail

LIVE="${CAPY_BUILD_LIVE:-$HOME/capy-build-live}"
PORT="${CAPY_BUILD_PORT:-3000}"
LOG_DIR="${CAPY_BUILD_LOG_DIR:-$HOME/.local/state/capy-build}"
ENV_FILE="${CAPY_BUILD_ENV:-$HOME/.local/state/capy-build/env}"
PID_FILE="$LOG_DIR/next.pid"
STOP_GRACE_SECONDS="${CAPY_BUILD_STOP_GRACE:-8}"
HEALTH_TIMEOUT_SECONDS="${CAPY_BUILD_HEALTH_TIMEOUT:-60}"

mkdir -p "$LOG_DIR"
if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$ENV_FILE"
  set +a
fi

cd "$LIVE"

echo "==> fetching main"
git fetch --quiet origin main
git reset --quiet --hard origin/main
BUILD_SHA="$(git rev-parse --short HEAD)"
echo "==> checkout $BUILD_SHA"

# The env file carries NODE_ENV=production for the running server. npm honours
# that and skips devDependencies, which removes TypeScript and the tsconfig
# path aliases Next needs at build time, so the install and build run without it.
unset NODE_ENV

echo "==> installing (including dev dependencies)"
if [ -f web/package-lock.json ]; then
  (cd web && npm ci --include=dev --no-audit --no-fund)
else
  (cd web && npm install --include=dev --no-audit --no-fund)
fi

echo "==> building"
(cd web && NODE_ENV=production npx next build)

stop_next() {
  local pid=""
  local handled=0
  if [ -f "$PID_FILE" ]; then
    pid="$(cat "$PID_FILE" 2>/dev/null || true)"
  fi
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    handled=1
    echo "==> stopping next ($pid)"
    kill "$pid" 2>/dev/null || true
    local waited=0
    while kill -0 "$pid" 2>/dev/null && [ "$waited" -lt $((STOP_GRACE_SECONDS * 2)) ]; do
      sleep 0.5
      waited=$((waited + 1))
    done
    if kill -0 "$pid" 2>/dev/null; then
      echo "==> next ignored SIGTERM after ${STOP_GRACE_SECONDS}s; killing it"
      kill -9 "$pid" 2>/dev/null || true
      sleep 1
    fi
  fi
  # A server can outlive its pid file (manual start, stale pid, reparented child).
  # Only sweep the port when we had no usable pid; after a normal stop the
  # supervisor may already be restarting its child and we must not kill it.
  if [ "$handled" -eq 0 ] && ss -ltn 2>/dev/null | grep -q ":$PORT "; then
    echo "==> clearing a stray listener on :$PORT"
    pkill -f "next start -p $PORT" 2>/dev/null || true
    sleep 1
    if ss -ltn 2>/dev/null | grep -q ":$PORT "; then
      pkill -9 -f "next start -p $PORT" 2>/dev/null || true
      sleep 1
    fi
  fi
  rm -f "$PID_FILE"
}

supervisor_running() {
  pgrep -f "ops/deploy/supervise.sh" >/dev/null 2>&1
}

stop_supervisor() {
  supervisor_running || return 0
  echo "==> stopping the supervisor"
  pkill -TERM -f "ops/deploy/supervise.sh" 2>/dev/null || true
  local waited=0
  while supervisor_running && [ "$waited" -lt 10 ]; do
    sleep 0.5
    waited=$((waited + 1))
  done
  if supervisor_running; then
    pkill -KILL -f "ops/deploy/supervise.sh" 2>/dev/null || true
    sleep 1
  fi
}

# Replace any running supervisor rather than leaving it to its own 3s back-off,
# so the new server binds as soon as Node has booted. Retried, because the lock
# can still be held for a moment by a server that is just exiting.
restart_supervisor() {
  stop_supervisor
  local attempt
  for attempt in 1 2 3; do
    echo "==> starting the supervisor"
    setsid nohup "$LIVE/ops/deploy/supervise.sh" >>"$LOG_DIR/supervisor.log" 2>&1 &
    sleep 2
    if supervisor_running; then
      return 0
    fi
    echo "==> supervisor exited immediately (lock still held?), retrying $attempt/3"
    stop_supervisor
  done
  echo "!! could not keep a supervisor running" >&2
  return 1
}

echo "==> restarting"
stop_next
restart_supervisor

health_ok() {
  curl -fsS "http://127.0.0.1:$PORT/login" 2>/dev/null | grep -qi "capy build"
}

for _ in $(seq 1 "$HEALTH_TIMEOUT_SECONDS"); do
  if health_ok; then
    echo "==> deployed $BUILD_SHA on :$PORT"
    exit 0
  fi
  sleep 1
done

echo "!! deploy finished but :$PORT is not answering — see $LOG_DIR/next.log" >&2
tail -n 20 "$LOG_DIR/next.log" >&2 || true
exit 1
