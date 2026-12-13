// Recorre las pantallas del juego en inglés y lista los textos que siguen en español (no están en js/lang/en.js).
// uso: node tools/i18n-missing.cjs [salida.json]   (sin salida: imprime la lista)
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const PORT = 8797;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser; const visited = [];
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { localStorage.setItem('gl_lang', 'en'); window.__i18nMiss = true; });
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => document.getElementById('account-dialog')?.close());
    const vis = sel => page.isVisible(sel).catch(() => false);
    const click = async sel => { if (await vis(sel)) { await page.click(sel, { timeout: 3000 }).catch(() => {}); await page.waitForTimeout(250); return true; } return false; };
    const back = async () => { for (const s of ['#bk-close', '#packclose', '#myclose', '#subclose', '#sqclose', '.screen:not(.hide) .back']) if (await click(s)) return; };
    const home = async () => { for (let i = 0; i < 4 && !(await vis('#t-quick')); i++) await back(); };
    const tour = async (name, fn) => { try { await fn(); visited.push(name); } catch (e) { visited.push(name + ' (error: ' + e.message.split('\n')[0] + ')'); } await home(); };
    // botones de pestañas dentro de una vista
    const tabs = async sel => { const n = await page.locator(sel).count(); for (let i = 0; i < n; i++) { await page.locator(sel).nth(i).click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(250); } };

    await tour('ajustes', async () => { await click('#h-set'); await click('#o-bk-out'); await click('#bk-close'); await click('#o-bk-in'); await page.fill('#bk-code', 'x'); await click('#bk-read'); await click('#bk-close'); });
    await tour('mi equipo', async () => { await click('#mybtn'); await tabs('#mytabs button'); });
    await tour('sobres', async () => { await click('#t-packs'); await tabs('#mytabs button'); });
    await tour('mercado', async () => { await click('#t-market'); });
    await tour('plantillas', async () => { await click('#t-squads'); const c = page.locator('#sqvview button'); if (await c.count()) { await c.first().click().catch(() => {}); await page.waitForTimeout(300); } });
    await tour('modos', async () => { await click('#t-modes'); for (const m of ['#t-league', '#t-cup', '#t-champ', '#t-events', '#t-ach', '#t-career']) { await click(m); await page.waitForTimeout(300); const b = page.locator('.screen:not(.hide) button:not(.back)'); if (await b.count()) { await b.first().click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(300); } await back(); if (!(await vis('#t-league'))) { await home(); await click('#t-modes'); } } });
    await tour('entrenamiento', async () => { await click('#t-train'); const b = page.locator('#trlist button'); if (await b.count()) { await b.first().click().catch(() => {}); await page.waitForTimeout(1500); await page.evaluate(() => { for (let i = 0; i < 20; i++) __game.step(0.1); }); } await page.evaluate(() => __game.lab?.back?.()); await page.evaluate(() => __game.lab?.back?.()); });
    await tour('tutorial', async () => { await click('#t-train'); await click('#tut-start'); await page.waitForTimeout(1200); await page.evaluate(() => { for (let i = 0; i < 30; i++) __game.step(0.1); }); await click('#tut-skip'); });
    await tour('partido', async () => {
      await click('#t-quick'); await click('#rv-rand'); await click('#play'); await page.waitForTimeout(500);
      await click('#kickoff'); await page.waitForTimeout(800); await click('#intro');
      await page.evaluate(() => { __game.lab.setAutoplay(true); for (let i = 0; i < 300; i++) __game.step(0.1); });
      await page.evaluate(() => __game.lab.back()); await page.waitForTimeout(300); await click('#subs'); await page.waitForTimeout(300); await click('#subclose'); await click('#resume');
      for (let i = 0; i < 60 && !(await vis('#htm')) && !(await vis('#endm')); i++) await page.evaluate(() => { for (let k = 0; k < 40; k++) __game.step(0.25); });
      if (await vis('#htm')) { const tb = page.locator('#httalk button'); if (await tb.count()) await tb.first().click().catch(() => {}); await page.waitForTimeout(300); await click('#ht-go'); }
      for (let i = 0; i < 120 && !(await vis('#endm')); i++) { await page.evaluate(() => { for (let k = 0; k < 40; k++) __game.step(0.25); }); if (i % 10 === 9) await page.mouse.click(422, 150).catch(() => {}); }
      await page.waitForTimeout(500); await click('#tomenu');
    });
    const miss = await page.evaluate(() => window.__i18n.missing());
    const out = { visited, errors, missing: miss.sort() };
    if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
    else console.log(miss.join('\n'));
    console.log(`\n${miss.length} textos sin traducir · pantallas: ${visited.join(', ')}${errors.length ? ' · ERRORES JS: ' + errors.slice(0, 3).join(' | ') : ''}`);
  } finally { if (browser) await browser.close(); server.kill(); }
})();
