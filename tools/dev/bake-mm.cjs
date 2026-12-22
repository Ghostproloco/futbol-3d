// node tools/dev/bake-mm.cjs <carpeta de trabajo> <jobs.json> [salida.bin]
// La carpeta tiene three/, fbx/, glb/ y jugador.glb (ver bake-mm.html). Deja assets/players/mm.bin: cabecera JSON + int16 en diferencias, con gzip (lo lee parseMM de js/mm.js).
const { chromium } = require('playwright'); const { spawn } = require('node:child_process'); const fs = require('fs'), path = require('path');
(async () => {
  const [dir, jobs, outF = path.join(__dirname, '../../assets/players/mm.bin')] = process.argv.slice(2), port = +(process.env.PORT || 9023);
  fs.copyFileSync(path.join(__dirname, 'bake-mm.html'), path.join(dir, 'bake-mm.html')); fs.copyFileSync(jobs, path.join(dir, '_jobs.json'));
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: dir, stdio: 'ignore' }), b = await chromium.launch();
  try {
    await new Promise(r => setTimeout(r, 700)); const p = await b.newPage(); let err = null; p.on('pageerror', e => { err = e.message; console.log('ERR', e.message); });
    await p.goto(`http://127.0.0.1:${port}/bake-mm.html?jobs=_jobs.json`); await p.waitForFunction(() => window.OUT, null, { timeout: 500000 });
    const o = await p.evaluate(() => window.OUT); let F = 0; const head = { v: 1, fps: 30, bones: o.bones, par: o.par, rest: o.rest, off: o.off, clips: [] };
    const JOBS = JSON.parse(fs.readFileSync(jobs, 'utf8')).clips;
    // ciclos: en las carreras rectas («cyc») se busca el tramo en que la pose se repite y se cierra repartiendo la diferencia
    const mulQ = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    o.clips.forEach((c, ci) => { if (!JOBS[ci].cyc) return; const Q = (i, b) => [0, 1, 2, 3].map(k => c.q[i * 88 + b * 4 + k] / 32000); let best = [1e9];
      const dif = (i, j) => { let e = 0; for (let b = 0; b < 22; b++) { const x = Q(i, b), y = Q(j, b); e += (b > 13 || b === 0 ? 2 : 1) * (1 - Math.abs(x[0] * y[0] + x[1] * y[1] + x[2] * y[2] + x[3] * y[3])); } return e; };
      for (let i = 0; i < c.n - 14; i++) for (let j = i + 14; j < Math.min(c.n, i + 42); j++) { const e = (dif(i, j) + (j + 1 < c.n ? dif(i + 1, j + 1) : i ? dif(i - 1, j - 1) : 1)) ; if (e < best[0]) best = [e, i, j]; }
      const [e, i0, j0] = best, n = j0 - i0 + 1, q = [], pp = [], r = [], cc = [];
      const dq = []; for (let b = 0; b < 22; b++) { const x = Q(j0, b), d = mulQ([-x[0], -x[1], -x[2], x[3]], Q(i0, b)); dq.push(d[3] < 0 ? d.map(v => -v) : d); }
      for (let i = 0; i < n; i++) { const t = i / (n - 1); for (let b = 0; b < 22; b++) { const d = dq[b].map((v, k) => k === 3 ? 1 - t + v * t : v * t), m = Math.hypot(...d); let y = mulQ(Q(i0 + i, b), d.map(v => v / m)); if (y[3] < 0) y = y.map(v => -v); q.push(...y.map(v => Math.round(v * 32000))); }
        for (let k = 0; k < 3; k++) { pp.push(Math.round(c.p[(i0 + i) * 3 + k] + (c.p[i0 * 3 + k] - c.p[j0 * 3 + k]) * t)); }
        r.push(c.r[(i0 + i) * 3], c.r[(i0 + i) * 3 + 1], Math.round(c.r[(i0 + i) * 3 + 2] - (c.r[j0 * 3 + 2] - c.r[i0 * 3 + 2]) * t)); cc.push(i === n - 1 ? c.c[i0] : c.c[i0 + i]); }
      console.log('ciclo', c.name, 'fotogramas', i0, j0, 'periodo', ((n - 1) / 30).toFixed(2), 's error', e.toFixed(4)); Object.assign(c, { q, p: pp, r, c: cc, n, loop: true, touches: [] }); });
    for (const c of o.clips) { head.clips.push({ name: c.name, tag: c.tag, s: F, n: c.n, loop: c.loop || undefined, contact: c.contact, foot: c.foot, x: c.x, t: c.touches.length ? c.touches : undefined }); F += c.n; console.log(c.name.padEnd(16), c.tag.padEnd(6), 'n', c.n, 'v', c.v.join('/'), 'apoyo', c.con, 'patina', c.skate, 'suelo', c.lift, 'esc', c.hs); }
    // v2: 66 = x,y,z de 22 giros (w >= 0 se deduce) + 3 cadera + 1 apoyos + 3 raíz, por canales y en diferencias; luego gzip
    head.v = 2; head.frames = F; const S = 73, A = new Int32Array(F * S); let f = 0;
    for (const c of o.clips) for (let i = 0; i < c.n; i++, f++) { for (let b = 0; b < 22; b++) for (let k = 0; k < 3; k++) A[f * S + b * 3 + k] = Math.round(c.q[i * 88 + b * 4 + k] / 4); for (let k = 0; k < 3; k++) { A[f * S + 66 + k] = c.p[i * 3 + k]; A[f * S + 70 + k] = c.r[i * 3 + k]; } A[f * S + 69] = c.c[i]; }
    const D = new Int16Array(F * S); let k = 0; for (let ch = 0; ch < S; ch++) { let p = 0, d = 0; for (let i = 0; i < F; i++) { const v = A[i * S + ch], e = v - p; D[k++] = ch < 69 ? e - d : e; if (Math.abs(ch < 69 ? e - d : e) > 32767) throw Error('desborda ' + ch); d = e; p = v; } }
    const by = Buffer.from(D.buffer), pl = Buffer.alloc(by.length); for (let i = 0; i < D.length; i++) { pl[i] = by[i * 2]; pl[D.length + i] = by[i * 2 + 1]; }   // bytes bajos y altos por separado: comprime mejor
    let h = Buffer.from(JSON.stringify(head)); const len = Buffer.alloc(4); len.writeUInt32LE(h.length);
    const raw = Buffer.concat([len, h, pl]), gz = require('zlib').gzipSync(raw, { level: 9 }); fs.writeFileSync(outF, gz); console.log('fotogramas', F, 'sin comprimir', raw.length, 'fichero', gz.length);
  } finally { await b.close(); srv.kill(); }
})();
