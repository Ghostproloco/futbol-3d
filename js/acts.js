// v117: gestos con captura real (assets/players/mm.bin, etiqueta «act»): regates, controles, robos y paradas.
// Cada gesto dice qué trozo de captura se ve en cada momento de la acción del juego (tabla k -> segundos del trozo), hacia
// qué lado sale la captura (los del otro lado usan la copia en espejo, sufijo _m) y qué pie lleva el balón y cuándo.
// Es lógica pura: recibe el jugador y el balón y devuelve { name, time, ball, turn }. Se prueba en tests/acts.test.js.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ez = t => t * t * (3 - 2 * t);
export function lut(T, k) { let i = 0; while (i < T.length - 2 && k > T[i + 1][0]) i++; const a = T[i], b = T[i + 1]; return a[1] + (b[1] - a[1]) * clamp((k - a[0]) / ((b[0] - a[0]) || 1), 0, 1); }
// sale: lado por el que sale la captura original (1 derecha, -1 izquierda). pie: [pie 0 izq./1 dcho. en la captura, k desde, k hasta, suela]
export const SKILL_ACT = {
  step:     { clip: 'step', sale: 1, T: [[0, 0.05], [0.62, 0.55], [0.9, 0.8], [1, 0.9]], pie: [[0, 0.76, 1, 0]] },
  croq:     { clip: 'croq', sale: 1, T: [[0, 0.12], [0.3, 0.42], [1, 0.62]], pie: [[0, 0.1, 0.55, 0], [1, 0.72, 1, 0]] },
  drag:     { clip: 'drag', sale: 1, T: [[0, 0.22], [0.18, 0.4], [0.6, 0.62], [1, 0.95]], pie: [[1, 0.05, 0.62, 1]] },
  roulette: { clip: 'turn', sale: 1, T: [[0, 0.4], [0.2, 0.57], [0.5, 0.85], [1, 1.45]], pie: [[1, 0.05, 0.4, 1], [0, 0.6, 0.95, 1]], turn: k => ez(k) * Math.PI * 2 },
  elastico: { clip: 'sole', sale: -1, T: [[0, 0.02], [0.45, 0.22], [1, 0.5]], pie: [[1, 0.05, 0.95, 0]] },
};
// robos de pie: según por dónde queda el balón respecto al cuerpo
export const POKES = [{ clip: 'poke', side: 1, lat: 0.15, c: 0.24, foot: 1 }, { clip: 'pokeL', side: -1, lat: -0.2, c: 0.21, foot: 0 }, { clip: 'pokeW', side: 1, lat: 0.55, c: 0.34, foot: 1 }, { clip: 'pokeL_m', side: 1, lat: 0.2, c: 0.21, foot: 1 }, { clip: 'pokeW_m', side: -1, lat: -0.55, c: 0.34, foot: 0 }, { clip: 'poke_m', side: -1, lat: -0.15, c: 0.24, foot: 0 }];
const mir = (n, m) => m ? n + '_m' : n;
// lado (derecha +) y frente del balón respecto al jugador
export function rel(p, b) { const dx = b.x - p.x, dz = b.z - p.z, c = Math.cos(p.face || 0), s = Math.sin(p.face || 0); return { f: dx * c + dz * s, l: -dx * s + dz * c, d: Math.hypot(dx, dz) }; }
// segundos hasta que el balón suelto llega al jugador (null si no viene)
export function arrival(p, b) {
  if (!b || b.owner || (b.target && b.target !== p)) return null; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d > 7) return null;
  const v = ((b.vx - (p.vx || 0)) * dx + (b.vz - (p.vz || 0)) * dz) / (d || 1); if (v < 2) return null; return Math.max(0, d - 0.45) / v;
}

