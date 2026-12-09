// Fotos de cerca de los futbolistas en poses fijas (para revisar modelo y animaciones a simple vista).
// node tools/modelshots.cjs <carpeta>
// Congela la simulación (lab.hold) y coloca la cámara a mano (lab.cam); cada pose fija velocidad, fase y temporizadores.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const OUT = process.argv[2] || 'modelshots'; fs.mkdirSync(OUT, { recursive: true });
const PORT = 8779;
const POSES = [
  ['reposo', {}], ['frente', { cam: { pos: [4.2, 1.3, 0.6], look: [0, 0.95, 0] } }],
  ['trote-apoyo', { v: 4.5, phase: 0 }], ['trote-vuelo', { v: 4.5, phase: Math.PI / 2 }],
  ['sprint-apoyo', { v: 8.5, phase: 0 }], ['sprint-vuelo', { v: 8.5, phase: Math.PI / 2 }],
  ['tiro-armado', { windup: 1 }], ['tiro-golpeo', { kickT: 0.19 }], ['tiro-final', { kickT: 0.03 }],
  ['pase-armado', { windup: 0.6 }], ['pase', { passT: 0.13 }], ['recepcion', { controlT: 0.2 }], ['entrada-pie', { pokeT: 0.2 }], ['plancha', { slideT: 0.3 }],
  ['portero-guardia', { gk: true, gkReady: true }], ['portero-estirada', { gk: true, diveT: 0.45 }],
];
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser;
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 1 });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => document.getElementById('account-dialog')?.close());
    await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
    await page.waitForTimeout(400);
    await page.addStyleTag({ content: '#hud,#score,#radar,#pause,#btns,#joy,#tag,#ctrl-ring{display:none!important}' });
    for (const [name, o] of POSES) {
      await page.evaluate(([name, o]) => {
        const g = __game, L = g.lab; L.hold(true); L.play(); L.setAutoplay(false);
        const p = o.gk ? L.teams[0].find(q => q.role === 'GK') : L.teams[0].find(q => q.role === 'MF');
        // todos lejos menos el modelo, para que nada tape la foto
        for (const q of g.players) if (q !== p) L.place(q, 60, -60, 0);
        L.place(p, 0, 0, 0); p.vx = o.v || 0; p.vz = 0; p.phase = o.phase || 0; p._lsp = p.vx; p._acc = 0; p._turn = 0;
        p.windup = o.windup || 0; for (const k of ['kickT', 'passT', 'controlT', 'pokeT', 'slideT', 'diveT', 'getUpT', 'stun']) p[k] = o[k] || 0;
        p.gkReady = !!o.gkReady; p.diveDir = 1; p.holdBall = false;
        g.ball.x = 0.7; g.ball.z = 0.15; g.ball.y = 0.11; g.ball.vx = g.ball.vz = g.ball.vy = 0;
        L.cam(o.cam || { pos: [1.2, 1.3, 4.4], look: [0, 0.95, 0] });
      }, [name, o]);
      await page.waitForTimeout(700);                         // blendPose llega a la pose
      await page.screenshot({ path: path.join(OUT, name + '.png') });
    }
    if (errors.length) console.log('errores', errors);
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { if (browser) await browser.close(); server.kill(); }
})();
