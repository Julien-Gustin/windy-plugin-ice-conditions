#!/usr/bin/env bash
# Publish a new version of the plugin to Windy from this machine (same steps as the publish-plugin GitHub action).
#   npm run publish:windy               bump the patch version (1.0.1 → 1.0.2), check, test, build, upload, commit
#   DRY_RUN=1 npm run publish:windy     everything except the upload; the version is restored afterwards
# The API key is read from .secret-api-key.sh (git-ignored): export WINDY_API_KEY=...
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .secret-api-key.sh ] && source .secret-api-key.sh
if [ -z "${WINDY_API_KEY:-}" ] && [ -z "${DRY_RUN:-}" ]; then
    echo "WINDY_API_KEY missing: create .secret-api-key.sh with 'export WINDY_API_KEY=...'" >&2
    exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
    echo "⚠ Uncommitted changes will be published too:" >&2
    git status --short >&2
fi

# ── Version bump (package.json + pluginConfig.ts), undone if anything fails ──
old=$(node -p "require('./package.json').version")
new=$(node -p "const [a, b, c] = '$old'.split('.').map(Number); [a, b, c + 1].join('.')")
set_version() {
    node -e "const f='package.json',p=require('./'+f);p.version='$2';require('fs').writeFileSync(f,JSON.stringify(p,null,4)+'\n')"
    sed -i "s/version: '$1'/version: '$2'/" src/pluginConfig.ts
}
trap 'echo "✗ Failed: version restored to $old" >&2; set_version "$new" "$old"' ERR
set_version "$old" "$new"
grep -q "version: '$new'" src/pluginConfig.ts || { echo "pluginConfig.ts version is not $old" >&2; false; }
echo "Version $old → $new"

npm run check
npm test
npm run build

if [ -n "${DRY_RUN:-}" ]; then
    trap - ERR
    set_version "$new" "$old"
    echo "✓ Dry run OK ($new not published, version restored to $old)"
    exit 0
fi

# ── Upload ──
tmp=$(mktemp -d)
cp -r dist "$tmp/dist"
sha=$(git rev-parse HEAD 2>/dev/null || echo local)
printf '{"repositoryName": "Julien-Gustin/windy-plugin-ice-conditions", "commitSha": "%s", "repositoryOwner": "Julien-Gustin"}' "$sha" > "$tmp/info.json"
jq -s '.[0] * .[1]' dist/plugin.json "$tmp/info.json" > "$tmp/dist/plugin.json"
tar cf "$tmp/plugin.tar" -C "$tmp/dist" .

echo "Publishing $new..."
response=$(curl -s --fail-with-body -XPOST 'https://node.windy.com/plugins/v1.0/upload' \
    -H "x-windy-api-key: ${WINDY_API_KEY}" -F "plugin_archive=@$tmp/plugin.tar") || {
    echo "$response" >&2
    false
}
rm -rf "$tmp"
trap - ERR

url=$(echo "$response" | jq -r '.installUrl // empty')

# README "latest version" blocks + CHANGELOG.md, committed with the version, and a git tag
node scripts/release-notes.mjs "$new" "${url:-https://windy-plugins.com/17214180/windy-plugin-ice-conditions/$new/plugin.min.js}" || true
git commit -q -m "chore: release $new" -- package.json src/pluginConfig.ts README.md README.fr.md CHANGELOG.md || true
git tag -f "v$new" >/dev/null 2>&1 || true
echo
echo "✓ Published $new"
echo "  Install URL: ${url:-$response}"
