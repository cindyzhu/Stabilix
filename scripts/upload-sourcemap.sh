#!/bin/bash
# Upload source maps to the monitoring server
# Usage: ./scripts/upload-sourcemap.sh <app-id> <version> <dist-dir> [server-url]
#
# Example:
#   ./scripts/upload-sourcemap.sh my-app 1.0.0 ./dist http://localhost:3001

set -e

APP_ID="${1:?Usage: upload-sourcemap.sh <app-id> <version> <dist-dir> [server-url]}"
VERSION="${2:?Missing version}"
DIST_DIR="${3:?Missing dist directory}"
SERVER_URL="${4:-http://localhost:3001}"

echo "Uploading source maps for ${APP_ID}@${VERSION}"
echo "From: ${DIST_DIR}"
echo "To: ${SERVER_URL}/api/sourcemap"

find "${DIST_DIR}" -name "*.js.map" | while read -r mapfile; do
  filename=$(basename "${mapfile}" .map)
  echo "  Uploading: ${filename}"

  curl -s -X POST "${SERVER_URL}/api/sourcemap" \
    -F "appId=${APP_ID}" \
    -F "version=${VERSION}" \
    -F "filename=${filename}" \
    -F "file=@${mapfile}" \
    | python3 -c "import sys,json; print(json.load(sys.stdin).get('message', 'OK'))" 2>/dev/null || echo "  Done"
done

echo "Upload complete!"
