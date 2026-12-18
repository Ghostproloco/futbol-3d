// v114: los atributos se notan. El mismo jugador con 60, 75 y 95 en UN atributo (el resto en 75) en situaciones
// aisladas con el motor del partido y semilla fija. Comprueba que 95 rinde claramente mejor que 60 y que 95 no es
// invencible (sigue fallando a veces). Tarda unos minutos.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const PORT = '8812';
(async () => {
  const server = spawn('python3', ['-m', 'http.server', PORT, '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' }); let browser;
  try {
    await new Promise(r => setTimeout(r, 600));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: process.env.CHROMIUM_ARGS ? JSON.parse(process.env.CHROMIUM_ARGS) : ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const pg = await browser.newPage({ viewport: { width: 640, height: 400 } }), errors = [];
    pg.on('pageerror', e => errors.push(e.message));
    await pg.route('**/js/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export const FIREBASE_CONFIG=null;' }));
    await pg.goto('http://127.0.0.1:' + PORT); await pg.waitForFunction(() => !!window.__game);
    await pg.evaluate(() => document.getElementById('account-dialog')?.close());
    await pg.click('#t-quick'); await pg.click('#play'); await pg.click('#kickoff'); await pg.click('#intro');
    // cada caso devuelve el porcentaje de éxito del jugador que tiene el atributo cambiado
    const CASES = {
      pac: 'carrera al balón suelto contra un rival de 75 (gana)',
      dri: 'conduciendo (tú) recorta al llegar el defensa de la IA (conserva el balón)',
      def: 'defensa de la IA contra el que recorta (roba)',
      sho: 'tiro de la IA de 12 a 24 m contra portero de 75 (gol)',
      gk: 'portero contra tiros de 80 (no encaja)',
      pas: 'pase raso de 25 m con un rival cerca de la línea (llega)',
      pasAlto: 'pase alto de 35 m (llega al compañero)',
    };
    const N = { pac: 60, dri: 100, def: 100, sho: 160, gk: 160, pas: 120, pasAlto: 60 };
    const res = {};
    for (const key of Object.keys(CASES)) {
      res[key] = await pg.evaluate(([key, N]) => {
        const G = __game, L = G.lab; L.resetRoster(); L.play(); let s = 7; const rnd0 = Math.random; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
        const BASE = { pac: 75, dri: 75, sho: 75, pas: 75, def: 75, gk: 75, sta: 99, build: 1, height: 1 };
        const set = (p, a) => { Object.assign(p.info, BASE, a); p.sta = 1; delete p.info._fp; };
        const cut = (A, D) => { let kept = 0, stole = 0; L.setAutoplay(false); let sx = null;
          for (let i = 0; i < N; i++) { L.clear(); const { att, def } = L.situation({ a: [['FW', 14, (i % 5) - 2]], d: [['DF', 23, (i % 3) - 1]], gk: true }); const a = att[0], d = def[0];
            set(a, A); set(d, D); L.takeBall(a); L.setCtrl(a); L.play(); const fl = G.t.flip;
            if (sx === null) { L.stick(1, 0); G.step(0.3); sx = Math.sign(a.vx * fl) || 1; L.stick(0, 0); L.clear(); L.place(a, 14 * fl, a.z, fl > 0 ? 0 : Math.PI); L.takeBall(a); }
            L.stick(sx, 0); let res = null, cs = 0;
            for (let k = 0; k < 240 && !res; k++) {
              if (!cs && Math.hypot(a.x - d.x, a.z - d.z) < 2.6) { cs = (d.z - a.z) * fl > 0 ? -1 : 1; if (i % 2) cs = -cs; L.stick(sx * 0.6, cs * 0.8); }
              G.step(1 / 60); const ow = L.ball.owner;
              if (L.events.some(e => e.type === 'foul')) res = 'foul'; else if (ow && ow.team !== a.team) res = 'lost'; }
            L.stick(0, 0); if (!res) kept++; if (res === 'lost') stole++; if (G.state !== 'play') L.play(); }
          return { kept, stole }; };
        let ok = 0;
        if (key === 'pac') { L.setAutoplay(true); L.setCtrl(null); const out = {};
          for (const v of [60, 75, 95]) { let w = 0; for (let i = 0; i < N; i++) { L.clear(); const { att, def } = L.situation({ a: [['MF', -10, 0]], d: [['MF', 10, 0]], gk: false }); const a = att[0], d = def[0];
            set(a, { pac: v }); set(d, {}); const dist = 10 + (i % 5) * 4, z = (i % 5) - 2; L.place(a, -dist, z, 0); L.place(d, dist, z, Math.PI);
            const B = L.ball; B.owner = null; B.x = 0; B.z = z; B.y = 0.11; B.vx = B.vz = B.vy = 0; B.target = null; B.noPick = null; B.last = -1; L.play();
            let o = null; for (let k = 0; k < 360 && !o; k++) { G.step(1 / 60); o = B.owner; } if (o === a) w++; } out[v] = w / N; }
          Math.random = rnd0; L.resetRoster(); return out; }
        const out = {};
        for (const v of [60, 75, 95]) {
          if (key === 'dri') ok = cut({ dri: v }, {}).kept;
          else if (key === 'def') ok = cut({}, { def: v }).stole;
          else if (key === 'sho') { for (const t of L.teams) for (const q of t) if (q.role === 'FW') set(q, { sho: v }); ok = G.shotLab(N, 75, { min: 12, max: 24, ai: 1 }).goal; }
          else if (key === 'gk') { for (const t of L.teams) for (const q of t) if (q.role === 'FW') set(q, { sho: 80 }); ok = N - G.shotLab(N, v, { min: 12, max: 24, ai: 1 }).goal; }
          else if (key === 'pas') ok = G.passLab(N, v, { d: 25, def: 1 }).ok;
          else if (key === 'pasAlto') ok = G.passLab(N, v, { d: 35, lofted: 1 }).ok;
          out[v] = ok / N; L.resetRoster(); L.play();
        }
        Math.random = rnd0; return out;
      }, [key, N[key]]);
      const r = res[key], pc = x => (x * 100).toFixed(0).padStart(3) + ' %';
      console.log(`${key.padEnd(7)} 60:${pc(r[60])}  75:${pc(r[75])}  95:${pc(r[95])}   ${CASES[key]} (N=${N[key]})`);
    }
    // 95 se nota: al menos 8 puntos mejor que 60 (en el tiro, 6: el portero para la mayoría)
    for (const [k, r] of Object.entries(res)) assert.ok(r[95] >= r[60] + (k === 'sho' ? 0.06 : 0.08), `${k}: 95 (${r[95]}) no supera claramente a 60 (${r[60]})`);
    // y no es invencible: el de 95 sigue fallando a veces (el portero, encajando; el que regatea, perdiéndola)
    for (const [k, r] of Object.entries(res)) assert.ok(r[95] <= 0.97, `${k}: 95 es casi invencible (${r[95]})`);
    // 75 queda entre medias (con margen por el ruido de la muestra)
    for (const [k, r] of Object.entries(res)) assert.ok(r[75] >= r[60] - 0.06 && r[75] <= r[95] + 0.06, `${k}: 75 (${r[75]}) fuera de 60 (${r[60]}) – 95 (${r[95]})`);
    assert.deepEqual(errors, []);
    console.log('atributos: OK');
  } finally { if (browser) await browser.close(); server.kill('SIGKILL'); }
})().catch(e => { console.error(e); process.exitCode = 1; });
