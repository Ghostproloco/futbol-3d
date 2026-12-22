// node tools/dev/bake-mm.cjs <carpeta de trabajo> <jobs.json> [salida.bin]
// La carpeta tiene three/, fbx/, glb/ y jugador.glb (ver bake-mm.html). Deja assets/players/mm.bin: cabecera JSON + int16.
const { chromium } = require('playwright'); const { spawn } = require('node:child_process'); const fs = require('fs'), path = require('path');
(async () => {
  const [dir, jobs, outF = path.join(__dirname, '../../assets/players/mm.bin')] = process.argv.slice(2), port = +(process.env.PORT || 9023);
  fs.copyFileSync(path.join(__dirname, 'bake-mm.html'), path.join(dir, 'bake-mm.html')); fs.copyFileSync(jobs, path.join(dir, '_jobs.json'));
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: dir, stdio: 'ignore' }), b = await chromium.launch();
  try {
    await new Promise(r => setTimeout(r, 700)); const p = await b.newPage(); let err = null; p.on('pageerror', e => { err = e.message; console.log('ERR', e.message); });
    await p.goto(`http://127.0.0.1:${port}/bake-mm.html?jobs=_jobs.json`); await p.waitForFunction(() => window.OUT, null, { timeout: 500000 });
    const o = await p.evaluate(() => window.OUT); let F = 0; const head = { v: 1, fps: 30, bones: o.bones, par: o.par, rest: o.rest, off: o.off, clips: [] };
    for (const c of o.clips) { head.clips.push({ name: c.name, tag: c.tag, s: F, n: c.n, loop: c.loop || undefined, contact: c.contact, foot: c.foot, t: c.touches.length ? c.touches : undefined }); F += c.n; console.log(c.name.padEnd(16), c.tag.padEnd(6), 'n', c.n, 'v', c.v.join('/'), 'apoyo', c.con, 'patina', c.skate, 'suelo', c.lift, 'esc', c.hs); }
    const S = 22 * 4 + 3 + 1, A = new Int16Array(F * S), R = new Int32Array(F * 3); let f = 0;
    for (const c of o.clips) for (let i = 0; i < c.n; i++, f++) { A.set(c.q.slice(i * 88, i * 88 + 88), f * S); A.set(c.p.slice(i * 3, i * 3 + 3), f * S + 88); A[f * S + 91] = c.c[i]; R.set(c.r.slice(i * 3, i * 3 + 3), f * 3); }
    head.frames = F; let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]);
    const len = Buffer.alloc(4); len.writeUInt32LE(h.length); fs.writeFileSync(outF, Buffer.concat([len, h, Buffer.from(R.buffer), Buffer.from(A.buffer)]));
    console.log('fotogramas', F, 'bytes', fs.statSync(outF).size, 'gzip', require('zlib').gzipSync(fs.readFileSync(outF)).length);
  } finally { await b.close(); srv.kill(); }
})();
