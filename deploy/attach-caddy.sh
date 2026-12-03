#!/usr/bin/env bash
# Attaches museo360.tech to the VPS web server.
#
# A single Caddy server listens on ports 80 and 443 on this VPS, and it belongs to
# another application. Its configuration is replaced on every deploy of that
# application, which drops the museum block and takes the site down. This script puts
# it back. It is a no-op when the block is already there, and changes nothing when the
# new configuration is invalid.
#
#   ./deploy/attach-caddy.sh
set -euo pipefail
SERVER="${MUSEO_SERVER:-fiantso@2.25.21.153}"
cd "$(dirname "$0")"

scp -q museo360.caddy "$SERVER:/tmp/museo360.caddy"
ssh "$SERVER" 'bash -s' <<'REMOTE'
set -euo pipefail
dir=/opt/finoana/shared/caddy
block=/tmp/museo360.caddy
trap 'rm -f "$block"' EXIT

caddy="$(sudo docker ps -q \
    --filter label=com.docker.compose.project=finoana \
    --filter label=com.docker.compose.service=caddy)"
[ -n "$caddy" ] || { echo "Le serveur Caddy ne tourne pas : rien n'a été modifié." >&2; exit 1; }

if sudo grep -q '^museo360\.tech {' "$dir/Caddyfile"; then
    echo "museo360.tech est déjà branché : rien à faire."
    exit 0
fi

# New configuration written next to the current one and validated before install.
sudo sh -c "cat '$dir/Caddyfile' '$block' > '$dir/.Caddyfile.candidate'"
sudo chown --reference="$dir/Caddyfile" "$dir/.Caddyfile.candidate"
sudo chmod 644 "$dir/.Caddyfile.candidate"
if ! sudo docker exec "$caddy" caddy validate --config /etc/caddy/.Caddyfile.candidate --adapter caddyfile >/dev/null 2>&1; then
    sudo rm -f "$dir/.Caddyfile.candidate"
    echo "Configuration invalide : rien n'a été modifié." >&2
    exit 1
fi
sudo mv "$dir/.Caddyfile.candidate" "$dir/Caddyfile"
# Hot reload: the other sites stay up.
sudo docker exec "$caddy" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1
echo "museo360.tech est rebranché."
REMOTE
