// Controles táctiles en un iPhone emulado (horizontal): joystick y botones con eventos de puntero reales.
// npm run test:touch
const { chromium, devices } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const PORT = 8775;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser, failed = 0;
  const check = (name, ok, info) => { if (!ok) failed++; console.log((ok ? 'OK   ' : 'FALLA') + ' ' + name + ' ' + JSON.stringify(info)); };
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const ctx = await browser.newContext({ ...devices['iPhone 13 landscape'] });
    const page = await ctx.newPage();
    await page.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const FIREBASE_CONFIG=null;'}));
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.__noStrike = true; });   // golpeo inmediato: estas pruebas miden el pase/tiro en el fotograma del botón (el armado se prueba en scenarios)
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game); await page.evaluate(() => document.getElementById("account-dialog")?.close());
    await page.tap('#t-quick'); await page.tap('#play'); await page.tap('#kickoff'); await page.tap('#intro');
    await page.waitForTimeout(600);
    const center = async sel => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const press = async (sel, ms) => { const c = await center(sel); await page.mouse.move(c.x, c.y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); };
    const setup = fn => page.evaluate(fn);

    // 1. Joystick: arrastrar a la derecha mueve al jugador controlado hacia la derecha de la pantalla
    await setup(() => { const L = __game.lab; L.play(); L.setAutoplay(false); L.clear(); const u = L.teams[0].find(p => p.role === 'MF'); [...L.teams[0], ...L.teams[1]].forEach((p, i) => { if (p !== u) { L.place(p, (i % 2 ? 45 : -45), -30 + i * 2.5); p.stun = 999; } });
      L.place(u, 0, 10, 0); L.setCtrl(u); L.takeBall(u); window.__u = u; window.__x0 = { x: u.x, z: u.z }; });
    const j = await center('#jbase');
    await page.mouse.move(j.x, j.y); await page.mouse.down(); await page.mouse.move(j.x + 60, j.y, { steps: 4 });
    await page.waitForTimeout(900);
    const mv = await setup(() => { const u = __game.ctrl, s = { dx: u.x - __x0.x, dz: u.z - __x0.z, v: Math.hypot(u.vx, u.vz) }; return s; });
    const c0 = await setup(() => __game.t.clock); await page.mouse.up();
    await page.waitForFunction(c0 => __game.t.clock > c0 + 0.5, c0);   // 0,5 s de juego (el reloj real va más rápido sin GPU)
        const stopped = await setup(() => __game.ctrl === __u ? Math.hypot(__u.vx, __u.vz) : -1);
    check('joystick_mueve_y_suelta', Math.hypot(mv.dx, mv.dz) > 2.5 && mv.v > 3 && stopped >= 0 && stopped < mv.v * 0.5, { ...mv, stopped });

    // 2. Con el balón: mantener TIRO carga potencia y al soltar dispara
    await setup(() => { const L = __game.lab, d = __game.t.flip; L.play(); L.setAutoplay(false); L.clear(); [...L.teams[0], ...L.teams[1]].forEach(p => { p.stun = 0; }); const u = L.teams[0].find(p => p.role === 'FW'); L.place(u, d * 33, 0, d > 0 ? 0 : Math.PI); L.setCtrl(u); L.takeBall(u); });
    await press('#b-shoot', 450);
    const shot = await setup(() => __game.lab.events.find(e => e.type === 'shot'));
    check('boton_tiro_dispara_con_potencia', !!shot && shot.power > 0.35 && shot.power < 0.8, shot || {});

    // 3. Defendiendo: ENTRADA (botón de tiro) entra al rival que tiene el balón cerca
    await setup(() => { const L = __game.lab; L.hold(true); L.play(); L.setAutoplay(false); L.clear(); const u = L.teams[0].find(p => p.role === 'MF'), a = L.teams[1].find(p => p.role === 'FW');
      L.place(a, 0.75, 0, Math.PI); L.takeBall(a); a.stun = 5; L.place(u, -0.9, 0, 0); L.setCtrl(u); L.hold(false); });
    const label = await page.locator('#b-shoot span').innerText();
    await press('#b-shoot', 80); await page.waitForTimeout(400);
    const tk = await setup(() => __game.lab.events.filter(e => ['tackle_start', 'steal', 'foul', 'tackle_miss'].includes(e.type)).map(e => e.type));
    check('boton_entrada_entra', tk[0] === 'tackle_start' && tk[1] === 'steal', { label, tk });

    // 4. Defendiendo: CAMBIO pasa el control a otro compañero
    await setup(() => { const L = __game.lab; L.play(); L.setAutoplay(false); L.clear(); const a = L.teams[1].find(p => p.role === 'MF'); L.place(a, 5, 0, Math.PI); L.takeBall(a);
      const far = L.teams[0].find(p => p.role === 'FW'); L.place(far, 30, 20, 0); L.setCtrl(far); window.__from = far.name; });
    await press('#b-pass', 80); await page.waitForTimeout(200);
    const sw = await setup(() => ({ from: __from, to: __game.ctrl && __game.ctrl.name, ev: __game.lab.events.filter(e => e.type === 'switch').length }));
    check('boton_cambio_cambia_jugador', sw.to && sw.to !== sw.from && sw.ev === 1, sw);

    // 4b. v71: el rival recibe lejos de tu jugador mientras mueves el stick: cambia solo una vez al mejor colocado
    await setup(() => { const L = __game.lab; L.play(); L.setAutoplay(false); L.clear(); const a = L.teams[1].find(p => p.role === 'FW'); L.place(a, 5, 0, Math.PI);   // otro rival que el de la prueba 4
      const far = L.teams[0].find(p => p.role === 'FW'); L.place(far, 30, 20, 0); L.setCtrl(far); window.__from = far.name; L.stick(1, 0); L.takeBall(a); });
    await page.waitForTimeout(250);
    const asw = await setup(() => { const r = { from: __from, to: __game.ctrl && __game.ctrl.name, ev: __game.lab.events.filter(e => e.type === 'auto_switch').length }; __game.lab.stick(0, 0); return r; });
    check('cambio_auto_al_recibir_con_stick', asw.to && asw.to !== asw.from && asw.ev === 1, asw);

    // 4c. v75: CONTENER con el stick suelto: tu jugador se coloca entre el rival y tu portería y le acompaña
    await setup(() => { const L = __game.lab; L.setAutoplay(false); const { att, def } = L.situation({ a: [['DF', -4, 6]], d: [['FW', 16, 2]], defOwns: true, gk: true });
      window.__c = att[0]; window.__o = def[0]; L.stick(0, 0); L.action('cross', true); });
    await setup(() => __game.step(1.8));   // tiempo de juego fijo (con la máquina cargada, 1,8 s reales daban menos fotogramas)
    const ct = await setup(() => { const G = __game, c = __c, o = __o, d = G.t.flip, r = { ctrl: G.ctrl === c, dist: +Math.hypot(c.x - o.x, c.z - o.z).toFixed(2), goalSide: (c.x - o.x) * d < 0, own: G.ball.owner && G.ball.owner.name }; G.lab.action('cross', false); return r; });
    check('contener_sin_stick_se_coloca', ct.ctrl && ct.goalSide && ct.dist < 3.6, ct);

    check('sin_errores_js', errors.length === 0, { errors });
  } catch (e) { console.error(e); failed++; }
  finally { if (browser) await browser.close(); server.kill(); }
  console.log(JSON.stringify({ failed })); process.exit(failed ? 1 : 0);
})();
