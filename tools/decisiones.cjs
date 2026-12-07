// Diagnóstico de DECISIONES de pase de la IA (motor real, IA contra IA, semillas reproducibles).
// node tools/decisiones.cjs [semillas, p. ej. 1,2,3,4] [segundos] [salida.json]
// Para cada pase raso guarda la foto de la decisión (posiciones, velocidades, orientación del pasador, candidatos con su
// puntuación y su ruido), el punto al que fue el balón, el rival que podía cortarlo con su tiempo y el del balón, y el
// resultado. Clasifica cada pase perdido o hacia una línea cerrada en:
//   puntuacion  - el motor ya veía la línea cerrada al decidir y aun así ganó (por qué: ruido, bonus de presión...)
//   prediccion  - al decidir se miró la línea a los pies de AHORA; el balón fue a otro punto (adelantado) que estaba cerrado,
//                 o el rival que corta venía corriendo hacia la línea (estático parecía abierta)
//   ejecucion   - la línea al punto apuntado estaba abierta pero el error del golpeo la desvió hacia un rival
//   recepcion   - llegó abierta y se perdió junto al receptor (control, presión al recibir)
//   modelo      - abierta según el motor, sin error apreciable y cortada en el camino: el modelo de margen falla
// NO sustituye a una persona jugando: mide a la IA.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const SEEDS = (process.argv[2] || '1,2').split(',').map(Number), SECS = +(process.argv[3] || 240), OUT = process.argv[4];
const PORT = 8700 + Math.floor(Math.random() * 90);
const SEEDED = seed => `(() => { let a = ${seed} >>> 0; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();`;
module.exports = { SEEDED };
if (require.main === module) (async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const all = [];
  try {
    await new Promise(r => setTimeout(r, 500));
    for (const seed of SEEDS) {
      const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
      await page.addInitScript(SEEDED(seed));
      await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
      await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
      const r = await page.evaluate(async (SECS) => {
        const { passMargin } = await import('./js/support.js');
        const G = __game, L = G.lab; L.setAutoplay(true); window.__passLog = []; window.__decLog = [];
        for (let i = 0; i < SECS * 10; i++) {
          G.step(0.1); if (G.state === 'end') break;
          for (const pl of window.__passLog) {
            if (pl.res) continue;
            const e = L.events.find(e => e.t > pl.t + 0.01 && ['control', 'intercept', 'steal', 'restart', 'claim', 'offside'].includes(e.type));
            if (!e) continue;
            const who = e.who || e.by, mine = L.teams[pl.team].some(p => p.name === who);
            pl.at = +Math.hypot(G.ball.x - pl.ox, G.ball.z - pl.oz).toFixed(1); pl.ev = e.type; pl.cut = mine ? null : who;
            pl.res = e.type === 'restart' ? 'fuera' : e.type === 'offside' ? 'fdj' : mine ? 'ok' : 'perdido';
          }
        }
        const rows = [];
        for (const pl of window.__passLog.filter(p => p.res && !p.lofted && p.ai)) {
          const dec = [...window.__decLog].reverse().find(dl => dl.by === pl.by && Math.abs(dl.t - pl.t) < 0.02);
          const row = { ...pl };
          if (dec) {
            const opps = dec.players.filter(q => q.t !== pl.team);
            // la misma línea con los rivales adelantados 0,4 s según su velocidad (¿venían hacia la línea?)
            const moved = opps.map(q => ({ ...q, x: q.x + q.vx * 0.4, z: q.z + q.vz * 0.4 }));
            const pick = dec.cands.find(c => c.to === pl.to && (c.k === 'pie' || c.k === 'hueco'));
            const alt = dec.cands.filter(c => c !== pick).sort((a, b) => b.s - a.s)[0];
            row.dec = { od: dec.od, face: dec.face, n: dec.cands.length, pick, alt,
              feetNow: pick ? +(pick.clr / 6).toFixed(2) : null, recv: pick ? pick.recv : null,
              movedPt: +passMargin(dec.x, dec.z, pl.tx, pl.tz, moved).toFixed(2),
              ruido: !!(pick && alt && pick.s < alt.s && pick.s + pick.nz >= alt.s + alt.nz),
              pressBonus: pick ? +(pick.press * 1.5).toFixed(2) : null };
          }
          rows.push(row);
        }
        return rows;
      }, SECS);
      r.forEach(x => x.seed = seed); all.push(...r);
      await page.close();
    }
  } finally { await browser.close(); server.kill(); }
  const classify = r => {
    const m = r.thr ? r.thr.m : r.m, dec = r.dec;
    if (dec && dec.feetNow != null && dec.feetNow < -0.3 && (m == null || m < 0)) return dec.ruido ? 'puntuacion:ruido' : 'puntuacion';
    if (m != null && m < -0.3) return dec && dec.movedPt < m + 0.2 && dec.feetNow >= 0 ? 'prediccion:punto' : 'prediccion';
    if (dec && dec.movedPt < -0.3 && m >= 0) return 'prediccion:rival_en_movimiento';
    if (r.res !== 'perdido') return null;
    if (Math.abs(r.err || 0) > 0.03) return 'ejecucion';
    if (r.at > r.d - 3) return 'recepcion';
    return 'modelo';
  };
  const bad = all.filter(r => r.res === 'perdido' || (r.thr && r.thr.m < -0.3));
  const cls = {}; for (const r of bad) { r.causa = classify(r) || 'cerrada_pero_llego'; cls[r.causa] = cls[r.causa] || { n: 0, perdidos: 0 }; cls[r.causa].n++; if (r.res === 'perdido') cls[r.causa].perdidos++; }
  const zone = r => { const x = r.ox * (r.dec ? r.dec.d || 1 : 1); return x; };
  const summary = { pases: all.length, perdidos: all.filter(r => r.res === 'perdido').length, cerrados: all.filter(r => r.thr && r.thr.m < -0.3).length, causas: cls };
  console.log(JSON.stringify(summary, null, 1));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ summary, malos: bad, todos: all.map(r => ({ res: r.res, cut: r.cut, thr: r.thr, d: r.d, at: r.at, pressed: r.pressed, recv: r.dec && r.dec.recv, feetNow: r.dec && r.dec.feetNow })) }, null, 1));
})();
