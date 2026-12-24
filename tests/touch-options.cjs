// v117: controles táctiles con dedos de verdad (eventos táctiles del navegador, varios a la vez) en una pantalla de 844x390:
// tipos de joystick, sensibilidad, zona muerta, esprintar por el borde, multitáctil, dedos perdidos, cola de acciones y editor.
// npm run test:touch-options   (SHOTS=<carpeta> guarda capturas de los ajustes)
const { chromium } = require('playwright'); const { spawn } = require('node:child_process'); const path = require('node:path');
const PORT = 8796, W = 844, H = 390, SHOTS = process.env.SHOTS;
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let b, failed = 0; const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'OK   ' : 'FALLA') + ' ' + n + ' ' + JSON.stringify(info)); };
  try {
    await new Promise(r => setTimeout(r, 600));
    b = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOTS ? 2 : 1 }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.route('**/js/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export const FIREBASE_CONFIG=null;' }));
    // partida guardada de antes: sin opciones de joystick (con basura) y con un botón movido y sin transparencia
    await pg.addInitScript(() => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('gl_joy', '{roto'); localStorage.setItem('gl_layout', JSON.stringify({ 'b-long': { dx: -10, dy: 0, s: 1.1 } })); } });
    // en el partido la simulación se avanza a mano (__game.step): con __slow el dibujo va a 1 imagen/s y la prueba no espera a la GPU por software
    await pg.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__slow ? setTimeout(() => raf(f), 1000) : raf(f); });
    const boot = async () => { await pg.goto(`http://127.0.0.1:${PORT}`); await pg.waitForFunction(() => !!window.__game, null, { timeout: 120000 }); await pg.evaluate(() => document.getElementById('account-dialog')?.close()); };
    await boot();
    const shot = async n => { if (!SHOTS) return; const s = await pg.evaluate(() => { const s = !!window.__slow; window.__slow = false; return s; }); await pg.waitForTimeout(1600); await pg.screenshot({ path: path.join(SHOTS, n + '.png') }); await pg.evaluate(s => { window.__slow = s; }, s); };
    const E = (f, a) => pg.evaluate(f, a);

    // ---------- Ajustes ----------
    const d0 = await E(() => ({ joy: __game.lab.joyOpts(), lay: __game.lab.layoutState() }));
    check('partida_antigua_no_se_rompe', d0.joy.mode === 'flotante' && d0.joy.sens === 'media' && d0.joy.dead === 'media' && d0.joy.rim === false && d0.joy.scheme === 'avanzado' && d0.lay['b-long'].dx === -10 && d0.lay['b-long'].s === 1.1, d0);
    await pg.tap('#h-set'); await pg.waitForSelector('#o-joy', { state: 'visible', timeout: 8000 });
    await E(() => document.getElementById('o-joy').scrollIntoView({ block: 'center' })); await shot('ajustes-1');
    await E(() => document.getElementById('o-lay').scrollIntoView({ block: 'center' })); await shot('ajustes-2');
    // en la pantalla más estrecha (iPhone SE en vertical) y con los textos más largos, ningún botón se encoge ni pisa su texto
    await pg.setViewportSize({ width: 320, height: 568 });
    const tight = await E(() => { for (const [id, t] of [['o-joy', 'Dinámico'], ['o-scheme', 'Avanzado'], ['o-dead', 'Pequeña']]) document.getElementById(id).textContent = t; return [...document.querySelectorAll('#setm .setrow')].filter(r => r.offsetParent && r.querySelector(':scope>button')).map(r => { const b = r.querySelector(':scope>button'), a = b.getBoundingClientRect(), q = r.querySelector('span').getBoundingClientRect(); return { n: r.querySelector('span').textContent.slice(0, 24), bad: b.scrollWidth > b.clientWidth + 1 || a.right > innerWidth || a.left < q.right - 1 }; }).filter(v => v.bad); });
    await shot('ajustes-estrecho'); await pg.setViewportSize({ width: W, height: H }); check('ajustes_no_se_pisan_en_pantalla_estrecha', tight.length === 0, tight);
    const seen = {};
    for (const [id, k, n] of [['o-joy', 'mode', 3], ['o-sens', 'sens', 3], ['o-dead', 'dead', 3], ['o-rim', 'rim', 2], ['o-scheme', 'scheme', 2]]) {
      seen[k] = []; for (let i = 0; i < n; i++) { await pg.tap('#' + id); seen[k].push(await E(([id, k]) => [String(__game.lab.joyOpts()[k]), document.getElementById(id).textContent, String(JSON.parse(localStorage.getItem('gl_joy'))[k]), document.getElementById(id + '-d')?.textContent || ''], [id, k])); }
    }
    check('ajustes_cambian_y_se_guardan', Object.entries(seen).every(([k, l]) => new Set(l.map(v => v[0])).size === l.length && new Set(l.map(v => v[1])).size === l.length && l.every(v => v[0] === v[2])), Object.fromEntries(Object.entries(seen).map(([k, l]) => [k, l.map(v => v[0] + '=' + v[1])])));
    await E(() => __game.lab.setJoyOpts({ mode: 'dinamico', sens: 'alta', dead: 'pequena', rim: true, scheme: 'clasico' })); await pg.reload(); await pg.waitForFunction(() => !!window.__game, null, { timeout: 120000 });
    const again = await E(() => ({ ...__game.lab.joyOpts(), cls: document.body.className })); check('se_recuerdan_al_volver_a_abrir', again.mode === 'dinamico' && again.sens === 'alta' && again.dead === 'pequena' && again.rim === true && again.scheme === 'clasico' && /joy-dyn/.test(again.cls), again);

    // ---------- Editor: tamaño y transparencia ----------
    await E(() => { document.getElementById('account-dialog')?.close(); __game.lab.setJoyOpts({ mode: 'flotante', sens: 'media', dead: 'media', rim: false, scheme: 'avanzado' }); });
    await pg.tap('#h-set'); await pg.waitForSelector('#o-lay', { state: 'visible' }); await pg.tap('#o-lay'); await pg.waitForSelector('#laybar', { state: 'visible' });
    const vis = () => E(() => Object.fromEntries(['jbase', 'b-shoot', 'b-pass', 'b-long', 'b-cross', 'b-sprint'].map(i => { const e = document.getElementById(i); return [i, { w: Math.round(e.getBoundingClientRect().width), o: +(+getComputedStyle(e).opacity).toFixed(2) }]; })));
    const setOp = v => E(v => { const e = document.getElementById('lay-op'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
    const v0 = await vis(); await setOp(50); await pg.tap('#lay-plus'); await pg.waitForTimeout(250); const v1 = await vis();
    await pg.tap('#b-shoot'); await setOp(10); await pg.waitForTimeout(250); const v2 = await vis(), nm = await pg.textContent('#lay-name'); await shot('editor');
    const inside = await E(() => ['jbase', 'b-shoot', 'b-pass', 'b-long', 'b-cross', 'b-sprint'].every(i => { const r = document.getElementById(i).getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    await pg.tap('#lay-ok'); const sv = await E(() => JSON.parse(localStorage.getItem('gl_layout')));
    check('transparencia_y_tamano_de_todos', Object.keys(v0).every(k => v1[k].w > v0[k].w && Math.abs(v1[k].o - 0.5) < 0.02) && inside, { v0, v1, inside });
    check('transparencia_de_uno_solo', Math.abs(v2['b-shoot'].o - 0.9) < 0.02 && Math.abs(v2['b-pass'].o - 0.5) < 0.02 && /^Tiro/.test(nm) && sv['b-shoot'].o === 0.9 && sv.jbase.o === 0.5, { v2, nm });
    await pg.tap('#o-lay'); await pg.tap('#lay-reset'); await pg.waitForFunction(() => getComputedStyle(document.getElementById('jbase')).opacity === '1', null, { timeout: 5000 }).catch(() => {}); const v3 = await vis(); await pg.tap('#lay-ok');
    check('restablecer_lo_deja_de_fabrica', Object.values(v3).every(v => v.o === 1) && v3['b-long'].w < v1['b-long'].w, { v3 });

    // ---------- Partido ----------
    // botones guardados en otra pantalla (se saldrían por la izquierda) y con valores rotos: al jugar, todo a la vista y lo guardado no se toca
    await E(() => localStorage.setItem('gl_layout', JSON.stringify({ 'b-shoot': { dx: -900, dy: 0, s: 1 }, 'b-pass': { dx: 'x', dy: null, s: 'grande' }, 'b-long': null, jbase: 7 }))); await pg.reload(); await pg.waitForFunction(() => !!window.__game, null, { timeout: 120000 }); await E(() => document.getElementById('account-dialog')?.close());
    await pg.tap('#t-quick'); await pg.tap('#play'); await pg.tap('#kickoff'); await pg.tap('#intro'); await pg.waitForFunction(() => ['play', 'freeze'].includes(__game.state), null, { timeout: 30000 });
    await E(() => { __game.lab.hold(true); window.__slow = true; });
    const place = await E(() => ({ fuera: ['jbase', 'b-shoot', 'b-pass', 'b-long', 'b-cross', 'b-sprint'].filter(i => { const r = document.getElementById(i).getBoundingClientRect(); return !(r.width > 20 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight); }), guardado: JSON.parse(localStorage.getItem('gl_layout'))['b-shoot'].dx }));
    check('botones_de_otra_pantalla_quedan_a_la_vista', place.fuera.length === 0 && place.guardado === -900, place);
    await E(() => { document.getElementById('lay-reset').click(); localStorage.removeItem('gl_layout'); });
    const cdp = await ctx.newCDPSession(pg), fingers = new Map();
    const pts = () => [...fingers].map(([id, p]) => ({ id, x: p.x, y: p.y, radiusX: 8, radiusY: 8 }));
    const T = {   // dedos: down/move/up de uno sin tocar a los demás; cancel: el sistema se los lleva todos
      async down(id, x, y) { fingers.set(id, { x, y }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts() }); },
      async move(id, x, y) { fingers.set(id, { x, y }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts() }); },
      async up(id) { const p = fingers.get(id); fingers.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: fingers.size ? [{ id, x: p.x, y: p.y }] : [] }); },
      async cancel() { fingers.clear(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); },
    };
    const J = o => E(o => { __game.lab.setJoyOpts(o); }, { mode: 'flotante', sens: 'media', dead: 'media', rim: false, scheme: 'avanzado', ...o });
    const st = () => E(() => { const G = __game; G.step(1 / 60); const t = G.lab.touch, r = document.getElementById('jbase').getBoundingClientRect(); return { ...t, in: +Math.hypot(G.input.x, G.input.z).toFixed(3), ix: +G.input.x.toFixed(2), iz: +G.input.z.toFixed(2), spr: G.input.sprint, bx: Math.round(r.left + r.width / 2), by: Math.round(r.top + r.height / 2), down: [...document.querySelectorAll('.b.down')].map(e => e.id), on: document.getElementById('jbase').classList.contains('on') }; });
    // tu jugador solo con el balón (o sin él) y el rival lejos
    const scene = own => E(own => { const G = __game, L = G.lab; L.hold(true); L.setAutoplay(false); const { att } = L.situation({ a: [['MF', -5, 0], ['FW', 12, 6]], d: [['DF', 34, -20]], gk: true, defOwns: false }); const u = att[0]; L.setCtrl(u); if (own) L.takeBall(u); L.stick(0, 0); G.step(0.3); L.clear(); window.__u = u; return { x: u.x, z: u.z }; }, own);
    const mid = async s => { const r = await pg.locator(s).boundingBox(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; };
    await J({}); await scene(true);
    const c = await mid('#jbase'), B = { shoot: await mid('#b-shoot'), pass: await mid('#b-pass'), sprint: await mid('#b-sprint'), long: await mid('#b-long') };
    const clean = s => s.joy === null && s.held.length === 0 && s.down.length === 0 && s.in === 0 && !s.spr && !s.sprint && !s.on;

    // tipos de joystick
    const far = { x: 250, y: 200 };
    await J({ mode: 'fijo' }); await T.down(1, far.x, far.y); await T.move(1, far.x + 40, far.y); const f1 = await st(); await T.up(1);
    await T.down(1, c.x + 10, c.y); await T.move(1, c.x + 60, c.y); const f2 = await st(); await T.move(1, c.x + 160, c.y); const f3 = await st(); await T.up(1);
    check('fijo', f1.joy === null && f1.in === 0 && f2.in === 1 && f2.ix === 1 && Math.abs(f3.bx - c.x) <= 1 && f3.in === 1, { lejos: f1.in, tope: f2.in, centro: [c.x, f3.bx] });
    await J({ mode: 'flotante' }); await T.down(1, far.x, far.y); const g0 = await st(); await T.move(1, far.x, far.y - 48); const g1 = await st(); await shot('flotante'); await T.move(1, far.x, far.y - 150); const g2 = await st(); await T.up(1); const g3 = await st();
    check('flotante', g0.in === 0 && Math.abs(g0.bx - far.x) <= 1 && Math.abs(g0.by - far.y) <= 1 && g1.iz === -1 && g2.by < g1.by - 40 && g3.bx === c.x && clean(g3), { nace: [g0.bx, g0.by], sigue: g2.by, vuelve: [g3.bx, g3.by] });
    await J({ mode: 'dinamico' }); const dy = []; for (const [x, y] of [[60, 120], [380, 330], [30, 200]]) { await T.down(1, x, y); const a = await st(); await T.move(1, x > 40 ? x + 50 : 3, y); const q = await st(); if (x === 380) await shot('dinamico'); await T.up(1); dy.push({ en: [a.bx - x, a.by - y], cero: a.in, tope: q.in }); }
    await T.down(1, W * 0.6, 200); const dr = await st(); await T.up(1);
    check('dinamico_en_toda_la_mitad_izquierda', dy.every(v => Math.abs(v.en[0]) <= 1 && Math.abs(v.en[1]) <= 1 && v.cero === 0 && v.tope === 1) && dr.joy === null, { dy, derecha: dr.joy });
    const pause = await E(() => { const r = document.getElementById('pause').getBoundingClientRect(), s = document.getElementById('score')?.getBoundingClientRect(); const top = (x, y) => document.elementFromPoint(x, y)?.closest('#pause,#score,#joy')?.id; return top(r.left + r.width / 2, r.top + r.height / 2); });
    check('dinamico_no_tapa_la_pausa', pause === 'pause', { pause });

    // sensibilidad, zona muerta y zonas de velocidad: píxeles de pulgar
    const sweep = async o => { await J(o); await T.down(1, c.x, c.y); const v = []; for (let d = 2; d <= 58; d += 2) { await T.move(1, c.x + d, c.y); const q = (await st()).in; v.push(q, q); } await T.up(1); const px = (a, z) => v.filter(q => q >= a && q <= z).length; return { inicio: v.findIndex(q => q > 0) + 1, tope: v.findIndex(q => q >= 1) + 1, andar: px(0.28, 0.42), trotar: px(0.55, 0.7), sube: v.every((q, i) => !i || q >= v[i - 1] - 1e-6) }; };
    const S = {}; for (const s of ['baja', 'media', 'alta']) S[s] = await sweep({ sens: s }); const D = {}; for (const d of ['pequena', 'grande']) D[d] = await sweep({ dead: d });
    check('sensibilidad_cambia_el_recorrido', S.baja.tope > S.media.tope && S.media.tope > S.alta.tope && S.alta.tope > 0 && Object.values(S).every(v => v.sube), S);
    check('zona_muerta_cambia_el_inicio', D.pequena.inicio < S.media.inicio && S.media.inicio < D.grande.inicio && D.grande.tope > 0, { pequena: D.pequena.inicio, media: S.media.inicio, grande: D.grande.inicio });
    check('andar_trotar_correr_comodos', S.media.andar >= 6 && S.media.trotar >= 6 && S.media.tope <= 50, S.media);
    const vel = {}; await J({}); for (const [k, d] of [['andar', 14], ['trotar', 28], ['correr', 55]]) { await scene(true); await T.down(1, c.x, c.y); await T.move(1, c.x + d, c.y); vel[k] = await E(() => { __game.step(1.3); return +Math.hypot(__u.vx, __u.vz).toFixed(2); }); await T.up(1); }
    check('tres_velocidades_en_el_campo', vel.andar > 0.8 && vel.trotar > vel.andar + 0.8 && vel.correr > vel.trotar + 1, vel);
    const lat = {}; await scene(true); await T.down(1, c.x, c.y); for (const [k, x, y] of [['arranque', 0, 55], ['giro', 55, 0], ['vuelta', -55, 0]]) { await T.move(1, c.x + x, c.y + y); lat[k] = await E(() => { const u = __u, v = [u.vx, u.vz]; let n = 0; while (n < 30) { __game.step(1 / 60); n++; if (Math.hypot(u.vx - v[0], u.vz - v[1]) > 0.08) break; } __game.step(0.8); return n; }); } await T.up(1);
    check('sin_retraso_en_pasos_de_simulacion', Object.values(lat).every(n => n <= 2), lat);
    await J({}); await T.down(1, c.x, c.y); await T.move(1, c.x + 75, c.y); const r0 = await st(); await T.up(1); await J({ rim: true }); await T.down(1, c.x, c.y); await T.move(1, c.x + 45, c.y); const r1 = await st(); await T.move(1, c.x + 75, c.y); const r2 = await st(); await shot('borde'); await T.up(1); const r3 = await st();
    check('esprintar_por_el_borde_solo_si_se_activa', !r0.spr && !r1.spr && r1.in === 1 && r2.spr && clean(r3), { apagado: r0.spr, dentro: r1.spr, fuera: r2.spr }); await J({});

    // varios dedos a la vez
    await scene(true); await T.down(1, c.x, c.y); await T.move(1, c.x + 50, c.y); await T.down(2, B.sprint.x, B.sprint.y); await T.down(3, B.shoot.x, B.shoot.y); const m1 = await st();
    await T.move(1, c.x, c.y + 50); const m2 = await st(); await T.up(3); await E(() => __game.step(0.7)); const m3 = await st(), sh = await E(() => __game.lab.events.filter(e => e.type === 'shot').length); await T.up(2); await T.up(1); const m4 = await st();
    check('joystick_sprint_y_tiro_a_la_vez', m1.in === 1 && m1.spr && m1.held.length === 2 && m2.iz === 1 && m2.spr && sh === 1 && m3.held.join() === 'b-sprint' && m3.joy !== null && clean(m4), { m1: [m1.in, m1.spr, m1.held], tiros: sh, luego: m3.held, fin: m4.held });
    await scene(true); await T.down(1, c.x, c.y); await T.move(1, c.x + 50, c.y); await T.down(2, c.x + 90, c.y - 60); await T.move(2, c.x - 20, c.y - 90); const s1 = await st(); await T.up(2); const s2 = await st(); await T.move(1, c.x, c.y - 50); const s3 = await st(); await T.up(1); const s4 = await st();
    check('segundo_dedo_no_roba_el_joystick', s1.ix === 1 && s2.ix === 1 && s1.joy === s2.joy && s3.iz === -1 && clean(s4), { con2: s1.ix, sin2: s2.ix, sigue: s3.iz });
    // deslizar fuera del botón: gesto (vaselina)
    await scene(true); await E(() => { const u = __u; __game.lab.place(u, 32 * __game.t.flip, 0, __game.t.flip > 0 ? 0 : Math.PI); __game.lab.takeBall(u); __game.lab.clear(); }); await T.down(3, B.shoot.x, B.shoot.y); await E(() => __game.step(0.3)); await T.move(3, B.shoot.x, B.shoot.y - 70); const ge = await E(() => __game.input.gesture); await T.up(3); await E(() => __game.step(0.8));
    const gs = await E(() => { const e = __game.lab.events.find(e => e.type === 'shot'); return e && (e.style || e.kind || e.st || JSON.stringify(e)); }); const g5 = await st();
    check('deslizar_fuera_del_boton_es_el_gesto', ge && ge.g === 'up' && /chip/.test(gs) && clean(g5), { ge, gs });

    // esquema clásico: deslizar no cambia la acción ni la guía la enseña; el avanzado, sí (comprobado arriba)
    await J({ scheme: 'clasico' }); await scene(true); await T.down(3, B.shoot.x, B.shoot.y); await E(() => __game.step(0.3)); await T.move(3, B.shoot.x, B.shoot.y - 70); const k1 = await E(() => ({ gesto: __game.input.gesture, flechas: document.querySelectorAll('#gesture-guide .gesture-option').length })); await shot('clasico'); await T.up(3); await E(() => __game.step(0.8));
    const k2 = await E(() => __game.lab.events.filter(e => e.type === 'shot').map(e => e.kind)); await J({});
    check('esquema_clasico_deslizar_no_cambia_la_accion', !k1.gesto && k1.flechas === 0 && k2.join() === 'normal', { k1, k2 });
    // SPRINT mantenido 3 s con el pulgar que se va corriendo (37 px): soltar no hace un regate; un deslizamiento de verdad, sí
    await scene(true); await T.down(2, B.sprint.x, B.sprint.y); for (let i = 1; i <= 15; i++) { await pg.waitForTimeout(190); await T.move(2, B.sprint.x - i * 2, B.sprint.y - i * 1.5); } await T.up(2); await E(() => __game.step(0.2)); const w1 = await E(() => __game.lab.events.filter(e => e.type === 'skill').length);
    await scene(true); await T.down(2, B.sprint.x, B.sprint.y); await pg.waitForTimeout(600); for (let i = 1; i <= 5; i++) { await T.move(2, B.sprint.x - i * 10, B.sprint.y); await pg.waitForTimeout(30); } await T.up(2); await E(() => __game.step(0.2)); const w2 = await E(() => __game.lab.events.filter(e => e.type === 'skill').length);
    check('sprint_con_el_pulgar_a_la_deriva_no_regatea', w1 === 0 && w2 === 1, { deriva: w1, gesto: w2 });
    // de un botón a otro sin levantar: manda el primero y el segundo no se pulsa
    await J({ scheme: 'clasico' }); await scene(true); await T.down(3, B.pass.x, B.pass.y); await E(() => __game.step(0.05)); await T.move(3, B.shoot.x, B.shoot.y); const x1 = await st(); await T.up(3); await E(() => __game.step(0.6)); const x2 = await E(() => __game.lab.events.filter(e => ['pass', 'shot'].includes(e.type)).map(e => e.type)), x3 = await st(); await J({});
    check('deslizar_de_pase_a_tiro_solo_pasa', x1.held.join() === 'b-pass' && x2.join() === 'pass' && clean(x3), { x1: x1.held, x2 });
    // con el pulgar en el joystick, los botones del marcador responden al otro dedo, una sola vez
    const hudTap = {}; for (const id of ['#mental', '#pause']) { await scene(true); await T.down(1, c.x, c.y); await T.move(1, c.x + 50, c.y); const p = await mid(id), m0 = await pg.textContent('#mental'); await E(id => { window.__cl = 0; document.querySelector(id).addEventListener('click', () => { window.__cl++; }); }, id); await T.down(2, p.x, p.y); await pg.waitForTimeout(50); await T.up(2); await pg.waitForTimeout(350);
      hudTap[id] = await E(m0 => ({ clicks: __cl, st: __game.state, joy: __game.lab.touch.joy !== null, cambia: document.getElementById('mental').textContent !== m0 }), m0); await T.up(1); await E(() => { if (__game.state === 'pause') document.getElementById('resume').click(); }); }
    check('pausa_y_tactica_con_el_otro_pulgar_en_el_joystick', hudTap['#mental'].clicks === 1 && hudTap['#mental'].cambia && hudTap['#mental'].joy && hudTap['#pause'].clicks === 1 && hudTap['#pause'].st === 'pause' && !hudTap['#pause'].joy, hudTap);
    // mantener CONTENER sin mover nada durante 3,3 s es jugar: la IA no se queda el control (sin tocar nada, sí)
    await scene(false); await E(() => { __game.lab.idleAuto(true, 0); window.__slow = false; }); const cr = await mid('#b-cross'); await T.down(2, cr.x, cr.y); await pg.waitForTimeout(3300); const i1 = await E(() => ({ ia: __game.lab.idleAI, held: __game.lab.touch.held.join() })); await T.up(2); await pg.waitForTimeout(3600); const i2 = await E(() => { const v = __game.lab.idleAI; __game.lab.idleAuto(false); return v; }); await pg.waitForFunction(() => !__game.lab.idleAI); await E(() => { window.__slow = true; });
    check('mantener_un_boton_no_activa_la_ia', !i1.ia && i1.held === 'b-cross' && i2 === true, { i1, i2 });

    // dedos perdidos: con el joystick y dos botones puestos, cada forma de perderlos deja todo suelto
    const cases = {
      pointercancel: () => T.cancel(),
      // un movimiento antes: la captura no es efectiva hasta el siguiente evento de ese dedo, y sin haberla tenido el navegador no avisa de que se pierde
      lostpointercapture: () => T.move(2, B.sprint.x + 2, B.sprint.y).then(() => T.move(3, B.shoot.x + 2, B.shoot.y)).then(() => E(() => { for (const id of ['joy', 'b-sprint', 'b-shoot']) { const e = document.getElementById(id); for (let i = 0; i < 999; i++) if (e.hasPointerCapture(i)) e.releasePointerCapture(i); } })).then(async () => { await T.move(1, c.x + 44, c.y); await T.move(2, B.sprint.x + 6, B.sprint.y); await T.move(3, B.shoot.x + 6, B.shoot.y); }),
      blur: () => E(() => { dispatchEvent(new Event('blur')); }),
      pagehide: () => E(() => { dispatchEvent(new Event('pagehide')); }),
      segundo_plano: () => E(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; }),
      orientationchange: () => E(() => { dispatchEvent(new Event('orientationchange')); }),
      giro_de_pantalla: async () => { await pg.setViewportSize({ width: H, height: W }); await pg.waitForTimeout(250); await pg.setViewportSize({ width: W, height: H }); await pg.waitForTimeout(250); },
      pausa: () => E(() => document.getElementById('pause').click()),
    };
    for (const [k, fn] of Object.entries(cases)) {
      await scene(false); await T.down(1, c.x, c.y); await T.move(1, c.x + 50, c.y); await T.down(2, B.sprint.x, B.sprint.y); await T.down(3, B.shoot.x, B.shoot.y); const a = await st();
      await fn(); const d = await E(() => { const G = __game, t = G.lab.touch; return { ...t, down: [...document.querySelectorAll('.b.down')].map(e => e.id), on: document.getElementById('jbase').classList.contains('on'), state: G.state }; });
      if (fingers.size) await T.cancel(); await E(() => { if (__game.state === 'pause') document.getElementById('resume').click(); }); const e = await st();
      // y después sigue funcionando
      await T.down(1, c.x, c.y); await T.move(1, c.x - 50, c.y); const z = await st(); await T.up(1); const y = await st();
      check('suelta_todo_' + k, a.in === 1 && a.held.length === 2 && d.joy === null && d.x === 0 && d.held.length === 0 && d.down.length === 0 && !d.sprint && !d.on && clean(e) && z.ix === -1 && clean(y), { antes: a.held, tras: d, luego: z.ix });
    }
    // un dedo que se pierde sin avisar (llamada en iPhone): se suelta al tocar con otro
    await scene(false); await E(() => { document.getElementById('b-sprint').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, pointerType: 'touch', bubbles: true, cancelable: true, clientX: 700, clientY: 300 })); document.getElementById('joy').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 78, pointerType: 'touch', bubbles: true, cancelable: true, clientX: 86, clientY: 300 })); });
    const l0 = await st(); await T.down(5, 560, 120); const l1 = await st(); await T.up(5); check('dedo_perdido_sin_aviso_se_suelta', l0.sprint && l0.joy === 78 && clean(l1), { antes: l0.held, luego: l1.held });
    // sin captura (el navegador no la da) y levantando el dedo fuera del botón: el botón tampoco se queda pulsado
    await scene(false); await E(() => { const e = document.getElementById('b-sprint'); e.setPointerCapture = () => { throw new Error('no'); }; addEventListener('pointerdown', v => { for (let n = v.target; n && n.releasePointerCapture; n = n.parentElement) try { n.releasePointerCapture(v.pointerId); } catch (_) {} }, { once: true }); });
    await T.down(2, B.sprint.x, B.sprint.y); const n0 = await st(); await T.move(2, 420, 120); await T.up(2); const n1 = await st(); await E(() => { delete document.getElementById('b-sprint').setPointerCapture; }); check('sin_captura_y_levantando_fuera_no_se_queda_pulsado', n0.sprint && clean(n1), { antes: n0.held, luego: n1.held });
    // con el balón parado el pulgar sigue siendo suyo: al reanudarse vuelve a contar sin levantarlo
    await scene(false); await T.down(1, c.x, c.y); await T.move(1, c.x + 50, c.y); await T.down(2, B.sprint.x, B.sprint.y); const h0 = await st();
    const h1 = await E(() => { const G = __game, b = G.ball; b.owner = null; b.last = 1; b.target = null; b.x = 0; b.z = 45; b.y = 0.2; b.vx = 0; b.vz = 3; let n = 0; while (G.state === 'play' && n++ < 240) G.step(1 / 60); return { state: G.state, ...G.lab.touch, in: Math.hypot(G.input.x, G.input.z) }; });
    const h2 = await E(() => { const G = __game; G.lab.play(); G.step(1 / 60); return { ...G.lab.touch, in: +Math.hypot(G.input.x, G.input.z).toFixed(2), spr: G.input.sprint }; }); await T.up(2); await T.up(1); const h3 = await st();
    check('saque_no_suelta_el_pulgar_y_vuelve_solo', h0.in === 1 && h1.state === 'freeze' && h1.hold && h1.in === 0 && h1.joy !== null && h2.in === 1 && h2.spr && clean(h3), { h1, h2 });
    // cambio de tamaño de Safari (barra): el pulgar sigue mandando
    await scene(false); await T.down(1, c.x, c.y); await T.move(1, c.x + 50, c.y); await pg.setViewportSize({ width: W, height: H - 20 }); await pg.waitForTimeout(200); const z1 = await st(); await pg.setViewportSize({ width: W, height: H }); await pg.waitForTimeout(200); await T.up(1); const z2 = await st();
    check('cambio_de_alto_no_suelta_el_joystick', z1.joy !== null && z1.in > 0.9 && clean(z2), { z1: [z1.ix, z1.iz] });

    // iPhone: sin zoom por doble toque ni menú de selección
    const ios = await E(() => ['joy', 'b-shoot', 'b-sprint'].map(id => { const el = document.getElementById(id), e = new TouchEvent('touchstart', { bubbles: true, cancelable: true }); el.dispatchEvent(e); const s = getComputedStyle(el); const d = new Event('selectstart', { bubbles: true, cancelable: true }); el.dispatchEvent(d); return { id, tap: e.defaultPrevented, sel: d.defaultPrevented, ta: s.touchAction, us: s.userSelect || s.webkitUserSelect }; }));
    check('sin_zoom_ni_seleccion', ios.every(v => v.tap && v.sel && v.ta === 'none' && v.us === 'none'), ios);

    // cola: pulsado antes de tiempo sale una vez en cuanto se puede; si cambia la situación, se tira
    const tap = async (id, ms = 0.05) => { const p = await mid(id); await T.down(9, p.x, p.y); await E(s => __game.step(s), ms); await T.up(9); };
    await scene(true); await E(() => { __u.stun = 0.3; __game.step(0.02); __game.lab.clear(); }); await tap('#b-pass'); const lb = await E(() => ({ q: __game.lab.queued.act })); await E(() => __game.step(1.2));
    const q1 = await E(() => __game.lab.events.filter(e => (e.type === 'pass' && e.team === 0) || e.type === 'queued_action').map(e => e.type + (e.res ? ':' + e.res : '')));
    check('pase_aturdido_sale_una_vez', lb.q === 'pass' && q1.filter(v => v === 'pass').length === 1 && q1.filter(v => v === 'queued_action:late').length === 1, { lb, q1 });
    await scene(true); await E(() => { __u.stun = 0.3; __game.step(0.02); __game.lab.clear(); }); await tap('#b-shoot'); await E(() => { const L = __game.lab, o = L.teams[1].find(p => p.role === 'DF'); L.place(o, __u.x + 1.5, __u.z); L.takeBall(o); o.stun = 3; __game.step(0.8); });
    const q2 = await E(() => __game.lab.events.filter(e => ['shot', 'tackle_start', 'queued_action'].includes(e.type)).map(e => e.type + (e.res ? ':' + e.res + ':' + e.why : '')));
    check('si_te_la_quitan_el_tiro_en_cola_se_tira', q2.includes('queued_action:dropped:context') && !q2.includes('shot') && !q2.includes('tackle_start'), { q2 });

    // le quitan el balón mientras carga: la carga se acaba; si lo recupera, soltar el botón no dispara lo que nadie pidió
    const rob = {}; for (const b of ['shoot', 'pass', 'long']) { await scene(true); await T.down(3, B[b].x, B[b].y); await E(() => { const G = __game, L = G.lab; G.step(0.3); const o = L.teams[1].find(p => p.role === 'DF'); L.place(o, __u.x + 3, __u.z); L.takeBall(o); o.stun = 3; G.step(0.3); L.takeBall(__u); G.step(0.1); }); await T.up(3); await E(() => __game.step(0.6)); rob[b] = await E(() => __game.lab.events.filter(e => ['shot', 'pass', 'strike_prepare', 'tackle_start'].includes(e.type)).length); }
    check('robo_mientras_carga_anula_la_carga', Object.values(rob).every(n => n === 0) && clean(await st()), rob);
    // soltar justo cuando el balón va suelto entre dos toques: sale al recuperarlo, una vez
    const lo = {}; for (const [b, t] of [['shoot', 'shot'], ['pass', 'pass'], ['long', 'pass']]) { await scene(true); await T.down(3, B[b].x, B[b].y); await E(() => { const G = __game, k = G.ball, u = __u; G.step(0.2); k.owner = null; k.lastTouch = k.lastP = u; k.last = 0; k.target = null; k.x = u.x + 1.2; k.z = u.z; k.vx = 2; k.vz = 0; G.step(0.03); G.lab.clear(); }); await T.up(3); await E(() => __game.step(1.2)); lo[b] = await E(t => __game.lab.events.filter(e => e.type === t && e.team === 0).length, t); }
    check('soltar_con_el_balon_suelto_entre_toques_sale_una_vez', Object.values(lo).every(n => n === 1), lo);
    // TIRO un poco antes de que llegue el pase: un tiro de primeras y ninguna entrada
    const ant = {}; for (const s of [0.5, 0.25, 0.08]) { await scene(false); await E(s => { const G = __game, L = G.lab, u = __u, m = L.teams[0].find(p => p !== u && p.role === 'FW'), b = G.ball; L.place(m, 12, 6, Math.PI); L.takeBall(m); L.setCtrl(m); L.passTo(m, u); G.step(1 / 60); L.setCtrl(u); L.clear(); let n = 0; while (!b.owner && n++ < 200 && Math.hypot(b.x - u.x, b.z - u.z) / Math.max(1, Math.hypot(b.vx, b.vz)) > s) G.step(1 / 60); }, s); await tap('#b-shoot'); await E(() => __game.step(1.2)); ant[s] = await E(() => ({ tiros: __game.lab.events.filter(e => e.type === 'shot').length, entradas: __game.lab.events.filter(e => e.type === 'tackle_start').length })); }
    check('tiro_antes_de_que_llegue_el_pase', Object.values(ant).every(v => v.tiros === 1 && v.entradas === 0), ant);
    // la acción se decide en el propio evento del dedo: ni un fotograma ni un paso de espera
    await scene(true); await T.down(3, B.shoot.x, B.shoot.y); await E(() => { __game.step(0.3); window.__n = __game.lab.events.length; addEventListener('pointerup', () => { window.__same = __game.lab.events.slice(__n).map(e => e.type); }, { once: true }); }); await T.up(3); const same = await E(() => __same); await E(() => __game.step(0.6));
    check('la_accion_sale_en_el_mismo_evento_del_dedo', same.includes('strike_prepare'), { same });

    check('sin_errores_js', errs.length === 0, { errs: errs.slice(0, 3) });
  } catch (e) { console.error(e); failed++; }
  finally { if (b) await b.close(); srv.kill(); console.log(JSON.stringify({ failed })); process.exit(failed ? 1 : 0); }
})();
