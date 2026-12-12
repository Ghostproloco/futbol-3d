// Capturas para la ficha de Google Play (1920×1080, JPG) en app/store/capturas/.
//   node tools/store-shots.cjs            (desde la raíz del repositorio; tarda 2-3 minutos)
// Hace la versión de tienda (app/build-www.sh: nombres inventados, sin cartas reales) y la fotografía.
// Usa calidad Alta y quita la marca de navegador automatizado para que salgan el sorteo y el trofeo.
const { chromium } = require('playwright'); const { spawn } = require('node:child_process'); const path = require('node:path'); const fs = require('node:fs');
const REPO = path.resolve(__dirname, '..'), ROOT = path.join(REPO, 'app/www'), OUT = path.join(REPO, 'app/store/capturas'), PORT = 8977;
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  require('node:child_process').execFileSync('bash', [path.join(REPO, 'app/build-www.sh')], { stdio: 'inherit' });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await wait(700);
  process.on('exit', () => server.kill());   // también si falla a medias (si no, el puerto queda ocupado)
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    try { localStorage.setItem('gl_q', 'alta'); localStorage.setItem('gl_fps', '0'); localStorage.setItem('gl_tut', '1'); } catch (_) {}
  });
  const shot = async name => { await page.evaluate(() => document.body.classList.remove('lowfx')); await page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 88 }); console.log('✓', name); };
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (/\.(jpe?g|png)$/.test(f)) fs.unlinkSync(path.join(OUT, f));
  await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => document.getElementById('account-dialog')?.close()); await wait(1500);
  await shot('1-menu.jpg');
  // partido rápido: vista de transmisión
  await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await wait(1200); await page.click('#intro');
  await page.evaluate(() => __game.lab.play()); await wait(6000);
  await page.addStyleTag({ content: '#autobadge{display:none!important}' });   // sin el aviso "AUTO · Juega la IA" en la foto
  await shot('2-partido.jpg');
  // Copa de Europa: sorteo animado (se recarga la página para volver al menú limpio)
  await page.evaluate(() => localStorage.removeItem('gl_comp'));
  await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => document.getElementById('account-dialog')?.close()); await wait(800);
  await page.click('#t-modes'); await wait(400); await page.click('#t-champ'); await wait(500);
  await page.click('#comp-start'); await wait(5200);
  await shot('3-copa-europa-sorteo.jpg');
  await page.mouse.click(480, 270); await wait(500); await page.mouse.click(480, 270); await wait(500);
  // final ganada: levantar el trofeo
  await page.evaluate(() => { const C = __game.lab.Comp; C.use('champ'); for (let i = 0; i < 5; i++) C.result(3, 0); });
  await page.evaluate(() => document.querySelector('#comp-play')?.click()); await wait(800);
  await page.click('#kickoff'); await wait(9000);
  await shot('4-final-copa-europa.jpg');
  await page.click('#intro'); await wait(1000);
  await page.evaluate(() => { __game.lab.mvpTest(true); __game.score[0] = 2; __game.score[1] = 1; __game.lab.endMatch(); });
  await wait(7500);
  await shot('5-trofeo.jpg');
  await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => document.getElementById('account-dialog')?.close());
  // sobre con salida de estrella
  await page.evaluate(() => __game.My.addCoins(999999));
  await page.click('#mybtn'); await page.click('#mytabs [data-v="packs"]');
  await page.click('[data-pack="star"]');
  await page.evaluate(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = 9000; } });
  await shot('6-sobre.jpg');
  await browser.close(); server.kill();
  console.log(errs.length ? 'errores: ' + errs.join(' | ') : 'sin errores');
})();
