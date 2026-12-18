// Escenarios forzados del partido con el motor real (sin atajos): contacto, robos, faltas, portero, cambio de
// jugador, dificultad y expulsiones. Cada escenario imprime métricas y comprueba el comportamiento esperado.
// npm run test:scenarios   (REPORT_ONLY=1 sólo imprime, sin fallar)
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const PORT = 8771;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser, failed = 0;
  const report = {};
  const check = (name, ok, info) => { report[name] = { ok, ...info }; if (!ok) failed++; console.log((ok ? 'OK   ' : 'FALLA') + ' ' + name + ' ' + JSON.stringify(info)); };
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    await page.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const FIREBASE_CONFIG=null;'}));
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.__noStrike = true; });   // golpeo inmediato: estas pruebas miden el pase/tiro en el fotograma del botón (el armado se prueba en scenarios)
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
    await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
    await page.evaluate(() => __game.step(1.5));
    // Utilidades dentro de la página
    await page.evaluate(() => {
      const L = __game.lab;
      window.S = {
        L,
        park(except) { // aparta y congela a todos menos a los indicados
          const all = [...L.teams[0], ...L.teams[1]];
          all.forEach((p, i) => { if (except.includes(p)) return; L.place(p, (i % 2 ? 40 : -40), -30 + i * 2.5); p.stun = 999; });
        },
        reset(dd) { L.resetRoster(); L.play(); L.setAutoplay(dd ?? true); L.clear(); const b = __game.ball; b.owner = null; b.vx = b.vy = b.vz = 0; b.y = 0.18; b.target = null; b.noPick = null; b.shot = false; b.offside = null; b.restartOrigin = null; },
        fw(t) { return L.teams[t].find(p => p.role === 'FW'); }, df(t) { return L.teams[t].find(p => p.role === 'DF'); }, gk(t) { return L.teams[t].find(p => p.role === 'GK'); },
      };
    });

    // 1. Balón raso muy rápido que pasa por un rival: no debe quedar controlado a 26 m/s como si nada
    const fast = await page.evaluate(() => {
      const r = { clean: 0, deflect: 0, through: 0, n: 0 };
      for (let k = 0; k < 20; k++) {
        S.reset(); const a = S.fw(0), b = S.df(1); S.park([a, b]);
        S.L.place(a, -5, 0, 0); S.L.place(b, 8, 0.25 * (k % 3 - 1), Math.PI);
        const ball = __game.ball; ball.x = -4.5; ball.z = 0; ball.y = 0.18; ball.vx = 26; ball.vz = 0; ball.vy = 0; ball.last = 0; ball.lastP = a; ball.noPick = a; ball.noPickT = 0.3;
        __game.step(0.6); r.n++;
        const ev = S.L.events.find(e => e.who === b.name || e.by === b.name);
        if (ev && ev.type === 'control' && ev.speed > 20) r.clean++; else if (ev) r.deflect++; else r.through++;
      }
      return r;
    });
    check('balon_rapido_no_se_controla_limpio', fast.clean === 0 && fast.through === 0, fast);

    // 2. Poseedor quieto protegiendo el balón y defensor CPU de frente durante 12 s: ni faltas sin contacto ni robos a distancia
    const shield = await page.evaluate(() => {
      const r = { fouls: 0, steals: 0, farSteals: 0, maxBallD: 0 };
      for (let k = 0; k < 4; k++) {
        S.reset(false); const a = S.fw(0), b = S.df(1); S.park([a, b]);
        S.L.place(a, 0, 0, Math.PI); S.L.place(b, -4, 0.5, 0); S.L.setCtrl(a); __game.input.x = __game.input.z = 0;
        S.L.takeBall(a); a.immune = 0;
        let prev = __game.ball.owner;
        for (let i = 0; i < 600; i++) {
          __game.step(1 / 60); const o = __game.ball.owner;
          if (o !== prev && o) { r.changes = (r.changes || 0) + 1; const ok = S.L.events.some(e => (e.who === o.name || e.by === o.name) && e.t >= -1); if (!ok) r.silent = (r.silent || 0) + 1; }
          prev = o; if (__game.state !== 'play') break;
        }
        for (const e of S.L.events) { if (e.type === 'foul') { r.fouls++; if (!e.contact) r.noContactFouls = (r.noContactFouls || 0) + 1; } if (e.type === 'steal') { r.steals++; r.maxBallD = Math.max(r.maxBallD, e.footD ?? e.ballD); if ((e.footD ?? e.ballD) > 0.56) r.farSteals++; } }
      }
      return r;
    });
    check('sin_faltas_ni_robos_a_distancia', shield.farSteals === 0 && !shield.silent && !shield.noContactFouls, shield);

    // 2b. Balón expuesto de cara al defensor CPU: debe poder robarlo limpiamente (con el pie en el balón)
    const exposed = await page.evaluate(() => {
      const r = { steals: 0, fouls: 0, trials: 6, t: [] };
      for (let k = 0; k < r.trials; k++) {
        S.reset(false); const a = S.fw(0), b = S.df(1); S.park([a, b]);
        const d = __game.t.flip;
        S.L.place(a, 0, 0, d > 0 ? 0 : Math.PI); S.L.place(b, d * 4, 0.3, d > 0 ? Math.PI : 0); S.L.setCtrl(a); __game.input.x = __game.input.z = 0;
        S.L.takeBall(a); a.immune = 0;
        for (let i = 0; i < 360; i++) { __game.step(1 / 60); if (S.L.events.some(e => e.type === 'steal' || e.type === 'foul')) { r.t.push(+(i / 60).toFixed(2)); break; } }
        for (const e of S.L.events) { if (e.type === 'steal') r.steals++; if (e.type === 'foul') r.fouls++; }
        if (__game.state !== 'play') S.L.play();
      }
      return r;
    });
    check('cpu_roba_balon_expuesto', exposed.steals >= 4, exposed);

    // 3. Plancha del usuario desde detrás del poseedor con el balón por delante: debe ser falta, no un robo al azar
    const slide = await page.evaluate(() => {
      const r = { steal: 0, foul: 0, none: 0 };
      for (let k = 0; k < 20; k++) {
        S.reset(false); const a = S.fw(1), u = S.df(0); S.park([a, u]);
        S.L.place(a, 0, 0, 0); S.L.takeBall(a); a.immune = 0; a.controlT = a.touchT = 0;
        __game.ball.x = 0.6; __game.ball.z = 0;
        S.L.place(u, -1.5, 0, 0); S.L.setCtrl(u); a.stun = 999; // el poseedor quieto
        S.L.startTackle(u, 'slide'); __game.step(0.7); a.stun = 0;
        const ev = S.L.events; if (ev.some(e => e.type === 'foul')) r.foul++; else if (ev.some(e => e.type === 'steal')) r.steal++; else r.none++;
      }
      return r;
    });
    check('plancha_por_detras_es_falta', slide.steal === 0 && slide.foul >= 18, slide);

    // 3b. ENTRADA (botón K) a media distancia y de frente: la persona se tira en plancha y gana el balón limpiamente
    const slideBtn = await page.evaluate(() => {
      const r = { slide: 0, steal: 0, foul: 0, n: 10 };
      for (let k = 0; k < r.n; k++) {
        S.reset(false); const a = S.fw(1), u = S.df(0); S.park([a, u]);
        S.L.place(a, 0, 0, Math.PI); S.L.takeBall(a); a.immune = 0; a.controlT = a.touchT = 0; a.stun = 999;
        __game.ball.x = -0.5; __game.ball.z = 0;
        S.L.place(u, -2.9 - k * 0.04, 0.2, 0); S.L.setCtrl(u); __game.input.x = __game.input.z = 0;
        __game.action('shootDown', true); __game.action('shootUp', false); __game.step(0.7); a.stun = 0;
        const ev = S.L.events; if (ev.some(e => e.type === 'tackle_start' && e.kind === 'slide')) r.slide++;
        if (ev.some(e => e.type === 'foul')) r.foul++; else if (ev.some(e => e.type === 'steal')) r.steal++;
      }
      return r;
    });
    check('boton_entrada_media_distancia_es_plancha_que_roba', slideBtn.slide === slideBtn.n && slideBtn.steal >= 8 && slideBtn.foul === 0, slideBtn);

    // 4. El mismo tiro repetido contra el mismo portero: el resultado no debe ser una lotería
    const keeper = await page.evaluate(() => {
      const out = {};
      for (const [name, z, y] of [['centro', 0.4, 0.6], ['media', 2.0, 1.0], ['escuadra', 3.3, 2.1]]) {
        const r = { save: 0, goal: 0, other: 0 };
        for (let k = 0; k < 16; k++) {
          S.reset(); const g = S.gk(1), a = S.fw(0), d = __game.t.flip; S.park([g, a]);
          g.stun = 0; S.L.place(g, d * 51.7, 0, d > 0 ? Math.PI : 0); g.react = 0; g.saveCd = 0; g.gkReady = true;
          S.L.place(a, d * 34, 0, d > 0 ? 0 : Math.PI);
          const ball = __game.ball, T = 0.75, tx = d * 52.5; ball.x = d * 34.5; ball.z = 0; ball.y = 0.18;
          ball.vx = (tx - ball.x) / T; ball.vz = z / T; ball.vy = (y - 0.18 + 4.9 * T * T) / T; ball.shot = true; ball.last = 0; ball.lastP = a; ball.noPick = a; ball.noPickT = 0.3;
          const s0 = __game.score[0]; __game.step(1.3);
          if (__game.score[0] > s0) { r.goal++; __game.score[0] = s0; } else if (S.L.events.some(e => e.type === 'save')) r.save++; else r.other++;
          if (__game.state !== 'play') S.L.play();
        }
        out[name] = r;
      }
      const g = S.gk(1); out.dbg = { gk: g.info && g.info.gk, w: __game.weather && __game.weather(), q: __game.lab.quality, diff: __game.lab.diff && __game.lab.diff.name };   // diagnóstico del fallo intermitente
      return out;
    });
    const consistent = ['centro', 'media', 'escuadra'].map(k => keeper[k]).every(r => Math.max(r.save, r.goal, r.other) >= 14);
    check('portero_consistente_mismo_tiro', consistent, keeper);
    check('portero_para_tiro_a_media_altura_cerca', keeper.media.save >= 14 && keeper.centro.save >= 15, keeper);

    // 4b. Rival delante del portero con el balón en las manos: no puede taparle el saque (regla 12) ni crear un bucle
    const gkHold = await page.evaluate(() => {
      const r = { trials: 8, released: 0, regrabs: 0 };
      for (let k = 0; k < r.trials; k++) {
        S.reset(true); const g = S.gk(0), f = S.fw(1), d = __game.t.flip; S.park([g, f]); g.stun = 0;
        S.L.place(g, -d * 47, 0, d > 0 ? 0 : Math.PI);
        S.L.takeBall(g, 'hands');
        let grabs = 0, freed = false;
        // el rival se queda plantado justo delante (como un humano que no se aparta)
        for (let i = 0; i < 360; i++) { S.L.place(f, -d * 45.8, 0.1 * (k % 3 - 1), d > 0 ? Math.PI : 0); __game.step(1 / 60); if (__game.ball.owner !== g) freed = true; }
        grabs = S.L.events.filter(e => e.type === 'control' && e.who === g.name).length - 1;
        if (freed) r.released++; r.regrabs += Math.max(0, grabs);
      }
      return r;
    });
    check('portero_saca_sin_bucle', gkHold.released === gkHold.trials && gkHold.regrabs === 0, gkHold);

    // 4c. Un amago de la CPU no congela al defensor humano: pierde el equilibrio pero sigue respondiendo
    const feint = await page.evaluate(() => {
      const r = { trials: 6, stunned: 0, tackled: 0 };
      for (let k = 0; k < r.trials; k++) {
        S.reset(false); const a = S.fw(1), u = S.df(0); S.park([a, u]);
        S.L.place(a, 0, 0, Math.PI); S.L.takeBall(a); a.stun = 0; a.skillCd = 0; a.sta = 1; a.info.dri = 95;
        S.L.place(u, -1.6, 0.6, 0, [3, 0]); S.L.setCtrl(u); __game.input.x = __game.input.z = 0;
        __game.startSkill(a); if (u.stun > 0) r.stunned++;
        __game.action('shootDown'); __game.step(0.6);
        if (S.L.events.some(e => e.type === 'tackle_start' && e.by === u.name)) r.tackled++;
      }
      return r;
    });
    // 4c'. Regate realista: el defensor de la IA nunca cae al suelo por un amago; un regateador normal no supera a
    //      quien espera de cara a 2,5 m si es claramente mejor defensor (v115: antes tampoco al de su nivel, y el regate
    //      no servía de nada), sí al de su nivel a la distancia justa, y sí al que se lanza hacia él
    const drib = await page.evaluate(() => {
      const one = (rushV, dri, def = 88) => {
        S.reset(false); const a = S.fw(0), o = S.df(1); S.park([a, o]);
        S.L.place(a, 0, 0, 0); S.L.takeBall(a); a.stun = 0; a.skillCd = 0; a.sta = 1; a.info.dri = dri; o.info.def = def;
        S.L.place(o, 2.5, 0, Math.PI, [-rushV, 0]); S.L.setCtrl(a); __game.input.x = 0; __game.input.z = 1;
        __game.startSkill(a); let maxStun = 0; for (let i = 0; i < 36; i++) { __game.step(1 / 60); maxStun = Math.max(maxStun, o.stun); }
        return { ok: a.skillOk, maxStun: +maxStun.toFixed(2) };
      };
      return { quieto: one(0, 78), igual_quieto: one(0, 78, 75), lanzado: one(5, 78), crack_quieto: one(0, 95) };
    });
    check('regate_sin_caidas_y_segun_el_defensor', !drib.quieto.ok && drib.igual_quieto.ok && drib.lanzado.ok && drib.igual_quieto.maxStun <= 0.25 && drib.quieto.maxStun <= 0.25 && drib.lanzado.maxStun <= 0.25 && drib.crack_quieto.maxStun <= 0.25, drib);

    check('amago_no_congela_al_humano', feint.stunned === 0 && feint.tackled === feint.trials, feint);

    // 4c. Pasar con el stick apretado (como hace una persona): el control salta al receptor y antes salía corriendo
    //     en la dirección del stick, alejándose del balón; el rival que cerraba llegaba primero. Visto jugando.
    const recv = await page.evaluate(() => {
      const run = (noAssist) => {
        const r = { ours: 0, theirs: 0, n: 0, huida: 0 };
        for (let k = 0; k < 6; k++) {
          S.reset(false); const L = S.L, d = __game.t.flip, a = L.teams[0].find(p => p.role === 'MF'), m = S.fw(0), o = S.df(1);
          S.park([a, m, o]); a.stun = m.stun = o.stun = 0;
          L.place(a, -24 * d, 0, d > 0 ? 0 : Math.PI); L.place(m, -6 * d, 1, 0); L.place(o, (-2 + k) * d, 4.5, 0);
          L.setCtrl(a); L.takeBall(a);
          const key = (t, code) => dispatchEvent(new KeyboardEvent(t, { code }));
          const arrow = d > 0 ? 'ArrowRight' : 'ArrowLeft';
          key('keydown', arrow); __game.step(0.1); key('keydown', 'KeyJ'); __game.step(1 / 60); key('keyup', 'KeyJ');   // pase real con el teclado
          L.clear(); r.n++;
          r.to = r.to || __game.ball.target && __game.ball.target.name === m.name ? 1 : 0;
          for (let i = 0; i < 150; i++) { if (noAssist) m.recvAssist = 0; __game.step(1 / 60); if (__game.ball.owner) break; }
          const ow = __game.ball.owner; if (ow && ow.team === 0) r.ours++; else r.theirs++;
          r.huida = Math.max(r.huida, +((m.x + 6 * d) * d).toFixed(1));     // metros que el receptor se alejó del pasador
        }
        dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowRight' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowLeft' })); return r;
      };
      return { con: run(false), sin: run(true) };
    });
    // 4d. Acción de primeras en cola: se ve encima del jugador, se ejecuta UNA vez al controlar y una falta o saque la borra
    const queue = await page.evaluate(() => {
      const setup = () => { S.reset(false); const L = S.L, d = __game.t.flip, a = L.teams[0].find(p => p.role === 'MF'), m = S.fw(0);
        S.park([a, m]); a.stun = m.stun = 0; L.place(a, -24 * d, 0, d > 0 ? 0 : Math.PI); L.place(m, -10 * d, 1, d > 0 ? Math.PI : 0);
        L.setCtrl(a); L.takeBall(a); __game.input.x = __game.input.z = 0; __game.action('passDown', true); __game.action('passUp', false); __game.step(0.15); return { L, m }; };
      const r = {};
      let { L, m } = setup();
      __game.action('passDown', true); __game.action('passUp', false);              // pase de primeras preparado durante el viaje
      const lbl = document.getElementById('qlbl');
      for (let i = 0; i < 3; i++) __game.step(1 / 60);
      r.preparado = L.queued.first; __game.lab.renderTag && __game.lab.renderTag(); r.visible = !lbl.classList.contains('hide') ? lbl.textContent : null; r.ctrl = __game.ctrl === m;
      L.clear(); for (let i = 0; i < 150; i++) { __game.step(1 / 60); if (L.events.filter(e => e.type === 'pass').length) break; }
      r.ejecutado = L.events.filter(e => e.type === 'first_time').length; __game.step(0.5); r.otraVez = L.events.filter(e => e.type === 'first_time').length; r.despues = L.queued.first;
      ({ L, m } = setup()); __game.action('shootDown', true);
      r.tiroPreparado = L.queued.first; __game.t.freeKick(1, 0, 0, 'FALTA'); r.trasFalta = L.queued.first; __game.action('shootUp', false);
      __game.step(0.1); __game.lab.renderTag(); r.visibleTrasFalta = !lbl.classList.contains('hide');
      return r;
    });
    check('accion_de_primeras_una_vez_visible_y_se_borra', queue.preparado === 'pass' && /PRIMERAS/.test(queue.visible || '') && queue.ejecutado === 1 && queue.otraVez === 1 && queue.despues === null
      && queue.tiroPreparado === 'shot' && queue.trasFalta === null && !queue.visibleTrasFalta, queue);

    check('receptor_va_al_balon_con_stick_apretado', recv.con.ours >= 5 && recv.con.huida < 1 && recv.sin.huida > 3, recv);

    // 5. Dificultad: el mismo jugador de la CPU no debe correr más en Difícil que en Normal
    const speeds = await page.evaluate(() => {
      const out = [];
      for (const di of [1, 2]) {
        S.reset(); S.L.setDiff(di); const a = S.fw(1); S.park([a]); a.stun = 0; a.sta = 1;
        S.L.place(a, 0, 0, 0); __game.ball.x = 48; __game.ball.z = 0; let m = 0;
        for (let i = 0; i < 180; i++) { __game.step(1 / 60); m = Math.max(m, Math.hypot(a.vx, a.vz)); }
        out.push(+m.toFixed(2));
      }
      S.L.setDiff(1); return out;
    });
    check('dificultad_sin_ventaja_fisica', Math.abs(speeds[0] - speeds[1]) < 0.05, { normal: speeds[0], dificil: speeds[1] });

    // 6. Cambio de jugador hacia donde apunta el stick
    const sw = await page.evaluate(() => {
      S.reset(false); const L = S.L, t0 = L.teams[0], a = S.fw(1);
      const field = t0.filter(p => p.role !== 'GK');
      field.forEach((p, i) => L.place(p, -10 + (i % 3) * 4, -25 + i * 5));
      L.place(a, 0, 0, Math.PI); L.takeBall(a);
      const cur = field[2]; L.place(cur, -2, 2); L.setCtrl(cur);
      const left = field[0]; L.place(left, -6, -24);             // lejos pero exactamente hacia donde apunta el stick
      L.place(field[1], 1.5, 3);                                 // el más cercano al balón está al lado contrario
      __game.input.x = 0; __game.input.z = -1;
      L.switchPlayer(); const got = __game.ctrl; __game.input.z = 0;
      const dz = got.z - cur.z, dx = got.x - cur.x;
      return { from: cur.name, to: got.name, dir: +(Math.atan2(dz, dx) * 180 / Math.PI).toFixed(0) };
    });
    check('cambio_sigue_el_stick', sw.dir < -45 && sw.dir > -135, sw);

    // 7. Expulsión de un defensa: la línea defensiva se recompone con cuatro
    const red = await page.evaluate(() => {
      S.reset(); const L = S.L, t1 = L.teams[1];
      const dfs = t1.filter(p => p.role === 'DF'); L.sendOff(dfs[1]);
      __game.step(0.1); L.play(); __game.ball.owner = null;
      const own = S.fw(0); L.takeBall(own); __game.step(4);
      const d = -__game.t.flip;   // dirección de ataque del equipo 1
      const backs = L.teams[1].filter(p => p.role !== 'GK').sort((a, b) => a.x * d - b.x * d).slice(0, 4);
      const spread = Math.max(...backs.map(p => p.z)) - Math.min(...backs.map(p => p.z));
      return { n: L.teams[1].length, roles: L.teams[1].map(p => p.role).join(''), backZSpread: +spread.toFixed(1), defenders: L.teams[1].filter(p => p.role === 'DF').length };
    });
    check('expulsion_recompone_defensa', red.defenders >= 4, red);

    // Tiros especiales (gesto al soltar TIRO): raso va bajo, vaselina sube por encima del portero, rosca curva hacia dentro
    const kinds = await page.evaluate(() => {
      const out = {};
      for (const [style, kind] of [[null, 'normal'], ['down', 'low'], ['up', 'chip'], ['side', 'finesse']]) {
        const r = out[kind] = { n: 6, maxY: 0, yGoal: 0, bend: 0, goals: 0, kindOk: 0 };
        for (let k = 0; k < r.n; k++) {
          S.reset(false); const a = S.fw(0), g = S.gk(1); S.park([a, g]);
          const d = Math.sign(g.home.x) || 1, HL = 52.5;
          S.L.place(a, d * (HL - 18), 7, d > 0 ? 0 : Math.PI); S.L.place(g, d * (HL - 6), 30, d > 0 ? Math.PI : 0); g.stun = 0;   // portero apartado: aquí se mide la trayectoria (el portero ya para estas roscas)
          S.L.takeBall(a); a.immune = 0; a.controlT = a.touchT = 0; S.L.setCtrl(a); __game.input.x = __game.input.z = 0;
          __game.action('shootDown'); __game.step(0.25); __game.action('shootUp', false, style);
          const b = __game.ball, z0 = b.z, x0 = b.x, vx0 = b.vx, vz0 = b.vz; let maxY = 0, yG = null, zG = null;
          for (let i = 0; i < 150; i++) { __game.step(1 / 60); maxY = Math.max(maxY, b.y); if (yG === null && Math.abs(b.x) > HL - 0.2) { yG = b.y; zG = b.z; } if (b.owner) break; }
          const ev = S.L.events.find(e => e.type === 'shot'); if (ev && ev.kind === kind) r.kindOk++;
          if (yG !== null) { const zLine = z0 + vz0 / vx0 * ((Math.sign(vx0) * (HL - 0.2)) - x0); r.bend += Math.abs(zG - zLine); r.yGoal += yG; }
          r.maxY += maxY; if (__game.score[0] > 0) r.goals++;
          __game.score[0] = 0;
        }
        r.maxY = +(r.maxY / r.n).toFixed(2); r.yGoal = +(r.yGoal / r.n).toFixed(2); r.bend = +(r.bend / r.n).toFixed(2);
      }
      return out;
    });
    check('tiros_especiales', kinds.low.kindOk === 6 && kinds.chip.kindOk === 6 && kinds.finesse.kindOk === 6 && kinds.low.maxY < 0.9 && kinds.chip.maxY > 2.8 && kinds.finesse.bend > 0.8 && kinds.normal.bend < 0.3, kinds);
    // Pases especiales: abajo = raso fuerte (más rápido), arriba en AL HUECO = por encima de la defensa; gesto en el campo = regate
    const passes = await page.evaluate(() => {
      const one = (kind, style) => {
        S.reset(false); const a = S.fw(0), m = S.L.teams[0].find(p => p.role === 'MF'), dfn = S.df(1); S.park([a, m, dfn]);
        const d = Math.sign(S.gk(1).home.x) || 1;
        S.L.place(a, 0, 0, d > 0 ? 0 : Math.PI); S.L.place(m, d * 16, 3, d > 0 ? 0 : Math.PI); S.L.place(dfn, d * 9, 2, d > 0 ? Math.PI : 0);
        S.L.takeBall(a); a.controlT = a.touchT = 0; S.L.setCtrl(a); S.L.stick(d, 0.15); __game.step(1 / 60);
        if (kind === 'pass') { __game.action('passDown'); __game.step(0.05); __game.action('passUp', false, style); }
        else { __game.action('long', true); __game.step(0.05); __game.action('long', false, style); }
        S.L.stick(0, 0); const b = __game.ball, v = Math.hypot(b.vx, b.vz); let maxY = 0; for (let i = 0; i < 60; i++) { __game.step(1 / 60); maxY = Math.max(maxY, b.y); }
        return { v: +v.toFixed(1), maxY: +maxY.toFixed(2) };
      };
      const r = { normal: one('pass', null), driven: one('pass', 'down'), through: one('long', null), lobThrough: one('long', 'up') };
      S.reset(false); const a = S.fw(0); S.park([a]); S.L.place(a, 0, 0, 0); S.L.takeBall(a); a.controlT = a.touchT = 0; a.skillCd = 0; S.L.setCtrl(a);
      __game.action('skill', true, { x: 0, z: 1 }); r.gesture = { type: a.skillType, t: +a.skillT.toFixed(2) };
      return r;
    });
    check('pases_especiales_y_regate_con_gesto', passes.driven.v > passes.normal.v + 2 && passes.lobThrough.maxY > 2 && passes.through.maxY < 1 && passes.gesture.t > 0 && passes.gesture.type === 'croq', passes);
    // Gestos en 8 direcciones: trallazo y trivela, pared, cambio de juego, tacón y los 5 regates de SPRINT arrastrado
    const g8 = await page.evaluate(() => {
      const r = {}, d = Math.sign(S.gk(1).home.x) || 1, F = d > 0 ? 0 : Math.PI;
      const shot = style => { S.reset(false); const a = S.fw(0); S.park([a, S.gk(1)]); S.L.place(a, d * 32, 4, F); S.L.takeBall(a); a.controlT = a.touchT = 0; S.L.setCtrl(a); S.L.clear();
        __game.action('shootDown'); __game.step(0.3); __game.action('shootUp', false, style); const b = __game.ball; const v = Math.hypot(b.vx, b.vz);
        const e = S.L.events.find(x => x.type === 'shot'); return { kind: e && e.kind, v: +v.toFixed(1) }; };
      r.power = shot('dup'); r.trivela = shot('ddown'); r.normal = shot(null);
      // pared: pase a un compañero cerca, se la devuelve de primeras al pasador
      { S.reset(false); const a = S.fw(0), m = S.L.teams[0].find(p => p.role === 'MF'); S.park([a, m]);
        S.L.place(a, 0, 0, F); S.L.place(m, d * 10, 6, F + Math.PI); S.L.takeBall(a); a.controlT = a.touchT = 0; S.L.setCtrl(a); S.L.stick(d, 0.6); __game.step(1 / 60); S.L.clear();
        __game.action('passDown'); __game.step(0.05); __game.action('passUp', false, 'side'); S.L.stick(0, 0);
        for (let i = 0; i < 240 && !(__game.ball.target === a); i++) __game.step(1 / 60);
        r.wall = { back: __game.ball.target === a, ev: S.L.events.filter(e => ['pass', 'pass_style', 'first_time', 'control'].includes(e.type)).map(e => e.type + (e.style ? ':' + e.style : '') + (e.kind ? ':' + e.kind : '')) }; }
      // cambio de juego
      { S.reset(false); const a = S.L.teams[0].find(p => p.role === 'MF'); S.park([a]); S.L.place(a, 0, -14, F); S.L.takeBall(a); a.controlT = a.touchT = 0; S.L.setCtrl(a); S.L.clear();
        __game.action('passDown'); __game.step(0.05); __game.action('passUp', false, 'dup'); const t = __game.ball.target; let maxY = 0; for (let i = 0; i < 40; i++) { __game.step(1 / 60); maxY = Math.max(maxY, __game.ball.y); }
        r.sw = { to: t && +t.z.toFixed(0), maxY: +maxY.toFixed(1) }; }
      // tacón
      { S.reset(false); const a = S.fw(0), m = S.L.teams[0].find(p => p.role === 'MF'); S.park([a, m]); S.L.place(a, 0, 0, F); S.L.place(m, -d * 8, 1, F); S.L.takeBall(a); a.controlT = a.touchT = 0; S.L.setCtrl(a); S.L.clear();
        __game.action('passDown'); __game.step(0.05); __game.action('passUp', false, 'ddown'); r.heel = { to: __game.ball.target === m, anim: a.heelT > 0 }; }
      // regates de SPRINT arrastrado con un rival delante a 2 m
      r.moves = {};
      for (const mv of ['up', 'down', 'side', 'dup', 'ddown']) { S.reset(false); const a = S.fw(0), o = S.df(1); S.park([a, o]);
        S.L.place(a, d * 20, 0, F); S.L.place(o, d * 22, 0, F + Math.PI); S.L.takeBall(a); a.controlT = a.touchT = 0; a.skillCd = 0; S.L.setCtrl(a); S.L.clear();
        __game.action('skill', true, { move: mv, x: 0, z: 0 }); const type = a.skillType, t = a.skillT; for (let i = 0; i < 70; i++) __game.step(1 / 60);
        const ev = S.L.events.find(e => e.type === 'skill'); r.moves[mv] = { type, t: +t.toFixed(2), ok: ev && ev.ok, owner: __game.ball.owner ? __game.ball.owner.team : null }; }
      return r;
    });
    check('gestos_8_direcciones', g8.power.kind === 'power' && g8.power.v > g8.normal.v && g8.trivela.kind === 'trivela' && g8.wall.back && Math.abs(g8.sw.to) > 8 && g8.sw.maxY > 2 && g8.heel.to && g8.heel.anim
      && ['rainbow', 'fake', 'roulette', 'elastico', 'nutmeg'].every((t, i) => g8.moves[['up', 'down', 'side', 'dup', 'ddown'][i]].type === t), g8);
    // Golpeo con armado: el balón sale tras ver la pierna atrás y adelante (tiro ~0,17 s, pase ~0,11 s), y mientras se
    // carga el pase o el tiro se ve la flecha del camino (raso blanco, bombeado azul, tiro amarillo)
    const armado = await page.evaluate(() => {
      window.__noStrike = false; const r = {};
      const setup = () => { S.reset(false); const a = S.fw(0), m = S.L.teams[0].find(p => p.role === 'MF'); S.park([a, m]); m.stun = 0;
        S.L.place(a, 20 * __game.t.flip, 0, 0); S.L.place(m, 32 * __game.t.flip, 0, 0); S.L.setCtrl(a); S.L.takeBall(a); a.immune = 0; __game.input.x = __game.input.z = 0; S.L.stick(__game.t.flip, 0); return a; };
      for (const k of ['shot', 'pass']) {
        const a = setup(), D = k === 'shot' ? 'shootDown' : 'passDown', U = k === 'shot' ? 'shootUp' : 'passUp';
        __game.action(D, true); __game.step(0.1); S.L.drawNow(); const arrow = S.L.marks.traj, col = S.L.marks.trajCol;
        __game.action(U, false);
        const ev0 = S.L.events.filter(e => e.type === k).length, own0 = __game.ball.owner === a;
        __game.step(1 / 60); __game.step(1 / 60); const swing = a.swingK;
        __game.step(0.3); const ev1 = S.L.events.filter(e => e.type === k).length;
        r[k] = { arrow, col, ev0, own0, swing: +(swing || 0).toFixed(2), ev1, follow: +(a.kickT || a.passT || 0).toFixed(2) };
      }
      window.__noStrike = true; return r;
    });
    check('golpeo_con_armado_y_flechas', ['shot', 'pass'].every(k => armado[k].arrow && armado[k].ev0 === 0 && armado[k].own0 && armado[k].swing > 0 && armado[k].ev1 === 1)
      && armado.shot.col === 0xffd23c && armado.pass.col === 0xffffff, armado);

    // Descanso: no sigue solo; «Cambios» abre el campo con cartas: titular + suplente = cambio; dos titulares = cambio de puesto
    await page.evaluate(() => { S.reset(false); __game.t.startHalftime(); __game.step(9); });
    const ht0 = await page.evaluate(() => ({ state: __game.state, visible: !document.getElementById('htm').classList.contains('hide') }));
    await page.click('#ht-subs');
    const nCards = await page.locator('#subview .pitch .mc').count(), nBench = await page.locator('#subview .subs .mc').count();
    const before = await page.evaluate(() => __game.lab.teams[0].map(q => q.name + '#' + q.idx).join(','));
    await page.click('#subview .pitch .mc[data-slot="9"]'); await page.click('#subview .subs .mc >> nth=1');
    await page.click('#subview .pitch .mc[data-slot="5"]'); await page.click('#subview .pitch .mc[data-slot="6"]');
    const after = await page.evaluate(() => __game.lab.teams[0].map(q => q.name + '#' + q.idx).join(','));
    await page.click('#subclose'); await page.click('#ht-go'); await page.evaluate(() => __game.step(2));
    const ht1 = await page.evaluate(() => ({ state: __game.state, half: __game.t.half }));
    const diff = before.split(',').filter(x => !after.split(',').includes(x));
    check('descanso_con_cambios_en_el_campo', ht0.state === 'half' && ht0.visible && nCards === 11 && nBench > 0 && diff.length === 3 && ht1.half === 2,
      { ht0, nCards, nBench, cambiados: diff, ht1 });

    // v80: entrada de pie de lado al conductor: si llega al balón, lo roba (antes casi siempre falta); por detrás sigue siendo falta
    const sidePoke = await page.evaluate(() => {
      const G = __game, L = G.lab; L.setAutoplay(false); const out = {};
      for (const [ang, name] of [[Math.PI / 2, 'lado'], [Math.PI, 'detras']]) {
        const o = { steal: 0, foul: 0, miss: 0 };
        for (let i = 0; i < 12; i++) {
          L.clear(); const { att, def } = L.situation({ a: [['MF', -10, 0]], d: [['FW', 0, 0]], gk: false });
          const me = att[0], c = def[0], d = G.t.flip; L.takeBall(c); c.face = d > 0 ? Math.PI : 0; const dist = 0.9 + ((i * 37) % 7) / 10, dir = c.face + ang;
          L.place(me, c.x + Math.cos(dir) * dist, c.z + Math.sin(dir) * dist, dir + Math.PI); L.setCtrl(me); L.stick(0, 0); G.step(0.05 + ((i * 13) % 5) / 40);
          L.action('shootDown', true); G.step(0.02); L.action('shootDown', false); for (let k = 0; k < 45; k++) G.step(1 / 60);
          const ev = L.events; if (ev.some(e => e.type === 'steal')) o.steal++; else if (G.state !== 'play' || ev.some(e => e.type === 'foul')) o.foul++; else o.miss++;
          if (G.state !== 'play') L.play();
        }
        out[name] = o;
      }
      L.resetRoster(); L.play();   // las faltas repetidas sacan tarjetas: deja la plantilla como estaba
      return out;
    });
    check('entrada_de_pie_de_lado_roba_sin_falta', sidePoke.lado.steal > sidePoke.lado.foul && sidePoke.lado.foul <= 3 && sidePoke.detras.foul >= 8, sidePoke);
    // v114: la misma entrada con VARIACIONES (los dos lados, ángulo ±0,2 rad, distancia 0,9-1,5 m y momento distintos; la
    // de arriba son 12 posiciones fijas). Con variaciones, de lado se falla mucho más de lo que se roba (pendiente, ver
    // NOTAS v114), pero por detrás sigue siendo falta casi siempre y de lado bastante menos.
    const sidePokeVar = await page.evaluate(() => {
      const G = __game, L = G.lab; L.setAutoplay(false); const out = {}; let s = 4242; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (const [ang, name] of [[Math.PI / 2, 'lado'], [Math.PI, 'detras']]) {
        const o = { steal: 0, foul: 0, miss: 0 };
        for (let i = 0; i < 30; i++) {
          L.clear(); const { att, def } = L.situation({ a: [['MF', -10, 0]], d: [['FW', 0, 0]], gk: false });
          const me = att[0], c = def[0], d = G.t.flip; L.takeBall(c); c.face = d > 0 ? Math.PI : 0;
          const dist = 0.9 + R() * 0.6, dir = c.face + ang * (i % 2 ? 1 : -1) + (R() - 0.5) * 0.4;
          L.place(me, c.x + Math.cos(dir) * dist, c.z + Math.sin(dir) * dist, dir + Math.PI); L.setCtrl(me); L.stick(0, 0); G.step(0.05 + R() * 0.12);
          L.action('shootDown', true); G.step(0.02); L.action('shootDown', false); for (let k = 0; k < 45; k++) G.step(1 / 60);
          const ev = L.events; if (ev.some(e => e.type === 'steal')) o.steal++; else if (G.state !== 'play' || ev.some(e => e.type === 'foul')) o.foul++; else o.miss++;
          if (G.state !== 'play') L.play();
          if (i % 10 === 9) { L.resetRoster(); L.play(); }
        }
        out[name] = o;
      }
      L.resetRoster(); L.play(); return out;
    });
    check('entrada_de_lado_con_variaciones_menos_falta_que_por_detras', sidePokeVar.detras.foul >= 18 && sidePokeVar.lado.foul * 2 <= sidePokeVar.detras.foul && sidePokeVar.detras.steal <= 2, sidePokeVar);

    // v79: barrera según distancia y ángulo, tapando el palo cercano, y el humano que defiende la cambia con 🧱
    const wallT = await page.evaluate(() => {
      const G = __game, L = G.lab; L.setAutoplay(false); L.clear();
      const d1 = -G.t.flip, wallOf = () => G.players.filter(q => q.wall);
      const at = (dx, z) => { G.t.freeKick(1, d1 * (52.5 - dx), z, 'FALTA'); G.step(1.2); const w = wallOf(); return { n: w.length, z: w.map(q => +q.z.toFixed(1)), x: w.map(q => +q.x.toFixed(1)) }; };
      const central = at(19, 0), wide = at(24, 20), side = at(22, -10);
      L.hold(true); return { central, wide, side };
    });
    await page.waitForTimeout(300);
    Object.assign(wallT, await page.evaluate(() => {
      const G = __game, wallOf = () => G.players.filter(q => q.wall), btn = document.getElementById('restart-wall'), shown = !btn.classList.contains('hide');
      const before = wallOf().length; btn.click(); G.step(0.05); const after = wallOf().length;
      return { shown, before, after, state: G.state };
    }));
    await page.waitForTimeout(300);
    wallT.label = await page.evaluate(() => { const l = document.getElementById('restart-wall-n').textContent; __game.lab.hold(false); return l; });
    check('barrera_por_distancia_y_palo_cercano', wallT.central.n >= 4 && wallT.wide.n <= 3 && wallT.side.z.every(z => z < 0) && Math.min(...wallT.side.z) < -6 && wallT.shown && wallT.after === (wallT.before >= 5 ? 2 : wallT.before + 1) && +wallT.label === wallT.after, wallT);

    // v78: con el balón en el centro del campo, el delantero se ofrece al hombro del último defensa (antes, 4-7 m por detrás)
    const shoulder = await page.evaluate(() => {
      const G = __game, L = G.lab; L.play(); L.setAutoplay(false); L.clear();
      const { att, def } = L.situation({ a: [['MF', -2, 0], ['FW', 4, 3], ['MF', -8, -12]], d: [['DF', 20, -7], ['DF', 20, 7], ['MF', 8, 0]], gk: true });
      const c = att[0], fw = att[1], d = G.t.flip; L.setCtrl(c); L.stick(0, 0); L.takeBall(c);
      G.step(3);
      const xs = def.filter(q => q.role !== 'GK').map(q => q.x * d).concat(def.filter(q => q.role === 'GK').map(q => q.x * d)).sort((a, b) => b - a);
      const line = xs[1];
      return { line: +line.toFixed(1), fw: +(fw.x * d).toFixed(1), gap: +(line - fw.x * d).toFixed(1), own: G.ball.owner && G.ball.owner.name === c.name };
    });
    check('delantero_al_hombro_del_ultimo_defensa', shoulder.own && shoulder.gap > -0.5 && shoulder.gap < 3, shoulder);

    check('sin_errores_js', errors.length === 0, { errors: errors.slice(0, 3) });
  } catch (e) { console.error(e); failed++; }
  finally { if (browser) await browser.close(); server.kill(); }
  console.log(JSON.stringify({ failed }, null, 0));
  process.exit(failed && !process.env.REPORT_ONLY ? 1 : 0);
})();
