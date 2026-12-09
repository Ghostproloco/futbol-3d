// Regresiones de la recepción y de los fallos encontrados al diagnosticar la construcción de ataques.
// Mismo motor y mismos controles que el partido (lab.stick = joystick, lab.action = botones).
// npm run test:reception
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const PORT = 8782;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser, failed = 0;
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    await page.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const FIREBASE_CONFIG=null;'}));
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.__noStrike = true; });   // golpeo inmediato: estas pruebas miden el pase/tiro en el fotograma del botón (el armado se prueba en scenarios)
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game); await page.evaluate(() => document.getElementById("account-dialog")?.close());
    await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
    const res = await page.evaluate(async () => {
      const G = __game, L = G.lab, d = () => G.t.flip, out = {};
      const run = s => { for (let i = 0; i < Math.round(s * 60); i++) G.step(1 / 60); };
      const aim = (p, t) => { const dx = t.x - p.x, dz = t.z - p.z, m = Math.hypot(dx, dz) || 1; L.stick(dx / m, dz / m); };
      const tap = (k, s = 0.05) => { L.action(k + 'Down'); run(s); L.action(k + 'Up'); };
      const sit = (a, dd, gk = true) => { L.stick(0, 0); L.clear(); return L.situation({ id: 't', a, d: dd, gk }); };

      // 1) el stick se lee en el instante del botón: apuntar y pasar en el mismo fotograma va al compañero apuntado
      { const S = sit([['MF', 0, 0], ['MF', 10, -10], ['MF', 10, 10]], [['DF', 30, 0]]);
        aim(S.att[0], S.att[2]); tap('pass');                 // sin ningún paso de simulación entre stick y botón
        const e = L.events.find(e => e.type === 'pass'); out.stick_mismo_fotograma = { ok: !!e && e.to === S.att[2].name, to: e && e.to }; }

      // 2) se pasa al compañero apuntado aunque otro, 30º desviado, esté más libre
      { const S = sit([['MF', 0, 0], ['MF', 14, 0], ['MF', 12, 7]], [['DF', 16, 1.5], ['DF', 30, 0]]);
        aim(S.att[0], S.att[1]); tap('pass');
        const e = L.events.find(e => e.type === 'pass'); out.receptor_apuntado = { ok: !!e && e.to === S.att[1].name, to: e && e.to }; }

      // 3) nadie a menos de 45º de donde se apunta: el pase va al espacio, no a un compañero a 70º
      { const S = sit([['MF', 0, 0], ['MF', 8, 12]], [['DF', 30, 0]]);
        L.stick(d(), 0); tap('pass');
        const e = L.events.find(e => e.type === 'pass'); out.sin_receptor_fuera_de_angulo = { ok: !!e && e.kind === 'sin_receptor', ev: e }; }

      // 4) durante el vuelo no se cambia de jugador: el controlado es el receptor de principio a fin y la asistencia
      //    termina al controlar
      { const S = sit([['MF', 0, 0], ['MF', 18, 6]], [['DF', 30, -8]]);
        aim(S.att[0], S.att[1]); tap('pass'); L.stick(0, 0);
        const seen = new Set(); let ctrlAt = null; const c0 = G.ctrl.name, ev0 = L.events.map(e => e.type + ':' + (e.by || e.who) + '>' + e.to).join(' ');
        for (let i = 0; i < 150; i++) { G.step(1 / 60); if (!G.ball.owner) seen.add(G.ctrl.name); else { ctrlAt = G.ball.owner; break; } }
        run(0.1);
        out.sin_cambios_en_vuelo = { ok: seen.size === 1 && seen.has(S.att[1].name) && ctrlAt === S.att[1] && !(S.att[1].recvAssist > 0) && !S.att[1].runTo, seen: [...seen], who: ctrlAt && ctrlAt.name, ra: S.att[1].recvAssist, c0, ev0 }; }

      // 5) la persona cancela la asistencia moviendo el stick claramente a otro lado
      { const S = sit([['MF', 0, 0], ['MF', 20, 0]], [['DF', 32, -8]]);
        aim(S.att[0], S.att[1]); tap('pass'); run(0.2);
        L.stick(0, 1); run(0.4); const r = S.att[1];
        out.asistencia_cancelable = { ok: !(r.recvAssist > 0) && r.vz > 2, ra: r.recvAssist, vz: +r.vz.toFixed(2) }; L.stick(0, 0); }

      // 6) envío largo: cae a menos de 2,5 m de donde se apuntó (el aire frena el balón y el golpeo lo compensa)
      { const S = sit([['MF', 0, -20], ['MF', 0, 24]], [['DF', 30, 0]]);
        const r = S.att[1]; r.x = r.z = 0; r.x = 0; r.z = 24; aim(S.att[0], r); L.action('passDown'); run(0.6); L.action('passUp'); L.stick(0, 0);
        const tgt = r.runTo ? { x: r.runTo.x, z: r.runTo.z } : null; let land = null;
        let high = false; for (let i = 0; i < 240; i++) { G.step(1 / 60); if (G.ball.y > 1) high = true; if (high && G.ball.y <= 0.35) { land = { x: G.ball.x, z: G.ball.z }; break; } if (G.ball.owner) { if (high) land = { x: G.ball.x, z: G.ball.z }; break; } }   // controlado antes de botar (pecho/muslo): cuenta dónde lo para
        const err = tgt && land ? Math.hypot(land.x - tgt.x, land.z - tgt.z) : null;
        out.envio_largo_cae_donde_apunta = { ok: err != null && err < 2.5, err: err && +err.toFixed(2), tgt: !!tgt, land: !!land, ev: L.events.map(e => e.type + ':' + (e.to || e.who || '')).join(' ') }; }

      // 7) pase al hueco: el balón no va al portero; el delantero llega al punto de encuentro
      { const S = sit([['MF', 10, -7], ['FW', 22, -3]], [['DF', 25, -15], ['DF', 25, 2], ['DF', 27, 11]]);
        run(0.5); aim(S.att[0], { x: 34 * d(), z: -8 }); L.action('long', true); run(0.05); L.action('long', false); L.stick(0, 0);
        let who = null; for (let i = 0; i < 240 && !who; i++) { G.step(1 / 60); if (G.ball.owner) who = G.ball.owner; }
        out.hueco_llega_al_delantero = { ok: who === S.att[1], who: who && who.name }; }

      // 8) pase de primeras: pulsado mientras el balón viene, sale al controlar sin pararse
      { const S = sit([['MF', 0, 0], ['MF', 14, 0], ['MF', 20, 10]], [['DF', 32, -8]]);
        aim(S.att[0], S.att[1]); tap('pass'); run(0.2); aim(S.att[1], S.att[2]); tap('pass'); L.stick(0, 0);
        run(2); const ft = L.events.find(e => e.type === 'first_time'), p2 = L.events.filter(e => e.type === 'pass')[1];
        out.pase_de_primeras = { ok: !!ft && !!p2 && p2.to === S.att[2].name, ft: !!ft, p2: p2 && p2.to }; }

      // 9) a quien le roban no puede volver a meter el pie al instante (0,6 s) y trastabilla (0,35 s)
      { const S = L.situation({ id: 't', a: [['MF', -2, 4]], d: [['MF', -1, 5], ['DF', 30, 0]], gk: true, defOwns: true }); L.clear();
        const a = S.att[0], v = S.def[0]; aim(a, G.ball); tap('shoot'); run(0.3);
        const st = L.events.find(e => e.type === 'steal' && e.by === a.name);
        out.robado_no_recupera_al_instante = { ok: !st || (v.recoverT > 0 && v.recoverT <= 0.6), steal: !!st, rec: +(+v.recoverT).toFixed(2) }; }

      // 10) el centro tenso al rematador llega y se puede rematar de primeras
      { const S = sit([['MF', 38, -27], ['FW', 40, -2]], [['DF', 44, 5], ['DF', 47, 9]]);
        aim(S.att[0], S.att[1]); L.action('cross', true); run(0.05); L.action('cross', false);
        let shot = false; for (let i = 0; i < 150; i++) { G.step(1 / 60); const b = G.ball, c = G.ctrl; if (b.owner || G.state !== 'play') break;
          if (Math.hypot(b.x - c.x, b.z - c.z) < 4 && b.y < 2.6) { aim(c, { x: 52.5 * d(), z: 0 }); tap('shoot', 0.12); break; } }
        run(1.5); shot = L.events.some(e => e.type === 'shot' || e.type === 'header');
        out.centro_y_remate_de_primeras = { ok: shot, ev: L.events.map(e => e.type).join(',') }; }
      return out;
    });
    for (const [k, r] of Object.entries(res)) { if (!r.ok) failed++; console.log((r.ok ? 'OK   ' : 'FALLA') + ' ' + k.padEnd(32) + ' ' + JSON.stringify(r)); }
    if (errors.length) { failed++; console.log('errores', errors); }
  } catch (e) { console.error(e); failed++; }
  finally { if (browser) await browser.close(); server.kill(); }
  console.log(JSON.stringify({ failed }));
  process.exit(failed ? 1 : 0);
})();
