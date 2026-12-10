// Presentación del partido (v47): los dos equipos salen del túnel en fila, forman frente a la cámara junto a la línea de
// medio campo y, tras un corte de cámara, calientan en su sitio (saltos, estiramientos, trote) hasta el pitido.
// Sin Three.js: sólo mueve a los jugadores (x, z, vx, vz, face, phase, introAct) y devuelve el plano de cámara.
// Toca la pantalla para saltarla (main.js → endIntro).
export const INTRO_T = 12;
export const INTRO_PHASES = [[0, 'SALIDA DEL VESTUARIO'], [6.6, 'ALINEACIONES'], [8.8, 'CALENTAMIENTO']];
const TUNNEL_Z = -37.6, OUT_Z = -32.4, LINE_Z = -30.2, SPEED = 3.0, LINE_END = 8.8;

function walkPath(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= L && L > 0) { const k = s / L; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / L, dz: (b[1] - a[1]) / L, done: false }; }
    s -= L;
  }
  const e = pts[pts.length - 1]; return { x: e[0], z: e[1], dx: 0, dz: 1, done: true };
}
// e: segundos desde el inicio; spot(p) da el sitio de calentamiento (su posición del saque inicial)
export function presentStep(teams, e, dt, spot, stepRate) {
  const warm = e >= LINE_END;
  teams.forEach((list, t) => {
    const sg = t === 0 ? -1 : 1, fx = sg * 0.75;
    // primero el portero y el capitán; el primero en salir va al extremo de la fila
    const order = [...list].sort((a, b) => (a.role === 'GK' ? -1 : 0) - (b.role === 'GK' ? -1 : 0));
    order.forEach((p, i) => {
      p.introAct = null; p.introActT = null; p.ballDir = null;
      if (!warm) {
        const slotX = sg * (1.3 + (order.length - 1 - i) * 1.05);
        const r = walkPath([[fx, TUNNEL_Z - i * 1.2], [fx, OUT_Z], [slotX, OUT_Z], [slotX, LINE_Z]], Math.max(0, e * SPEED));
        p.x = r.x; p.z = r.z;
        if (r.done) { p.vx = p.vz = 0; p.face = Math.PI / 2; }
        else { p.vx = r.dx * SPEED; p.vz = r.dz * SPEED; p.face = Math.atan2(r.dz, r.dx); p.phase = (p.phase || 0) + dt * SPEED * stepRate(SPEED); }
        return;
      }
      // calentamiento en su sitio: cada uno a lo suyo (según su dorsal), mirando a la portería contraria
      const s = spot(p), k = ((p.num || 0) + i + t) % 4, w = e - LINE_END;
      p.face = s.face; p.vx = p.vz = 0; p.x = s.x; p.z = s.z;
      // v49: ejercicios de calentamiento con captura real (CMU 14_06): saltos de tijera, sentadillas, giros de tronco y estiramientos
      const WU = ['WU_Jacks', 'WU_Squat', 'WU_Twist', 'WU_SideStretch', 'WU_ArmStretch'];
      if (p.role === 'GK' || k !== 2) { p.introAct = WU[((p.num || 0) * 3 + i + t * 2) % WU.length]; p.introActT = null; }
      else if (k === 2) {                                   // trote corto adelante y atrás
        const v = Math.cos(w * 2.2 + i) * 3.2; p.x = s.x + Math.sin(w * 2.2 + i) * 1.45 * Math.cos(s.face); p.z = s.z + Math.sin(w * 2.2 + i) * 1.45 * Math.sin(s.face);
        p.vx = Math.cos(s.face) * v; p.vz = Math.sin(s.face) * v; p.phase = (p.phase || 0) + dt * Math.abs(v) * stepRate(Math.abs(v));
      }
    });
  });
}
// plano de cámara de la presentación ({pos, look, cut}); null en el calentamiento (main.js usa el vuelo alrededor)
export function presentCam(e, f) {
  if (e < 3.4) return { pos: [7.5, 1.9, -22.5], look: [0, 1.3, -35], cut: 'tunnel' };
  if (e < 6.6) { const k = (e - 3.4) / 3.2; return { pos: [-6 + k * 4, 2.4 + k * 0.6, -21 + k * 1.5], look: [-2 + k * 2, 1.2, -31.5], cut: 'tunnel' }; }
  if (e < LINE_END) { const k = (e - 6.6) / (LINE_END - 6.6); return { pos: [-11 + k * 22, 1.75, -25.2], look: [-11 + k * 22, 1.45, -30.2], cut: 'line' }; }
  // calentamiento: plano cercano girando alrededor de un jugador que estira o salta; el último segundo, vista general
  if (f && e < INTRO_T - 1.6) { const a = (e - LINE_END) * 0.32 + 0.5; return { pos: [f.x + Math.sin(a) * 4.6, 1.9, f.z + Math.cos(a) * 4.6], look: [f.x, 0.95, f.z], cut: 'warm' }; }
  return null;
}
export function introPhase(e) { let s = INTRO_PHASES[0][1]; for (const [t, n] of INTRO_PHASES) if (e >= t) s = n; return s; }

// ---------- Pausa de hidratación (v48) ----------
// Con el balón parado hacia el 30' y el 75', cada equipo se junta en la banda junto a su banquillo: unos beben (brazo a
// la boca con la botella), otros charlan con los brazos cruzados. main.js guarda y devuelve las posiciones.
export const WATER_T = 6.5;
export function waterStep(teams, e) {
  teams.forEach((list, t) => {
    const cx = (t === 0 ? -1 : 1) * 12, cz = -31.6;
    list.forEach((p, i) => {
      const a = (i / list.length) * Math.PI * 2 + t, r = 1.6 + (i % 3) * 0.55;
      p.x = cx + Math.cos(a) * r; p.z = cz + Math.sin(a) * r * 0.7; p.vx = p.vz = 0; p.ballDir = null;
      p.face = Math.atan2(cz - p.z, cx - p.x);
      const k = ((p.num || 0) + i) % 3, sip = ((e * 0.5 + i * 0.37) % 1) < 0.55;
      p.drink = k !== 2;                                     // lleva botella
      p.drinking = k !== 2 && sip ? 0.5 + 0.5 * Math.sin(e * 3 + i) : 0;   // la sube a la boca a ratos
      // v49: beben con un clip de captura real (CMU 13_09: dos tragos con la derecha); los que no beben, estiran o esperan
      if (k !== 2) { p.introAct = 'Drink_CMU'; p.introActT = Math.max(0, e - (i % 4) * 0.35); }
      else { p.introAct = i % 2 ? 'WU_ArmStretch' : 'Idle_FoldArms_Loop'; p.introActT = null; }
    });
  });
}
export function waterCam(e) {
  const t = e < WATER_T / 2 ? 0 : 1, sx = t === 0 ? -1 : 1, k = (e % (WATER_T / 2)) / (WATER_T / 2);
  return { pos: [sx * (12 - 6 + k * 3), 2.3, -24.5], look: [sx * 12, 1.25, -31.6], cut: 'water' + t };
}
