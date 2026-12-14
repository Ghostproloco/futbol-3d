// Sube la versión de los archivos del juego para que Safari/iPhone no mezcle código nuevo con viejo guardado en caché
// (GitHub Pages deja guardar 10 min). Uso: node tools/version.cjs   (o node tools/version.cjs 25 para fijar el número)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const cur = +((html.match(/main\.js\?v=(\d+)/) || [])[1] || 0), v = +process.argv[2] || cur + 1;
// (los import entre módulos NO llevan versión: crearía copias duplicadas de cada módulo; el service worker sw.js
// pide siempre la versión nueva al servidor cuando hay red)
fs.writeFileSync(path.join(root, 'index.html'), html.replace(/(css\/style\.css|css\/menu\.css|js\/main\.js)(\?v=\d+)?/g, `$1?v=${v}`));
console.log('versión', v);
