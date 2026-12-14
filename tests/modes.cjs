// Modos de juego: centro de modos, Liga, Copa de Campeones (grupos → eliminatorias con penaltis), Eventos y editor
// de botones. Los resultados de tus partidos se fuerzan (no se juegan 90 minutos). npm run test:modes
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const PORT = 8777;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser, failed = 0;
  const check = (name, ok, info) => { if (!ok) failed++; console.log((ok ? 'OK   ' : 'FALLA') + ' ' + name + ' ' + JSON.stringify(info)); };
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game); await page.evaluate(() => document.getElementById('account-dialog')?.close());
    await page.evaluate(() => { for (const k of ['gl_comp2', 'gl_comp', 'gl_events', 'gl_layout']) localStorage.removeItem(k); });
    const coins = () => page.evaluate(() => __game.lab.My ? __game.lab.My.coins : null);
    // juega tu próximo partido con un marcador forzado; devuelve el texto del final
    const play = async (gf, ga) => {
      await page.click('#comp-play'); await page.click('#kickoff'); await page.click('#intro');
      const r = await page.evaluate(([gf, ga]) => { const G = __game, L = G.lab; L.hold(true); L.play(); G.score[0] = gf; G.score[1] = ga; L.endMatch(); return { shoot: !!L.shootout, state: G.state }; }, [gf, ga]);
      return r;
    };
    await page.click('#t-modes');
    check('centro_de_modos', await page.isVisible('#t-champ') && await page.isVisible('#t-events') && await page.isVisible('#t-league') && await page.isVisible('#t-cup'), {});
    // Liga: 7 jornadas → clasificación final
    await page.click('#t-league'); await page.click('#comp-start');
    for (let j = 0; j < 7; j++) { await play(1, 0); await page.click('#again'); }
    const lg = await page.evaluate(() => ({ end: document.querySelector('.compend') && document.querySelector('.compend').textContent, pj: [...document.querySelectorAll('.ltable tr.me td')].map(t => t.textContent)[2] }));
    check('liga_completa', !!lg.end && lg.pj === '7', lg);
    // Copa de Campeones: 3 jornadas de grupo, en cuartos empate → tanda de penaltis
    await page.click('#compm .back'); await page.click('#t-champ'); await page.click('#comp-start');
    const g = await page.evaluate(() => document.querySelectorAll('.groups table').length);
    for (let j = 0; j < 3; j++) { await play(3, 0); await page.click('#again'); }
    const qf = await page.textContent('.compnext small');
    const pen = await play(1, 1);
    let tanda = null;
    if (pen.shoot) tanda = await page.evaluate(() => { const G = __game, L = G.lab; for (let i = 0; i < 60 * 400 && L.shootout; i++) G.step(1 / 60); return { pens: L.pens, state: G.state, txt: document.getElementById('result').textContent }; });
    check('campeones_grupos_y_penaltis', g === 4 && /Cuartos/.test(qf) && pen.shoot && tanda && tanda.state === 'end' && /penaltis/.test(tanda.txt), { g, qf, pen, tanda });
    // Eventos: la remontada empieza 0-2 en el 60'; diez contra once, con 10
    await page.click('#again'); await page.click('#compm .back'); await page.click('#t-events');
    await page.click('[data-ev="remontada"]'); await page.click('#kickoff'); await page.click('#intro');
    const ev = await page.evaluate(() => { const G = __game, L = G.lab; L.hold(true); L.play(); const r = { sc: G.score.join('-'), min: (document.getElementById('clockt') || document.getElementById('clock')).textContent };   /* v100: el reloj lleva dentro la parte (1T/2T); el minuto va en #clockt */ G.score[0] = 3; L.endMatch(); r.rew = document.getElementById('reward').innerText; return r; });
    await page.click('#again'); await page.click('[data-ev="diez"]'); await page.click('#kickoff'); await page.click('#intro');
    const ten = await page.evaluate(() => __game.lab.teams[0].length);
    check('eventos', ev.sc === '0-2' && ev.min === "60'" && /superado/.test(ev.rew) && ten === 10, { ev, ten });
    // Editor de botones: mover TIRO, guardar, recargar y sigue movido
    await page.evaluate(() => __game.lab.endMatch && 0); await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game); await page.evaluate(() => document.getElementById('account-dialog')?.close());
    await page.click('#h-set'); await page.click('#o-lay');
    const bx = await page.locator('#b-shoot').boundingBox(), cx = bx.x + bx.width / 2, cy = bx.y + bx.height / 2;
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx - 120, cy - 50, { steps: 6 }); await page.mouse.up(); await page.click('#lay-plus'); await page.click('#lay-ok');
    await page.reload(); await page.waitForFunction(() => !!window.__game); await page.evaluate(() => document.getElementById('account-dialog')?.close());
    const lay = await page.evaluate(() => JSON.parse(localStorage.getItem('gl_layout') || '{}')['b-shoot']);
    check('editor_de_botones', lay && lay.dx < -100 && lay.s > 1, lay);
    // Alineación en el campo (Mi Equipo) y Plantillas: 11 cartas en el campo con cara; cambiar tocando dos cartas
    await page.click('#mybtn'); await page.click('#mytabs [data-v="xi"]');
    const xi0 = await page.evaluate(() => ({ n: document.querySelectorAll('.pitch .mc').length, subs: document.querySelectorAll('.subsgrid .mc').length, xi: JSON.parse(localStorage.getItem('gl_my')).xi.slice() }));
    await page.click('.pitch .mc[data-slot="10"]'); await page.click('.subsgrid .mc >> nth=0');
    const xi1 = await page.evaluate(() => JSON.parse(localStorage.getItem('gl_my')).xi[10]);
    await page.click('#mybest'); const best = await page.evaluate(() => JSON.parse(localStorage.getItem('gl_my')).xi.length);
    await page.click('#myclose'); await page.click('#t-squads'); await page.click('[data-sq]');
    await page.waitForFunction(() => [...document.querySelectorAll('#sqvview .pitch img.mface')].some(i => i.src.startsWith('data:')), null, { timeout: 20000 }).catch(() => {});
    const sq = await page.evaluate(() => ({ n: document.querySelectorAll('#sqvview .pitch .mc').length, faces: [...document.querySelectorAll('#sqvview img.mface')].filter(i => i.src.startsWith('data:')).length }));
    check('alineacion_y_plantillas', xi0.n === 11 && xi0.subs > 0 && xi1 !== xi0.xi[10] && best === 11 && sq.n === 11 && sq.faces > 0, { xi0: { n: xi0.n, subs: xi0.subs }, cambiado: xi1 !== xi0.xi[10], sq });
    check('sin_errores_js', errors.length === 0, { errors: errors.slice(0, 3) });
  } catch (e) { console.error(e); failed++; }
  finally { if (browser) await browser.close(); server.kill(); }
  console.log(JSON.stringify({ failed }, null, 0));
  process.exit(failed ? 1 : 0);
})();
