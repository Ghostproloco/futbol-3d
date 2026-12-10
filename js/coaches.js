// v52: entrenadores. Cada club tiene el suyo (inventado, fijo para ese club) con un estilo de juego y una nota.
// El estilo cambia cómo juega la IA de ese equipo (presión, bloque, ritmo) y la nota da un pequeño plus o minus a
// sus jugadores (de -2 a +3 en sus atributos). En Mi Equipo se contrata un entrenador con monedas.
import { identityFor } from './clubstyle.js';
import { REAL_COACHES } from './real-coaches.js';
const FIRST = ['Álvaro', 'Matteo', 'Jürgen', 'Didier', 'Rui', 'Erik', 'Tomás', 'Luca', 'Bernat', 'Jens', 'Sergio', 'Hugo', 'Paolo', 'Dimitri', 'Ander', 'Marco',
  'Joaquín', 'Pieter', 'Fabio', 'Gonzalo', 'Ronan', 'Stefan', 'Iñaki', 'Bruno', 'Óscar', 'Thiago', 'Kasper', 'Lorenzo', 'Emil', 'Nuno'];
const LAST = ['Arrieta', 'Bellandi', 'Krauser', 'Moreau', 'Valente', 'Lindqvist', 'Soler', 'Ferraro', 'Vidal', 'Hoffmann', 'Ibarra', 'Duclos', 'Rinaldi', 'Kostas',
  'Etxeberria', 'Castagna', 'Olmedo', 'De Wit', 'Santoro', 'Quiroga', 'Brennan', 'Varga', 'Larrañaga', 'Pires', 'Mendaro', 'Albertsen', 'Nyberg', 'Coppola', 'Ruiz', 'Tavares'];
export const STYLES = {
  balanced: { name: 'Equilibrado', icon: '⚖️', desc: 'Ni presiona arriba ni se encierra.' },
  possession: { name: 'Posesión', icon: '🎯', desc: 'Toca y toca: pases seguros y bloque alto.' },
  counter: { name: 'Contraataque', icon: '⚡', desc: 'Espera atrás y sale rápido al espacio.' },
  press: { name: 'Presión alta', icon: '🔥', desc: 'Aprieta arriba y juega con ritmo.' },
  direct: { name: 'Juego directo', icon: '🚀', desc: 'Balón largo a la espalda de la defensa y segundas jugadas.' },
};
const STYLE_KEYS = Object.keys(STYLES);
// generador fijo por club (mismo entrenador siempre para el mismo club)
const rng = seed => () => (seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 4294967296;
export function coachFor(clubIndex, clubRating = 72) {
  const r = rng(clubIndex * 7919 + 13); r(); r();
  const name = FIRST[(r() * FIRST.length) | 0] + ' ' + LAST[(r() * LAST.length) | 0];
  // los grandes tienen mejores entrenadores, con algo de azar
  const rating = Math.max(60, Math.min(92, Math.round(clubRating + (r() - 0.45) * 12)));
  r();   // (antes: estilo al azar; v56: el de la ficha del club)
  // v56: estilo, formación y matices del entrenador de ese club; en modo prueba, su nombre real
  const id = identityFor(clubIndex);
  const realN = REAL_COACHES[clubIndex], rt = realN ? Math.max(62, Math.min(92, Math.round(clubRating + 2 + (r() - 0.5) * 4))) : rating;   // los reales: acordes a su club
  return { name: realN || name, rating: rt, style: id.style, form: id.form, note: id.note, tkey: id.tkey, age: 38 + ((r() * 30) | 0) };
}
// plus de atributos de los jugadores según la nota del entrenador: 60 → -2 · 75 → 0 · 90 → +3
export const coachBoost = rating => Math.max(-2, Math.min(3, Math.round((rating - 75) / 5)));
// entrenadores para contratar en Mi Equipo (precio según nota)
export const HIREABLE = [
  { id: 'c1', name: 'Bernat Olmedo', rating: 66, style: 'balanced', price: 0 },
  { id: 'c2', name: 'Kasper Lindqvist', rating: 72, style: 'counter', price: 2500 },
  { id: 'c3', name: 'Fabio Castagna', rating: 76, style: 'possession', price: 6000 },
  { id: 'c4', name: 'Jens Hoffmann', rating: 80, style: 'press', price: 12000 },
  { id: 'c5', name: 'Iñaki Larrañaga', rating: 85, style: 'possession', price: 25000 },
  { id: 'c6', name: 'Lorenzo Rinaldi', rating: 90, style: 'press', price: 50000 },
];
export const hireable = id => HIREABLE.find(c => c.id === id) || HIREABLE[0];
