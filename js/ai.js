import { airContest, passLane, supportSlots, assignSlots, escapeShadow, boxSpots } from './support.js';
import { crossing, keeperAbility, planSave } from './keeper.js';
import { footPoint, tackleContact, TACKLE } from './contact.js';
import { shapeTarget, TACTICS, defReaction, watchPose, seenPose } from './engine.js';
import { receivingVelocity } from './motion.js';

export const DIFFS = [
  // La dificultad cambia reacción, decisiones y errores de la CPU; nunca su velocidad ni su fuerza.
  { name: 'Fácil',  react: 0.16, gkReact: 0.08, err: 0.22, cpuShot: 0.55 },
  { name: 'Normal', react: 0.07, gkReact: 0.03, err: 0.1, cpuShot: 0.75 },
  { name: 'Difícil',react: 0, gkReact: 0, err: 0.03, cpuShot: 0.9 },
];

export function createPlayerAI(match) {
  const {
    HL, HW, GOAL_W, GOAL_H, ball, players, forms, input, slots, supportPlan,
    clamp, rnd, st, spd, dirOf, offLine, segDist, nearestOpp, nearestOf,
    ballLanding, chasePoint, passPoint, throughPoint, bestReceiver, skillWins,
    doShot, doPass, doThrough, passTo, kick, strike, startSkill, startTackle,
    steer, accel, steerReceiver, keeperSafe, logEvent, humanTeam, ctrlOf
  } = match;

  function lineSeenOf(p, lineNow, dt) {
    if (p.lineSeenT === match.simT) return Math.max(lineNow, p.lineSeen);
    p.lineSeenT = match.simT;
    const prev = p.lineSeen, reset = prev == null || Math.abs(prev - lineNow) > 12;
    p.lineSeen = reset ? lineNow : prev + (lineNow - prev) * Math.min(1, dt * (window.__lineK ?? 2.5));
    // v113: además de dónde ve la línea, a qué ritmo la ve moverse (con el mismo retraso). Una subida brusca le sigue
    // pillando; una subida continua (la defensa avanza 1-2 s seguidos) la acompaña hacia atrás, como haría un delantero.
    if (reset) p.lineSeenV = 0; else if (dt > 0) p.lineSeenV = (p.lineSeenV || 0) + ((p.lineSeen - prev) / dt - (p.lineSeenV || 0)) * Math.min(1, dt * (window.__lineVK ?? 2.5));
    return Math.max(lineNow, p.lineSeen);
  }
  // margen extra (m) que se deja el delantero cuando ve la línea subir de forma continua
  const lineBack = p => window.__lineTrack === 0 ? 0 : clamp(-(p.lineSeenV || 0) * (window.__lineVF ?? 0.4), 0, 1.8);

  const penHist = match.penHist || new Map();   // v55: lado de cada penalti por lanzador (toda la sesión)
  function openness(t) { let m = 99; for (const o of match.teams[1 - t.team]) m = Math.min(m, Math.hypot(o.x - t.x, o.z - t.z)); return m; }
  function goalAngle(p) {
    const d = dirOf(p.team), dx = Math.max(0.5, (d * HL - p.x) * d);
    return Math.abs(Math.atan2(GOAL_W - p.z * d, dx) - Math.atan2(-GOAL_W - p.z * d, dx));
  }
  // plan del equipo: el que eligió la persona; la IA cambia de actitud según el marcador en la última media hora
  function teamSystem(team) {
    if (humanTeam(team)) return team === 0 ? match.tactic : 'balanced';
    const sc = match.score, frac = match.matchSeconds ? match.clock / match.matchSeconds : 0;
    const own = (match.coachStyles && match.coachStyles[team]) || 'balanced';   // v52: el estilo de su entrenador
    if (!sc || frac < 0.62) return own;
    const diffG = sc[team] - sc[1 - team];
    if (diffG < 0) return 'allout';
    if (diffG > 0 && frac > 0.75) return 'park';
    return own;
  }
  function teamTactic(team) { return TACTICS[teamSystem(team)] || TACTICS.balanced; }
  function aiDecide(p) {
    const d = dirOf(p.team), gx = d * HL, x = p.x * d, ol = offLine(p.team), T = teamTactic(p.team);
    const [opp, od] = nearestOpp(p), press = clamp((4 - od) / 3, 0, 1);
    const cpu = p.team === 1, noise = () => rnd(0, cpu ? 1.6 - match.diff.cpuShot : 0.6);
    let best = { s: -1e9 };
    const dbg = window.__decLog ? [] : null;   // diagnóstico (tools/decisiones.cjs): candidatos y su puntuación
    const consider = (s, f, info) => { const nz = noise(); if (dbg) dbg.push({ ...info, s: +s.toFixed(2), nz: +nz.toFixed(2) }); s += nz; if (s > best.s) best = { s, f, info }; };
    // tiro
    const distGoal = Math.hypot(gx - p.x, p.z);
    if (x > HL - 32) {
      let block = 0;
      for (const o of match.teams[1 - p.team]) if (o.role !== 'GK') { const [dd, t] = segDist(o.x, o.z, p.x, p.z, gx, 0); if (dd < 1.4 && t > 0.05) block++; }
      const xg = goalAngle(p) * (0.6 + st(p, 'sho') / 160) - block * 0.12 - (distGoal > 22 ? 0.12 : 0);
      // tipo de tiro como lo elegiría un jugador: vaselina si el portero ha salido mucho, rosca desde la frontal o en
      // diagonal con buen disparo, raso de cerca; si no, normal
      const gk = match.teams[1 - p.team].find(q => q.role === 'GK'), gkOut = gk ? (HL - gk.x * d) : 0;
      const kind = gk && gkOut > 5 && distGoal > 11 && distGoal < 26 && Math.hypot(gk.x - p.x, gk.z - p.z) > 4 ? 'chip'
        : distGoal > 15 && distGoal < 25 && st(p, 'sho') >= 75 && Math.random() < 0.55 ? 'finesse'
        : distGoal < 12 && Math.random() < 0.4 ? 'low' : 'normal';
      // v61: tirar con un rival pegado y la línea tapada casi siempre acaba bloqueado: mejor buscar el pase o el hueco
      // v62: mano a mano: si el portero sale a por él, define antes de que le tape (antes conducía hasta 5 m y el portero, encima, la paraba)
      const gkGap = gk ? Math.hypot(gk.x - p.x, gk.z - p.z) : 99, oneOnOne = block === 0 && distGoal < 17 && gkGap < 8 && gkOut > 2.5 ? 1.2 + (8 - gkGap) * 0.35 : 0;
      const crowd = od < 1.6 ? (1.6 - od) * (block > 0 ? 1.6 : 0.6) : 0;
      consider(xg * 14 - 1.2 - crowd + (distGoal > 20 && distGoal < 31 && block === 0 ? 0.25 + (st(p, 'sho') - 75) * 0.04 : 0) - (distGoal > 24 ? 0.6 : 0) + (distGoal < 11 ? 2 : 0) + (kind === 'chip' ? 0.6 : 0) + oneOnOne, () => doShot(p, clamp(distGoal / 26, 0.35, 0.9) + rnd(-0.1, 0.1), aiAim(p, gk, distGoal), kind), { k: 'tiro', dist: +distGoal.toFixed(1), block, kind });
    }
    // pases
    for (const t of match.teams[p.team]) {
      if (t === p || t.stun > 0) continue;
      const L = Math.hypot(t.x - p.x, t.z - p.z); if (L < 5 || L > 48) continue;
      if (t.x * d > ol + 0.3 && t.x * d > x) continue;             // estaría en fuera de juego
      const sw = Math.abs(t.z - p.z) > 24 && L > 22 && Math.sign(t.z) !== Math.sign(p.z) && t.x * d > x - 8;   // cambio de banda
      const lofted = L > 38 || sw || (Math.abs(p.z) > 15 && x > HL - 26 && Math.abs(t.z) < 14);
      // se evalúa el pase que de verdad saldría: desde el BALÓN (no desde el cuerpo: el que presiona está pegado al balón),
      // al punto que elegirá passTo (adelantado o al pie), con los rivales donde estarán y la presión al recibir
      const pt = passPoint(p, t, lofted), tx = pt.tx * d, prog = tx - x;
      const pl = lofted ? null : passLane(ball.x, ball.z, pt.tx, pt.tz, match.teams[1 - p.team]);
      const air = lofted ? airContest(pt.tx, pt.tz, pt.airT(Math.hypot(pt.tx - ball.x, pt.tz - ball.z)), match.teams[1 - p.team], t) : 0;
      const clr = lofted ? clamp(air * 6, -9, 9) : clamp(pl.lane * 6, -9, 9), op = openness(t);
      const recv = lofted ? air : pl.recv;
      // centro al área desde la banda: en el área siempre hay defensas, así que se admite una llegada disputada (el remate
      // se lo juegan en el salto); cuenta cuántos compañeros atacan el área frente a cuántos defensores hay
      const cross = lofted && Math.abs(p.z) > 15 && x > HL - 26 && tx > HL - 17 && Math.abs(pt.tz) < 11;
      if (clr < (cross ? -4.5 : -1.5)) continue;
      // (la presión empuja a soltarla sólo si la línea está abierta: antes sumaba +1,5 también a pases tapados)
      let sc = (prog > 0 ? prog * 0.17 * T.prog : prog * 0.3 * T.back) + Math.min(op, 7) * 0.2 * T.safe + clamp(clr, -1.5, 2.5) * 0.9 * T.safe - L * 0.025 * T.safe - (lofted ? 1.0 * T.safe : 0) + press * (clr > 0 ? 1.5 : 0.3) - 0.6
        + clamp(recv, -1, 0.6) * 1.6 * T.safe;                     // el receptor podrá controlar y seguir (o le entran al recibir)
      sc += Math.min(0, clr) * (T.safe - 1) * 4;                    // posesión: no arriesga una línea tapada
      const wall = t.runWhy === 'pared' && t.runT > 0 && t.x * d > x + 1;   // pared: el que acaba de pasar ya corre por delante
      if (t === p.lastFrom && !wall) sc -= 1.8;                     // evitar la devolución inmediata (salvo la pared)
      if (t.role === 'GK') sc -= 4;
      if (tx > HL - 18 && Math.abs(t.z) < 16) sc += 1.4;            // compañero en el área
      // v61: en el último tercio, dársela al que tiene mejor tiro que uno mismo (pase atrás al punto de penalti, al que entra solo)
      if (x > HL - 35 && tx > HL - 24 && !lofted && recv > -0.2) { const gain = goalAngle({ team: p.team, x: pt.tx, z: pt.tz }) - goalAngle(p); if (gain > 0) sc += Math.min(gain, 0.5) * 7; }
      if (cross) {                                                  // centro: mejor cuantos más rematadores hay en el área
        let inBox = 0, defBox = 0;
        for (const q of match.teams[p.team]) if (q !== p && q.x * d > HL - 18 && Math.abs(q.z) < 12) inBox++;
        for (const q of match.teams[1 - p.team]) if (q.role !== 'GK' && q.x * d > HL - 18 && Math.abs(q.z) < 12) defBox++;
        sc += 1.3 + (inBox >= 2 ? 1.6 : inBox ? 0.4 : -1.5) + Math.min(inBox, 3) * 0.55 - Math.max(0, defBox - inBox) * 0.25 + (x > HL - 14 ? 0.5 : 0) - Math.min(0, clr) * 0.6 + ((t.info?.height || 1) - 1) * 4 + (st(t, 'sho') - 70) * 0.005;   // v114: mejor si el rematador es alto y buen finalizador (antes leía un «phy» que ningún jugador tiene: siempre 70)
      }
      if (p.role === 'GK' || p.role === 'DF') sc += prog > 0 ? 0.3 : 0;
      consider(sc, () => passTo(p, t, lofted), { k: sw ? 'cambio' : cross ? 'centro' : lofted ? 'alto' : prog < -4 ? 'atras' : 'pie', to: t.name, L: +L.toFixed(1), prog: +prog.toFixed(1), clr: +clr.toFixed(2), recv: +recv.toFixed(2), op: +op.toFixed(1), press: +press.toFixed(2) });
      // v61: juego directo: balón largo a la carrera del delantero (aunque haya pase corto), segundas jugadas
      if (teamSystem(p.team) === 'direct' && !lofted && t.role === 'FW' && prog > 10 && L > 20 && L < 46) {
        const ptL = passPoint(p, t, true), airL = airContest(ptL.tx, ptL.tz, ptL.airT(Math.hypot(ptL.tx - ball.x, ptL.tz - ball.z)), match.teams[1 - p.team], t);
        if (airL > -0.6) consider(2.1 + prog * 0.06 + clamp(airL, -0.6, 1) * 1.5 - press * 0.3, () => passTo(p, t, true), { k: 'largo', to: t.name, L: +L.toFixed(1), air: +airL.toFixed(2) });
      }
      // al espacio: el punto de encuentro que elegiría el pase al hueco (carrera del compañero contra el rival más rápido)
      // v88: también al espacio por delante del que llega desde atrás (hasta 16 m antes de la línea) si hay mucho sitio
      // (algo menos si ya va lanzado). Antes sólo contaba el que estaba pegado a la línea: casi nunca había pase al hueco.
      const far = t.x * d <= ol - 7 && t.x * d > ol - 16;
      if (t.role !== 'GK' && t.role !== 'DF' && t.x * d > x + 2 && (t.x * d > ol - 7 || far) && t.x * d < ol + (Math.random() < 0.12 ? 1.6 : 0.3) && L < 40) {
        const tp = throughPoint(p, t);
        // v88: +0,5: con el hueco ya posible, la IA lo elegía 1 de cada 4 veces aunque 3 de cada 4 llegaban y la mitad acababan en tiro
        if (tp.sc > (far ? 0.15 - (t.vx * d > 4 ? 0.15 : 0) : -0.1) && (!far || (tp.tx - t.x) * d > 6)) consider(1.7 + T.through + Math.min(tp.sc, 1) * 2.5 + (tp.tx * d - x) * 0.09 + (st(p, 'pas') - 70) * 0.03 - (t.runCd > 0 || t.runT > 0 ? 0 : 0.3) + (t.runWhy === 'pared' && t.runT > 0 ? 0.7 : 0),
          () => doThrough(p, null, t), { k: t.runWhy === 'pared' && t.runT > 0 ? 'pared' : 'hueco', to: t.name, sc: +tp.sc.toFixed(2) });
      }
    }
    // despeje: apretado cerca de su área, la revienta lejos (hacia arriba y a la banda); así hay balones divididos y bandas
    if (x < -HL + 28 && p.role !== 'GK' && od < 3.2) {
      const side = Math.sign(p.z || rnd(-1, 1)) || 1;
      // v66: en su área con varios rivales alrededor (córner, rechace) no se la juega: la revienta
      const crowd = x < -HL + 18 && Math.abs(p.z) < 22 ? match.teams[1 - p.team].filter(o => o.role !== 'GK' && Math.hypot(o.x - p.x, o.z - p.z) < 7).length : 0;
      consider(press * 2.6 + (x < -HL + 18 ? 0.8 : -0.4) - (p.role === 'FW' ? 1 : 0) - 0.6 + (crowd >= 2 ? 1.6 : 0), () => strike(p, 'pass', () => { kick(p, d * rnd(16, 22), rnd(7, 10), side * rnd(5, 11), 0.9); logEvent('clear', { by: p.name, team: p.team }); }), { k: 'despeje' });
    }
    // conducir hacia el espacio
    let space = 30;
    for (const o of match.teams[1 - p.team]) {
      const ox = (o.x - p.x) * d, oz = o.z - p.z, dd = Math.hypot(ox, oz);
      if (ox > -1 && Math.abs(Math.atan2(oz, ox)) < 0.9) space = Math.min(space, dd);
    }
    // lo que se gana conduciendo: el espacio libre por delante, pero nunca más que lo que queda hasta ~9 m de la portería
    // (antes junto a la línea de fondo "espacio 30 m" valía como en campo abierto y conducía en vez de tirar o pasar)
    const adv = clamp(Math.min(space - 1.5, distGoal - 9), 0, 15);
    consider(adv * 0.22 + T.carry + (st(p, 'dri') - 70) * 0.04 - press * 2.2 + (x < HL - 16 ? 0.8 : -0.5) + (p.role === 'DF' && x > -10 ? -0.8 : 0), () => { p.carry = 0.9; }, { k: 'conducir', space: +space.toFixed(1) });
    // regate ante la presión
    // regate: el resultado del amago no es azar (startSkill): la IA sabe si con ese rival, a esa distancia, le sale
    if (opp && od < 2.6 && p.skillCd <= 0) {
      // se gana al rival más cercano, pero si otro cubre la salida (a < 4 m) el regate acaba en sus pies (robado_tras regate)
      const ahead = ((opp.x - p.x) * d) > -0.5, win = skillWins(p, opp, od);
      let cover = 0; for (const o of match.teams[1 - p.team]) if (o !== opp && o.role !== 'GK') { const dq = Math.hypot(o.x - p.x, o.z - p.z); if (dq < 4.5) cover += (4.5 - dq) / 4.5; }
      consider(win ? 1.4 + (st(p, 'dri') - 70) * 0.05 + (ahead ? 0.6 : 0) + (x > HL - 30 ? 0.5 : 0) : -2, () => startSkill(p), { k: 'regate', win, cover: +cover.toFixed(2) });
    }
    // proteger: de espaldas al rival, ganando tiempo hasta que aparezca una opción (v62: pierde valor si lleva rato protegiendo)
    if (opp && od < 2.4 && Math.hypot(ball.x - p.x, ball.z - p.z) < 0.75) consider(0.15 + press * 1.1 + (st(p, 'dri') - 70) * 0.02 + (p.role === 'FW' ? 0.4 : 0) - (x > HL - 25 ? 0.6 : 0) - (p.shieldHeld || 0) * 1.1, () => { p.shield = 0.7; p.carry = 0; }, { k: 'proteger' });
    // esperar el desmarque: sin presión y con un compañero arrancando hacia el espacio, aguantar un momento
    if (od > 4.5) {
      const runner = match.teams[p.team].some(t => t !== p && t.role !== 'GK' && t.vx * d > 4 && t.x * d > x && t.x * d < ol + 0.3);
      consider(0.6 + (runner ? 1.0 : 0) - (x > HL - 22 ? 0.8 : 0), () => { p.wait = 0.5; p.carry = 0; }, { k: 'esperar', runner });
    }
    // despejar: en campo propio, encimado y sin nada mejor, balón largo hacia la banda (lejos de la portería propia)
    if (x < -HL + 30 && od < 2.6 && p.role !== 'FW') consider(-0.6 + press * 1.6 + (x < -HL + 18 ? 0.8 : 0), () => { const sz = Math.sign(p.z) || 1; p.face = Math.atan2(sz * 0.55, d); doPass(p, { x: d, z: sz * 0.55 }, true, 0.95); }, { k: 'despejar' });
    if (dbg) {   // foto de la decisión: posiciones, velocidades, orientación, candidatos y elegido
      const snap = q => ({ n: q.name, t: q.team, x: +q.x.toFixed(1), z: +q.z.toFixed(1), vx: +q.vx.toFixed(1), vz: +q.vz.toFixed(1) });
      window.__decLog.push({ t: +match.clock.toFixed(2), by: p.name, team: p.team, d, x: +p.x.toFixed(1), z: +p.z.toFixed(1), face: +p.face.toFixed(2), vx: +p.vx.toFixed(1), vz: +p.vz.toFixed(1),
        od: +od.toFixed(1), opp: opp && opp.name, cands: dbg, pick: best.info || null, players: players.map(snap) });
      if (window.__decLog.length > 4000) window.__decLog.shift();
    }
    if (best.f) {
      const k = best.info && best.info.k, shot = k === 'tiro' || k === 'despejar';
      if (['conducir', 'esperar', 'proteger', 'regate', 'tackle'].includes(k)) best.f();
      else {const receiver=match.teams[p.team].find(q=>q.name===best.info?.to);strike(p,shot?'shot':'pass',best.f,false,receiver?{x:receiver.x-p.x,z:receiver.z-p.z}:null);}
    }
  }
  // A dónde apunta la IA: como un delantero, al hueco más grande que deja el portero (palo largo si está centrado);
  // de lejos, con menos precisión buscada. aimZ es la coordenada z de la portería / 3.
  function aiAim(p, gk, dist) {
    const gz = gk ? gk.z : 0, side = Math.abs(gz) > 0.4 ? -Math.sign(gz) : -(Math.sign(p.z) || 1);
    // v114: el buen tirador apunta más cerca del palo (con 75, igual que antes; 95 ≈ +0,26 m; 60 ≈ −0,19 m)
    const k = (st(p, 'sho') - 75) * 0.004, q = dist < 16 ? rnd(0.72, 0.98) + k : rnd(0.35, 0.9) + k;   // v62: de cerca, más al palo (a media altura del portero se la paraba casi siempre)
    return Math.random() < 0.15 ? -side * rnd(0.4, 0.8) : side * q;
  }
  function ownerAI(p, dt) {
    const d = dirOf(p.team), gx = d * HL;
    const sm = spd(p);
    p.think -= dt; p.carry = (p.carry || 0) - dt; p.shield = (p.shield || 0) - dt; p.shieldHeld = p.shield > 0 ? (p.shieldHeld || 0) + dt : Math.max(0, (p.shieldHeld || 0) - dt * 0.5); p.wait = (p.wait || 0) - dt;
    if (match.state === 'freeze') {
      accel(p, 0, 0, dt);
      if (p.think <= 0) {
        p.think = 0.5;
        const distGoal = Math.hypot(gx - p.x, p.z);
        if (match.setPiece === 'pen') { doShot(p, rnd(0.55, 0.85), rnd(-0.95, 0.95)); return; }
        if (match.setPiece === 'fk' && distGoal < 28 && Math.random() < 0.7) { doShot(p, rnd(0.62, 0.85), rnd(-1, 1), Math.random() < 0.6 ? 'finesse' : 'normal'); return; }
        if (match.setPiece === 'corner') {
          // v55: jugada ensayada (la que eligió rules.arrangeSetPiece)
          const mates = match.teams[p.team].filter(q => q !== p && q.role !== 'GK'), plan = p.cornerPlan;
          const by = r => mates.find(q => q.cornerRole === r);
          const tg = (plan === 'short' && by('short')) || (plan === 'near' && by('near')) || (plan === 'far' && (by('far') || by('back'))) || mates.filter(q => Math.abs(q.x - gx) < 16).sort(() => Math.random() - 0.5)[0];
          if (tg) {
            if (match.flash && humanTeam(1 - p.team)) match.flash('CÓRNER ENSAYADO · ' + ({ short: 'EN CORTO', near: 'AL PRIMER PALO', far: 'AL SEGUNDO PALO' }[tg.cornerRole] || 'AL ÁREA'), 1300);
            passTo(p, tg, tg.cornerRole !== 'short'); logEvent('cornerPlan', { plan: tg.cornerRole || 'area', team: p.team }); return;
          }
        }
        if (match.setPiece === 'ko') {
          const back = match.teams[p.team].filter(q => q !== p && q.role === 'MF').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
          if (back) { passTo(p, back, false); return; }
        }
        aiDecide(p);
      }
      return;
    }
    // un rival se le echa encima: decide ya (v117: a 2,1 m y no a 1,4: girar o frenar ya cuesta 0,3-0,4 s) (antes podía seguir conduciendo hasta 0,45 s y le robaban sin hacer nada)
    { const [o2, od2] = nearestOpp(p); if (o2 && od2 < 2.1 && !(p.pressDecT > 0) && p.think > 0.2 && !(p.strikeT > 0)) { p.think = rnd(0.12, 0.22); p.pressDecT = 0.8; } p.pressDecT = (p.pressDecT || 0) - dt; }
    if (p.think <= 0) { p.think = rnd(0.25, 0.45) * (p.carry > 0 ? 1.4 : 1) * teamTactic(p.team).tempo; aiDecide(p); if (ball.owner !== p) return; }
    if (p.shield > 0) {                     // proteger: de espaldas al rival más cercano, alejándose despacio
      const [o] = nearestOpp(p); if (o) { const ax = p.x - o.x, az = p.z - o.z, m = Math.hypot(ax, az) || 1; steer(p, p.x + ax / m * 3, clamp(p.z + az / m * 3, -HW + 2, HW - 2), 1.6, dt); p.face = Math.atan2(az, ax); return; }
    }
    if (p.wait > 0) { steer(p, p.x + d * 2, p.z, 2.2, dt); return; }   // esperar el desmarque: avanza al paso
    // conducción: hacia la portería, esquivando rivales que tiene delante
    let tx = gx, tz = p.z * 0.55;
    if (Math.abs(p.z) > 14 && p.x * d < HL - 22) tz = p.z;           // por la banda, hacia arriba
    for (const o of match.teams[1 - p.team]) {
      const ox = (o.x - p.x) * d, oz = o.z - p.z, dd = Math.hypot(ox, oz);
      if (dd < 7 && ox > -1) tz -= Math.sign(oz || 1) * (7 - dd) * 1.6;
    }
    steer(p, tx, clamp(tz, -HW + 2.5, HW - 2.5), (p.carry > 0 && Math.hypot(tx - p.x, tz - p.z) > 0 ? 6.0 : 5.4) * sm * (0.9 + st(p, 'dri') / 700), dt);
  }

  // v76: portero presionado con el balón en los pies: en vez de despejar al aire (lo perdía casi siempre: 20 de 20 en
  // m75/gkc.cjs), busca en largo a un compañero sin rival a menos de 4 m, entre 18 y 55 m, con la salida del balón
  // limpia (ningún rival en los primeros 7 m de la línea). Si no hay ninguno, despeja como antes.
  function gkLong(p, d) {
    let best = null, bs = -1e9;
    for (const q of match.teams[p.team]) {
      if (q === p || q.role === 'GK' || q.sentOff || q.stun > 0) continue;
      const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz);
      if (L < 18 || L > 55 || dx * d < 8) continue;
      let free = 99, blocked = false;
      for (const o of match.teams[1 - p.team]) {
        free = Math.min(free, Math.hypot(o.x - q.x, o.z - q.z));
        const ox = o.x - p.x, oz = o.z - p.z, along = (ox * dx + oz * dz) / L;
        if (along > -0.5 && along < 7 && Math.abs(ox * dz - oz * dx) / L < 2.2) blocked = true;
      }
      if (free < 4 || blocked) continue;
      const sc = Math.min(free, 12) - L * 0.05 + (Math.abs(q.z) > 12 ? 1.5 : 0);   // mejor libre y, a igualdad, por fuera
      if (sc > bs) { bs = sc; best = q; }
    }
    if (!best) return false;
    const t = best, L = Math.hypot(t.x - p.x, t.z - p.z);
    strike(p, 'shot', () => passTo(p, t, true));
    logEvent('gk_long', { by: p.name, team: p.team, to: t.name, d: +L.toFixed(1) });
    return true;
  }
  function keeperAI(p, dt) {
    const d = dirOf(p.team), gx = -d * HL, line = -d * (HL - 0.8), gkS = st(p, 'gk');
    p.saveCd -= dt;
    if (ball.owner === p) {
      p.gkReady = false; p.hold += dt; accel(p, 0, 0, dt); p.face = d > 0 ? 0 : Math.PI;
      // con el balón en los pies (cesión) no se duerme: si viene un rival, la quita ya; nunca se queda parado esperando la entrada
      let near = 99; for (const q of match.teams[1 - p.team]) near = Math.min(near, Math.hypot(q.x - p.x, q.z - p.z));
      const wait = p.holdBall ? 1.4 : near < 5 ? 0.12 : near < 10 ? 0.4 : 0.9;
      if (match.state === 'play' && p.hold > wait) {
        p.hold = 0;
        const short = bestReceiver(p, { x: d, z: 0 }, false);
        const shortFree = short && !match.teams[1 - p.team].some(q => Math.hypot(q.x - short.x, q.z - short.z) < 4);
        if (!p.holdBall && near >= 7 && shortFree && Math.hypot(short.x - p.x, short.z - p.z) < 30) doPass(p, { x: short.x - p.x, z: short.z - p.z }, false);
        else if (!p.holdBall && gkLong(p, d)) { /* v76: en largo a un compañero libre */ }
        else if (!p.holdBall) { let dz = p.z > 0 ? 0.55 : -0.55; for (const q of match.teams[1 - p.team]) { const qx = (q.x - p.x) * d, qz = q.z - p.z; if (qx > -1 && qx < 7 && Math.abs(qz - dz * qx) < 2.2) dz = qz > 0 ? -1.1 : 1.1; } strike(p, 'shot', () => doPass(p, { x: d, z: dz }, true, rnd(0.8, 1))); logEvent('gk_clear', { by: p.name, near: +near.toFixed(1) }); }
        else if (p.holdBall && short && Math.hypot(short.x - p.x, short.z - p.z) < 28 && Math.random() < 0.55) doPass(p, { x: short.x - p.x, z: short.z - p.z }, false);
        else {
          // despeje con las manos hacia donde no haya un rival tapando la salida
          let dz = rnd(-0.5, 0.5);
          for (const q of match.teams[1 - p.team]) { const qx = (q.x - p.x) * d, qz = q.z - p.z; if (qx > 0 && qx < 6 && Math.abs(qz - dz * qx) < 1.6) dz = qz > 0 ? -0.9 : 0.9; }
          const dzz = dz, pw = rnd(0.6, 1); strike(p, 'shot', () => doPass(p, { x: d, z: dzz }, true, pw), true);   // de volea: suelta el balón y lo golpea
        }
      }
      return;
    }
    p.hold = 0;
    // Colocación: sobre la línea balón-centro de la portería, sale más cuanto más lejos está el balón
    const bx = ball.x - gx, bz = ball.z, bd = Math.hypot(bx, bz) || 1;
    const off = clamp(bd * 0.08, 0.7, 5);
    let tx = gx + bx / bd * off, tz = clamp(bz / bd * off * 1.6, -GOAL_W + 0.5, GOAL_W - 0.5), sp = 5.5;
    p.gkReady = bd < 34 && p.diveT <= 0;
    const ab = keeperAbility(gkS);
    // Mano a mano: sale a tapar el ángulo si no hay defensas por delante y se lanza a los pies si llega
    const o = ball.owner;
    if (o && o.team !== p.team && Math.hypot(o.x - gx, o.z) < 17 && Math.abs(o.z) < 14) {
      const cover = match.teams[p.team].some(q => q !== p && q.x * d < o.x * d - 0.5 && Math.abs(q.z - o.z) < 4 && Math.hypot(q.x - o.x, q.z - o.z) < 9);
      if (!cover) {
        // v62: sale a reducir el ángulo hasta una profundidad razonable y se planta; sólo se lanza a por el balón si el
        // delantero se lo adelanta. Antes corría a 8 m/s hasta ponerse encima y paraba casi todo de cerca (18% de goles).
        const dO = Math.hypot(o.x - gx, o.z) || 1, loose = Math.hypot(ball.x - o.x, ball.z - o.z) > 1.2;
        if (loose) { tx = ball.x; tz = ball.z; sp = 6 + gkS / 40; }
        else { const depth = clamp(dO * 0.56, 1.2, 7.5); tx = gx + (o.x - gx) / dO * depth; tz = o.z / dO * depth; sp = 6 + gkS / 80; }
        const bd2 = Math.hypot(ball.x - p.x, ball.z - p.z);
        if (bd2 < 1.9 && Math.hypot(ball.x - o.x, ball.z - o.z) > 0.55 && p.tackleT <= 0 && p.recoverT <= 0) { startTackle(p, 'slide'); return; }
      }
    }
    // Estirada en curso: el cuerpo recorre la distancia prevista y luego cae; después se levanta
    if (p.dive && p.diveT > 0) {
      p.dive.el += dt;
      if (p.dive.moved < p.dive.travel) { const step = Math.min(Math.abs(p.dive.vz) * dt, p.dive.travel - p.dive.moved); p.dive.moved += step; p.vz = Math.sign(p.dive.vz) * step / dt; p.vx = 0; }
      else { p.vz *= 0.7; p.vx *= 0.7; }
      return;
    }
    if (p.dive && p.diveT <= 0) { p.dive = null; p.getUpT = 0.45; }
    if (p.getUpT > 0) { p.gkReady = false; accel(p, 0, 0, dt); return; }
    // ¿Tiro hacia su portería? Dónde y a qué altura cruza su línea
    const toward = -d * ball.vx;
    let cross = null;
    if (!o && toward > 5) {
      const atGoal = crossing(ball, gx);
      if (atGoal && Math.abs(atGoal.z) < GOAL_W + 1.2 && atGoal.y < GOAL_H + 1) cross = crossing(ball, p.x);
    }
    if (cross && cross.t < 1.8) {
      // v57: portero humano. Al salir el tiro fija dónde estaba (solo podrá dar un paso corto antes de estirarse: antes
      // caminaba de lado todo lo que tardaba el balón y desde lejos llegaba a todo) y lee el tiro con un pequeño error,
      // mayor cuanto más fuerte y con más efecto viene y peor es el portero. El error es el mismo durante todo el tiro.
      if (!(p.react > 0)) {
        const bs = Math.hypot(ball.vx, ball.vy, ball.vz), g = (Math.random() + Math.random() + Math.random() - 1.5) / 0.5;
        p.shotZ0 = p.z; p.readErr = g * (0.12 + bs * 0.011 + (ball.curl ? 0.22 : 0)) * clamp(1.3 - gkS / 100, 0.35, 0.8);
      }
      p.react = (p.react || 0) + dt;
      const rt = ab.reaction + (p.team === 1 ? match.diff.gkReact : 0) + (p.gkReady ? 0 : 0.06) + (Math.hypot(p.vx, p.vz) > 2 ? 0.08 : 0);   // en marcha (siguiendo un centro) tarda más en impulsarse
      if (p.react >= rt) {
        // Penalti: el portero tiene que adivinar un lado antes de ver el tiro
        let pc = cross;
        const ro = ball.restartOrigin;
        if (ro?.kind === 'pen' && ro.team !== p.team) {
          const side = Math.abs(cross.z - p.z) < 0.8 ? 0 : Math.sign(cross.z - p.z);
          if (p.penFor !== ro) {
            p.penFor = ro; const r = Math.random();
            // v55: el portero ha estudiado al lanzador: con historial, se tira al lado al que más suele tirar
            const h = penHist.get(ro.taker?.name) || [], l = h.filter(v => v < 0).length, rr = h.filter(v => v > 0).length;
            const trust = h.length ? Math.min(0.78, 0.45 + 0.12 * h.length) : 0;
            p.penGuess = trust && l !== rr && r < trust ? (l > rr ? -1 : 1) : r < 0.1 ? 0 : Math.random() < 0.5 ? -1 : 1;
            p.penRead = !!(trust && l !== rr);
            if (ro.taker?.name) { h.push(side); penHist.set(ro.taker.name, h.slice(-6)); }
            if (p.penRead && side === p.penGuess && side && humanTeam(ro.team) && match.flash) match.flash('🧤 ¡EL PORTERO TE TENÍA ESTUDIADO! Cambia de lado', 1800);
          }
          if (side !== p.penGuess) pc = { ...cross, z: p.z + p.penGuess * 2.6 };
          logEvent('penGuess', { by: p.name, guess: p.penGuess, side });
        }
        if (p.readErr && !(ro?.kind === 'pen')) pc = { ...pc, z: pc.z + p.readErr };
        const plan = planSave(p, pc, ab, cross.t);
        const lim = 0.45 + gkS / 300;   // paso de ajuste máximo tras el golpeo (75 → 0,7 m)
        if (plan.kind === 'step') { tz = p.shotZ0 != null ? clamp(plan.z, p.shotZ0 - lim, p.shotZ0 + lim) : plan.z; tx = p.x; sp = 5.2; }
        else {
          p.dive = { ...plan, el: 0, moved: 0 }; p.diveT = 0.75; p.gkReady = false;
          p.diveHigh = plan.height === 'high'; p.diveLow = plan.height === 'low';
          p.diveDir = Math.sign(plan.dir * Math.cos(p.face)) || 1;
          logEvent('dive', { by: p.name, team: p.team, height: plan.height, travel: +plan.travel.toFixed(2) });
          return;
        }
      }
    } else p.react = 0;
    // Un tiro a puerta manda: ni sale a por él como si fuera un centro (iba hacia donde caía el balón: dentro de su
    // portería, andando hacia atrás) ni se queda bajo palos tarde. Nunca se mete detrás de la línea.
    const shotOn = !!(cross && (ball.shot || cross.t < 1.8));
    if (shotOn) tx = clamp((tx - gx) * d, 0.3, 6) * d + gx;
    // Centros: sale a por el balón aéreo si va a caer en el área pequeña y es el que mejor llega
    if (!o && !shotOn && ball.y > 1.2 && toward > -2) {
      const L = ballLanding();
      if (Math.abs(L.x - gx) < 8 && Math.abs(L.z) < 9 && nearestOf(p.team, L.x, L.z, false) === p) { tx = L.x; tz = L.z; sp = 7.5; }
      // v66: centro que baja dentro del área pequeña: es "del portero" aunque haya un defensa más cerca. Va al punto en
      // que el balón baja a la altura de sus manos (no a donde caería al suelo) si llega a tiempo.
      else if (ball.vy < 3 && Math.abs(ball.vx) + Math.abs(ball.vz) > 3) {
        const reach = keeperAbility(gkS).jump - 0.15, disc = ball.vy * ball.vy + 2 * 9.8 * (ball.y - reach);
        if (disc >= 0) {
          const t = (ball.vy + Math.sqrt(disc)) / 9.8, cx = ball.x + ball.vx * t, cz = ball.z + ball.vz * t;
          const gd = Math.hypot(cx - p.x, cz - p.z), opp = match.teams[1 - p.team].reduce((m, q) => Math.min(m, Math.hypot(q.x - cx, q.z - cz)), 99);
          // sólo si llega con margen o no hay un rival ya debajo del balón (si no, se queda en la línea)
          if (t > 0.15 && (cx - gx) * d > 0.3 && (cx - gx) * d < 5.5 && Math.abs(cz) < 6 && gd < 7.4 * t - 0.6 && (opp > 1.3 || gd < 1.5)) { tx = cx; tz = cz; sp = 7.4; }
        }
      }
    }
    // v72: pase al hueco o balón largo hacia su área: sale a cortarlo si llega antes que cualquier rival (y antes, o casi,
    // que sus defensas). Antes sólo salía con el balón ya dentro del área, lento (<13 m/s) y siendo el más cercano a
    // donde estaba el balón (no a donde iba): se quedaba en la línea y el delantero llegaba solo.
    if (!o && !shotOn && !ball.shot && ball.last !== p.team && -ball.vx * d > 2 && match.state === 'play') {
      const c = chasePoint(p), depth = (c.x - gx) * d;
      if (c.t < 3 && depth > 0.5 && depth < 15.5 && Math.abs(c.z) < 19) {
        let tOpp = 99, tOwn = 99;
        for (const q of match.teams[1 - p.team]) if (q.role !== 'GK' && q.stun <= 0 && !q.sentOff) tOpp = Math.min(tOpp, chasePoint(q).t);
        for (const q of match.teams[p.team]) if (q !== p && q.role !== 'GK' && q.stun <= 0 && !q.sentOff) tOwn = Math.min(tOwn, chasePoint(q).t);
        if (c.t < tOpp - 0.15 && (c.t < tOwn + 0.4 || tOwn > tOpp - 0.2)) { steer(p, c.x, c.z, 7.6, dt); return; }
      }
    }
    // Balón suelto en el área: sale a por él
    const inBox = Math.abs(ball.x - line) < 16 && Math.abs(ball.z) < 18;
    if (!o && !shotOn && inBox && nearestOf(p.team, ball.x, ball.z, false) === p && Math.hypot(ball.vx, ball.vz) < 13) { tx = ball.x; tz = ball.z; sp = 7; }
    steer(p, tx, tz, sp, dt);
  }

  // La IA mete el pie cuando el balón está a su alcance y por delante. Antes de decidir tarda su tiempo de reacción
  // (defensa y dificultad). Sólo entra si el pie llega antes al balón que a la pierna; en Fácil se equivoca más.
  function aiTackle(p, o, dt) {
    if (keeperSafe(o)) { p.tackleRead = 0; return false; }
    if (p.tackleT > 0 || p.recoverT > 0 || o.immune > 0) { p.tackleRead = 0; return false; }
    const bd = Math.hypot(ball.x - p.x, ball.z - p.z);
    if (bd > 1.45 && bd < 3.2 && ball.y < 0.6) return aiSlide(p, o, dt, bd);
    // v117: empieza a medir la entrada cuando el pie ya casi llega (1,05 m + 0,25), no a 1,45 m: el balón va 10-15 cm más
    // adelantado que antes y los robos subían de 11 a 18 por partido
    if (bd > TACKLE.poke.reach + 0.25 || ball.y > 0.6) { p.tackleRead = 0; return false; }
    p.tackleRead = (p.tackleRead || 0) + dt;
    const need = 0.34 - st(p, 'def') / 450 + (p.team === 1 ? match.diff.react : 0.05);
    if (p.tackleRead < need) return false;
    p.tackleRead = 0;
    // lee la jugada donde estará en la ventana de contacto (~0.13 s), no donde está ahora
    const la = 0.13, fb = { x: ball.x + ball.vx * la, z: ball.z + ball.vz * la, y: ball.y };
    const fo = { x: o.x + o.vx * la, z: o.z + o.vz * la, face: o.face };
    const fp = { x: p.x + p.vx * la * 0.5, z: p.z + p.vz * la * 0.5 };
    const probe = { ...fp, face: Math.atan2(fb.z - fp.z, fb.x - fp.x) };
    const r = tackleContact({ kind: 'poke', foot: footPoint(probe, 'poke', 0.2), tackler: probe, ball: fb, victim: fo, strict: true });
    const err = p.team === 1 ? match.diff.err : 0.08;
    if (r.hit === 'ball') return startTackle(p, 'poke');   // el pie llega al balón antes que al cuerpo
    // error de lectura: una vez por acercamiento (no una tirada cada pocos fotogramas) y sólo con el balón casi a su alcance
    const near = Math.hypot(fb.x - fp.x, fb.z - fp.z) < TACKLE.poke.reach + 0.25;
    if (r.hit === 'player' && near && Math.random() < err * 0.5) return startTackle(p, 'poke');
    p.tackleRead = -0.8;
    return false;
  }
  // Plancha de la IA: a 1,5-3,2 m, se tira al suelo sólo si, deslizando hacia donde estará el balón, el pie llega a él
  // antes que al cuerpo del rival (de frente o de lado; por detrás sería falta). Sin tirada de azar en el acierto.
  function aiSlide(p, o, dt, bd) {
    if (match.simT - (o.gotAt ?? -99) < 0.6) return false;
    // v73: en su propia área no se tira al suelo con el balón pegado al pie del rival: la mayoría de penaltis eran
    // planchas así (en 24 partidos, 6 de 9). Sí con el balón suelto, separado más de 1,3 m del rival.
    { const dd = dirOf(p.team), depth = (ball.x + dd * HL) * dd;
      if (depth < 17 && Math.abs(ball.z) < 21 && Math.hypot(ball.x - o.x, ball.z - o.z) < 1.3) return false; }
    // no se lanza contra quien le encara conduciendo (le basta con soltarla o amagar): espera y entra de pie.
    // Sí de lado, por detrás del balón cuando se lo adelanta, o con el balón separado del pie
    const ux = p.x - o.x, uz = p.z - o.z, L = Math.hypot(ux, uz) || 1;
    if ((o.vx * ux + o.vz * uz) / L > 2 && Math.hypot(ball.x - o.x, ball.z - o.z) < 1.0) return false;            // no en el primer toque: se le encima, no se le barre al llegar
    p.slideRead = (p.slideRead || 0) + dt;
    if (p.slideRead < 0.45 - st(p, 'def') / 400 + (p.team === 1 ? match.diff.react : 0.05)) return false;
    p.slideRead = 0;
    // dos lecturas (0,25 y 0,4 s): sólo se tira si en ambas el pie llega antes al balón (margen ante un cambio de ritmo)
    let face = 0;
    for (const la of [0.25, 0.4]) {
      const fb = { x: ball.x + ball.vx * la, z: ball.z + ball.vz * la, y: ball.y }, fo = { x: o.x + o.vx * la, z: o.z + o.vz * la, face: o.face };
      const f = Math.atan2(fb.z - p.z, fb.x - p.x), go = Math.min(1.7, Math.max(0, Math.hypot(fb.x - p.x, fb.z - p.z) - 1.1));
      const probe = { x: p.x + Math.cos(f) * go, z: p.z + Math.sin(f) * go, face: f };
      const r = tackleContact({ kind: 'slide', foot: footPoint(probe, 'slide', 0.3), tackler: probe, ball: fb, victim: fo });
      if (r.hit !== 'ball' || r.dBody < 0.35) return false;
      if (la === 0.25) face = f;
    }
    // último hombre: si falla se queda en el suelo y el rival se va solo; sólo si el rival ya le iba a superar
    const d = dirOf(p.team), behind = match.teams[p.team].some(q => q !== p && q.role !== 'GK' && q.x * d < p.x * d - 2);
    if (!behind && Math.random() < 0.6) return false;
    p.face = face; return startTackle(p, 'slide');
  }
  function fieldAI(p, dt, ch) {
    const d = dirOf(p.team), o = ball.owner, poss = o ? o.team : -1;
    const sm = spd(p);
    if (ball.target === p && !o) { steerReceiver(p,dt); return; }
    if (o && o.holdBall && o.team !== p.team) {      // deja sacar al portero: se aparta a 6 m
      const ax = p.x - o.x, az = p.z - o.z, L = Math.hypot(ax, az) || 1;
      if (L < 6) { steer(p, o.x + ax / L * 7, o.z + az / L * 7, 5 * sm, dt); return; }
    }
    if (p.runTo && p.runTo.t > 0) { p.runTo.t -= dt; steer(p, p.runTo.x, p.runTo.z, 8 * sm, dt); return; }
    if (ch.press2 === p && !o) { chase(p, 7.6 * sm, dt); return; }
    // centro rival en el aire hacia el área: cada defensa del área marca al rematador más cercano por el lado de la portería
    // (y salta con él: el duelo se resuelve al llegar el balón). El más cercano al punto de caída va a por el balón.
    if (!o && ball.aerialIntent === 'cross' && ball.last !== p.team && p.role !== 'GK' && p.x * d < -HL + 24 && Math.abs(p.z) < 20 && ball.y > 0.4) {
      const r = ball.target && ball.target.runTo;
      let land = r ? { x: r.x, z: r.z } : ball.target ? { x: ball.target.x, z: ball.target.z } : null;
      // v66: al punto real en que el balón baja a la altura del pecho (antes iba a donde estaba el rematador y el
      // atacante, que era el destino del pase, la controlaba con el pie sin oposición)
      { const disc = ball.vy * ball.vy + 2 * 9.8 * (ball.y - 1.1); if (disc >= 0) { const t = (ball.vy + Math.sqrt(disc)) / 9.8; if (t > 0.1) land = { x: ball.x + ball.vx * t, z: ball.z + ball.vz * t }; } }
      const mates = match.teams[p.team].filter(q => q.role !== 'GK' && q.stun <= 0 && !q.sentOff && q.x * d < -HL + 24);
      if (land && mates.length && mates.sort((a, b) => Math.hypot(a.x - land.x, a.z - land.z) - Math.hypot(b.x - land.x, b.z - land.z))[0] === p) {
        steer(p, land.x - d * 0.4, land.z, 7.6 * sm, dt); return;
      }
      const thr = match.teams[1 - p.team].filter(a => a.role !== 'GK' && !a.sentOff && a.x * d < -HL + 22 && Math.abs(a.z) < 14)
        .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      if (thr && Math.hypot(thr.x - p.x, thr.z - p.z) < 9) { steer(p, thr.x + thr.vx * 0.25 - d * 0.8, thr.z + thr.vz * 0.25 - Math.sign(thr.z) * 0.3, 7.2 * sm, dt); return; }
    }
    if (ch.press === p) {
      if (o && aiTackle(p, o, dt)) return;
      if (o) { // entra por delante (lado de su portería), sin lanzarse por detrás
        const od = Math.hypot(o.x - p.x, o.z - p.z), e = seen(p, o);
        // v50: el portador casi parado tapando el balón con el cuerpo: lo rodea hacia el lado del balón (antes se quedaba
        // pegado a su espalda 8 s sin entrar). Va por el lado en el que ya está, hasta quedar por delante del balón.
        if (od < 3 && Math.hypot(o.vx, o.vz) < 1.5) {
          let ux = ball.x - o.x, uz = ball.z - o.z; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
          const rx = p.x - o.x, rz = p.z - o.z;
          if ((rx * ux + rz * uz) / (od || 1) < 0.5) {
            const side = Math.sign(ux * rz - uz * rx) || 1;
            steer(p, o.x + ux * 1.1 - uz * side * 0.8, o.z + uz * 1.1 + ux * side * 0.8, 5.5 * sm, dt); return;
          }
        }
        const k = clamp(od / 6, 0, 1);
        // v70: perseguidor por detrás o al costado, a menos de 4 m de quien conduce rápido: en vez de seguir apuntando a un
        // punto por delante (al que no llega nunca), esprinta hombro con hombro hacia el balón para quedar a la par y meter
        // el pie por el lado del balón. Antes iba 6-8 s a 2-3 m detrás sin entrar.
        const ov = Math.hypot(e.vx, e.vz);
        if (od < 4 && ov > 3 && Math.hypot(-d * HL - o.x, o.z) > 19 && match.simT - (o.skillAt ?? -99) > 1.6) {   // no dentro del área (penalti) ni justo tras un regate (premia superarle)
          const ux = e.vx / ov, uz = e.vz / ov, rx = p.x - e.x, rz = p.z - e.z, along = rx * ux + rz * uz;
          if (along < 0.6) {
            const lat = rx * -uz + rz * ux, side = Math.sign(lat) || 1;
            const lead = 0.35 + clamp(-along, 0, 3) * 0.12;
            steer(p, ball.x + e.x - o.x + e.vx * lead - uz * side * 0.55, ball.z + e.z - o.z + e.vz * lead + ux * side * 0.55, 7.2 * sm, dt); return;
          }
        }
        // v62: superado (el portador ya está entre él y su portería y corre hacia ella): esprint de recuperación (sólo si es el último)
        // para volver por el lado de la portería. Antes perseguía a 6,2 m/s detrás de quien conducía a 6,3 y no llegaba nunca.
        if ((p.x - o.x) * d > -0.3 && -o.vx * d > 2 && !match.teams[p.team].some(q => q !== p && q.role !== 'GK' && q.x * d < o.x * d - 1)) { steer(p, o.x + o.vx * 0.5 - d * 1.0, o.z + o.vz * 0.5, 7.7 * sm, dt); return; }
        // v53: CONTENER. Si el portador cruza de lado (hacia dentro o hacia fuera), se adelanta a su camino en vez de
        // perseguirlo por el costado: con el balón pegado al pie hay que taparle el paso.
        const zl = Math.abs(e.vz) > 1.5 * Math.abs(e.vx) ? 0.3 + Math.min(0.45, od / 10) : 0.3;   // sólo si cruza de lado (no si encara hacia la portería)
        steer(p, e.x + e.vx * 0.3 - d * (0.9 + k), e.z + e.vz * zl, (k > 0.4 ? 7.6 : 6.2) * sm, dt);
      } else chase(p, 7.8 * sm, dt);
      return;
    }
    if (ch.cover === p && o) { // cubre entre el balón y la portería
      // v61: presión alta en campo rival: el segundo no espera atrás, tapa el pase al compañero más cercano del poseedor
      if (teamSystem(p.team) === 'press' && o.x * d > 0) {
        const rec = match.teams[o.team].filter(q => q !== o && q.role !== 'GK').sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0];
        if (rec && Math.hypot(rec.x - o.x, rec.z - o.z) < 22) { steer(p, o.x + (rec.x - o.x) * 0.62, o.z + (rec.z - o.z) * 0.62, 7.2 * sm, dt); return; }
      }
      const gx = -d * HL, vx = gx - o.x, vz = -o.z, L = Math.hypot(vx, vz) || 1;
      // v70: si quien presiona va por detrás (o no hay nadie) y el portador ya encara la portería a menos de ~32 m,
      // el que cubre sale a su encuentro: cuanto más cerca de la portería, más cerca se le pone, y le entra si llega.
      // Antes se quedaba a 9 m reculando y el portador se plantaba en el área sin que nadie le saliera.
      const pr = ch.press, behind = !pr || (pr.x - o.x) * d > -0.3;
      if (behind && L < 32 && L > 20 && Math.abs(o.z) < 22) {
        const stand = clamp((L - 17) * 0.5, 1.6, 9);
        if (Math.hypot(o.x - p.x, o.z - p.z) < 3.2 && aiTackle(p, o, dt)) return;
        steer(p, o.x + o.vx * 0.25 + vx / L * stand, o.z + o.vz * 0.25 + vz / L * stand, 7.3 * sm, dt); return;
      }
      steer(p, o.x + vx / L * 9, o.z + vz / L * 9, 7 * sm, dt); return;
    }
    const bx = ball.x * d, ol = offLine(p.team), attacking = poss === p.team || (poss === -1 && !!ball.target && ball.target.team === p.team);
    const system = teamSystem(p.team);
    const target = shapeTarget(p.role,p.idx,bx,ball.z*d,attacking,ol,system,match.shapeSlot ? match.shapeSlot(p) : null);
    let lx = target.x, lz = target.z*d, speed = attacking ? 5.7 : 6.3;
    const job = attacking && ch.plan && ch.plan.get(p);
    if (job) {
      // la línea se mueve: si se ha quedado por delante del penúltimo defensor, frena y vuelve (no espera el pase en fuera)
      let jx = job.x; const lineNow = offLine(p.team);
      const seenL = lineSeenOf(p, lineNow, dt);
      const bk = lineBack(p);
      if (p.x * d > seenL - 0.6 - bk && p.x * d > ball.x * d) jx = (seenL - 2 - bk) * d;
      steer(p, jx, job.z, Math.min(job.v, 7.8) * sm * (Math.hypot(jx - p.x, job.z - p.z) < 1.2 ? 0.4 : 1), dt); p.job = job.why; return;
    }
    p.job = null;
    if (!match.supportOn && attacking && o && ch.support.includes(p)) {     // comportamiento anterior (sólo para comparar en pruebas)
      const side = Math.sign(forms[p.team][p.idx][2] * d - o.z || (p.idx%2 ? -1 : 1));
      lx = o.x*d + (p.role === 'DF' ? -9 : p.role === 'FW' ? 8 : -3);
      lz = o.z + side * TACTICS[system].support;
    }
    if (!attacking && o && p.role === 'DF') {
      const zoneX = lx*d, threats = match.teams[1-p.team].filter(a=>a!==o && a.role!=='GK' && Math.abs(a.z-lz)<8 && a.x*d < bx+12);
      const mark = threats.sort((a,b)=>Math.hypot(a.x-zoneX,a.z-lz)-Math.hypot(b.x-zoneX,b.z-lz))[0];
      if (mark && Math.hypot(mark.x-zoneX,mark.z-lz)<12) {
        // v78: defensa en línea. Con presión sobre el balón (un compañero encima del portador) y lejos de su área, los
        // defensas no bajan con el delantero adelantado: mantienen la línea y le dejan en fuera de juego. Sin presión
        // (el pasador tiene tiempo y espacio), siguen cubriendo la espalda como antes.
        const hold = (window.__holdLine ?? 1) && nearestOpp(o)[1] < (window.__holdR ?? 3) && o.x * d > -HL + 30 && mark.x * d > -HL + 20;
        const mx = mark.x * d - 1.6; lx = hold ? Math.min(lx, Math.max(mx, lx - (window.__holdGive ?? 1.5))) : Math.min(lx, mx);
        lz=lz*0.4+mark.z*0.6; }
    }
    if (attacking) lx=Math.min(lx,Math.max(ol,bx,0)-1.2);
    // v78: el delantero juega al hombro del último defensa (antes se quedaba 4-7 m por detrás de la línea y nunca la
    // atacaba: casi no había pases al hueco ni fueras de juego). Ve la línea con ~0,4 s de retraso: si la defensa sube de
    // golpe, puede quedarse adelantado. v113: si la ve subir de forma continua, se queda algo más atrás (lineSeenV).
    if (attacking && p.role === 'FW' && ol > bx - 2 && ol < HL - 6) { const seen = lineSeenOf(p, ol, dt), back = lineBack(p); lx = Math.max(lx, Math.min(seen, HL - 10) - (window.__shoulder ?? 0.8) - back); }
    // separación entre compañeros
    let tx = lx * d, tz = lz;
    for (const q of match.teams[p.team]) {
      if (q === p) continue; const dx = tx - q.x, dz = tz - q.z, dd = Math.hypot(dx, dz);
      if (dd < 6 && dd > 0.01) { tx += dx / dd * (6 - dd) * 0.5; tz += dz / dd * (6 - dd) * 0.5; }
    }
    const far = Math.hypot(tx - p.x, tz - p.z);
    steer(p, clamp(tx, -HL + 1.5, HL - 1.5), clamp(tz, -HW + 1.5, HW - 1.5), (far > 8 ? speed : speed * 0.7) * sm, dt);
  }

  // Movimiento sin balón del equipo que ataca. Se replanifica cada 0,4 s (no cada frame) para que nadie cambie de idea
  // sin parar: unos conservan la posición, otros se acercan o se alejan y uno arranca al espacio cuando hay tiempo.
  //  - apoyos por detrás, al lado y por delante del poseedor, repartidos sin repetir hueco (assignSlots);
  //  - cada apoyo sale de la sombra del defensor buscando una línea de pase limpia (escapeShadow);
  //  - un delantero ataca el espacio detrás de la línea si el poseedor tiene tiempo, sin pasarse de la línea
  //    hasta que sale el pase (frena o cambia el desmarque para no quedar en fuera de juego);
  //  - balón en banda en el último tercio: primer palo, segundo palo, penalti y frontal.
  function planSupport(team, dt) {
    // con el pase en el aire se planifica alrededor del receptor: los apoyos (y el pasador) no se paran mientras viaja
    const P = supportPlan[team], o = ball.owner || (ball.target && ball.target.team === team && !ball.offside ? ball.target : null);
    if (!match.supportOn || !o || o.team !== team || o.holdBall || match.kickoffLock >= 0) { P.map.clear(); P.t = 0; return P.map; }
    P.t -= dt; if (P.t > 0 && P.map.size) return P.map;
    P.t = 0.4; P.map.clear();
    const d = dirOf(team), opps = match.teams[1 - team], ol = offLine(team), ax = o.x * d, bz = o.z;
    const human = humanTeam(team), hc = ctrlOf(team);
    const free = match.teams[team].filter(p => p !== o && p.role !== 'GK' && p.stun <= 0 && !(human && p === hc) && !p.sentOff);
    const W = (x, z) => ({ x: x * d, z });                         // coordenadas de ataque -> mundo
    const cap = x => Math.min(x, Math.max(ol, ax) - 1.5);           // nunca en fuera de juego al planificar (con margen por la inercia)
    // 1) área: balón en banda cerca del área rival
    if (ax > HL - 30 && Math.abs(bz) > 11) {
      const spots = boxSpots(Math.sign(bz)).map(sp => ({ ...sp, x: cap(sp.x) }));
      const att = free.filter(p => p.role !== 'DF');
      const got = assignSlots(att, spots, (p, sp) => Math.hypot(p.x * d - sp.x, p.z - sp.z) + (p.role === 'FW' && sp.k === 'frontal' ? 12 : 0));
      for (const [p, sp] of got) P.map.set(p, { ...W(sp.x, sp.z), v: 6.8, why: sp.k });
    }
    // 1b) amplitud: con el balón en una banda, el atacante más abierto del lado contrario se queda abierto (para el
    // cambio de orientación). Antes acudía también a apoyar y el envío largo caía en el centro, entre rivales.
    if (Math.abs(bz) > 10) {
      const far = -Math.sign(bz);
      const wide = free.filter(p => !P.map.has(p) && p.role !== 'DF' && p.z * far > 8).sort((a, b) => b.z * far - a.z * far)[0];
      if (wide) P.map.set(wide, { ...W(cap(clamp(wide.x * d, ax - 4, ax + 14)), far * (HW - 4)), v: 5.4, why: 'amplitud' });
    }
    // 2) apoyos alrededor del poseedor
    const rest = free.filter(p => !P.map.has(p));
    const slots = supportSlots({ ax, z: bz, ol }).map(sp => ({ ...sp, x: cap(sp.x) }));
    const cand = rest.sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z)).slice(0, slots.length + 1);
    // quien ya está por delante del balón no vuelve a apoyar al lado o detrás (mataría un contraataque)
    const got = assignSlots(cand, slots, (p, sp) => Math.hypot(p.x * d - sp.x, p.z - sp.z)
      + (p.role === 'FW' && sp.k === 'detras' ? 14 : 0) + (p.role === 'DF' && (sp.k === 'delante' || sp.k === 'lado2') ? 10 : 0)
      + ((p.x * d > ax + 6 || p.role === 'FW') && (sp.k === 'detras' || sp.k === 'lado' || sp.k === 'lado2') ? 25 : 0));
    for (const [p, sp] of got) {
      const e = escapeShadow(W(sp.x, sp.z), o, opps, 4);
      e.x = cap(e.x * d) * d;
      // v78: el delantero que se ofrece por delante lo hace al hombro del último defensa (antes, a ~10 m del balón y
      // 4-7 m por detrás de la línea: nunca la atacaba)
      if (p.role === 'FW' && sp.k === 'delante' && ol > ax + 4 && ol < HL - 6) e.x = Math.max(e.x * d, Math.min(lineSeenOf(p, ol, 0), HL - 10) - (window.__shoulder ?? 0.8) - lineBack(p)) * d;
      P.map.set(p, { x: e.x, z: e.z, v: Math.hypot(e.x - p.x, e.z - p.z) > 6 ? 6.8 : 5.4, why: sp.k });
    }
    // 3) desmarque al espacio: el delantero libre más adelantado, si el poseedor tiene tiempo y hay espacio detrás
    const runner = free.filter(p => !P.map.has(p) || P.map.get(p).why === 'delante').filter(p => p.role === 'FW' || p.role === 'MF')
      .sort((a, b) => b.x * d - a.x * d)[0];
    // carreras en marcha (desmarque o "pasa y muévete" tras un pase) siguen hasta acabar
    const going = free.filter(p => p.runT > 0);
    for (const g of going) P.map.set(g, { ...W(Math.min(g.runX ?? HL, ol - 1, HL - 8), g.runZ), v: 7.6, why: g.runWhy || 'desmarque' });
    if (going.length) { /* ya hay quien ataca el espacio */ }
    else if (runner && nearestOpp(o)[1] > 2.4 && ax > -20 && HL - ol > 9 && (runner.runCd || 0) <= 0) {   // v88: también con algo de presión y desde más atrás
      const rz = clamp(runner.z + (Math.abs(runner.z) < 6 ? (runner.z >= 0 ? 4 : -4) : 0), -HW + 4, HW - 4);
      // llega a la línea lanzado: corre en diagonal y se queda medio metro antes de ella hasta que sale el pase
      P.map.set(runner, { ...W(Math.min(ol - 1, HL - 8), rz), v: 7.6, why: 'desmarque' });
      runner.runT = 2.4; runner.runZ = rz; runner.runX = HL; runner.runWhy = 'desmarque'; runner.runCd = 3.5;     // 2,4 s de carrera y luego vuelve a su sitio
    }
    return P.map;
  }

  // v117: a por el balón suelto, corriendo hasta el punto de encuentro (steer empieza a frenar a 2,5 m: con la aceleración
  // real llegaba 0,3 s tarde y el balón ya había pasado)
  function chase(p, v, dt) { const q = receivingVelocity(p, chasePoint(p), v); accel(p, q.x, q.z, dt); }

  // v117: lo que el que presiona VE del conductor: lo que hacía hace `t` segundos, suponiendo que sigue recto. En carrera recta
  // es exactamente donde está; en un recorte o una frenada, el defensa sigue un instante hacia donde iba. Antes copiaba el
  // cambio de dirección en el mismo fotograma: con el giro real (0,4 s) ningún recorte con el stick servía (0 de 20)
  const seen = (p, o) => seenPose(o._seen = watchPose(o._seen, o, match.simT), match.simT, defReaction(st(p, 'def')) + (p.team === 1 ? match.diff.react : 0.05));

  // Quién presiona, quién cubre y quién ofrece apoyo
  function pickChasers(team) {
    const res = { press: null, cover: null, support: [] };
    const o = ball.owner, poss = o ? o.team : -1;
    // con el balón suelto manda quien antes llega (tiempo de intercepción); si no, el más cercano
    const list = match.teams[team].filter(p => p.role !== 'GK' && p.stun <= 0)
      .map(p => [p, o ? Math.hypot(p.x - ball.x, p.z - ball.z) + (o.team !== team && humanTeam(o.team) && o === ctrlOf(o.team) && (p.x - o.x) * dirOf(team) > 0.5 ? 3.5 : 0) : chasePoint(p).t * 7.4]).sort((a, b) => a[1] - b[1]);
    // v63: contra el portador sale antes el que está por delante (entre él y la portería) que el que le persigue por
    // detrás (contra una persona: antes el defensa de delante "cubría" retrocediendo hasta la línea de gol)
    if (!list.length) return res;
    if (poss === team) {
      res.support = list.filter(a => a[0] !== o && a[0] !== ctrlOf(team)).slice(0, 2).map(a => a[0]);
      return res;
    }
    if (match.kickoffLock >= 0) return res;
    if (o && o.holdBall) return res;                 // regla 12: no se presiona al portero con el balón en las manos
    const human = humanTeam(team), hc = ctrlOf(team), hin = team === match.curSlot ? input : (slots[team] ? slots[team].input : input);
    const cand = list.filter(a => !(human && a[0] === hc));
    if (poss === -1) {
      // balón suelto: va el que antes llega
      if (!human || hin.press || !hc || Math.hypot(hc.x - ball.x, hc.z - ball.z) > (cand[0]?.[1] ?? Infinity) + 2) res.press = cand[0] && cand[0][0];
      // balón disputado (pase al compañero o rechace; no el pase del rival, que se defiende con la colocación): si un rival llega casi a la vez, va también el segundo más cercano,
      // que se queda con el rechace o cierra al rival que lo controle. Con el balón lejos de todos, sólo uno.
      let oppT = Infinity; for (const q of match.teams[1 - team]) if (q.role !== 'GK' && q.stun <= 0) oppT = Math.min(oppT, chasePoint(q).t * 7.4);
      const second = cand.find(a => a[0] !== res.press && a[0] !== ball.target);
      if (!(ball.target && ball.target.team !== team) && second && second[1] < 15 && second[1] < oppT + 4 && (cand[0]?.[1] ?? 0) > oppT - 4) res.press2 = second[0];
      // rechace en el área rival (parada, poste, despeje corto): los atacantes cerca acuden también, como en un partido real
      else if (!ball.target && second && ball.x * dirOf(team) > HL - 20 && Math.abs(ball.z) < 16 && second[1] < 12) res.press2 = second[0];
      // v67: lo mismo en su propia área: tras un córner o una parada, el segundo defensa también va al rechace (antes sólo
      // acudían los atacantes y se quedaban con el segundo balón: la mayoría de goles tras córner llegaban así)
      else if (!(ball.target && ball.target.team === 1 - team) && second && ball.x * dirOf(team) < -HL + 18 && Math.abs(ball.z) < 20 && second[1] < 12) res.press2 = second[0];
      return res;
    }
    // contraataque: espera en su campo; sólo presiona cuando el rival entra en él
    const highBall = ball.x * dirOf(team) > 6;
    if ((!human || input.press) && !(teamTactic(team).press === 0 && highBall && !input.press)) res.press = cand[0] && cand[0][0];
    const coverC = cand.filter(a => a[0] !== res.press);
    const inOwnHalf = ball.x * dirOf(team) < 8;
    if (coverC[0] && (inOwnHalf || !human)) res.cover = coverC[0][0];
    return res;
  }

  return { ownerAI, keeperAI, fieldAI, planSupport, pickChasers, aiAim };
}
