// Ajustes → Copia de mi partida: guardar el código, perder el progreso y recuperarlo pegándolo. npm run test:backup
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const PORT = 8793;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser, failed = 0;
  const check = (name, ok, info) => { if (!ok) failed++; console.log((ok ? 'OK   ' : 'FALLA') + ' ' + name + ' ' + JSON.stringify(info ?? '')); };
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    for (const vp of [{ width: 844, height: 390 }, { width: 667, height: 375 }]) {
      const ctx = await browser.newContext({ viewport: vp, permissions: ['clipboard-read', 'clipboard-write'] });
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      const tag = vp.width + 'x' + vp.height;
      await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
      await page.evaluate(() => document.getElementById('account-dialog')?.close());
      // progreso conocido: abre Mi Equipo una vez para que exista gl_my y le pone monedas
      await page.evaluate(() => { const m = JSON.parse(localStorage.getItem('gl_my') || 'null'); if (m) { m.coins = 4321; localStorage.setItem('gl_my', JSON.stringify(m)); } localStorage.setItem('gl_tut_done', '1'); });
      await page.reload(); await page.waitForFunction(() => !!window.__game); await page.evaluate(() => document.getElementById('account-dialog')?.close());
      const before = await page.evaluate(() => JSON.parse(localStorage.getItem('gl_my') || 'null'));
      check(tag + ' hay_progreso', before && before.coins === 4321, before && before.coins);
      await page.click('#h-set'); await page.click('#o-bk-out');
      await page.waitForFunction(() => document.getElementById('bk-code').value.startsWith('ER27'));
      const out = await page.evaluate(() => { const r = e => { const b = document.getElementById(e).getBoundingClientRect(); return b.width > 0 && b.top >= 0 && b.bottom <= innerHeight + 1 && b.left >= 0 && b.right <= innerWidth + 1; }; return { code: document.getElementById('bk-code').value, sum: document.getElementById('bk-sum').textContent, copy: r('bk-copy'), close: r('bk-close'), read: document.getElementById('bk-read').offsetParent !== null }; });
      check(tag + ' guardar_muestra_codigo', out.code.length > 40 && /4321 monedas/.test(out.sum), { len: out.code.length, sum: out.sum });
      check(tag + ' botones_visibles', out.copy && out.close && !out.read, out);
      await page.click('#bk-copy');
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
      check(tag + ' copiar_al_portapapeles', clip === out.code, clip.length);
      await page.click('#bk-close');
      // pierde el progreso (móvil nuevo)
      await page.evaluate(() => { const m = JSON.parse(localStorage.getItem('gl_my')); m.coins = 5; localStorage.setItem('gl_my', JSON.stringify(m)); localStorage.removeItem('gl_tut_done'); });
      await page.click('#o-bk-in');
      await page.fill('#bk-code', 'esto no es una copia'); await page.click('#bk-read');
      const bad = await page.evaluate(() => ({ msg: document.getElementById('bk-msg').textContent, conf: document.getElementById('bk-confirm').offsetParent !== null }));
      check(tag + ' codigo_malo_avisa', /no es un código/.test(bad.msg) && !bad.conf, bad);
      await page.fill('#bk-code', out.code.slice(0, -10)); await page.click('#bk-read');
      const cut = await page.evaluate(() => document.getElementById('bk-msg').textContent);
      check(tag + ' codigo_cortado_avisa', /incompleto|dañado/.test(cut), cut);
      await page.fill('#bk-code', out.code); await page.click('#bk-read');
      await page.waitForFunction(() => document.getElementById('bk-confirm').offsetParent !== null);
      const sum = await page.evaluate(() => document.getElementById('bk-sum').textContent);
      check(tag + ' resumen_antes_de_confirmar', /4321 monedas/.test(sum) && /Copia del/.test(sum), sum);
      const still = await page.evaluate(() => JSON.parse(localStorage.getItem('gl_my')).coins);
      check(tag + ' nada_cambia_sin_confirmar', still === 5, still);
      await Promise.all([page.waitForNavigation(), page.click('#bk-confirm')]);
      await page.waitForFunction(() => !!window.__game);
      const after = await page.evaluate(() => ({ coins: JSON.parse(localStorage.getItem('gl_my')).coins, tut: localStorage.getItem('gl_tut_done'), home: document.body.innerText.includes('4321') || document.body.innerText.includes('4.321') }));
      check(tag + ' recuperado_tras_reiniciar', after.coins === 4321 && after.tut === '1', after);
      // atrás de Android cierra la ventana de la copia
      await page.evaluate(() => document.getElementById('account-dialog')?.close());
      await page.click('#h-set'); await page.click('#o-bk-in');
      const b = await page.evaluate(() => { const r = __game.lab.back(); return { r, open: !document.getElementById('bkm').classList.contains('hide'), set: !document.getElementById('setm').classList.contains('hide') }; });
      check(tag + ' atras_cierra_ventana', b.r === true && !b.open && b.set, b);
      check(tag + ' sin_errores_js', errors.length === 0, errors.slice(0, 3));
      await ctx.close();
    }
  } catch (e) { failed++; console.log('FALLA excepcion ' + e.message); }
  finally { if (browser) await browser.close(); server.kill(); }
  console.log(failed ? `${failed} FALLOS` : 'TODO OK'); process.exit(failed ? 1 : 0);
})();
