// Clubes y jugadores INVENTADOS. Nombres, escudos y plantillas son originales:
// no usamos nombres, escudos ni jugadores de clubes reales.

// Equipaciones: pattern = solid | stripes | hoops | halves | sash
export const CLUBS = [
  { name: 'Brisamar CF',        short: 'BRI', rating: 86, c1: '#f4f4f4', c2: '#d4a72c', shorts: '#f4f4f4', socks: '#f4f4f4', pattern: 'solid',
    away: { c1: '#1b1f3a', c2: '#d4a72c', shorts: '#1b1f3a', socks: '#1b1f3a', pattern: 'solid' }, gk: '#2ecc71' },
  { name: 'Unión Granate',      short: 'UGR', rating: 85, c1: '#8a1538', c2: '#123a8c', shorts: '#123a8c', socks: '#8a1538', pattern: 'stripes',
    away: { c1: '#f2c94c', c2: '#8a1538', shorts: '#f2c94c', socks: '#f2c94c', pattern: 'solid' }, gk: '#ff8c1a' },
  { name: 'Sierra Roja AC',     short: 'SRA', rating: 83, c1: '#d0202a', c2: '#ffffff', shorts: '#1f3c88', socks: '#d0202a', pattern: 'stripes',
    away: { c1: '#111111', c2: '#d0202a', shorts: '#111111', socks: '#111111', pattern: 'solid' }, gk: '#7d3cff' },
  { name: 'Celeste Norte',      short: 'CEN', rating: 82, c1: '#79b8ea', c2: '#ffffff', shorts: '#ffffff', socks: '#79b8ea', pattern: 'solid',
    away: { c1: '#24304a', c2: '#79b8ea', shorts: '#24304a', socks: '#24304a', pattern: 'sash' }, gk: '#f2c94c' },
  { name: 'Lobos de Bruma',     short: 'LBR', rating: 80, c1: '#111111', c2: '#f4f4f4', shorts: '#111111', socks: '#111111', pattern: 'stripes',
    away: { c1: '#e8e3d0', c2: '#111111', shorts: '#e8e3d0', socks: '#e8e3d0', pattern: 'solid' }, gk: '#ff5aa5' },
  { name: 'Halcones FC',        short: 'HAL', rating: 78, c1: '#1556d8', c2: '#ffffff', shorts: '#ffffff', socks: '#1556d8', pattern: 'solid',
    away: { c1: '#ffffff', c2: '#1556d8', shorts: '#1556d8', socks: '#ffffff', pattern: 'sash' }, gk: '#22c55e' },
  { name: 'Tormenta CF',        short: 'TOR', rating: 77, c1: '#d6262b', c2: '#1a1a1a', shorts: '#1a1a1a', socks: '#d6262b', pattern: 'halves',
    away: { c1: '#f4f4f4', c2: '#d6262b', shorts: '#f4f4f4', socks: '#f4f4f4', pattern: 'solid' }, gk: '#f2c014' },
  { name: 'Sporting Altavista', short: 'SAV', rating: 76, c1: '#178a45', c2: '#ffffff', shorts: '#ffffff', socks: '#178a45', pattern: 'hoops',
    away: { c1: '#f08a24', c2: '#178a45', shorts: '#f08a24', socks: '#f08a24', pattern: 'solid' }, gk: '#3a3a3a' },
  { name: 'Racing Puerto Oro',  short: 'RPO', rating: 74, c1: '#f5c400', c2: '#111111', shorts: '#111111', socks: '#f5c400', pattern: 'hoops',
    away: { c1: '#3c6fd6', c2: '#f5c400', shorts: '#3c6fd6', socks: '#3c6fd6', pattern: 'solid' }, gk: '#e5484d' },
  { name: 'Dragones Púrpura',   short: 'DPU', rating: 73, c1: '#6b2fb3', c2: '#f2c94c', shorts: '#6b2fb3', socks: '#f2c94c', pattern: 'sash',
    away: { c1: '#f4f4f4', c2: '#6b2fb3', shorts: '#6b2fb3', socks: '#f4f4f4', pattern: 'solid' }, gk: '#1aa3a3' },
];

