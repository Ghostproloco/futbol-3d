// Mide las opciones de pase en cada situación de ataque (js/situations.js) tras dejar moverse a la IA 1,5 s con el
// poseedor quieto. Compara el apoyo nuevo con el anterior (lab.support(false)) y saca una foto cenital de cada una.
// node tools/situaciones.cjs [carpeta_fotos]
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const OUT = process.argv[2]; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const PORT = 8990 + Math.floor(Math.random() * 9);
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    await new Promise(r => setTimeout(r, 500));
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
    await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
    await page.addStyleTag({ content: '#btns,#joy,#tag{display:none!important}' });
    const ids = await page.evaluate(async () => (await import('./js/situations.js')).SITUATIONS.map(s => s.id));
    for (const id of ids) {
      const row = { id };
      for (const mode of ['antes', 'ahora']) {
        const r = await page.evaluate(async ([id, mode]) => {
          const S = (await import('./js/situations.js')).SITUATIONS.find(s => s.id === id), G = __game, L = G.lab;
          L.hold(false); L.cam(null); L.support(mode === 'ahora'); L.setAutoplay(false); L.situation(S);
          const o = G.ball.owner; o.immune = 9;   // el poseedor espera quieto: que no se lo roben mientras se mide
          for (let i = 0; i < 90; i++) { G.step(1 / 60); if (G.ball.owner !== o) return { robado: true }; }
          const op = L.options(); const s = op.sum;
          const dd = G.t.flip, P = q => [+(q.x * dd).toFixed(1), +q.z.toFixed(1)];
          return { pos: { o: P(o), a: L.teams[0].map(P), d: L.teams[1].map(P), list: op.list.map(x => ({ n: x.name, good: x.good, lane: x.lane, open: x.open, off: x.offside })), names: L.teams[0].map(q => q.name) }, buenas: s.buenas, delante: s.delante, lado: s.lado, detras: s.detras, fuera: s.fuera, jobs: G.lab.teams[0].map(p => p.job).filter(Boolean).join(',') };
        }, [id, mode]);
        row[mode] = r;
        if (OUT && r.pos) fs.writeFileSync(path.join(OUT, id + '-' + mode + '.json'), JSON.stringify(r.pos));
        delete r.pos;
      }
      console.log(JSON.stringify(row));
    }
    await page.evaluate(() => __game.lab.support(true));
    if (errors.length) console.log('errores', errors);
  } finally { await browser.close(); server.kill(); }
})();
