#!/usr/bin/env bash
# Publish the plugin to Windy from this machine (same steps as the publish-plugin GitHub action).
# The API key is read from .secret-api-key.sh (git-ignored): export WINDY_API_KEY=...
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .secret-api-key.sh ] && source .secret-api-key.sh
if [ -z "${WINDY_API_KEY:-}" ]; then
    echo "WINDY_API_KEY missing: create .secret-api-key.sh with 'export WINDY_API_KEY=...'" >&2
    exit 1
fi

npm run check
npm test
npm run build

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -r dist "$tmp/dist"
sha=$(git rev-parse HEAD 2>/dev/null || echo local)
printf '{"repositoryName": "Julien-Gustin/windy-plugin-ice-conditions", "commitSha": "%s", "repositoryOwner": "Julien-Gustin"}' "$sha" > "$tmp/info.json"
jq -s '.[0] * .[1]' dist/plugin.json "$tmp/info.json" > "$tmp/dist/plugin.json"
tar cf "$tmp/plugin.tar" -C "$tmp/dist" .

echo "Publishing plugin..."
curl -s --fail-with-body -XPOST 'https://node.windy.com/plugins/v1.0/upload' \
    -H "x-windy-api-key: ${WINDY_API_KEY}" -F "plugin_archive=@$tmp/plugin.tar"
echo
