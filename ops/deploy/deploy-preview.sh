#!/usr/bin/env bash
# One command for the design preview: pull, install, build, restart, prove it.
# The tunnel in front of this machine points at 127.0.0.1:3101, so the port is
# part of the contract — change it here and the ingress must change with it.
set -euo pipefail

ROOT="${CAPY_PREVIEW_ROOT:-$HOME/.capy/worktrees/jam_01M9Q7W9KVWMDXY0AADX19XPTB}"
PORT="${CAPY_PREVIEW_PORT:-3101}"
PUBLIC_URL="${CAPY_PREVIEW_URL:-https://next.failure.fail/login}"
LOG_DIR="${CAPY_PREVIEW_LOG_DIR:-$HOME/.local/state/capy-build-preview}"

cd "$ROOT"

echo "→ fetching"
git fetch --quiet origin
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "  uncommitted changes on $BRANCH, building the working tree"
else
  git merge --ff-only --quiet "origin/$BRANCH" || echo "  local branch is ahead of origin/$BRANCH, building it as is"
fi
echo "  at $(git rev-parse --short HEAD) on $BRANCH"

cd "$ROOT/web"

echo "→ installing"
unset NODE_ENV
npm ci --include=dev --silent

echo "→ building"
npm run build >/tmp/preview-build.log 2>&1 || { tail -30 /tmp/preview-build.log; exit 1; }

echo "→ restarting preview"
if [ -f "$LOG_DIR/next.pid" ]; then kill "$(cat "$LOG_DIR/next.pid")" 2>/dev/null || true; fi
if [ -f "$LOG_DIR/demo.pid" ]; then kill "$(cat "$LOG_DIR/demo.pid")" 2>/dev/null || true; fi
pkill -f "next start -p $PORT" 2>/dev/null || true
pkill -f "scripts/mock-api.mjs" 2>/dev/null || true
sleep 1
setsid "$ROOT/ops/deploy/preview.sh" >/dev/null 2>&1 &

echo "→ waiting for the port"
for i in $(seq 1 45); do
  code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/login" || true)"
  [ "$code" = "200" ] && break
  sleep 1
done
echo "  local /login → ${code:-none}"

echo "→ checking the public URL"
pub="$(curl -s -o /dev/null -w '%{http_code}' "$PUBLIC_URL" || true)"
echo "  $PUBLIC_URL → ${pub:-none}"
[ "$pub" = "200" ] || { echo "public preview is not answering"; exit 1; }

echo "✓ preview serves $(git rev-parse --short HEAD) on :$PORT"
