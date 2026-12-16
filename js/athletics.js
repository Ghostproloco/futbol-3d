// v113: CONTACTO Y ACELERACIÓN. Funciones puras (sin Three.js ni estado del partido): arranque según el físico y el
// cansancio, masa para los choques y puntuación del balón dividido a ras de suelo. Se usan en engine.js (moveVelocity,
// driveUser) y en main.js (separación de jugadores y ballContacts).
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// Banderas de prueba para comparar con la versión anterior: window.__ath = { acc: 1, bump: 1, duel: 1 } apaga cada parte.
export const athOff = k => !!(globalThis.__ath && globalThis.__ath[k]);

// Masa relativa (1 = medio). Complexión y altura del aspecto del jugador (build 0,92-1,08 · height 0,93-1,05).
export function massOf(info) {
  const b = info?.build || 1, h = info?.height || 1;
  return b * h * h;
}
// Capacidad de arranque (1 = medio, 0,78-1,25): velocidad y agilidad ayudan; pesar y medir más, frena el arranque.
// Es independiente de la velocidad punta: un central rápido pero grande llega igual de lejos, pero tarda más en salir.
export function accelFactor(info) {
  const pac = info?.pac ?? 70, dri = info?.dri ?? 70, b = info?.build || 1, h = info?.height || 1;
  return clamp(1 + (pac - 70) * 0.004 + (dri - 70) * 0.003 - (b - 1) * 1.6 - (h - 1) * 1.0, 0.78, 1.25);
}
// Velocidad punta de referencia (sin cansancio): la misma que spd() en main.js con 7,4 m/s de esprint.
export const topRef = info => 7.4 * (0.86 + ((info?.pac ?? 70) - 60) * 0.0055);
// Cansancio (sta 1 fresco .. 0 agotado): cansado, arranca bastante peor (la punta ya baja en spd()).
export const fatigueAccel = sta => 0.7 + 0.3 * clamp(sta ?? 1, 0, 1);
// Curva de arranque: se acelera mucho en los primeros pasos y cada vez menos al acercarse a la punta (como un esprint
// real: ~70 % de la punta en el primer segundo). PEAK compensa para que el jugador medio tarde lo mismo en 10 m que
// antes (el partido no se vuelve más lento ni más rápido de media).
const PEAK = 1.62, FALL = 0.82, FLOOR = 0.28;
export function accelCurve(speed, top) {
  return PEAK * Math.max(FLOOR, 1 - FALL * clamp(speed / Math.max(top, 1), 0, 1.2));
}
// Multiplicador de la aceleración (no de la frenada) para un jugador que va a `speed` m/s.
export function accelScale(info, sta, speed) {
  if (athOff('acc')) return 1;
  return accelFactor(info) * fatigueAccel(sta) * accelCurve(speed, topRef(info));
}

// CHOQUE de dos jugadores que se cruzan corriendo. ma/mb masas, vn velocidad con que se acercan por la línea que los une
// (positiva = se acercan). Devuelve el cambio de velocidad de cada uno (en esa línea, alejándose) con un choque casi sin
// rebote, como dos cuerpos: el ligero sale más despedido.
export function bumpImpulse(ma, mb, vn, restitution = 0.1) {
  if (!(vn > 0)) return { da: 0, db: 0 };
  const J = (1 + restitution) * vn / (1 / ma + 1 / mb);
  return { da: J / ma, db: J / mb };
}
// Qué le pasa a un jugador según el golpe recibido (dv en m/s): nada, desequilibrio o tambaleo (con animación).
export function bumpEffect(dv) {
  return dv >= 4.5 ? 'stagger' : dv >= 3.2 ? 'balance' : 'none';   // (3,0 y 1,6 en la primera prueba: ~90 por partido, demasiados)
}

// BALÓN DIVIDIDO a ras de suelo: dos rivales llegan a la vez. Puntúa a cada uno: cuerpo (masa), lo lanzado que llega
// hacia el balón (velocidad hacia él × masa), defensa o regate, lo cerca que está y si el balón iba para él.
// r: número aleatorio 0..1 (para poder probarlo).
export function looseScore({ mass = 1, approach = 0, skill = 70, dist = 0.5, target = false, r = 0.5 }) {
  return mass * 14 + clamp(approach, -2, 8) * mass * 1.0 + skill * 0.22 - dist * 20 + (target ? 6 : 0) + r * 30;
}
// Resultado: 'a' o 'b' gana limpio; 'block' los dos llegan a la vez y el balón sale rebotado.
export function looseOutcome(sa, sb, r = 0.5) {
  if (Math.abs(sa - sb) < 4 && r < 0.5) return 'block';
  return sa >= sb ? 'a' : 'b';
}
