#!/usr/bin/env bash
# Copia el juego a app/www en modo tienda (STORE = true): nombres inventados, sin cartas reales, sin cuenta de Google.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf www && mkdir -p www
for f in index.html manifest.webmanifest; do cp ../$f www/; done
for d in js css lib assets audio icons; do [ -d ../$d ] && cp -r ../$d www/; done
sed -i 's/export const STORE = false;/export const STORE = true;/' www/js/store-build.js
grep -q 'export const STORE = true;' www/js/store-build.js || { echo "No se pudo activar STORE"; exit 1; }
echo "www listo: $(du -sh www | cut -f1)"
