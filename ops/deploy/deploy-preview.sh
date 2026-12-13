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
# Kill by what holds the port, not by command line: next renames its process
# title, so a pattern match leaves the old server holding the socket and the
# fresh supervisor dies on EADDRINUSE while stale output keeps being served.
pkill -f "ops/deploy/preview.sh" 2>/dev/null || true
for port in "$PORT" "${CAPY_PREVIEW_DEMO_PORT:-8787}"; do
  for holder in $(ss -ltnp 2>/dev/null | grep ":$port " | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); do
    kill "$holder" 2>/dev/null || true
  done
done
pkill -f "scripts/mock-api.mjs" 2>/dev/null || true
sleep 2
(setsid "$ROOT/ops/deploy/preview.sh" </dev/null >/dev/null 2>&1 &)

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
