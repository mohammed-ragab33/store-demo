#!/usr/bin/env bash
# Usage: scripts/new-prototype.sh <slug> "<App name>"
# Copies apps/_template to apps/<slug>-<random> and prints the folder + public URL.
set -euo pipefail
cd "$(dirname "$0")/.."
slug="$(echo "${1:?slug required, latin letters e.g. alwaha-market}" | tr 'A-Z' 'a-z' | tr -cs 'a-z0-9' '-' | sed 's/^-//;s/-$//')"
name="${2:?app name required}"
suffix="$(LC_ALL=C tr -dc 'a-z0-9' </dev/urandom | head -c 4 || true)"
dir="apps/${slug}-${suffix}"
cp -r apps/_template "$dir"
# Escape for sed replacement
esc="$(printf '%s' "$name" | sed 's/[&/\]/\\&/g')"
sed -i "s/{{APP_NAME}}/${esc}/g" "$dir/index.html"
owner_repo="$(git remote get-url origin | sed -E 's#.*github.com[/:]##; s#\.git$##')"
owner="${owner_repo%%/*}"; repo="${owner_repo##*/}"
echo "DIR=$dir"
echo "URL=https://${owner}.github.io/${repo}/${dir}/"
