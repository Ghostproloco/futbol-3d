// v112: técnica individual. Pie bueno, calidad del pie malo, imprecisión del primer toque y toques largos al conducir.
// Funciones puras (sin Three.js ni estado del partido): main.js las usa y tests/technique.test.js las comprueba.
import { clamp } from './engine.js';

// Hash estable de un texto (FNV-1a de 32 bits): el mismo jugador tiene siempre el mismo pie en todas las pantallas,
// sin guardar nada nuevo en la partida.
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// Pie bueno ('R' derecho, 'L' izquierdo) y pie malo de 1 a 5 estrellas. Si el jugador ya trae foot/wf (cartas
// especiales), se respetan. Unos 3 de cada 4 son diestros. Los técnicos (regate y tiro altos) usan mejor el otro pie.
export function footProfile(info) {
  if (!info) return { foot: 'R', wf: 3 };
  if (info._fp) return info._fp;
  const h = hashStr(String(info.name || '') + '|pie');
  const foot = info.foot === 'L' || info.foot === 'R' ? info.foot : (h % 100) < 24 ? 'L' : 'R';
  let wf = info.wf;
  if (!(wf >= 1 && wf <= 5)) {
    const tech = ((info.dri ?? 70) + (info.sho ?? 70)) / 2;        // 50 → base 2,55 ; 90 → base 4,15
    const r = ((h >>> 8) % 1000) / 1000;                            // 0..1, independiente del pie
    wf = clamp(Math.round(2.55 + (tech - 50) * 0.04 + (r - 0.5) * 2.4), 1, 5);
    if (info.pos === 'POR' || info.role === 'GK') wf = Math.min(wf, 3);
  }
  const fp = { foot, wf };
  try { Object.defineProperty(info, '_fp', { value: fp, enumerable: false, configurable: true }); } catch { /* objeto congelado */ }
  return fp;
}
// Penalización por golpear con el pie malo (wf 5 = ambidiestro, sin penalización).
export function weakFootPenalty(wf) {
  const k = 5 - clamp(wf, 1, 5);
  return { spread: 1 + k * 0.13, power: 1 - k * 0.035, pass: 1 + k * 0.16, control: k * 0.7 };
}
// Qué pie golpea: 0 izquierdo, 1 derecho. lateral: posición del balón respecto al cuerpo (m, + a la derecha... con el
// mismo signo que usaba main.js: < 0 → pie izquierdo). rushed: sin tiempo para acomodarse (rival encima, carrera rápida
// o de primeras). Con tiempo, se acomoda el balón al pie bueno; sin tiempo, golpea con el pie del lado del balón.
export function chooseFoot({ foot = 'R', wf = 3, lateral = 0, rushed = false }) {
  const strong = foot === 'L' ? 0 : 1, side = lateral < 0 ? 0 : 1, clear = Math.abs(lateral);
  if (rushed && clear > 0.1) return side;
  if (wf >= 4 && clear > 0.18) return side;                       // buen pie malo: usa el que le queda natural
  return strong;
}
// Primer toque: cuánto le ha faltado para controlar limpio. margin = 1 - velocidad sentida / capacidad (0..1).
// Devuelve la gravedad 0..1 del toque imperfecto (0 = toque limpio). Por encima de 0,25 de margen siempre es limpio.
export function touchSeverity(margin) {
  return margin >= 0.25 ? 0 : clamp((0.25 - margin) / 0.25, 0, 1);
}
// Probabilidad (por toque) de que, conduciendo, el balón se le vaya largo. Sólo corriendo rápido, girando fuerte o
// con un rival muy cerca; mucho menor para los buenos regateadores. pressure 0..1, sta 0..1, turn en radianes.
export function longTouchChance({ dri = 70, speed = 0, pressure = 0, sta = 1, turn = 0 }) {
  const tech = clamp((100 - dri) / 35, 0.15, 1.2);                // 85 → 0,43 ; 60 → 1,14
  let p = Math.max(0, speed - 6) * 0.02;                          // esprintando a 8,5 m/s → 0,05
  if (speed > 4 && Math.abs(turn) > 0.8) p += 0.05;               // giro fuerte a velocidad
  if (speed > 3) p += clamp(pressure, 0, 1) * 0.03;               // rival encima
  p += (1 - clamp(sta, 0, 1)) * 0.06;                             // cansancio
  return clamp(p * tech, 0, 0.2);
}
