#!/usr/bin/env bash
# Copia el juego a app/www en modo tienda (STORE = true): nombres inventados, sin cartas reales, sin cuenta de Google.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf www && mkdir -p www
for f in index.html manifest.webmanifest; do cp ../$f www/; done
for d in js css lib assets audio icons; do [ -d ../$d ] && cp -r ../$d www/; done
sed -i 's/export const STORE = false;/export const STORE = true;/' www/js/store-build.js
grep -q 'export const STORE = true;' www/js/store-build.js || { echo "No se pudo activar STORE"; exit 1; }
# Sin datos reales dentro de la app: nombres de jugadores, países por jugador, entrenadores y Equipo de la Semana
cat > www/js/real.js <<'JS'
// Versión de tienda: sin nombres reales (los inventados están en store-names.js).
export const REAL_ON = false;
export const REAL = [];
export const realSquad = () => null;
JS
echo 'export const REAL_NAT = [];' > www/js/real-nat.js
echo 'export const REAL_COACHES = [];' > www/js/real-coaches.js
node -e "const f='www/js/totw-data.js',fs=require('fs');let s=fs.readFileSync(f,'utf8');s=s.replace(/export const TOTW_LIST = Object\.freeze\(\[[\s\S]*?\n\]\);/,'export const TOTW_LIST = Object.freeze([]);');if(!/TOTW_LIST = Object\.freeze\(\[\]\)/.test(s)){console.error('No se pudo vaciar TOTW_LIST');process.exit(1)}fs.writeFileSync(f,s)"
# Sin súper cartas de jugadores reales (Messi, Antony) ni los códigos que las daban
node -e "const fs=require('fs');let f='www/js/special-cards.js',s=fs.readFileSync(f,'utf8');s=s.replace(/^const barca=.*\n/m,'').replace(/^const ajax=.*\n/m,'').replace(/export const SPECIAL_CARDS=Object\.freeze\(\{[\s\S]*?\n\}\);/,'export const SPECIAL_CARDS=Object.freeze({});');fs.writeFileSync(f,s);f='www/js/promo-codes.js';s=fs.readFileSync(f,'utf8');s=s.replace(/export const PROMOS=Object\.freeze\(STORE\?\[\]:\[[\s\S]*?\n\]\);/,'export const PROMOS=Object.freeze([]);');fs.writeFileSync(f,s)"
for n in Mbappé Bellingham "Lamine Yamal" Haaland Courtois Vinícius Kvaratskhelia "Messi" "Antony" Mourinho; do if grep -rqF "$n" www/js; then echo "Queda un nombre real en www/js: $n"; grep -rlF "$n" www/js; exit 1; fi; done
echo "www listo: $(du -sh www | cut -f1)"
