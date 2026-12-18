// v116: panel de rendimiento. Con «Panel de rendimiento» activo se ve el medidor ampliado en el partido y la pausa
// ofrece el informe (medido / estimado / dispositivo); apagado, no aparece nada. npm run test:perf
const { chromium } = require('playwright'); const { spawn } = require('node:child_process'); const path = require('node:path');
const PORT = 8794;
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let b, failed = 0; const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'OK   ' : 'FALLA') + ' ' + n + ' ' + JSON.stringify(info)); };
  try {
    await new Promise(r => setTimeout(r, 600));
    b = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    for (const on of [true, false]) {
      const pg = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
      await pg.route('**/js/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export const FIREBASE_CONFIG=null;' }));
      await pg.addInitScript(v => { localStorage.setItem('gl_perf', v); localStorage.setItem('gl_fps', '0'); }, on ? '1' : '0');
      await pg.goto(`http://127.0.0.1:${PORT}`); await pg.waitForFunction(() => !!window.__game);
      await pg.evaluate(() => document.getElementById('account-dialog')?.close());
      await pg.click('#t-quick'); await pg.click('#play'); await pg.click('#kickoff'); await pg.click('#intro');
      await pg.waitForTimeout(2500); await pg.mouse.click(600, 200); await pg.waitForTimeout(1500);
      const ov = await pg.evaluate(() => { const e = document.getElementById('fpsm'); return { txt: e.textContent, hidden: e.classList.contains('hide') }; });
      await pg.click('#pause'); await pg.waitForTimeout(200);
      const btn = await pg.evaluate(() => !document.getElementById('perf-report').classList.contains('hide'));
      if (on) {
        check('medidor_ampliado_en_partido', !ov.hidden && /FPS/.test(ov.txt) && /tirones/.test(ov.txt) && /llamadas/.test(ov.txt), ov);
        await pg.click('#perf-report'); await pg.waitForTimeout(200);
        const rep = await pg.evaluate(() => ({ txt: document.getElementById('perf-text').textContent, vis: !document.getElementById('perfm').classList.contains('hide') }));
        check('informe_en_la_pausa', btn && rep.vis && /MEDIDO/.test(rep.txt) && /ESTIMADO/.test(rep.txt) && /llamadas de dibujo/.test(rep.txt) && /Latencia de entrada: media/.test(rep.txt), { btn, vis: rep.vis, lines: rep.txt.split('\n').length });
        await pg.click('#perf-close'); const closed = await pg.evaluate(() => document.getElementById('perfm').classList.contains('hide'));
        check('informe_se_cierra', closed, { closed });
      } else check('apagado_no_aparece', ov.hidden && !btn, { ov, btn });
      check('sin_errores_js_' + (on ? 'on' : 'off'), errs.length === 0, { errs: errs.slice(0, 3) });
      await pg.close();
    }
  } catch (e) { console.error(e); failed++; }
  finally { if (b) await b.close(); srv.kill(); console.log(JSON.stringify({ failed })); process.exit(failed ? 1 : 0); }
})();
