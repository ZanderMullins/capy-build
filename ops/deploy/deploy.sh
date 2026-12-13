#!/usr/bin/env bash
# Deploy Capy Build as the owning user. No sudo, no root-owned paths.
set -euo pipefail

LIVE="${CAPY_BUILD_LIVE:-$HOME/capy-build-live}"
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
(cd web && npx next build)

echo "==> restarting"
systemctl --user restart capy-build.service
sleep 2
PORT="${CAPY_BUILD_PORT:-3010}"
curl -fsS "http://127.0.0.1:$PORT/login" >/dev/null && echo "==> deployed $(git rev-parse --short HEAD)"
