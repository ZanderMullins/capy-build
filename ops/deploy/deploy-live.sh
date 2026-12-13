#!/usr/bin/env bash
# One command for the whole cycle: pull, install, build, restart, then prove the
# public domain serves the new build. Single exit code.
#
#   ops/deploy/deploy-live.sh
#
# Environment:
#   CAPY_BUILD_LIVE          checkout (default ~/capy-build-live)
#   CAPY_BUILD_PORT          local port (default 3000)
#   CAPY_BUILD_PUBLIC_URL    public base (default https://build.failure.fail)
#   CAPY_BUILD_VERIFY_TIMEOUT seconds to wait for the public URL (default 90)
#   CAPY_BUILD_SKIP_PUBLIC=1 skip the external check (local deploy only)
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIVE="${CAPY_BUILD_LIVE:-$(cd "$HERE/../.." && pwd)}"
PORT="${CAPY_BUILD_PORT:-3000}"
PUBLIC_URL="${CAPY_BUILD_PUBLIC_URL:-https://build.failure.fail}"
VERIFY_TIMEOUT="${CAPY_BUILD_VERIFY_TIMEOUT:-90}"

started_at="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "==> deploy start $started_at"

CAPY_BUILD_LIVE="$LIVE" CAPY_BUILD_PORT="$PORT" "$HERE/deploy-user.sh"
SHA="$(git -C "$LIVE" rev-parse --short HEAD)"
DEPLOYED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

local_check() {
  curl -fsS "http://127.0.0.1:$PORT/login" 2>/dev/null | grep -qi "capy build"
}

if ! local_check; then
  echo "!! local :$PORT is not serving the app after deploy" >&2
  exit 1
fi
echo "==> local http://127.0.0.1:$PORT/login ok"

if [ "${CAPY_BUILD_SKIP_PUBLIC:-0}" = "1" ]; then
  echo "==> public check skipped"
  exit 0
fi

echo "==> verifying $PUBLIC_URL/login"
status=""
for _ in $(seq 1 "$VERIFY_TIMEOUT"); do
  status="$(curl -s -o /tmp/capy-build-live-check.$$ -w '%{http_code}' "$PUBLIC_URL/login" 2>/dev/null || true)"
  if [ "$status" = "200" ] && grep -qi "capy build" /tmp/capy-build-live-check.$$ 2>/dev/null; then
    rm -f /tmp/capy-build-live-check.$$
    echo "==> LIVE: $PUBLIC_URL serving $SHA"
    echo "==> deployed $SHA at $DEPLOYED_AT (started $started_at)"
    exit 0
  fi
  sleep 1
done

rm -f /tmp/capy-build-live-check.$$
echo "!! $PUBLIC_URL/login answered '${status:-no response}' and did not look like Capy Build" >&2
echo "!! the local server is healthy at http://127.0.0.1:$PORT — check the Cloudflare tunnel" >&2
exit 1
