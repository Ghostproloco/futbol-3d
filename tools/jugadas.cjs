// Diagnóstico de jugadas con el motor real, sin pantalla y más rápido que el tiempo real (IA contra IA).
// node tools/jugadas.cjs [partidos] [segundos_de_partido] [salida.json]
// Para cada posesión: dónde empieza y hasta dónde llega, opciones de pase que había (delante/lado/detrás, buenas y en
// fuera de juego), pases por tipo y su resultado, y por qué terminó (intercepción, robo, balón fuera, tiro...).
// NO sustituye a una persona: mide cómo se mueven los equipos de la IA en las mismas reglas que el partido.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const N = +(process.argv[2] || 2), SECS = +(process.argv[3] || 240), OUT = process.argv[4], MODE = process.argv[5] || 'nuevo';
const PORT = 8900 + Math.floor(Math.random() * 90);
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const all = [];
  try {
    await new Promise(r => setTimeout(r, 500));
    for (let g = 0; g < N; g++) {
      const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
      await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
      const r = await page.evaluate(([SECS, MODE]) => {
        const G = __game, L = G.lab; L.setAutoplay(true); L.support(MODE !== 'anterior');
        const T = [0, 1].map(() => ({ poss: 0, adv: [], opts: { n: 0, buenas: 0, delante: 0, lado: 0, detras: 0, fuera: 0, sin: 0 }, passes: {}, ends: {}, shots: 0, final3: 0 }));
        let cur = null, pend = null;
        const close = (why) => { if (!cur) return; const t = T[cur.team]; t.poss++; t.adv.push(cur.max - cur.from); t.ends[why] = (t.ends[why] || 0) + 1; if (cur.max > 17.5) t.final3++; cur = null; };
        for (let i = 0; i < SECS * 10; i++) {
          G.step(0.1);
          if (G.state === 'end') break;
          for (const e of L.events) {
            if (e.type === 'pass') pend = { team: e.team, kind: e.kind, to: e.to };
            else if (pend && ['control', 'intercept', 'deflect', 'heavy', 'claim', 'steal', 'restart', 'offside'].includes(e.type)) {
              const who = e.who || e.by, mine = who && G.lab.teams[pend.team].some(p => p.name === who);
              const res = e.type === 'restart' ? 'fuera' : e.type === 'offside' ? 'fuera_de_juego' : (mine ? (who === pend.to ? 'ok' : 'ok_otro') : 'perdido_' + e.type);
              const k = T[pend.team].passes[pend.kind] = T[pend.team].passes[pend.kind] || {}; k[res] = (k[res] || 0) + 1; pend = null;
            }
            if (e.type === 'shot') { T[e.team ?? (G.lab.teams[0].some(p => p.name === e.by) ? 0 : 1)].shots++; if (cur) close('tiro'); }
            if (e.type === 'restart' && cur) close(e.kind === 'throw' || e.kind === 'goal' || e.kind === 'corner' ? (e.team === cur.team ? 'saque_a_favor' : 'balon_fuera') : 'falta_o_fdj');
            if (cur && (e.type === 'intercept' || e.type === 'steal') && !G.lab.teams[cur.team].some(p => p.name === e.by)) close(e.type === 'steal' ? 'robo' : 'intercepcion');
          }
          L.clear();
          if (G.state !== 'play') continue;
          const o = G.ball.owner;
          if (o) {
            const d = o.team === 0 ? G.t.flip : -G.t.flip, ax = G.ball.x * d;
            if (cur && cur.team !== o.team) close('pase_al_rival');
            if (!cur) cur = { team: o.team, from: ax, max: ax };
            cur.max = Math.max(cur.max, ax);
            if (i % 5 === 0) { const op = L.options(); if (op) { const s = T[o.team].opts; s.n++; s.buenas += op.sum.buenas; s.delante += op.sum.delante; s.lado += op.sum.lado; s.detras += op.sum.detras; s.fuera += op.sum.fuera; if (!op.sum.buenas) s.sin++; } }
          }
        }
        close('fin');
        for (const t of T) { const n = Math.max(1, t.opts.n); for (const k of ['buenas', 'delante', 'lado', 'detras', 'fuera', 'sin']) t.opts[k] = +(t.opts[k] / n).toFixed(2); t.advMed = +(t.adv.reduce((a, b) => a + b, 0) / Math.max(1, t.adv.length)).toFixed(1); delete t.adv; }
        return { score: G.score, T };
      }, [SECS, MODE]);
      r.errors = errors; all.push(r);
      console.log(JSON.stringify(r));
      await page.close();
    }
  } finally { await browser.close(); server.kill(); }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(all, null, 1));
})();