// st: memoria del gesto en el cuerpo (S.act). has(name): ¿está ese trozo en la base?
export function actFor(p, b, st, dt, has) {
  // regates
  if (p.skillT > 0) {
    const A = SKILL_ACT[p.skillType]; if (!A || !has(A.clip)) return null;
    const k = clamp(1 - p.skillT / (p.skillDur || 0.5), 0, 1), sd = (p.skillDir || 1) > 0 ? 1 : -1, m = sd !== A.sale; let ball = null;
    for (const [foot, a, z, sole] of A.pie) if (k >= a && k <= z) ball = { foot: m ? 1 - foot : foot, w: Math.min(1, (k - a) / 0.12, (z - k) / 0.1), sole };
    return { name: mir(A.clip, m), time: lut(A.T, k), ball, turn: A.turn ? A.turn(k) * sd : 0, half: 0.05 };
  }
  // robo de pie: el pie llega al balón cuando el juego comprueba el contacto (~0,12 s)
  if (p.pokeT > 0 || st.poke) {
    if (p.pokeT > 0 && (!st.poke || p.pokeT > st.poke.left + 0.05)) { const r = b ? rel(p, b) : { l: 0.2 }; let best = null, bd = 9; for (const q of POKES) if (has(q.clip)) { const d = Math.abs(clamp(r.l, -0.7, 0.7) - q.lat); if (d < bd) { bd = d; best = q; } } st.poke = best ? { q: best, el: 0, left: p.pokeT } : null; }
    if (st.poke) { const K = st.poke; K.el += dt; K.left = p.pokeT; const sp = Math.hypot(p.vx || 0, p.vz || 0);
      if (K.el > 0.62 || (K.el > 0.34 && sp > 2.6) || p.slideT > 0 || p.stun > 0.25) st.poke = null;
      else return { name: K.q.clip, time: Math.max(0, K.q.c - 0.13) + K.el * (K.el < 0.13 ? 1 : 0.95), ball: K.el < 0.24 && b && rel(p, b).d < 1.5 ? { foot: K.q.foot, w: Math.sin(clamp(K.el / 0.24, 0, 1) * Math.PI), sole: 0 } : null, half: 0.04, lean: 0.4 }; }
  }
  // control con el pecho: el cuerpo se prepara antes de que llegue
  if (has('chest')) {
    const t = p.controlT > 0 || p.role === 'GK' || p.strikeT > 0 ? null : arrival(p, b), hi = b && b.y > 0.85 && b.y < 1.75;
    if (p.controlT > 0 && p.controlKind === 'chest') { st.chest = (st.chest ?? 0) + dt; return { name: 'chest', time: 0.5 + st.chest, half: 0.06 }; }
    if (t != null && t < 0.25 && hi && b.target === p) { st.chest = -t; return { name: 'chest', time: 0.5 - t, half: 0.08 }; }
    if (st.chest != null && st.chest >= 0 && st.chest < 0.55 && Math.hypot(p.vx || 0, p.vz || 0) < 2.2 && b && b.owner === p && !(p.windup > 0) && !(p.strikeT > 0) && !(p.kickT > 0) && !(p.passT > 0)) { st.chest += dt; return { name: 'chest', time: 0.5 + st.chest, half: 0.06 }; }
    st.chest = null;
  }
  return null;
}
// parada: { name, time } o null si no hay captura para esa (la estirada horizontal sigue siendo la del muñeco)
export function saveFor(p, st, dt, has) {
  const D = p.dive, sp = Math.hypot(p.vx || 0, p.vz || 0); let K = st.save;
  if (p.diveT > 0 && D && D.kind === 'dive' && (!K || p.diveT > K.dl + 0.1)) {
    const right = (p.diveDir || 1) > 0, T = clamp(D.t ?? 0.34, 0.2, 0.6);
    K = st.save = D.height === 'high' && D.travel < 1.2 && has('gkHigh') ? { n: mir('gkHigh', right), c: 0.58, a: 0.18, T, e: 0, end: 1.5 } : D.height !== 'high' && D.travel < 0.4 && has('gkLow') ? { n: mir('gkLow', !right), c: 0.62, a: 0.25, T, e: 0, end: 2.25 } : { n: null };
  } else if (p.catchT > 0.3 && p.catchKind === 'low' && !K && has('gkLow')) K = st.save = { n: 'gkLow', c: 0.62, a: 0.5, T: 0.12, e: 0, end: 2.25 };
  if (!K) return null; K.dl = p.diveT; if (!K.n) { if (!(p.diveT > 0)) st.save = null; return null; }
  K.e += dt * (K.e > K.T && sp > 1.4 ? 2 : 1);
  const t = K.e < K.T ? K.a + (K.c - K.a) * K.e / K.T : K.c + (K.e - K.T) * (K.end > 2 ? 1.35 : 1);   // (se levanta algo más ágil que en la captura)
  if (t > K.end || p.gkThrowT > 0 || p.kickT > 0 || p.swingK > 0) { st.save = null; return null; }
  return { name: K.n, time: t, half: 0.05, save: true };
}
// el pie sale a buscar el balón que llega raso y lo amortigua: 0..1 y pie
export function trapFor(p, b, st, dt) {
  if (!b || p.role === 'GK' || p.skillT > 0 || p.strikeT > 0 || p.swingK > 0 || p.kickT > 0 || p.passT > 0) { st.trap = 0; return null; }
  const t = b.y < 0.75 ? arrival(p, b) : null, inc = t != null && t < 0.26 && b.target === p;
  if (inc) { const r = rel(p, b); if (!(st.trap > 0)) st.trapFoot = r.l > 0 ? 1 : 0; st.trap = Math.max(st.trap || 0, 1 - t / 0.26); return { foot: st.trapFoot, w: ez(clamp(st.trap, 0, 1)), sole: 0, force: true }; }
  if (p.controlT > 0 && p.controlKind !== 'chest' && b.owner === p) { st.trap = Math.max(st.trap || 0, 0.6) * Math.exp(-dt * 7); return { foot: st.trapFoot ?? (rel(p, b).l > 0 ? 1 : 0), w: clamp(st.trap, 0, 1), sole: 0, force: true }; }
  st.trap = (st.trap || 0) * Math.exp(-dt * 14); if (st.trap > 0.05 && b.owner === p) return { foot: st.trapFoot ?? 1, w: st.trap, sole: 0, force: true };
  st.trap = 0; return null;
}