const FIRST = ['Adrián', 'Álvaro', 'Bruno', 'Hugo', 'Mateo', 'Iván', 'Óscar', 'Marcos', 'Nico', 'Rubén', 'Tomás', 'Unai',
  'Víctor', 'Joel', 'Elías', 'Gael', 'Jonás', 'Lucas', 'Martín', 'Pablo', 'Samuel', 'Teo', 'Yago', 'Abel', 'Aitor', 'Ander',
  'Borja', 'Ciro', 'Darío', 'Emil', 'Fabio', 'Gonzalo', 'Ilan', 'Jairo', 'Kofi', 'Malik', 'Nuno', 'Omar', 'Paulo', 'Quique',
  'Ramiro', 'Santi', 'Tiago', 'Uriel', 'Wilson', 'Yusuf', 'Amadou', 'Bastien', 'Cédric', 'Dimitri', 'Enzo', 'Florin',
  'Goran', 'Hamza', 'Ivo', 'Jens', 'Kasper', 'Lorenz', 'Milos', 'Niklas', 'Orest', 'Rasmus', 'Stefan', 'Tarik', 'Viggo', 'Wout'];
const LAST = ['Arrieta', 'Bellido', 'Cabezas', 'Doménech', 'Echarri', 'Fuster', 'Hidalgo', 'Ibarra', 'Jaramillo', 'Lacasa',
  'Navarrete', 'Olano', 'Peral', 'Quesada', 'Robles', 'Toral', 'Urquiza', 'Vidaurre', 'Zabala', 'Almagro', 'Beltrán',
  'Escolano', 'Galindo', 'Huertas', 'Iriarte', 'Lombardo', 'Nogales', 'Orozco', 'Rivas', 'Salcedo', 'Tejero', 'Yáñez',
  'Aldana', 'Bermejo', 'Cifuentes', 'Dorado', 'Espinar', 'Frutos', 'Gamboa', 'Lasarte', 'Mediavilla', 'Noriega', 'Ocaña',
  'Prieto', 'Rueda', 'Tapia', 'Velasco', 'Zubiri', 'Akande', 'Bekele', 'Dossou', 'Eklund', 'Fjeld', 'Grahn', 'Holm',
  'Ivanov', 'Jansen', 'Kovalenko', 'Lindqvist', 'Petrov', 'Rask', 'Sørensen', 'Tanaka', 'Varga', 'Weber', 'Yilmaz', 'Zoric',
  'Amorim', 'Barreto', 'Cunha', 'Esteves', 'Falcão', 'Leitão', 'Moura', 'Pacheco', 'Sampaio', 'Teixeira', 'Varela'];

// Posiciones del 4-4-2 (mismo orden que FORM en main.js) y suplentes
export const POS = ['POR', 'LI', 'DFC', 'DFC', 'LD', 'MI', 'MC', 'MC', 'MD', 'DC', 'DC'];
const ROLE = { POR: 'GK', LI: 'DF', DFC: 'DF', LD: 'DF', MI: 'MF', MC: 'MF', MD: 'MF', DC: 'FW' };
const SUBS = ['POR', 'DFC', 'MC', 'MD', 'DC'];

function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const cl = (v) => Math.max(30, Math.min(99, Math.round(v)));

function makePlayer(r, pos, ovr, used) {
  let name;
  do { name = FIRST[(r() * FIRST.length) | 0][0] + '. ' + LAST[(r() * LAST.length) | 0]; } while (used.has(name));
  used.add(name);
  const role = ROLE[pos], v = () => (r() - 0.5) * 12;
  const b = { GK: [-25, -40, -15, -25, 0], DF: [-4, -18, -6, 4, -60], MF: [-2, -4, 4, -10, -60], FW: [4, 4, -6, -30, -60] }[role];
  return {
    name, pos, role, ovr,
    pac: cl(ovr + b[0] + v()), sho: cl(ovr + b[1] + v()), pas: cl(ovr + b[2] + v()),
    def: cl(ovr + b[3] + v()), gk: cl(ovr + b[4] + v()),
    skin: (r() * 4) | 0, hair: (r() * 5) | 0, hairCol: (r() * 4) | 0,
  };
}

