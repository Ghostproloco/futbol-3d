// Modo entrenamiento: se entra desde el menú, cada ejercicio es una situación del motor del partido (no una
// simulación aparte), el reloj no corre, el resultado se decide por lo que pasa en el campo y el intento se repite
// solo (o con ↻ / R). Cada ejercicio se juega BIEN con los mismos controles que una persona (lab.stick + lab.action)
// y QUIETO (sin tocar nada): bien debe salir alguna vez, quieto nunca.
// npm run test:training     (REPORT_ONLY=1 sólo informa)
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { SEEDED } = require('../tools/decisiones.cjs');
const SEED = +(process.env.SEED || 1);   // azar con semilla: el resultado no depende de la suerte de cada ejecución
const PORT = 8783;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser, failed = 0;
  const check = (name, ok, info) => { if (!ok) failed++; console.log((ok ? 'OK   ' : 'FALLA') + ' ' + name.padEnd(28) + ' ' + JSON.stringify(info)); };
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.__noStrike = true; });   // golpeo inmediato: estas pruebas miden el pase/tiro en el fotograma del botón (el armado se prueba en scenarios)
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game); await page.evaluate(() => document.getElementById("account-dialog")?.close());

    // 1) desde el menú: tarjeta → lista de ejercicios → empieza el primero
    await page.click('#t-train');
    const list = await page.evaluate(() => ({ vis: !document.getElementById('trainm').classList.contains('hide'), n: document.querySelectorAll('#trlist [data-dr]').length }));
    check('menu_lista', list.vis && list.n === 7, list);
    await page.click('#trlist [data-dr="0"]');
    const st = await page.evaluate(() => { const G = __game, L = G.lab, c0 = G.t.clock; G.step(3);
      return { state: G.state, bar: !document.getElementById('trainbar').classList.contains('hide'), hud: !document.getElementById('hud').classList.contains('hide'),
        players: L.teams[0].length + L.teams[1].length, clock: +(G.t.clock - c0).toFixed(2), score: getComputedStyle(document.getElementById('score')).display }; });
    check('empieza_con_motor', st.state === 'play' && st.bar && st.hud && st.players === 3 && st.clock === 0 && st.score === 'none', st);

    await page.evaluate(() => __game.lab.hold(true)); await page.evaluate(SEEDED(SEED));
    const res = await page.evaluate(async () => {
      const G = __game, L = G.lab, d = () => G.t.flip, W = (ax, z) => ({ x: ax * d(), z });
      const run = s => { for (let i = 0; i < Math.round(s * 60); i++) G.step(1 / 60); };
      const aim = (p, t) => { const dx = t.x - p.x, dz = t.z - p.z, m = Math.hypot(dx, dz) || 1; L.stick(dx / m, dz / m); };
      const tap = (kind, s = 0.05) => { L.action(kind + 'Down'); run(s); L.action(kind + 'Up'); };
      const S = () => L.train.S, att = i => S().att[i];
      // espera el resultado del intento (evento 'drill'); null si no llega
      const result = (s = 30) => { for (let i = 0; i < s * 60; i++) { const e = L.events.find(e => e.type === 'drill'); if (e) return e; G.step(1 / 60); } return null; };
      const PLAN = {
        conduccion: () => { // conduce hacia la portería; cuando un defensa está encima, regate (toque corto de SPRINT) hacia el lado libre
          let sk = -99;
          for (let i = 0; i < 16 * 60 && !L.events.some(e => e.type === 'drill'); i++) {
            const p = G.ctrl, near = S().def.filter(q => q.x * d() > p.x * d() - 1.5).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
            const side = near ? (near.z > p.z ? -1 : 1) : 0, dd = near ? Math.hypot(near.x - p.x, near.z - p.z) : 99;
            const rush = near ? -((near.vx * (near.x - p.x) + near.vz * (near.z - p.z)) / (dd || 1)) : 0;   // el defensor viene lanzado
            L.stick(d() * 0.8, Math.abs(p.z) > 12 ? -Math.sign(p.z) * 0.6 : dd < 7 ? side * 0.6 : 0); G.input.sprintBtn = dd > 8;   // sin irse a la banda
            if (dd < 2.7 && dd > 1.0 && rush > 1 && i - sk > 40) { sk = i; const fx = Math.cos(p.face), fz = Math.sin(p.face), sd = Math.sign((near.z - p.z) * fx - (near.x - p.x) * fz) > 0 ? -1 : 1; L.stick(-fz * sd + fx * 0.2, fx * sd + fz * 0.2); L.action('skill'); }   // recorte hacia el lado libre, de lado respecto a donde mira
            G.step(1 / 60); }
          G.input.sprintBtn = false; },
        pase: () => { for (let k = 0; k < 6 && !L.events.some(e => e.type === 'drill'); k++) {
            const o = G.ball.owner; if (!o || o.team !== 0) { run(0.3); continue; }
            const tgt = S().att.filter(q => q !== o).sort((a, b) => Math.hypot(b.x - S().def[0].x, b.z - S().def[0].z) - Math.hypot(a.x - S().def[0].x, a.z - S().def[0].z))[0];
            aim(o, tgt); tap('pass'); L.stick(0, 0); for (let i = 0; i < 240 && !(G.ball.owner && G.ball.owner !== o); i++) G.step(1 / 60); run(0.25); } },
        hueco: () => { run(0.5); aim(att(0), W(34, -6)); L.action('long', true); run(0.05); L.action('long', false); L.stick(0, 0); },
        centro: () => { aim(att(0), att(1)); L.action('cross', true); run(0.05); L.action('cross', false); L.stick(0, 0);   // remate de primeras al llegar
          for (let i = 0; i < 150; i++) { G.step(1 / 60); const b = G.ball, c = G.ctrl; if (b.owner) break;
            if (Math.hypot(b.x - c.x, b.z - c.z) < 4 && b.y < 2.6) { const gk = S().def.find(q => q.role === 'GK'), s = -Math.sign(gk.z - c.z || 1); L.stick(d() * 0.44, s * 0.9); tap('shoot', 0.3); break; } } L.stick(0, 0); },
        tiro: () => { L.stick(d(), 0); run(1.6); const gk = S().def[0], s = -Math.sign(gk.z - G.ctrl.z || 1);   // colocado al lado contrario del portero, con potencia
          L.stick(d() * 0.44, s * 0.9); tap('shoot', 0.4); L.stick(0, 0); },
        defensa: () => { const a = att(0); // se acerca cerrando el camino a portería y mete el pie cuando el balón está a su alcance
          for (let i = 0; i < 12 * 60 && !L.events.some(e => e.type === 'drill'); i++) { const b = G.ball, dist = Math.hypot(b.x - a.x, b.z - a.z);
            if (dist < 1.3 && a.tackleT <= 0 && a.recoverT <= 0) { aim(a, b); tap('shoot'); continue; } aim(a, { x: b.x - d() * 0.6, z: b.z }); G.step(1 / 60); } },
        regate: () => { // v115: conduce hacia el defensa; a ~2 m regatea hacia el lado libre y acelera
          let done = -1, out = 0;   // tras el regate sale en diagonal hacia el lado libre (0,6 s) y luego recto
          for (let i = 0; i < 10 * 60 && !L.events.some(e => e.type === 'drill'); i++) {
            const p = G.ctrl, q = S().def.find(x => x.role !== 'GK'), dd = Math.hypot(q.x - p.x, q.z - p.z);
            if (done < 0 && dd < 2.3 && G.ball.owner === p) { done = i; const fx = Math.cos(p.face), fz = Math.sin(p.face), sd = Math.sign((q.z - p.z) * fx - (q.x - p.x) * fz) > 0 ? -1 : 1; out = Math.sign(fx * sd) || 1; L.stick(-fz * sd + fx * 0.2, fx * sd + fz * 0.2); L.action('skill'); }
            else { L.stick(d(), done >= 0 && i - done < 36 ? out * 0.8 : 0); G.input.sprintBtn = done >= 0 && i - done > 20; } G.step(1 / 60); } G.input.sprintBtn = false; },
      };
      const out = {}, { DRILLS } = await import('./js/situations.js');
      for (let i = 0; i < DRILLS.length; i++) {
        const id = DRILLS[i].id, r = out[id] = { bien: 0, quieto: 0, n: id === 'centro' || id === 'conduccion' || id === 'regate' ? 10 : 6, porque: [] };   // (centro: el remate de primeras entra ~1 de cada 3; conducción: con el balón suelto el regate sale ~1 de cada 4; más intentos)
        L.trainStart(i);
        for (let k = 0; k < r.n; k++) {
          L.trainReset(); L.stick(0, 0); L.clear(); PLAN[id](); const e = result(); L.stick(0, 0);
          if (e && e.res === 'ok') r.bien++; r.porque.push(e ? e.why : 'sin resultado'); if (k === 0) r.ev = L.events.slice(0, 14).map(e => e.type + ':' + (e.by || e.who || '') + (e.kind ? '(' + e.kind + ')' : '')).join(' ');
          L.trainReset(); L.clear(); const q = result(); if (q && q.res === 'ok') r.quieto++; if (!q) r.quieto += 100;
          for (const x of [e, q]) if (x && x.res !== 'rep') { r.tips = r.tips || []; if (x.tip) r.tips.push(x.tip); else r.sinPorque = (r.sinPorque || 0) + 1; }
        }
        r.porque = [...new Set(r.porque)].join(' | ');
      }
      // repetición: tras un resultado el ejercicio vuelve solo a la posición inicial; ↻ también
      L.trainStart(4); const p0 = { x: G.ctrl.x, z: G.ctrl.z }; L.stick(0, 1); run(1); L.stick(0, 0);
      const moved = Math.hypot(G.ctrl.x - p0.x, G.ctrl.z - p0.z); document.getElementById('tr-again').click();
      const back = Math.hypot(G.ctrl.x - p0.x, G.ctrl.z - p0.z);
      L.clear(); const r0 = result(); run(2); const auto = Math.hypot(G.ctrl.x - p0.x, G.ctrl.z - p0.z) < 0.5 && !!G.ball.owner;
      out.repetir = { moved: +moved.toFixed(1), back: +back.toFixed(2), res: r0 && r0.why, auto, cuenta: document.getElementById('tr-score').textContent };
      return out;
    });
    for (const [id, r] of Object.entries(res)) {
      if (id === 'repetir') check('repetir', r.moved > 2 && r.back < 0.5 && r.auto && r.res, r);
      else check(id, r.bien >= 1 && r.quieto <= 1 && r.quieto < r.bien, r);   // quieto: el rival puede fallar solo alguna vez
    }
    // cada intento (bien o mal) explica por qué salió así, en la barra del ejercicio
    const tips = Object.entries(res).filter(([id]) => id !== 'repetir'), sinPorque = tips.reduce((a, [, r]) => a + (r.sinPorque || 0), 0);
    check('explica_cada_intento', sinPorque === 0, { sinPorque, ejemplos: [...new Set(tips.flatMap(([, r]) => r.tips || []))].slice(0, 8) });
    // salir: vuelve al menú y el siguiente partido normal no es entrenamiento
    await page.evaluate(() => document.getElementById('tr-list').click());
    const ex = await page.evaluate(() => ({ list: !document.getElementById('trainm').classList.contains('hide'), training: document.body.classList.contains('training') }));
    check('salir', ex.list && !ex.training, ex);
    check('sin_errores_js', errors.length === 0, { errors });
  } catch (e) { console.error(e); failed++; }
  finally { if (browser) await browser.close(); server.kill(); }
  console.log(JSON.stringify({ failed }));
  process.exit(process.env.REPORT_ONLY ? 0 : (failed ? 1 : 0));
})();
