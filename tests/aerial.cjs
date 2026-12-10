// Juego aéreo y rechaces (v44): un centro al área acaba en remate o despeje de cabeza (con duelo si llegan dos),
// y un tiro fuerte al portero a veces queda muerto delante de la portería (segunda jugada).
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
(async () => {
  const server = spawn('python3', ['-m', 'http.server', '8769', '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' }); let browser;
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } }), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto('http://127.0.0.1:8769'); await p.waitForFunction(() => !!window.__game); await p.evaluate(() => document.getElementById('account-dialog')?.close());
    await p.click('#t-quick'); await p.click('#play'); await p.click('#kickoff'); await p.click('#intro');
    // 1) centros desde la banda a un rematador marcado
    const cross = await p.evaluate(() => {
      const G = __game, L = G.lab, out = { tries: 0, headers: 0, duels: 0, headShots: 0, clears: 0, other: {} };
      L.setAutoplay(true);
      for (let k = 0; k < 36; k++) {
        const S = L.situation({ a: [['MF', 46, 25], ['FW', 44.5, (k % 3) - 1]], d: [['DF', 45.6, (k % 3) - 0.6], ['DF', 41, 6]], gk: true });
        const [w, fw] = S.att; L.clear(); out.tries++;
        L.passTo(w, fw, true);
        for (let i = 0; i < 300 && G.ball.y > 0.25 || i < 30; i++) G.step(1 / 60);
        G.step(0.5);
        const ev = L.events;
        if (ev.some(e => e.type === 'header')) out.headers++;
        if (ev.some(e => e.type === 'duel')) out.duels++;
        if (ev.some(e => e.type === 'head_shot')) out.headShots++;
        if (ev.some(e => e.type === 'clear')) out.clears++;
        for (const e of ev) out.other[e.type] = (out.other[e.type] || 0) + 1;
      }
      return out;
    });
    console.log('centros', JSON.stringify(cross));
    assert.ok(cross.headers + cross.clears >= cross.tries * 0.4, 'muchos centros se juegan por arriba (cabezazo o despeje)');
    assert.ok(cross.duels >= 1, 'hay duelos aéreos entre rematador y defensa');
    assert.ok(cross.headShots >= 1, 'hay remates de cabeza');
    // 2) rechaces del portero en tiros fuertes
    const reb = await p.evaluate(() => {
      const G = __game, L = G.lab; let n = 0, rebounds = 0;
      for (let k = 0; k < 40; k++) {
        const S = L.situation({ a: [['FW', 38, (k % 5) - 2]], d: [], gk: true });
        const sh = S.att[0]; L.clear();
        L.doShot(sh, 1, 0); n++;
        G.step(1.2);
        if (L.events.some(e => e.type === 'rebound')) rebounds++;
      }
      return { n, rebounds };
    });
    console.log('rechaces', JSON.stringify(reb));
    assert.ok(reb.rebounds >= 1, 'algún tiro fuerte queda muerto delante del portero');
    assert.deepEqual(errors, []);
    console.log('aéreo ok');
  } finally { await browser?.close(); server.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
