#!/usr/bin/env bash
# Copia solo la web del juego a dist/ (sin pruebas, herramientas ni la app Android) para Cloudflare.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist && mkdir dist
cp -r index.html privacidad.html manifest.webmanifest sw.js LICENCIAS.md assets audio css icons js lib dist/
echo "dist: $(find dist -type f | wc -l) archivos, $(du -sh dist | cut -f1)"
