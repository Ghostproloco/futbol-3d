import {writeProgress} from './progress-store.js';
// Eventos: retos de un partido con una situación de salida (marcador, minuto, uno menos...) y un objetivo.
// Cada reto da monedas de Mi Equipo una vez por semana (se reinicia el lunes). Se guarda en gl_events.
import { CLUBS } from './data.js';

const KEY = 'gl_events';
// rival: 'top' = el mejor club, 'near' = de media parecida a la tuya, 'strong' = de los 10 mejores
export const EVENTS = [
  { id: 'remontada', icon: '🔥', name: 'La remontada', desc: 'Pierdes 0-2 en el minuto 60. Gana el partido.', reward: 600,
    setup: { score: [0, 2], minute: 60, rival: 'near' }, check: s => s[0] > s[1] },
  { id: 'gigante', icon: '🗿', name: 'Contra el gigante', desc: 'Juegas contra el mejor club. No pierdas.', reward: 500,
    setup: { score: [0, 0], minute: 0, rival: 'top' }, check: s => s[0] >= s[1] },
  { id: 'cerrojo', icon: '🧱', name: 'Portería a cero', desc: 'Gana sin encajar ningún gol.', reward: 400,
    setup: { score: [0, 0], minute: 0, rival: 'strong' }, check: s => s[0] > s[1] && s[1] === 0 },
  { id: 'goleada', icon: '⚡', name: 'Noche de goleada', desc: 'Gana por 3 goles o más.', reward: 450,
    setup: { score: [0, 0], minute: 0, rival: 'near' }, check: s => s[0] - s[1] >= 3 },
  { id: 'diez', icon: '🟥', name: 'Diez contra once', desc: 'Te expulsan a un jugador al empezar. No pierdas.', reward: 500,
    setup: { score: [0, 0], minute: 0, rival: 'near', sendOff: true }, check: s => s[0] >= s[1] },
  { id: 'final', icon: '⏱', name: 'Último suspiro', desc: '1-1 en el minuto 80. Marca y gana.', reward: 400,
    setup: { score: [1, 1], minute: 80, rival: 'strong' }, check: s => s[0] > s[1] },
];
// semana: lunes de la semana actual (fecha local), para que los premios se renueven cada lunes
export function weekId(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); }
function load() {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!s || s.week !== weekId()) s = { week: weekId(), done: [] };
  return s;
}
const save = s => { try { writeProgress(KEY, s); } catch (e) {} };
export const Events = {
  list() { const s = load(); return EVENTS.map(e => ({ ...e, done: s.done.includes(e.id) })); },
  get(id) { return EVENTS.find(e => e.id === id) || null; },
  rival(ev, ci) {
    const others = CLUBS.map((c, i) => i).filter(i => i !== ci).sort((a, b) => CLUBS[b].rating - CLUBS[a].rating);
    if (ev.setup.rival === 'top') return others[0];
    if (ev.setup.rival === 'strong') return others[Math.floor(Math.random() * 10)];
    const near = others.slice().sort((a, b) => Math.abs(CLUBS[a].rating - CLUBS[ci].rating) - Math.abs(CLUBS[b].rating - CLUBS[ci].rating)).slice(0, 6);
    return near[Math.floor(Math.random() * near.length)];
  },
  // al acabar: ¿superado? y monedas (sólo la primera vez de la semana)
  finish(id, score) {
    const ev = this.get(id); if (!ev) return { ok: false, coins: 0 };
    const ok = ev.check(score), s = load(); let coins = 0;
    if (ok && !s.done.includes(id)) { s.done.push(id); coins = ev.reward; save(s); }
    return { ok, coins };
  },
};
