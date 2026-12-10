// Alineación sobre el campo: el once en su sitio según la formación, cada uno con su carta (media, cara dibujada,
// nombre, posición y química) y los suplentes en una columna al lado. Sirve para Mi Equipo y para la previa.
import { FORMS } from './formations.js';
import { faceKey } from './portrait.js';
import { CLUBS, crestURL, cardClub, flagHTML } from './data.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const tierOf = o => (o >= 86 ? 'star' : o >= 80 ? 'gold' : o >= 70 ? 'silver' : 'bronze');

// sitio de cada puesto en el dibujo del campo (ataca hacia arriba): x -50..-8 → abajo..arriba, z -26..26 → izq..der
// (las líneas se reparten a tramos para que delanteros y medios no se pisen: el portero va más pegado a la defensa)
const LX = [[-8, 0], [-15, 0.25], [-22, 0.46], [-30, 0.63], [-37, 0.79], [-50, 1]];
export function slotXY(slot) {
  const [, x, z] = slot; let f = 1;
  for (let i = 1; i < LX.length; i++) if (x >= LX[i][0]) { const [x0, f0] = LX[i - 1], [x1, f1] = LX[i]; f = f0 + (x - x0) / (x1 - x0) * (f1 - f0); break; }
  return { top: 11 + Math.max(0, f) * 78, left: 50 + z / 28 * 40 };
}
// carta pequeña. o = { slot, label (puesto en la formación), chem (0-3), lv (mejoras), sel, warn }
export function miniCard(p, o = {}) {
  const lv = o.lv ? `<sup>+${o.lv}</sup>` : '';
  const chem = o.chem != null ? `<i class="mchem c${Math.round(o.chem)}" title="Química ${o.chem}/3">${'●'.repeat(Math.floor(o.chem))}${'○'.repeat(3 - Math.floor(o.chem))}</i>` : '';
  const pos = o.label && o.label !== p.pos ? `<em class="${o.fit === 0 ? 'off' : 'near'}">${p.pos}</em>` : '';
  return `<div class="mc ${tierOf(p.ovr)}${p.super ? ' super' : ''}${o.sel ? ' sel' : ''}${o.warn ? ' warn' : ''}" data-id="${p.id}"${o.slot != null ? ` data-slot="${o.slot}"` : ''}>
    <b class="mo">${p.ovr}${lv}</b><img class="mcrest" src="${crestURL(cardClub(p), 24)}" alt="">${flagHTML(p).replace('class="flag"', 'class="flag mflag"')}
    <span class="mfw"><img class="mface" data-face="${faceKey(p)}" alt=""></span>
    <span class="mn">${esc(p.name.split(' ').slice(-1)[0])}</span>
    <span class="mp"><small>${o.label || p.pos}</small>${pos}${chem}</span>${o.sta != null ? `<i class="msta"><i style="width:${Math.round(o.sta * 100)}%;background:${o.sta > 0.6 ? '#3ddc84' : o.sta > 0.35 ? '#ffd23c' : '#ff4b4b'}"></i></i>` : ''}</div>`;
}
// campo con el once. list = 11 jugadores en el orden de los puestos; opts.per(i) da { chem, lv, sel, warn, fit }
// filas del dibujo: puestos con x parecida (±3 m) van a la misma línea; las líneas se reparten por igual de arriba
// (ataque) a abajo (portero), así las cartas no se pisan aunque la formación tenga 5 líneas
function lineTops(F) {
  const xs = [...new Set(F.slots.map(s => s[1]))].sort((a, b) => b - a), lines = [];
  for (const x of xs) { const L = lines[lines.length - 1]; if (L && L[0] - x <= 3) L.push(x); else lines.push([x]); }
  const n = lines.length, top = {};
  lines.forEach((L, i) => { const avg = L.reduce((a, b) => a + b, 0) / L.length; for (const x of L) top[x] = 14 + i / (n - 1) * 74 + (x - avg) * -0.6; });
  return top;
}
export function pitchHTML(list, formName, opts = {}) {
  const F = FORMS[formName] || FORMS['4-4-2'], tops = lineTops(F);
  return `<div class="pitch${opts.small ? ' small' : ''}"><div class="pl pl-mid"></div><div class="pl pl-circle"></div><div class="pl pl-box top"></div><div class="pl pl-box bot"></div>
    ${list.slice(0, 11).map((p, i) => { if (!p) return ''; const { left } = slotXY(F.slots[i]), top = tops[F.slots[i][1]]; const ex = opts.per ? opts.per(i, p) : {};
      return `<div class="spot" style="top:${top.toFixed(1)}%;left:${left.toFixed(1)}%">${miniCard(p, { slot: i, label: F.pos[i], ...ex })}</div>`; }).join('')}</div>`;
}
