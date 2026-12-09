// Banco del portero: N tiros por tipo desde varias posiciones; cuenta goles, paradas, fuera.
// node tools/porterobench.cjs [N]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const N = +process.argv[2] || 12, PORT = 8783 + (+process.argv[3] || 0);
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 600));
  const b = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage({ viewport: { width: 640, height: 400 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`http://127.0.0.1:${PORT}`); await pg.waitForFunction(() => !!window.__game); await pg.evaluate(() => document.getElementById('account-dialog')?.close());
  await pg.click('#t-quick'); await pg.click('#play'); await pg.click('#kickoff'); await pg.click('#intro'); await pg.waitForTimeout(300);
  const res = await pg.evaluate((N) => {
    const g = __game, L = g.lab; window.__dbg = 1; L.setAutoplay(true); L.setDiff(1);
    let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const out = {};
    for (const kind of ['normal', 'low', 'power', 'finesse', 'trivela', 'chip']) {
      const r = out[kind] = { goal: 0, save: 0, wide: 0, onT: 0 };
      for (let i = 0; i < N; i++) {
        L.play(); L.clear();
        const t0 = L.teams[0], t1 = L.teams[1], d = (g.players[0].team === 0 ? 1 : 1);
        const sh = t0.find(q => q.role === 'FW'), gk = t1.find(q => q.role === 'GK');
        for (const q of g.players) if (q !== sh && q !== gk) L.place(q, 0, -30 - Math.random() * 3, 0);
        // portería que ataca el equipo 0
        const gx = gk.home ? Math.sign(gk.home.x) * 52.5 : 52.5;
        const dist = 11 + (i % 4) * 5, ang = ((i * 7) % 9 - 4) * 0.12;
        L.place(sh, gx - Math.sign(gx) * dist * Math.cos(ang), dist * Math.sin(ang), Math.sign(gx) > 0 ? 0 : Math.PI);
        L.place(gk, gx - Math.sign(gx) * 1.2, 0, Math.sign(gx) > 0 ? Math.PI : 0); gk.dive = null; gk.react = 0; gk.getUpT = 0; gk.holdBall = false;
        L.takeBall(sh);
        const aim = [-1, -0.6, 0, 0.6, 1][i % 5];
        L.doShot(sh, 0.55 + (i % 3) * 0.2, aim, kind);
        let k = 'wide'; const B = g.ball; let px = B.x, info = null;
        for (let s = 0; s < 600; s++) {
          g.step(1 / 60);
          if (!info && (px - gk.x) * (B.x - gk.x) <= 0) info = { bz: +B.z.toFixed(2), by: +B.y.toFixed(2), gz: +gk.z.toFixed(2), dive: L.events.find(e => e.type === 'dive') || null, t: +s };
          px = B.x;
          if (g.state === 'goal') { k = 'goal'; break; }
          if (L.events.some(e => e.type === 'save' || e.t === 'save' || e.k === 'save' || e.ev === 'save')) { k = 'save'; break; }
          if (g.state !== 'play') break;
        }
        r[k]++; if (window.__dbg && k === 'goal') (r.g = r.g || []).push({ dist, aim, info });
        g.state === 'goal' && L.play();
      }
      r.onT = r.goal + r.save; r.savePct = r.onT ? Math.round(100 * r.save / r.onT) : 0;
    }
    return out;
  }, N);
  console.log(JSON.stringify(res, null, 0).replace(/\},/g, '},\n'), errs.slice(0, 3));
  await b.close(); srv.kill();
})();
