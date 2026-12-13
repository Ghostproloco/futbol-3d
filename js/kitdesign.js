// v91: diseño de cada equipación (cuello, ribetes, trama, patrocinador) y texturas de escudo/patrocinador/dorsal.
// Todo inventado: escudos genéricos (forma + colores + siglas), patrocinadores ficticios y marca propia del juego.
import * as THREE from '../lib/three.module.min.js';
import { drawCrest } from './data.js';

// Patrocinadores ficticios: [nombre, estilo de letra, color de fondo (null = sin fondo)]
export const SPONSORS = [
  ['VOLTARA', 'italic 900', null], ['NORDIA', '800', null], ['SOLMAR', '900', null], ['TRAVEX', 'italic 800', null],
  ['LUMEN', '300', null], ['ORBITA', '900', null], ['AQUAVIVA', 'italic 700', null], ['FERROMAX', '900', null],
  ['NEXAFONE', '800', null], ['BRISA AIR', 'italic 800', null], ['ZENKO', '900', null], ['ALTO CAFÉ', '700', null],
  ['VERDENER', '800', null], ['KORVA', 'italic 900', null], ['PIXELIA', '700', null], ['MARINELLA', 'italic 600', null],
  ['SIRIO BANK', '800', null], ['RAYO TEL', 'italic 900', null], ['COSTA SOL', '700', null], ['GRANITO', '900', null],
  ['ELEVEN REIGN', '900', null], ['MONTEAZUL', '800', null], ['HELIX', 'italic 900', null], ['TERRANO', '800', null],
];
// Cuellos: 0 redondo, 1 de pico, 2 polo con botones. Tramas sutiles: 0 lisa, 1 franjas anchas, 2 diagonal fina,
// 3 ondas, 4 degradado oscuro abajo.
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const lum = h => { const c = new THREE.Color(h); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; };
export function designFor(kit) {
  const h = hash((kit.short || kit.name || '') + '|' + kit.c1 + '|' + kit.c2);
  const c3 = kit.c3 || (kit.pattern === 'solid' || kit.pattern === 'sleeves' ? kit.c2 : lum(kit.c1) > 0.55 && lum(kit.c2) > 0.55 ? '#14213d' : kit.c2);
  return {
    c3, collar: kit.collar ?? h % 3, tone: kit.tone ?? (kit.pattern === 'solid' ? 1 + (h >>> 3) % 4 : (h >>> 3) % 5 === 0 ? 4 : 0),
    sponsor: kit.sponsor ?? (h >>> 7) % SPONSORS.length,
  };
}

// Textura del equipo, 512×256: escudo (arriba izquierda), marca del juego (arriba, segundo cuadro), patrocinador (abajo, ancho)
const teamCache = new Map();
export function teamTexture(kit, d) {
  const key = [kit.short, kit.c1, kit.c2, kit.pattern, d.sponsor].join();
  const old = teamCache.get(key); if (old) { old.userData.refs++; return old; }
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
  try { drawCrest(g, { c1: kit.c1, c2: kit.c2, pattern: kit.pattern, short: (kit.short || '').slice(0, 3) }, 128); } catch (_) {}
  // marca del juego: dos cuñas (ER) en el color de contraste
  const fg = lum(kit.c1) > 0.6 ? '#111111' : '#ffffff';
  g.save(); g.translate(128, 0); g.fillStyle = fg;
  g.beginPath(); g.moveTo(22, 92); g.lineTo(64, 30); g.lineTo(78, 30); g.lineTo(44, 92); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(54, 92); g.lineTo(88, 42); g.lineTo(104, 42); g.lineTo(76, 92); g.closePath(); g.fill();
  g.restore();
  // patrocinador: nombre en el color de contraste, ajustado al ancho
  const [name, style] = SPONSORS[d.sponsor % SPONSORS.length];
  g.save(); g.translate(0, 128); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  let fs = 96; g.font = `${style} ${fs}px system-ui,sans-serif`;
  const w = g.measureText(name).width; if (w > 470) { fs = Math.floor(fs * 470 / w); g.font = `${style} ${fs}px system-ui,sans-serif`; }
  g.lineWidth = 6; g.strokeStyle = fg === '#ffffff' ? '#00000055' : '#ffffff55'; g.strokeText(name, 256, 66); g.fillText(name, 256, 66);
  g.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { refs: 1, key, cache: teamCache }; teamCache.set(key, t); return t;
}

// Dorsal de la espalda, 256×256: nombre arriba (48 px) y número debajo
const backCache = new Map();
export function backTexture(num, name, fg, edge) {
  const nm = String(name || '').toUpperCase().slice(0, 14), key = [num, nm, fg, edge].join();
  const old = backCache.get(key); if (old) { old.userData.refs++; return old; }
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (nm) { let fs = 40; g.font = `800 ${fs}px system-ui,sans-serif`; const w = g.measureText(nm).width; if (w > 236) { fs = Math.floor(fs * 236 / w); g.font = `800 ${fs}px system-ui,sans-serif`; }
    g.lineWidth = 5; g.strokeStyle = edge; g.lineJoin = 'round'; g.strokeText(nm, 128, 26); g.fillStyle = fg; g.fillText(nm, 128, 26); }
  if (num !== '' && num != null) { g.font = '900 190px system-ui,sans-serif'; g.lineWidth = 10; g.strokeStyle = edge; g.strokeText(String(num), 128, 158); g.fillStyle = fg; g.fillText(String(num), 128, 158); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { refs: 1, key, cache: backCache }; backCache.set(key, t); return t;
}
// cada material suelta sus texturas al desecharse (al acabar el partido); la última referencia las borra de la GPU
export function releaseDecal(t) {
  if (!t || !t.userData || !t.userData.cache) return;
  if (--t.userData.refs <= 0) { t.userData.cache.delete(t.userData.key); t.dispose(); }
}
export const decalStats = () => ({ team: teamCache.size, back: backCache.size });
