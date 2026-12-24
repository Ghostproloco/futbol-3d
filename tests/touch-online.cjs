// v117: controles táctiles del INVITADO online: dos páginas (anfitrión e invitado) unidas por un canal local que hace de
// servidor (no se conecta a internet). Los botones mantenidos llegan al anfitrión, y si el sistema corta un dedo o se abre
// la pausa, al anfitrión no se le queda nada pulsado.  npm run test:touch-online
const { chromium, devices } = require('playwright'); const { spawn } = require('node:child_process'); const path = require('node:path');
const PORT = 8797, wait = ms => new Promise(r => setTimeout(r, ms));
const STUB = `window.Colyseus={Client:class{async create(n,o){return room('host')}async join(n,o){return room('guest')}}};
function room(role){const ch=new BroadcastChannel('sala'),h={};window.__room=1;ch.onmessage=e=>{const d=e.data;if(d.from===role)return;if(d.t==='hello'){h.start&&h.start({names:{host:'Ana',guest:'Luis'}});if(role==='host')ch.postMessage({t:'hello',from:role});return;}h[d.t]&&h[d.t](d.m);};
if(role==='guest')setTimeout(()=>ch.postMessage({t:'hello',from:role}),300);return{onMessage(t,f){h[t]=f},onLeave(){},send(t,m){ch.postMessage({t,m,from:role})},leave(){ch.close()},reconnectionToken:'x'};}`;
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let b, failed = 0; const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'OK   ' : 'FALLA') + ' ' + n + ' ' + JSON.stringify(info)); };
  try {
    await wait(600); b = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const ctx = await b.newContext({ ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 }), errs = [];
    await ctx.route('**/lib/colyseus.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await ctx.route('**/js/firebase-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export const FIREBASE_CONFIG=null;' }));
    // el dibujo va despacio (sin GPU las dos páginas se ahogan); el anfitrión simula a mano con __game.step
    await ctx.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => setTimeout(() => raf(f), window.__slow || 0); });
    const open = async () => { const p = await ctx.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://127.0.0.1:${PORT}`); await p.waitForFunction(() => !!window.__game); await p.evaluate(() => { document.getElementById('account-dialog')?.close(); document.getElementById('t-online').click(); }); return p; };
    const hp = await open(), gp = await open(), H = (f, a) => hp.evaluate(f, a), G = (f, a) => gp.evaluate(f, a);
    await H(() => document.getElementById('on-create').click()); await hp.waitForFunction(() => window.__room);
    await G(() => { document.getElementById('on-code').value = 'ABCD'; document.getElementById('on-join').click(); });
    await hp.waitForFunction(() => __game.net.online?.live); await H(() => { document.getElementById('intro')?.click(); __game.lab.hold(true); window.__slow = 150; });
    await gp.waitForFunction(() => __game.net.online?.live && __game.net.gSnaps > 1); await H(() => __game.lab.play()); await gp.waitForFunction(() => __game.state === 'play'); await gp.bringToFront(); await G(() => { window.__slow = 60; });
    const cdp = await ctx.newCDPSession(gp), F = new Map(), pts = () => [...F].map(([id, p]) => ({ id, x: p.x, y: p.y }));
    const down = (id, x, y) => { F.set(id, { x, y }); return cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts() }); }, move = (id, x, y) => { F.set(id, { x, y }); return cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts() }); };
    const up = id => { const p = F.get(id); F.delete(id); return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: F.size ? [{ id, x: p.x, y: p.y }] : [] }); }, cancel = () => { F.clear(); return cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); };
    const mid = s => G(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
    // lo que el anfitrión cree que tiene pulsado el invitado; until: espera a que llegue por la red
    const hs = () => H(() => { const S = __game.net.slots[1], i = S.input; return { tiro: S.shootHeld, pase: S.passHeld, hueco: S.longHeld, presion: i.press, contener: i.jockey, correr: i.sprint, m: +Math.hypot(i.x, i.z).toFixed(2) }; });
    const until = async f => { let v; for (let n = 0; n < 40; n++) { v = await hs(); if (f(v)) break; await wait(150); } return v; }, free = v => !v.tiro && !v.pase && !v.hueco && !v.presion && !v.contener && !v.correr && v.m === 0;
    const set = async own => { await H(own => { const g = __game, L = g.lab; L.play(); const u = L.teams[1].find(p => p.role === 'MF'), r = L.teams[0].find(p => p.role === 'MF'); [...L.teams[0], ...L.teams[1]].forEach((p, i) => { if (p !== u && p !== r) { L.place(p, i % 2 ? 40 : -40, -30 + i * 2.7); p.stun = 999; } }); L.place(u, 5, 0, Math.PI); L.place(r, 12, 5, 0); r.stun = 99; g.net.slots[1].ctrl = u; L.takeBall(own ? u : r); g.step(0.2); L.clear(); }, own); await gp.waitForFunction(own => { const g = __game; return g.ball.owner && g.ctrl && (g.ball.owner === g.ctrl) === own; }, own); };

    const jy = await mid('#jbase'); await set(false); await down(1, ...jy); await move(1, jy[0] + 50, jy[1]); const j1 = await until(v => v.m > 0.9); await up(1); const j2 = await until(free);
    check('joystick_del_invitado', j1.m > 0.9 && free(j2), { j1: j1.m, j2: j2.m });
    for (const [id, k] of [['#b-long', 'presion'], ['#b-cross', 'contener']]) { await set(false); await down(2, ...await mid(id)); await until(v => v[k]); await wait(700); const a = await hs(); await up(2); const z = await until(free); check(k + '_del_invitado_se_mantiene', a[k] && free(z), { mantenido: a[k], suelto: !z[k] }); }
    for (const [id, k] of [['#b-shoot', 'tiro'], ['#b-pass', 'pase'], ['#b-long', 'hueco']]) { await set(true); await down(2, ...await mid(id)); const a = await until(v => v[k]); await cancel(); const z = await until(free); await H(() => __game.step(0.6)); const n = await H(() => __game.lab.events.filter(e => ['shot', 'pass', 'strike_prepare'].includes(e.type)).length); check('dedo_cortado_en_' + k + '_no_se_queda_en_el_anfitrion', a[k] && free(z) && n === 0, { antes: a[k], despues: z[k], golpeos: n }); }
    await set(true); await down(1, ...jy); await move(1, jy[0] + 50, jy[1]); await down(2, ...await mid('#b-shoot')); await until(v => v.tiro && v.m > 0.9); await G(() => document.getElementById('pause').click()); const p1 = await until(free); await cancel(); await G(() => document.getElementById('resume').click());
    check('pausa_del_invitado_con_dedos_puestos_lo_suelta_todo', free(p1), p1);
    await set(true); await down(2, ...await mid('#b-pass')); await until(v => v.pase); await up(2); await until(free); await H(() => __game.step(0.8)); const ps = await H(() => __game.lab.events.filter(e => e.type === 'pass').length); check('pase_del_invitado_sale_una_vez', ps === 1, { ps });
    // una pausa o un aviso en el móvil del anfitrión no le quita al invitado lo que está haciendo
    await set(true); await down(2, ...await mid('#b-shoot')); await until(v => v.tiro); await H(() => { dispatchEvent(new Event('blur')); }); const hb = await hs(); await cancel(); await until(free); check('aviso_en_el_anfitrion_no_suelta_al_invitado', hb.tiro, hb);
    check('sin_errores_js', errs.length === 0, { errs: errs.slice(0, 3) });
  } catch (e) { console.error(e); failed++; }
  finally { if (b) await b.close(); srv.kill(); console.log(JSON.stringify({ failed })); process.exit(failed ? 1 : 0); }
})();
