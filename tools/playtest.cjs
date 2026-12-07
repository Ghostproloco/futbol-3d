// Partido jugado en tiempo real controlando al equipo local con TECLADO o con MULTITÁCTIL emulado (joystick y botón a
// la vez, eventos táctiles reales de Chromium). No llama a funciones internas para jugar: sólo lee el estado para
// decidir, como haría una persona mirando la pantalla, y registra lo que se ve y lo que pasa.
//   node tools/playtest.cjs [teclado|tactil] [segundos-reales] [carpeta-capturas]
const { chromium, devices } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const MODE = process.argv[2] || 'teclado', LIMIT = +(process.argv[3] || 420), OUT = process.argv[4] || '/tmp/playtest';
const PORT = 8800 + Math.floor(Math.random() * 90);
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 500));
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const ctx = MODE === 'tactil' ? await browser.newContext({ ...devices['iPhone 13 landscape'] }) : await browser.newContext({ viewport: { width: 844, height: 390 } });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
  const click = s => MODE === 'tactil' ? page.tap(s) : page.click(s);
  await click('#t-quick'); await click('#play'); await click('#kickoff'); await click('#intro');

  // ---------- manos: teclado o pantalla táctil ----------
  const cdp = MODE === 'tactil' ? await ctx.newCDPSession(page) : null;
  const rect = async s => { const b = await page.locator(s).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; };
  const J = MODE === 'tactil' ? await rect('#jbase') : null;
  const BTN = MODE === 'tactil' ? { pass: await rect('#b-pass'), shoot: await rect('#b-shoot'), sprint: await rect('#b-sprint') } : null;
  const touch = { stick: null, btn: null };      // puntos activos
  const sendTouch = async type => {
    const pts = [];
    if (touch.stick) pts.push({ x: touch.stick.x, y: touch.stick.y, id: 1, radiusX: 8, radiusY: 8, force: 1 });
    if (touch.btn) pts.push({ x: touch.btn.x, y: touch.btn.y, id: 2, radiusX: 8, radiusY: 8, force: 1 });
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  };
  const held = new Set();
  async function stick(x, z, sprint) {               // x: derecha, z: abajo de la pantalla; |v|<=1
    const m = Math.hypot(x, z);
    if (MODE === 'teclado') {
      const want = [];
      if (x > 0.35) want.push('ArrowRight'); if (x < -0.35) want.push('ArrowLeft');
      if (z > 0.35) want.push('ArrowDown'); if (z < -0.35) want.push('ArrowUp');
      if (sprint && m > 0.3) want.push('ShiftLeft');
      for (const k of [...held]) if (!want.includes(k)) { await page.keyboard.up(k); held.delete(k); }
      for (const k of want) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); }
      return;
    }
    if (m < 0.15) { if (touch.stick) { touch.stick = null; await sendTouch(touch.btn ? 'touchMove' : 'touchEnd'); } return; }
    const r = J.w * 0.42, k = Math.min(1, m) / m;
    const was = !!touch.stick; touch.stick = { x: J.x + x * k * r, y: J.y + z * k * r };
    await sendTouch(was ? 'touchMove' : 'touchStart');
  }
  async function press(btn, ms) {                     // btn: pass | shoot
    if (MODE === 'teclado') { const k = btn === 'pass' ? 'KeyJ' : 'KeyK'; await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); return; }
    touch.btn = BTN[btn]; await sendTouch('touchStart'); await page.waitForTimeout(ms);
    touch.btn = null; await sendTouch(touch.stick ? 'touchMove' : 'touchEnd');
  }

  // ---------- lo que ve la persona ----------
  const snap = () => page.evaluate(() => {
    const g = __game, B = g.ball, c = g.ctrl, cam = g.camera, V = cam.position.constructor, d = g.t.flip;
    const scr = (x, y, z) => { const v = new V(x, y, z).project(cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, on: Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.95 && v.z < 1 }; };
    const covers = [...document.querySelectorAll('#joy #jbase, #btns .b, #score, #radar')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect());
    const hidden = s => covers.some(r => s.x > r.left && s.x < r.right && s.y > r.top && s.y < r.bottom);
    const P = p => ({ n: p.name, x: p.x, z: p.z, vx: p.vx, vz: p.vz, f: p.face, r: p.role, st: p.stun });
    const bs = scr(B.x, B.y, B.z), cs = c ? scr(c.x, 1, c.z) : null;
    return { st: g.state, clock: g.t.clock, half: g.t.half, d, score: g.score, rest: !!g.restart, restTaker: g.restart && g.restart.taker && g.restart.taker.team,
      ball: { x: B.x, y: B.y, z: B.z, vx: B.vx, vz: B.vz, owner: B.owner ? B.owner.team : -1, ownerName: B.owner && B.owner.name, target: B.target && B.target.name },
      c: c && { ...P(c), has: B.owner === c }, mates: g.lab.teams[0].map(P), opps: g.lab.teams[1].map(P),
      view: { ball: bs.on, ballHidden: bs.on && hidden(bs), ctrl: cs && cs.on, ctrlHidden: cs && cs.on && hidden(cs), cam: [cam.position.x, cam.position.y, cam.position.z] },
      nev: g.lab.events.length };
  });

  // ---------- cerebro (decisiones de una persona razonable) ----------
  const hyp = Math.hypot;
  const segDist = (px, pz, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / L)); return hyp(px - ax - vx * t, pz - az - vz * t); };
  function bestPass(s) {
    const c = s.c, d = s.d; let best = null, bs = -1e9;
    for (const m of s.mates) {
      if (m.n === c.n || m.r === 'GK') continue;
      const L = hyp(m.x - c.x, m.z - c.z); if (L < 6 || L > 32) continue;
      let lane = 99; for (const o of s.opps) lane = Math.min(lane, segDist(o.x, o.z, c.x, c.z, m.x, m.z));
      let open = 99; for (const o of s.opps) open = Math.min(open, hyp(o.x - m.x, o.z - m.z));
      const prog = (m.x - c.x) * d;
      const sc = Math.min(lane, 4) * 1.2 + Math.min(open, 6) * 0.5 + prog * 0.12 - L * 0.03;
      if (lane > 1.8 && sc > bs) { bs = sc; best = { m, sc, lane, open }; }
    }
    return best;
  }
  const log = { mode: MODE, samples: 0, play: 0, ballOff: 0, ballHidden: 0, ctrlOff: 0, ctrlHidden: 0, camJerk: 0, maxCamStep: 0,
    passes: 0, shots: 0, tackles: 0, switches: 0, skills: 0, receptions: 0, lostOnReceive: 0, heavyOwn: 0, dribbleLosses: 0,
    restarts: 0, restartWait: [], issues: [], shotsAt: [], ev: {}, poss: [], passLog: [] };
  let lastCam = null, lastCamStep = 0, lastAct = 0, lastShot = 0, shotN = 0, lastShotPic = 0, picN = 0, lastPic = 0, freezeSince = null, recvAt = null;
  const issue = (kind, info) => { if (log.issues.filter(i => i.kind === kind).length < 12) log.issues.push({ kind, ...info }); };
  const pic = async name => { picN++; await page.screenshot({ path: path.join(OUT, `${String(picN).padStart(3, '0')}-${name}.png`) }); };

  const t0 = Date.now();
  while (Date.now() - t0 < LIMIT * 1000) {
    const s = await snap(); log.samples++;
    // eventos nuevos (para medir recepción y pérdidas del jugador humano)
    const evs = await page.evaluate(() => { const e = __game.lab.events.slice(); __game.lab.clear(); return e; });
    for (const e of evs) {
      log.ev[e.type] = (log.ev[e.type] || 0) + 1;
      const mine = s.mates.some(m => m.n === (e.who || e.by));
      if (log._pass && ['control', 'intercept', 'deflect', 'heavy', 'claim'].includes(e.type)) { const q = log._pass; q.res = (mine ? 'nuestro' : 'rival') + ':' + e.type + ((e.who || e.by) === q.to ? '(destinatario)' : ''); log.passLog.push(q); log._pass = null; }
      if (e.type === 'control' && s.c && e.who === s.c.n) { log.receptions++; recvAt = { t: Date.now(), n: e.who }; }
      if ((e.type === 'steal' || e.type === 'intercept') && !mine && recvAt && Date.now() - recvAt.t < 1500) { log.lostOnReceive++; issue('pierde_al_recibir', { t: s.clock.toFixed(1), by: e.by }); recvAt = null; }
      if (e.type === 'heavy' && s.c && e.who === s.c.n) { log.heavyOwn++; }
      if (e.type === 'save' || e.type === 'claim' || e.type === 'dive') { if (Date.now() - lastShotPic > 2500) { lastShotPic = Date.now(); await pic('portero-' + e.type); } }
    }
    if (s.st === 'end') { await pic('final'); break; }
    if (s.st === 'freeze') {
      if (!freezeSince) { freezeSince = Date.now(); log.restarts++; if (s.rest) await pic('saque'); }
      // nuestro saque: elegir pase (tras medio segundo, como una persona)
      if (s.restTaker === 0 && Date.now() - freezeSince > 700 && Date.now() - lastAct > 900) { lastAct = Date.now(); await stick(0, 0); await press('pass', 90); }
      if (Date.now() - freezeSince > 12000) issue('saque_largo', { t: s.clock.toFixed(1), taker: s.restTaker });
      await page.waitForTimeout(80); continue;
    }
    if (freezeSince) { log.restartWait.push(+((Date.now() - freezeSince) / 1000).toFixed(1)); freezeSince = null; }
    if (s.st !== 'play' || !s.c) { await stick(0, 0); await page.waitForTimeout(150); continue; }
    log.play++;
    // legibilidad
    if (!s.view.ball) log.ballOff++; if (s.view.ballHidden) log.ballHidden++;
    if (!s.view.ctrl) log.ctrlOff++; if (s.view.ctrlHidden) log.ctrlHidden++;
    if (lastCam) { const st = hyp(s.view.cam[0] - lastCam[0], s.view.cam[1] - lastCam[1], s.view.cam[2] - lastCam[2]); log.maxCamStep = Math.max(log.maxCamStep, st); if (Math.abs(st - lastCamStep) > 2.2) log.camJerk++; lastCamStep = st; }
    lastCam = s.view.cam;
    if (!s.view.ball && log.ballOff % 25 === 1) { issue('balon_fuera_de_camara', { t: s.clock.toFixed(1), ball: [s.ball.x.toFixed(0), s.ball.z.toFixed(0)] }); await pic('balon-fuera'); }
    if (s.view.ballHidden && log.ballHidden % 25 === 1) { issue('balon_tapado_por_controles', { t: s.clock.toFixed(1) }); await pic('balon-tapado'); }
    if (Date.now() - lastPic > 15000) { lastPic = Date.now(); await pic('juego'); }

    const c = s.c, d = s.d, gx = d * 52.5, B = s.ball;
    // posesiones del equipo humano: desde dónde, hasta dónde y cómo terminan
    if (B.owner === 0) { if (!log._pos) log._pos = { from: +(B.x * d).toFixed(0), max: B.x * d, t: s.clock, acts: [] }; log._pos.max = Math.max(log._pos.max, B.x * d); }
    else if (log._pos && B.owner === 1) { const q = log._pos; log.poss.push({ from: q.from, max: +q.max.toFixed(0), secs: +(s.clock - q.t).toFixed(1), end: (evs.find(e => ['steal','intercept','control'].includes(e.type)) || {}).type || 'perdida', acts: q.acts.join('') }); log._pos = null; }
    if (c.has) {
      const dg = hyp(gx - c.x, c.z), [no, nd] = s.opps.reduce((a, o) => { const k = hyp(o.x - c.x, o.z - c.z); return k < a[1] ? [o, k] : a; }, [null, 99]);
      const pass = bestPass(s);
      if (dg < 23 && Math.abs(c.z) < 17 && Date.now() - lastShot > 1200) {
        // tiro: apunta al palo lejano y carga según la distancia
        lastShot = Date.now(); shotN++; log.shots++;
        const az = c.z > 0 ? -1 : 1; await stick((gx - c.x) / dg * 0.6, az * 0.8, false);
        await press('shoot', 260 + dg * 12);
        await page.waitForTimeout(120); await pic('tiro'); await stick(0, 0); continue;
      }
      if (pass && (nd < 3.2 || pass.m.x * d > c.x * d + 8) && Date.now() - lastAct > 700) {
        lastAct = Date.now(); log.passes++; if (log._pos) log._pos.acts.push('P'); log._pass = { lane: +pass.lane.toFixed(1), open: +pass.open.toFixed(1), L: +hyp(pass.m.x - c.x, pass.m.z - c.z).toFixed(0), press: +nd.toFixed(1), x: +(c.x * d).toFixed(0), to: pass.m.n };
        const L = hyp(pass.m.x - c.x, pass.m.z - c.z); await stick((pass.m.x - c.x) / L, (pass.m.z - c.z) / L, false); await press('pass', L > 24 ? 320 : 90);
        if (log._pass) Object.assign(log._pass, await page.evaluate(() => { const B = __game.ball; return { real: B.target ? B.target.name : (B.owner ? 'sin-pase:' + B.owner.name : 'sin-objetivo'), vy: +B.vy.toFixed(1), v: +Math.hypot(B.vx, B.vz).toFixed(1), st: __game.state }; }));
        await page.waitForTimeout(60); continue;
      }
      // conducir: hacia la portería esquivando al rival más cercano por delante
      let tx = (gx - c.x) / dg, tz = -c.z / dg * 0.6;
      if (no && nd < 5 && (no.x - c.x) * d > -0.5) { const side = (no.z - c.z) >= 0 ? -1 : 1; tz += side * 0.9; tx *= 0.6; }
      if (no && nd < 2.2 && Date.now() - lastAct > 1500 && Math.random() < 0.3) { lastAct = Date.now(); log.skills++; if (log._pos) log._pos.acts.push('R'); if (MODE === 'teclado') { await page.keyboard.down('ShiftLeft'); await page.waitForTimeout(80); await page.keyboard.up('ShiftLeft'); held.delete('ShiftLeft'); } }
      await stick(tx, tz, nd > 6);
    } else {
      // defensa / balón suelto
      const owner = B.owner === 1 ? s.opps.find(o => o.n === B.ownerName) : null;
      let tx = B.x, tz = B.z;
      if (owner) { tx = owner.x - d * 1.2; tz = owner.z; }           // por el lado de la propia portería
      const dist = hyp(tx - c.x, tz - c.z), bd = hyp(B.x - c.x, B.z - c.z);
      const closerMate = s.mates.some(m => m.n !== c.n && m.r !== 'GK' && hyp(B.x - m.x, B.z - m.z) < bd - 6);
      if (closerMate && bd > 12 && Date.now() - lastAct > 1500) { lastAct = Date.now(); log.switches++; await stick(0, 0); await press('pass', 70); continue; }
      if (owner && bd < 1.5 && Date.now() - lastAct > 900) { lastAct = Date.now(); log.tackles++; await press('shoot', 70); continue; }
      await stick(dist > 0.6 ? (tx - c.x) / dist : 0, dist > 0.6 ? (tz - c.z) / dist : 0, dist > 6);
    }
    await page.waitForTimeout(70);
  }
  await stick(0, 0);
  const fin = await page.evaluate(() => ({ score: __game.score, state: __game.state, clock: +__game.t.clock.toFixed(0) }));
  delete log._pos; delete log._pass;
  const pct = k => +(100 * log[k] / Math.max(1, log.play)).toFixed(1);
  const res = { ...log, pct: { ballOff: pct('ballOff'), ballHidden: pct('ballHidden'), ctrlOff: pct('ctrlOff'), ctrlHidden: pct('ctrlHidden') }, fin, errors, realSeconds: Math.round((Date.now() - t0) / 1000) };
  fs.writeFileSync(path.join(OUT, 'informe.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res));
  await browser.close(); server.kill();
})();
