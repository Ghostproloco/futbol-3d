// Legibilidad de la cámara: con el balón en bandas, esquinas, áreas y centro, el balón, el jugador controlado y su
// opción de pase deben verse y no quedar debajo del marcador, el radar, el joystick ni los botones.
// npm run test:camera
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const PORT = 8776;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser, failed = 0;
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    for (const vp of [{ width: 844, height: 390 }, { width: 1280, height: 720 }]) {
    console.log('— pantalla ' + vp.width + 'x' + vp.height);
    const page = await browser.newPage({ viewport: vp });
    await page.route('**/js/firebase-config.js', route => route.fulfill({ contentType: 'text/javascript', body: 'export const FIREBASE_CONFIG = null;' }));
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
    await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
    await page.waitForTimeout(500);
    const spots = [[0, 0], [-30, 30], [30, 30], [-30, -30], [30, -30], [0, 31], [0, -31], [45, 28], [45, -28], [-45, 28], [-45, -28], [44, 0], [-44, 0], [20, 15], [-20, -15]];
    const rows = [];
    for (const [x, z] of spots) {
      await page.evaluate(([x, z]) => { const L = __game.lab; L.hold(true); L.play(); L.setAutoplay(false); L.resetRoster();
        const d = __game.t.flip, u = L.teams[0].find(p => p.role === 'MF'), m = L.teams[0].find(p => p.role === 'FW' && p !== u);
        L.place(u, x, z, d > 0 ? 0 : Math.PI); L.setCtrl(u); L.takeBall(u);
        // compañero libre 14 m por delante (opción de pase), hacia dentro del campo
        L.place(m, Math.max(-50, Math.min(50, x + d * 14)), z * 0.6, 0); window.__mate = m; }, [x, z]);
      await page.waitForTimeout(2200);                       // la cámara se asienta (sigue dibujando sin simular)
      if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `cam-${vp.width}-${x}_${z}.png`) });
      rows.push(await page.evaluate(([x, z]) => {
        const g = __game, cam = g.camera, V = cam.position.constructor, B = g.ball, c = g.ctrl, m = __mate;
        const covers = [...document.querySelectorAll('#jbase, #btns .b, #score, #radar, #pause')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect());
        const see = (px, py, pz) => { const v = new V(px, py, pz).project(cam); const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
          const on = Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.94; const hid = covers.some(r => sx > r.left - 4 && sx < r.right + 4 && sy > r.top - 4 && sy < r.bottom + 4);
          return on && !hid ? 'ok' : !on ? 'fuera' : 'tapado'; };
        return { at: [x, z], ball: see(B.x, B.y, B.z), ctrl: see(c.x, 1.0, c.z), mate: see(m.x, 1.0, m.z) };
      }, [x, z]));
    }
    await page.evaluate(() => __game.lab.hold(false));
    for (const r of rows) {
      const ok = r.ball === 'ok' && r.ctrl === 'ok';
      if (!ok) failed++;
      console.log((ok ? 'OK   ' : 'FALLA') + ' ' + JSON.stringify(r));
    }
    const mates = rows.filter(r => r.mate === 'ok').length;
    console.log('opción de pase visible en ' + mates + '/' + rows.length);
    if (mates < rows.length - 2) failed++;
    if (errors.length) { failed++; console.log('errores', errors); }
    await page.close();
    }
  } catch (e) { console.error(e); failed++; }
  finally { if (browser) await browser.close(); server.kill(); }
  console.log(JSON.stringify({ failed })); process.exit(failed ? 1 : 0);
})();
