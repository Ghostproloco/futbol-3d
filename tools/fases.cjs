// Construcción y finalización de la IA por FASES (motor real, IA contra IA, semillas reproducibles).
// node tools/fases.cjs [semillas 1,2,3] [segundos] [salida.json]
// Cada posesión se sigue hasta donde llega: salida (desde el tercio propio), medio, último tercio, área, tiro.
// Pérdidas por zona y causa. Problemas concretos: llegar cerca del área y volver atrás, centrar sin rematador, pasar
// cuando se podía tirar. Calidad de los tiros: distancia, ángulo, bloqueados, a puerta, gol.
// Mide a la IA, NO sustituye a una persona jugando. No fija cuotas: sólo cuenta.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const { SEEDED } = require('./decisiones.cjs');
const SEEDS = (process.argv[2] || '1,2').split(',').map(Number), SECS = +(process.argv[3] || 240), OUT = process.argv[4];
const PORT = 8600 + Math.floor(Math.random() * 90);
async function run(seeds, secs, opts = {}) {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const games = [];
  try {
    await new Promise(r => setTimeout(r, 500));
    for (const seed of seeds) {
      const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(SEEDED(seed));
      await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
      await page.click('#t-quick');
      if (opts.clubs) await page.evaluate(([a, b]) => __game.lab.pickClubs && __game.lab.pickClubs(a, b), opts.clubs(seed));
      await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
      const r = await page.evaluate(([SECS]) => {
        const G = __game, L = G.lab, HL = 52.5; L.setAutoplay(true); window.__decLog = [];
        const Z = ['propio', 'medio', 'ultimo_tercio', 'area'], ENT = {};
        const zoneOf = (ax, az) => ax > HL - 16.5 && Math.abs(az) < 20.2 ? 3 : ax > 17.5 ? 2 : ax > -17.5 ? 1 : 0;
        const T = [0, 1].map(() => ({ poss: 0, llegan: [0, 0, 0, 0], desde_propio: 0, tiros: 0, perdidas: {}, vuelve_atras: 0, centros: 0, centros_sin_rematador: 0,
          pases: 0, pases_ok: 0, tirosQ: [], decisiones: {}, paso_pudiendo_tirar: 0, robado_tras: {} }));
        const lastDec = {}; let prevOwner = null;
        let cur = null, lastPass = null;
        const dOf = team => team === 0 ? G.t.flip : -G.t.flip;
        const close = why => { if (!cur) return; const t = T[cur.team]; t.poss++; for (let z = 0; z <= cur.maxZ; z++) t.llegan[z]++; if (cur.startZ === 0) t.desde_propio++;
          if (why !== 'tiro' && why !== 'fin') { const k = Z[cur.zone] + ':' + why; t.perdidas[k] = (t.perdidas[k] || 0) + 1; if (cur.near && cur.zone < 2) t.vuelve_atras++; }
          cur = null; };
        let seenDec = 0;
        for (let i = 0; i < SECS * 20; i++) {
          G.step(0.05); if (G.state === 'end') break;
          const clockNow = G.t.clock;
          for (const e of L.events) {
            const team = e.team ?? (L.teams[0].some(p => p.name === (e.by || e.who)) ? 0 : 1);
            if (e.type === 'pass') { T[team].pases++; lastPass = { team, to: e.to, kind: e.kind };
              const by = L.teams[team].find(p => p.name === e.by);
              if (e.kind === 'alto' && by && Math.abs(by.z) > 16 && by.x * dOf(team) > HL - 25) { T[team].centros++; lastPass.cross = true; } }
            if (e.type === 'control' && lastPass && lastPass.team === team && e.who === lastPass.to) T[team].pases_ok++;
            if (e.type === 'tackle_start' || e.type === 'steal' || e.type === 'foul') { const k = e.type + ':' + (e.kind || '-'); ENT[k] = (ENT[k] || 0) + 1; }
            if (e.type === 'control' || e.type === 'intercept' || e.type === 'steal' || e.type === 'restart') lastPass = null;
            if (e.type === 'shot') { const p = L.teams[team].find(q => q.name === e.by); const d = dOf(team);
              if (p) T[team].tirosQ.push({ dist: e.dist, z: +Math.abs(p.z).toFixed(1), seed: 0, res: null, t: e.t }); T[team].tiros++; if (cur) close('tiro'); }
            if ((e.type === 'save' || e.type === 'claim') && T[1 - team].tirosQ.length) { const q = T[1 - team].tirosQ[T[1 - team].tirosQ.length - 1]; if (!q.res) q.res = 'parada'; }
            if (e.type === 'restart' && e.kind === 'ko') { for (const t of [0, 1]) { const q = T[t].tirosQ[T[t].tirosQ.length - 1]; if (q && !q.res && e.t - q.t < 6) { q.res = 'gol'; break; } } }
            if (e.type === 'restart' && cur) close(e.kind === 'throw' || e.kind === 'goal' || e.kind === 'corner' ? (e.team === cur.team ? 'saque_a_favor' : 'balon_fuera') : 'falta_o_fdj');
            if (e.type === 'steal' && prevOwner && prevOwner.team !== team) { const k = (lastDec[prevOwner.name] && clockNow - lastDec[prevOwner.name].t < 1.2 ? lastDec[prevOwner.name].k : 'recibiendo'); const rt = T[prevOwner.team].robado_tras; rt[k] = (rt[k] || 0) + 1; }
            if (cur && (e.type === 'intercept' || e.type === 'steal') && team !== cur.team) close(e.type === 'steal' ? 'robo' : 'pase_cortado');
          }
          L.clear();
          // centro sin rematador: un centro en el aire cayendo sin compañero en el área cerca del punto de caída
          const b = G.ball;
          if (lastPass && lastPass.cross && !lastPass.checked && !b.owner && b.vy < 0 && b.y < 3) { lastPass.checked = true;
            const mates = L.teams[lastPass.team].filter(p => p.role !== 'GK' && Math.hypot(p.x - b.x, p.z - b.z) < 5); if (!mates.length) T[lastPass.team].centros_sin_rematador++; }
          // decisiones de la IA: tipo elegido y "pasó pudiendo tirar"
          const dl = window.__decLog; while (seenDec < dl.length) { const x = dl[seenDec++]; const k = x.pick ? x.pick.k : 'nada'; lastDec[x.by] = { k, t: x.t }; const t = T[x.team]; t.decisiones[k] = (t.decisiones[k] || 0) + 1;
            const sh = x.cands.find(c => c.k === 'tiro'); if (sh && sh.dist < 17 && !sh.block && k !== 'tiro' && k !== 'regate') { t.paso_pudiendo_tirar++; t.ppt_k = t.ppt_k || {}; const kk = k + ':' + Math.round(sh.s) + ':' + Math.round(sh.dist); t.ppt_k[kk] = (t.ppt_k[kk] || 0) + 1; } }
          if (dl.length > 3000) { dl.splice(0, 2000); seenDec -= 2000; }
          if (G.state !== 'play') continue;
          const o = b.owner; if (o) prevOwner = o;
          if (o) { const d = dOf(o.team), ax = b.x * d, z = zoneOf(ax, b.z);
            if (cur && cur.team !== o.team) close(o.role === 'GK' ? 'portero' : 'pase_al_rival');
            if (!cur) cur = { team: o.team, startZ: z, maxZ: z, zone: z, near: false };
            cur.zone = z; cur.maxZ = Math.max(cur.maxZ, z); if (ax > HL - 25) cur.near = true; }
        }
        close('fin');
        for (const t of T) { t.tirosQ.forEach(q => { q.res = q.res || 'fuera_o_bloqueado'; delete q.t; delete q.seed; }); }
        return { score: G.score, T, ENT };
      }, [secs]);
      r.seed = seed; r.errors = errors; games.push(r);
      await page.close();
    }
  } finally { await browser.close(); server.kill(); }
  return games;
}
function aggregate(games) {
  const A = { partidos: games.length, poss: 0, llegan: [0, 0, 0, 0], tiros: 0, goles: 0, pases: 0, pases_ok: 0, vuelve_atras: 0, centros: 0, centros_sin_rematador: 0, paso_pudiendo_tirar: 0, perdidas: {}, decisiones: {}, tiro: { n: 0, dist: 0, aPuerta: 0, dentroArea: 0 }, errores: 0 };
  A.entradas = {};
  for (const g of games) { A.errores += g.errors.length; A.goles += g.score[0] + g.score[1];
    for (const [k, v] of Object.entries(g.ENT || {})) A.entradas[k] = (A.entradas[k] || 0) + v;
    for (const t of g.T) { A.poss += t.poss; t.llegan.forEach((v, i) => A.llegan[i] += v); A.tiros += t.tiros; A.pases += t.pases; A.pases_ok += t.pases_ok; A.vuelve_atras += t.vuelve_atras; A.centros += t.centros; A.centros_sin_rematador += t.centros_sin_rematador; A.paso_pudiendo_tirar += t.paso_pudiendo_tirar; A.robado_tras = A.robado_tras || {}; for (const [k, v] of Object.entries(t.robado_tras)) A.robado_tras[k] = (A.robado_tras[k] || 0) + v;
      for (const [k, v] of Object.entries(t.perdidas)) A.perdidas[k] = (A.perdidas[k] || 0) + v;
      for (const [k, v] of Object.entries(t.decisiones)) A.decisiones[k] = (A.decisiones[k] || 0) + v;
      for (const q of t.tirosQ) { A.tiro.n++; A.tiro.dist += q.dist; if (q.res !== 'fuera_o_bloqueado') A.tiro.aPuerta++; if (q.dist < 17) A.tiro.dentroArea++; } } }
  A.tiro.dist = +(A.tiro.dist / Math.max(1, A.tiro.n)).toFixed(1);
  A.pct_pases = +(A.pases_ok / Math.max(1, A.pases) * 100).toFixed(1);
  A.fases = { 'llega a medio %': +(A.llegan[1] / A.poss * 100).toFixed(1), 'llega a ultimo tercio %': +(A.llegan[2] / A.poss * 100).toFixed(1), 'llega al area %': +(A.llegan[3] / A.poss * 100).toFixed(1), 'tiro %': +(A.tiros / A.poss * 100).toFixed(1) };
  A.perdidas = Object.fromEntries(Object.entries(A.perdidas).sort((a, b) => b[1] - a[1]));
  return A;
}
module.exports = { run, aggregate };
if (require.main === module) (async () => {
  const games = await run(SEEDS, SECS);
  const A = aggregate(games);
  console.log(JSON.stringify(A, null, 1));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ A, games }, null, 1));
})();
