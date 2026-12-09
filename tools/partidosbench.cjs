// N partidos completos máquina contra máquina: goles, tiros, paradas, pases, pérdidas por conducción.
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const N = +process.argv[2] || 6, PORT = 8785 + (+process.argv[3] || 0);
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 600));
  const b = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage({ viewport: { width: 640, height: 400 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`http://127.0.0.1:${PORT}`); await pg.waitForFunction(() => !!window.__game); await pg.evaluate(() => document.getElementById('account-dialog')?.close());
  const tot = { goals: 0, shots: 0, saves: 0, passes: 0, steals: 0, intercepts: 0, n: 0 }, scores = [];
  for (let i = 0; i < N; i++) {
    await pg.click('#t-quick'); await pg.click('#play'); await pg.click('#kickoff'); await pg.click('#intro');
    const r = await pg.evaluate((SEED) => { let s = 7 + SEED; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); const r = __game.sim(340, 1);
      const ev = __game.lab.events; return { score: r.score, shots: r.stats.shots, saves: r.saves, passes: r.passes, steals: ev.filter(e => e.type === 'steal').length, inter: ev.filter(e => e.type === 'intercept').length, sd: ev.filter(e=>e.type==='shot').map(e=>e.dist+e.kind[0]).join(' '), h: ev.reduce((a,e)=>(a[e.type]=(a[e.type]||0)+1,a),{}) }; }, i * 7919);
    console.error(r.sd, JSON.stringify(r.score));
    scores.push(r.score.join('-')); tot.goals += r.score[0] + r.score[1]; tot.shots += r.shots[0] + r.shots[1]; tot.saves += r.saves; tot.passes += r.passes; tot.steals += r.steals; tot.intercepts += r.inter; tot.n++;
    await pg.evaluate(() => { document.getElementById('tomenu')?.click(); });
  }
  for (const k of ['goals', 'shots', 'saves', 'passes', 'steals', 'intercepts']) tot[k] = +(tot[k] / tot.n).toFixed(1);
  console.log(JSON.stringify({ porPartido: tot, scores }), errs.slice(0, 2));
  await b.close(); srv.kill();
})();
