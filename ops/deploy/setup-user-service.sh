#!/usr/bin/env bash
# Run once, with sudo. Moves Capy Build off root: a user-level systemd unit that
# owns its own checkout, so every later deploy is a plain `git pull && build && restart`.
set -euo pipefail

USER_NAME="${SUDO_USER:-capy}"
HOME_DIR="$(getent passwd "$USER_NAME" | cut -d: -f6)"
LIVE="$HOME_DIR/capy-build-live"
REPO="${CAPY_BUILD_REPO:-https://github.com/ZanderMullins/capy-build.git}"
PORT="${CAPY_BUILD_PORT:-3010}"
ENV_DIR="$HOME_DIR/.local/state/capy-build"
ENV_FILE="$ENV_DIR/env"

echo "==> live checkout at $LIVE"
if [ ! -d "$LIVE/.git" ]; then
  sudo -u "$USER_NAME" git clone "$REPO" "$LIVE"
fi

echo "==> environment file at $ENV_FILE"
mkdir -p "$ENV_DIR"
if [ ! -f "$ENV_FILE" ]; then
  SECRET="$(openssl rand -hex 32)"
  cat > "$ENV_FILE" <<ENV
CAPY_API_BASE=https://api.capy.ai/api/v1
CAPY_BUILD_SECRET=$SECRET
CAPY_COOKIE_SECURE=1
NODE_ENV=production
PORT=$PORT
ENV
fi
chown -R "$USER_NAME":"$USER_NAME" "$ENV_DIR"
chmod 600 "$ENV_FILE"

echo "==> user unit for $USER_NAME"
UNIT_DIR="$HOME_DIR/.config/systemd/user"
mkdir -p "$UNIT_DIR"
cat > "$UNIT_DIR/capy-build.service" <<UNIT
[Unit]
Description=Capy Build web client
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=$LIVE/web
EnvironmentFile=$ENV_FILE
ExecStart=/usr/bin/env npx next start -p $PORT -H 127.0.0.1
Restart=always
RestartSec=3

[Install]
WantedBy=default.target
UNIT
chown -R "$USER_NAME":"$USER_NAME" "$UNIT_DIR"

echo "==> lingering so the unit starts at boot"
loginctl enable-linger "$USER_NAME"

echo "==> stopping the root service (it held port $PORT)"
systemctl disable --now capy-build.service 2>/dev/null || true

echo "==> starting the user unit"
sudo -u "$USER_NAME" XDG_RUNTIME_DIR="/run/user/$(id -u "$USER_NAME")" \
  systemctl --user daemon-reload
sudo -u "$USER_NAME" XDG_RUNTIME_DIR="/run/user/$(id -u "$USER_NAME")" \
  systemctl --user enable --now capy-build.service

sleep 3
curl -fsS "http://127.0.0.1:$PORT/login" >/dev/null && echo "==> live on 127.0.0.1:$PORT"

cat <<DONE

Done. From now on, deploys need no root:

  $LIVE/ops/deploy/deploy.sh

DONE
