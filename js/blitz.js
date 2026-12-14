// v111: Reto Relámpago. Cinco jugadas de ataque cortas (las mismas para todo el mundo cada día), con puntos por gol,
// bonus por cómo lo marcas y racha. Se juega con el motor del partido (situaciones del entrenamiento); aquí sólo se
// eligen las jugadas, se cuentan los puntos y se guardan los récords. Sin DOM.
import { SITUATIONS } from './situations.js';

export const ROUNDS = 5, ROUND_T = 14;   // segundos por jugada (los mismos que el ejercicio de gol del entrenamiento)

// jugadas propias del reto (mismo formato que SITUATIONS: a = atacantes, d = defensas; x hacia la portería rival)
const EXTRA = [
  { id: 'mano_a_mano', name: 'Mano a mano', hint: 'Sólo ante el portero: encara, amaga y define. Un defensa te persigue.',
    a: [['FW', 26, 0]], d: [['DF', 20, 3]], gk: true },
  { id: 'borde_area', name: 'Al borde del área', hint: 'Recibes en la frontal: tiro con rosca o pared con el delantero.',
    a: [['MF', 28, -6], ['FW', 37, 4]], d: [['DF', 38, -4], ['DF', 40, 7], ['MF', 33, 2]], gk: true },
  { id: 'extremo', name: 'Extremo en carrera', hint: 'Desborda por la banda y busca el pase atrás o el centro.',
    a: [['FW', 24, -24], ['FW', 32, 2], ['MF', 22, -6]], d: [['DF', 34, -18], ['DF', 42, -2], ['DF', 42, 7]], gk: true },
  { id: 'dos_puntas', name: 'Dos delanteros', hint: 'Combina con tu compañero entre los centrales.',
    a: [['FW', 18, -4], ['FW', 22, 5]], d: [['DF', 34, -5], ['DF', 34, 5], ['MF', 26, 0]], gk: true },
];
const FROM_SIT = ['dos_contra_uno', 'contra_tres_dos', 'pared', 'hueco', 'centro_remate', 'pase_atras'];
export const POOL = [...FROM_SIT.map(id => SITUATIONS.find(s => s.id === id)).filter(Boolean), ...EXTRA].map(s => ({ ...s, goal: 'gol', blitz: true }));

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hashStr = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };
export const today = () => new Date().toISOString().slice(0, 10);
// las 5 jugadas del día: distintas entre sí y en el mismo orden para todos (semilla = fecha)
export function dayRounds(day = today()) {
  const R = rng(hashStr('blitz' + day)), ids = POOL.map((_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.slice(0, ROUNDS).map(i => POOL[i]);
}

// Puntos de un gol. f = { t (s usados), passes (pases buenos de tu equipo en la jugada), dist (m del tiro), header,
// skill (regate bueno antes), perfect (golpeo perfecto), kind (tipo de tiro), streak (goles seguidos antes de este) }
export function goalPoints(f) {
  const tags = [];
  let pts = 1000;
  const fast = Math.max(0, Math.round((ROUND_T - f.t) * 40)); if (fast) tags.push(['Rápido', fast]);
  const pa = Math.min(4, f.passes || 0) * 150; if (pa) tags.push([f.passes === 1 ? '1 pase' : Math.min(4, f.passes) + ' pases', pa]);
  if (f.header) tags.push(['De cabeza', 400]);
  else if ((f.dist || 0) >= 20) tags.push(['Desde lejos', 400]);
  if (f.skill) tags.push(['Con regate', 250]);
  if (f.perfect) tags.push(['Golpeo perfecto', 300]);
  if (f.kind === 'chip') tags.push(['Vaselina', 300]); else if (f.kind === 'finesse' || f.kind === 'trivela') tags.push(['Con rosca', 150]);
  for (const [, v] of tags) pts += v;
  const mult = Math.min(2, 1 + 0.25 * (f.streak || 0));
  return { pts: Math.round(pts * mult), base: pts, mult, tags };
}
// estrellas del reto (5 jugadas): 1 con algún gol, 2 desde 4000, 3 desde 8000
export const stars = total => total >= 8000 ? 3 : total >= 4000 ? 2 : total > 0 ? 1 : 0;

// ---- récords (localStorage 'gl_blitz'): { day, dayBest, best, plays, streakDays, lastDay } ----
const KEY = 'gl_blitz';
export function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) {} }
// guarda una partida terminada; devuelve { dayBest, best, newDay (récord del día), newBest (récord total), firstToday }
export function record(total, day = today()) {
  const s = load(), firstToday = s.day !== day;
  if (firstToday) {
    const y = new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
    s.streakDays = s.lastDay === y ? (s.streakDays || 0) + 1 : 1; s.lastDay = day; s.day = day; s.dayBest = 0;
  }
  const newDay = total > (s.dayBest || 0), newBest = total > (s.best || 0);
  if (newDay) s.dayBest = total; if (newBest) s.best = total; s.plays = (s.plays || 0) + 1;
  save(s);
  return { dayBest: s.dayBest || 0, best: s.best || 0, newDay, newBest, firstToday, streakDays: s.streakDays || 1 };
}
// monedas para Mi Equipo: sólo la primera partida de cada día, 100 por estrella
export const coinsFor = (st, firstToday) => firstToday ? st * 100 : 0;
