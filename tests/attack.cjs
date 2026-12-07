// Situaciones de ataque reproducibles (js/situations.js) jugadas con los mismos controles que una persona:
// stick (lab.stick = camino del joystick) y acciones de botón (lab.action = J/K/L/I). Cada situación se juega
// BIEN (la opción razonable) y MAL (un pase a un compañero tapado, o tarde) varias veces con los defensores algo movidos.
// Comprueba que la opción buena funciona la mayoría de veces, que la mala falla más y que el defensor puede responder.
// npm run test:attack     (REPORT_ONLY=1 sólo informa)
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const PORT = 8781;
(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  let browser, failed = 0;
  try {
    await new Promise(r => setTimeout(r, 500));
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${PORT}`); await page.waitForFunction(() => !!window.__game);
    await page.click('#t-quick'); await page.click('#play'); await page.click('#kickoff'); await page.click('#intro');
    const res = await page.evaluate(async ([ONLY, N]) => {
      const { SITUATIONS } = await import('./js/situations.js');
      const G = __game, L = G.lab, d = () => G.t.flip;
      const W = (ax, z) => ({ x: ax * d(), z });
      const run = s => { for (let i = 0; i < Math.round(s * 60); i++) { G.step(1 / 60); if (G.state !== 'play') return false; } return true; };
      const aim = (p, t) => { const dx = t.x - p.x, dz = t.z - p.z, m = Math.hypot(dx, dz) || 1; L.stick(dx / m, dz / m); };
      const tap = (kind, s = 0.05) => { L.action(kind + 'Down'); run(s); L.action(kind + 'Up'); };
      const hold = (kind, on) => L.action(kind, on);
      const evs = () => L.events;
      // espera hasta que alguien tenga el balón, salga, se tire o pase el tiempo
      const settle = (s = 3) => { for (let i = 0; i < s * 60; i++) { G.step(1 / 60); if (G.state !== 'play') return 'parado'; if (evs().some(e => e.type === 'shot')) return 'tiro'; const o = G.ball.owner; if (o && G.ball.target == null && !(o.team === 0 && o === G.ctrl && i < 6)) return o.team === 0 ? 'nuestro' : 'rival'; } return G.ball.owner ? (G.ball.owner.team === 0 ? 'nuestro' : 'rival') : 'suelto'; };
      const ahead = () => G.ball.owner ? G.ball.owner.x * d() : -99;
      const mate = (S, i) => S.att[i];
      // la peor opción de pase según el propio motor (menor holgura de la línea): la "decisión mala" de una persona
      // (sólo compañeros separados al menos 20º de cualquier otro: si hay otro casi en la misma línea, apuntar no distingue)
      const worst = () => { const o = G.ball.owner, ang = p => Math.atan2(p.z - o.z, p.x - o.x), mates = L.teams[0].filter(p => p !== o && p.g.visible !== false);
        const sep = p => mates.every(q => q === p || Math.abs(Math.atan2(Math.sin(ang(p) - ang(q)), Math.cos(ang(p) - ang(q)))) > 0.35);
        const w = L.options().list.filter(x => x.L <= 35).map(x => ({ ...x, p: mates.find(m => m.name === x.name) })).filter(x => x.p && sep(x.p)).sort((a, b) => a.lane - b.lane)[0];
        return w.p; };
      // Ejecución de cada situación: devuelve true si sale bien. bien=false juega la versión mala.
      const PLAN = {
        salida_portero: (S, bien) => { const g = mate(S, 0); run(0.6); aim(g, bien ? mate(S, 1) : worst()); tap('pass'); return settle(4) === 'nuestro'; },
        centro: (S, bien) => { // mal: conduce hacia los dos mediocentros en vez de soltarla
          if (!bien) { L.stick(d(), 0); run(1.6); if (G.ball.owner !== mate(S, 0)) return false; }
          aim(mate(S, 0), mate(S, 3)); tap('pass'); return settle() === 'nuestro'; },
        banda_izq: (S, bien) => { aim(mate(S, 0), bien ? mate(S, 2) : worst()); tap('pass'); return settle() === 'nuestro'; },
        banda_der: (S, bien) => { aim(mate(S, 0), bien ? mate(S, 2) : worst()); tap('pass'); return settle() === 'nuestro'; },
        pared: (S, bien) => { const a = mate(S, 0), b = mate(S, 1), df = S.def[0];
          // bien: conduce hacia el defensor para fijarlo, pasa al compañero y, mientras el balón va, prepara la devolución
          // AL HUECO de primeras a la espalda del defensor. mal: pasa de lejos, el compañero controla, se para y la
          // devuelve raso a los pies cuando el defensor ya ha vuelto.
          if (bien) { L.stick(d(), 0); for (let i = 0; i < 90; i++) { G.step(1 / 60); if (Math.hypot(df.x - a.x, df.z - a.z) < 3.6) break; }
            aim(a, b); tap('pass'); run(0.2); aim(G.ctrl, { x: a.x + d() * 10, z: a.z - 1 }); hold('long', true); run(0.05); hold('long', false);
            if (settle(2) !== 'nuestro') return false; run(0.1); return settle(3.5) === 'nuestro' && ahead() > 22; }
          aim(a, b); tap('pass'); if (settle(2) !== 'nuestro') return false; L.stick(0, 0);
          run(1.5); aim(G.ctrl, a); tap('pass');
          return settle(3) === 'nuestro' && ahead() > 22; },
        hueco: (S, bien) => { const a = mate(S, 0); run(bien ? 0.5 : 0.05); aim(a, bien ? W(34, -6) : W(30, 1)); if (bien) { hold('long', true); run(0.05); hold('long', false); } else tap('pass');
          return settle(3.5) === 'nuestro' && ahead() > 25; },
        cambio: (S, bien) => { const a = mate(S, 0); aim(a, bien ? mate(S, 2) : worst()); tap('pass', bien ? 0.6 : 0.05); return settle(4) === 'nuestro'; },
        dos_contra_uno: (S, bien) => { const a = mate(S, 0), b = mate(S, 1); L.stick(d(), 0.1);
          if (bien) { for (let i = 0; i < 90; i++) { G.step(1 / 60); const df = S.def[0]; if (Math.hypot(df.x - a.x, df.z - a.z) < 4.5) break; } aim(a, b); tap('pass'); }
          else { run(2.0); }
          L.stick(0, 0); const r = settle(3); return r === 'nuestro' && ahead() > 28 || r === 'tiro'; },
        contra_tres_dos: (S, bien) => { const a = mate(S, 0); L.stick(d(), 0); run(bien ? 1.0 : 2.4); aim(a, mate(S, 1)); tap('pass'); L.stick(0, 0);
          const r = settle(3); return (r === 'nuestro' && ahead() > 14) || r === 'tiro'; },
        centro_remate: (S, bien) => { const a = mate(S, 0);
          // bien: centro al rematador más libre (el que tiene al defensor más lejos); mal: conduce hacia dentro contra el
          // centrocampista y centra tarde, cuando la defensa ya está colocada
          const free = q => Math.min(...S.def.map(o => Math.hypot(o.x - q.x, o.z - q.z)));
          if (!bien) { L.stick(0.3 * d(), 1); run(1.4); if (G.ball.owner !== a) return false; }
          aim(a, bien ? [mate(S, 1), mate(S, 2)].sort((x, y) => free(y) - free(x))[0] : mate(S, 1)); hold('cross', true); run(0.05); hold('cross', false);
          for (let i = 0; i < 150; i++) { G.step(1 / 60); const b = G.ball; if (b.owner || G.state !== 'play') break;
            const c = G.ctrl; if (c && Math.hypot(b.x - c.x, b.z - c.z) < 4 && b.y < 2.6) { aim(c, W(52.5, 0)); tap('shoot', 0.12); break; } }
          return settle(2) === 'tiro' || evs().some(e => e.type === 'shot' || e.type === 'header'); },
        pase_atras: (S, bien) => { const a = mate(S, 0); aim(a, bien ? mate(S, 1) : worst()); tap('pass'); if (settle(2.5) !== 'nuestro') return false;
          aim(G.ctrl, W(52.5, 0)); tap('shoot', 0.25); return settle(1.5) === 'tiro' || evs().some(e => e.type === 'shot'); },
        bloque: (S, bien) => { // circular: a un lado, al otro, y al pivote; mal = pase directo al delantero rodeado
          if (!bien) { aim(mate(S, 0), worst()); tap('pass'); return settle() === 'nuestro'; }
          for (const i of [1, 5, 6, 2]) { aim(G.ctrl, mate(S, i)); tap('pass'); if (settle(3) !== 'nuestro') return false; run(0.3); }
          return true; },
        transicion: (S, bien) => { const a = mate(S, 0); run(bien ? 0.05 : 1.2); aim(a, S.def[0]); L.action('shootDown'); run(0.05); L.action('shootUp'); L.stick(0, 0);
          if (settle(1.5) !== 'nuestro') return false; aim(G.ctrl, mate(S, 1)); tap('pass'); return settle(3) === 'nuestro'; },
      };
      const out = {};
      for (const sit of SITUATIONS.filter(s => !ONLY || s.id === ONLY)) {
        const r = { bien: 0, mal: 0, n: 0, defensa: 0 };
        for (let k = 0; k < N; k++) for (const bien of [true, false]) {
          const j = (k - (N - 1) / 2) * (2.5 / (N - 1));                                // defensores un poco movidos en cada intento
          const S = L.situation({ ...sit, d: sit.d.map(([ro, x, z]) => [ro, x + j * 0.6, z + j]) });
          L.stick(0, 0); L.clear();
          let ok = false; try { ok = PLAN[sit.id](S, bien); } catch (e) { r.err = String(e); }
          L.stick(0, 0);
          if (bien) { r.n++; if (ok) r.bien++; } else if (ok) r.mal++;
          if (evs().some(e => (e.type === 'intercept' || e.type === 'steal' || e.type === 'save' || e.type === 'claim' || e.type === 'control' || e.type === 'deflect') && L.teams[1].some(p => p.name === e.by || p.name === e.who))) r.defensa++;
          if (ONLY) (r.trazas = r.trazas || []).push((bien ? 'BIEN ' : 'MAL ') + ok + ': ' + evs().map(e => e.type + ':' + (e.who || e.by || '') + (e.to ? '>' + e.to : '') + (e.kind ? '(' + e.kind + ')' : '')).join(' '));
        }
        out[sit.id] = r;
      }
      return out;
    }, [process.env.ONLY || '', +(process.env.N || 10)]);
    for (const [id, r] of Object.entries(res)) {
      // buena opción: funciona al menos el 60 % de las veces; la mala funciona menos; y la defensa interviene en algún intento
      const ok = r.bien >= 0.6 * r.n && r.mal < r.bien && r.defensa > 0 && !r.err;
      if (!ok) failed++;
      console.log((ok ? 'OK   ' : 'FALLA') + ' ' + id.padEnd(16) + ' ' + JSON.stringify(r));
    }
    if (errors.length) { failed++; console.log('errores', errors); }
  } catch (e) { console.error(e); failed++; }
  finally { if (browser) await browser.close(); server.kill(); }
  console.log(JSON.stringify({ failed }));
  process.exit(failed && !process.env.REPORT_ONLY ? 1 : 0);
})();
