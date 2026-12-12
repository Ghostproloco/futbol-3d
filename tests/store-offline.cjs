// Lanzamiento: la versión de tienda (app/www, STORE=true) no se conecta a ningún sitio de internet. Así lo declaran la
// ficha de Google Play y el formulario "Seguridad de los datos" (app/store/ficha.md). Construye app/www, abre el menú,
// juega unos segundos y comprueba que Online no se ofrece y que no sale ni una petición fuera de 127.0.0.1.
// node tests/store-offline.cjs
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..'), www = path.join(root, 'app', 'www'), PORT = 8791;
execFileSync('bash', [path.join(root, 'app', 'build-www.sh')], { cwd: root, stdio: 'ignore' });
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: www, stdio: 'ignore' });
  let browser;
  try {
    await new Promise(r => setTimeout(r, 600));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    const ext = new Set(), errors = [];
    page.on('request', r => { const u = r.url(); if (/^(data|blob):/.test(u)) return; const h = new URL(u).hostname; if (h !== '127.0.0.1' && h !== 'localhost') ext.add(u.slice(0, 90)); });
    page.on('websocket', w => ext.add('WS ' + w.url().slice(0, 90)));
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
    assert.equal(await page.isVisible('#t-online'), false, 'Online no se ofrece en la versión de tienda');
    await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
    await page.evaluate(() => { __game.lab.setAutoplay(true); __game.step(20); });
    await page.waitForTimeout(1500);
    assert.deepEqual([...ext], [], 'ninguna petición fuera del dispositivo');
    assert.deepEqual(errors, []);
    console.log('OK store-offline: sin Online y sin peticiones externas');
  } finally { if (browser) await browser.close(); server.kill(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
