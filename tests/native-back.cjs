// Botón «atrás» de Android (app de tienda): nunca cierra la app en mitad de un partido. Sólo desde el inicio
// devuelve false (Capacitor cierra entonces la app). npm run test:back
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const PORT = 8792;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser, failed = 0;
  const check = (name, ok, info) => { if (!ok) failed++; console.log((ok ? 'OK   ' : 'FALLA') + ' ' + name + ' ' + JSON.stringify(info)); };
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => document.getElementById('account-dialog')?.close());
    const back = () => page.evaluate(() => ({ r: __game.lab.back(), st: __game.state }));
    let b = await back(); check('inicio_cierra_la_app', b.r === false && b.st === 'menu', b);
    await page.click('#t-quick'); b = await back();
    check('pantalla_vuelve_al_inicio', b.r === true && await page.isVisible('#t-quick'), b);
    await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff');
    b = await back(); check('presentacion_se_salta', b.r === true && b.st !== 'intro', b);
    if (await page.isVisible('#intro')) await page.click('#intro');
    await page.evaluate(() => { __game.lab.setAutoplay(false); for (let i = 0; i < 40 && __game.state !== 'play'; i++) __game.step(0.25); });
    b = await back(); check('jugando_pausa', b.r === true && b.st === 'pause', b);
    b = await back(); check('en_pausa_reanuda', b.r === true && (b.st === 'play' || b.st === 'freeze'), b);
    // final con MVP: estados que no se pueden pausar (antes cerraban la app)
    await page.evaluate(() => { __game.lab.mvpTest(true); __game.lab.endMatch(); });
    let seen = [];
    for (let i = 0; i < 80; i++) {
      const s = await page.evaluate(() => { __game.step(0.1); return __game.state; });
      // comprobar la pantalla final y pulsar «atrás» en el mismo paso: la pantalla final sale con un temporizador y, si
      // aparece entre medias, «atrás» hace lo mismo que su botón «Menú» (antes la prueba fallaba a veces por eso)
      if (!['play', 'freeze', 'pause', 'menu'].includes(s)) { const r = await page.evaluate(() => document.getElementById('endm').classList.contains('hide') ? { r: __game.lab.back(), st: __game.state } : null); if (!r) break; seen.push(r.st + ':' + r.r); if (r.r !== true) break; }
      if (await page.isVisible('#endm')) break;
    }
    check('estados_sin_pausa_no_cierran', seen.length > 0 && seen.every(x => x.endsWith(':true')), seen.slice(0, 6));
    for (let i = 0; i < 200 && !(await page.isVisible('#endm')); i++) { await page.evaluate(() => __game.step(0.25)); if (i % 20 === 19) await page.evaluate(() => { const e = document.elementFromPoint(420, 200); if (e && !e.closest('#endm')) e.click(); }); }   // nunca pulsar «Menú» del final por accidente
    b = await back(); check('final_vuelve_al_menu', b.r === true && await page.isVisible('#t-quick'), b);
    check('sin_errores_js', errors.length === 0, errors.slice(0, 3));
  } finally { if (browser) await browser.close(); server.kill(); }
  console.log(JSON.stringify({ failed })); process.exitCode = failed ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
