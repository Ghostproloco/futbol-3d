// Diagnóstico de pases perdidos (IA contra IA, motor real): para cada pase raso se guarda la holgura de la línea que
// predecía el motor al golpear (passMargin, en segundos: positiva = el rival no llega) hacia el punto elegido y hacia
// los pies del receptor, y lo que pasó después (lo recibe un compañero o un rival). Sirve para saber si los pases se
// pierden porque se eligen líneas cerradas (decisión) o porque líneas abiertas acaban mal (ejecución, recepción).
// node tools/perdidas.cjs [partidos] [segundos]       NO sustituye a una persona jugando.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const N = +(process.argv[2] || 2), SECS = +(process.argv[3] || 240);
const PORT = 8800 + Math.floor(Math.random() * 90);
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const rows = [];
  try {
    await new Promise(r => setTimeout(r, 500));
    for (let g = 0; g < N; g++) {
      const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
      await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
      await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
      rows.push(...await page.evaluate((SECS) => {
        const G = __game, L = G.lab; L.setAutoplay(true); window.__passLog = [];
        const out = []; let seen = 0;
        for (let i = 0; i < SECS * 10; i++) {
          G.step(0.1); if (G.state === 'end') break;
          const ev = L.events;
          for (const pl of window.__passLog) {
            if (pl.res) continue;
            const after = ev.filter(e => e.t > pl.t + 0.01 && (e.type === 'control' || e.type === 'intercept' || e.type === 'steal' || e.type === 'restart' || e.type === 'claim' || e.type === 'offside'));
            if (!after.length) continue;
            const e = after[0], who = e.who || e.by;
            const mine = L.teams[pl.team].some(p => p.name === who);
            pl.at = +Math.hypot(G.ball.x - pl.ox, G.ball.z - pl.oz).toFixed(1); pl.ev = e.type; pl.res = e.type === 'restart' ? 'fuera' : e.type === 'offside' ? 'fdj' : mine ? (who === pl.to ? 'ok' : 'ok_otro') : 'perdido';
          }
        }
        return window.__passLog.filter(p => p.res && !p.lofted);
      }, SECS));
      await page.close();
    }
  } finally { await browser.close(); server.kill(); }
  const bucket = m => m == null ? 'n/a' : m < -0.3 ? 'cerrada (< -0,3 s)' : m < 0 ? 'justa (-0,3..0)' : m < 0.3 ? 'abierta (0..0,3)' : 'muy abierta (> 0,3)';
  const tab = {};
  for (const r of rows) { const k = bucket(r.m); tab[k] = tab[k] || { n: 0, ok: 0, perdido: 0, otros: 0 }; tab[k].n++; if (r.res === 'ok' || r.res === 'ok_otro') tab[k].ok++; else if (r.res === 'perdido') tab[k].perdido++; else tab[k].otros++; }
  const lost = rows.filter(r => r.res === 'perdido');
  console.log(JSON.stringify({ pases: rows.length, perdidos: lost.length, porHolgura: tab,
    perdidosConLineaAbierta: lost.filter(r => r.m >= 0).length, perdidosBajoPresion: lost.filter(r => r.pressed < 3).length,
    perdidosCercaDelPasador: lost.filter(r => r.at < 3).length, perdidosCercaDelReceptor: lost.filter(r => r.at > r.d - 3).length, tipoDePerdida: lost.reduce((a, r) => (a[r.ev] = (a[r.ev] || 0) + 1, a), {}),
    elegidoPeorQueAlPie: rows.filter(r => r.m < r.feet - 0.2).length, ejemplos: lost.slice(0, 8) }, null, 1));
})();
