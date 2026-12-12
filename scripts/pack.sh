#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

VERSION="$(node -p "require('./manifest.json').version")"
OUT_DIR="$ROOT_DIR/dist"
OUT_ZIP="$OUT_DIR/arcsidepanel-v${VERSION}.zip"

mkdir -p "$OUT_DIR"
rm -f "$OUT_ZIP"

zip -r "$OUT_ZIP" \
  manifest.json \
  background.js \
  sidepanel.html \
  sidepanel.css \
  sidepanel.js \
  lucide-icons.js \
  phosphor-icons.js \
  icons/icon16.png \
  icons/icon32.png \
  icons/icon48.png \
  icons/icon128.png \
  -x "*.DS_Store"

echo "Built Chrome Web Store package: $OUT_ZIP"
unzip -l "$OUT_ZIP"
