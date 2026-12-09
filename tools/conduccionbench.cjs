// Conducción: el humano corre en línea, esprinta y hace zigzag; mide distancia balón-pie, toques y pérdidas.
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', '8784', '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 600));
  const b = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage({ viewport: { width: 640, height: 400 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('http://127.0.0.1:8784'); await pg.waitForFunction(() => !!window.__game); await pg.evaluate(() => document.getElementById('account-dialog')?.close());
  await pg.click('#t-quick'); await pg.click('#play'); await pg.click('#kickoff'); await pg.click('#intro'); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    const g = __game, L = g.lab, out = {};
    for (const [name, path, sprint] of [['trote', t => [1, 0], false], ['sprint', t => [1, 0], true], ['zigzag', t => [1, Math.sin(t * 2.2) > 0 ? 1 : -1], false], ['media_vuelta', t => t < 1.5 ? [1, 0] : [-1, 0], false], ['parar', t => t < 1.5 ? [1, 0] : [0, 0], false]]) {
      L.play(); L.setAutoplay(false);
      const p = L.teams[0].find(q => q.role === 'MF');
      for (const q of g.players) if (q !== p) L.place(q, -40, -30, 0);
      L.place(p, -20, 0, 0); L.takeBall(p); p.dribTouches = 0; L.setCtrl(p); p.controlT = 0;
      let maxD = 0, sumD = 0, n = 0, lost = null, touches = 0, lastT = 0; const samples = [];
      const dir = Math.sign(L.teams[1].find(q => q.role === 'GK').home.x) || 1; L.place(p, -20 * dir, 0, dir > 0 ? 0 : Math.PI);
      for (let i = 0; i < 240; i++) {
        const t = i / 60, [x0, z] = path(t), x = x0 * dir, m = Math.hypot(x, z) || 1;
        L.stick(x / m, z / m); g.input.sprintBtn = sprint;
        g.step(1 / 60);
        touches = p.dribTouches || 0;
        const d = Math.hypot(g.ball.x - p.x, g.ball.z - p.z);
        if (g.ball.owner !== p) { lost = lost ?? +t.toFixed(2); continue; }
        maxD = Math.max(maxD, d); sumD += d; n++;
        if (i % 10 === 0) samples.push([+t.toFixed(2), +d.toFixed(2), +Math.hypot(p.vx, p.vz).toFixed(1), +Math.hypot(g.ball.vx,g.ball.vz).toFixed(1)]);
      }
      L.stick(0, 0); g.input.sprintBtn = false;
      out[name] = { maxD: +maxD.toFixed(2), avgD: +(sumD / n).toFixed(2), touches, lost, samples };
    }
    return out;
  });
  for (const [k, v] of Object.entries(r)) console.log(k, JSON.stringify(v));
  console.log(errs.slice(0, 3)); await b.close(); srv.kill();
})();