export function squad(ci) {
  const c = CLUBS[ci], r = rng(1000 + ci * 7919), used = new Set();
  const star = 9 + ((r() * 2) | 0);           // un delantero estrella
  const mid = 6 + ((r() * 2) | 0);            // y un mediocentro top
  const list = POS.map((pos, i) => {
    let o = c.rating + Math.round((r() - 0.5) * 7);
    if (i === star) o = c.rating + 5 + ((r() * 3) | 0);
    if (i === mid) o = c.rating + 3 + ((r() * 3) | 0);
    return makePlayer(r, pos, Math.min(94, o), used);
  });
  for (const pos of SUBS) list.push(makePlayer(r, pos, c.rating - 6 + ((r() * 4) | 0), used));
  list.forEach((p, i) => (p.num = i === 0 ? 1 : i < 11 ? [0, 3, 4, 5, 2, 11, 8, 6, 7, 9, 10][i] : 12 + i));
  return list;
}
export const teamOvr = (sq) => Math.round(sq.slice(0, 11).reduce((a, p) => a + p.ovr, 0) / 11);
export function lineRatings(sq) {
  const avg = (ids) => Math.round(ids.reduce((a, i) => a + sq[i].ovr, 0) / ids.length);
  return { atq: avg([9, 10]), med: avg([5, 6, 7, 8]), def: avg([0, 1, 2, 3, 4]) };
}

// Si las camisetas se parecen, el visitante usa la segunda equipación
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => { const x = hex(a), y = hex(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
export function kitsFor(home, away) {
  const h = CLUBS[home], a = CLUBS[away];
  const ak = dist(h.c1, a.c1) < 130 || dist(h.shorts, a.shorts) < 60 && dist(h.c1, a.c1) < 200 ? { ...a, ...a.away } : a;
  return [h, ak];
}

// Escudo original: forma de escudo con los colores y las iniciales
export function drawCrest(g, ci, s) {
  const c = CLUBS[ci];
  g.save(); g.scale(s / 100, s / 100);
  g.beginPath(); g.moveTo(10, 8); g.lineTo(90, 8); g.lineTo(90, 52); g.quadraticCurveTo(90, 84, 50, 96); g.quadraticCurveTo(10, 84, 10, 52); g.closePath();
  g.fillStyle = c.c1; g.fill(); g.lineWidth = 6; g.strokeStyle = c.c2 === '#ffffff' || c.c2 === '#f4f4f4' ? '#222' : c.c2; g.stroke();
  g.clip();
  g.fillStyle = c.c2;
  if (c.pattern === 'stripes') for (let x = 18; x < 90; x += 22) g.fillRect(x, 0, 11, 100);
  else if (c.pattern === 'hoops') for (let y = 14; y < 100; y += 22) g.fillRect(0, y, 100, 11);
  else if (c.pattern === 'halves') g.fillRect(50, 0, 50, 100);
  else if (c.pattern === 'sash') { g.beginPath(); g.moveTo(0, 20); g.lineTo(20, 0); g.lineTo(100, 80); g.lineTo(80, 100); g.fill(); }
  else g.fillRect(0, 8, 100, 18);
  g.restore(); g.save(); g.scale(s / 100, s / 100);
  g.font = '900 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = '#000a'; g.strokeText(c.short, 50, 54); g.fillStyle = '#fff'; g.fillText(c.short, 50, 54);
  g.restore();
}
export function crestURL(ci, s = 64) {
  const cv = document.createElement('canvas'); cv.width = cv.height = s; drawCrest(cv.getContext('2d'), ci, s); return cv.toDataURL();
}
