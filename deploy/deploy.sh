#!/usr/bin/env bash
# Updates the site on the VPS: build, then upload the files.
#   ./deploy/deploy.sh            (from the project root)
set -euo pipefail
SERVER="${MUSEO_SERVER:-fiantso@2.25.21.153}"
cd "$(dirname "$0")/.."
npm run build
rsync -az --delete dist/ "$SERVER:/opt/museo360/site/"
echo "Site envoyé. https://museo360.tech"
