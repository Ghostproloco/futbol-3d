// Formaciones: 11 puestos [papel para la IA, x, z] en coordenadas de ataque hacia +x (x<0 = campo propio) y la
// etiqueta del puesto. El orden de los puestos es el mismo en todas (0 portero, luego defensa, medio y ataque de
// izquierda a derecha), así que el once de Mi Equipo se conserva al cambiar de formación.
export const FORMS = {
  '4-4-2': { pos: ['POR', 'LI', 'DFC', 'DFC', 'LD', 'MI', 'MC', 'MC', 'MD', 'DC', 'DC'], slots: [
    ['GK', -50, 0], ['DF', -33, -22], ['DF', -35, -7], ['DF', -35, 7], ['DF', -33, 22],
    ['MF', -18, -22], ['MF', -20, -7], ['MF', -20, 7], ['MF', -18, 22], ['FW', -9, -6], ['FW', -11, 6]] },
  '4-3-3': { pos: ['POR', 'LI', 'DFC', 'DFC', 'LD', 'MC', 'MCD', 'MC', 'EI', 'DC', 'ED'], slots: [
    ['GK', -50, 0], ['DF', -33, -22], ['DF', -35, -7], ['DF', -35, 7], ['DF', -33, 22],
    ['MF', -20, -11], ['MF', -24, 0], ['MF', -20, 11], ['FW', -11, -21], ['FW', -8, 0], ['FW', -11, 21]] },
  '4-2-3-1': { pos: ['POR', 'LI', 'DFC', 'DFC', 'LD', 'MCD', 'MCD', 'MI', 'MCO', 'MD', 'DC'], slots: [
    ['GK', -50, 0], ['DF', -33, -22], ['DF', -35, -7], ['DF', -35, 7], ['DF', -33, 22],
    ['MF', -25, -7], ['MF', -25, 7], ['MF', -15, -21], ['MF', -13, 0], ['MF', -15, 21], ['FW', -8, 0]] },
  '3-5-2': { pos: ['POR', 'DFC', 'DFC', 'DFC', 'CAI', 'MC', 'MCD', 'MC', 'CAD', 'DC', 'DC'], slots: [
    ['GK', -50, 0], ['DF', -35, -14], ['DF', -37, 0], ['DF', -35, 14], ['MF', -20, -26],
    ['MF', -21, -9], ['MF', -25, 0], ['MF', -21, 9], ['MF', -20, 26], ['FW', -9, -6], ['FW', -11, 6]] },
  '5-3-2': { pos: ['POR', 'CAI', 'DFC', 'DFC', 'DFC', 'CAD', 'MC', 'MC', 'MC', 'DC', 'DC'], slots: [
    ['GK', -50, 0], ['DF', -30, -26], ['DF', -36, -11], ['DF', -37, 0], ['DF', -36, 11],
    ['DF', -30, 26], ['MF', -21, -12], ['MF', -23, 0], ['MF', -21, 12], ['FW', -9, -6], ['FW', -11, 6]] },
  // v56: más sistemas para que cada club juegue como su entrenador
  '3-4-3': { pos: ['POR', 'DFC', 'DFC', 'DFC', 'CAI', 'MC', 'MC', 'CAD', 'EI', 'DC', 'ED'], slots: [
    ['GK', -50, 0], ['DF', -35, -14], ['DF', -37, 0], ['DF', -35, 14], ['MF', -20, -26],
    ['MF', -22, -8], ['MF', -22, 8], ['MF', -20, 26], ['FW', -11, -20], ['FW', -8, 0], ['FW', -11, 20]] },
  '4-1-4-1': { pos: ['POR', 'LI', 'DFC', 'DFC', 'LD', 'MCD', 'MI', 'MC', 'MC', 'MD', 'DC'], slots: [
    ['GK', -50, 0], ['DF', -33, -22], ['DF', -35, -7], ['DF', -35, 7], ['DF', -33, 22],
    ['MF', -27, 0], ['MF', -17, -22], ['MF', -18, -8], ['MF', -18, 8], ['MF', -17, 22], ['FW', -8, 0]] },
  '4-3-1-2': { pos: ['POR', 'LI', 'DFC', 'DFC', 'LD', 'MC', 'MCD', 'MC', 'MCO', 'DC', 'DC'], slots: [
    ['GK', -50, 0], ['DF', -33, -22], ['DF', -35, -7], ['DF', -35, 7], ['DF', -33, 22],
    ['MF', -21, -12], ['MF', -25, 0], ['MF', -21, 12], ['MF', -13, 0], ['FW', -8, -6], ['FW', -9, 6]] },
};
export const FORM_NAMES = Object.keys(FORMS);
// ¿encaja un jugador de posición `pos` en un puesto `slot`? 2 = su puesto, 1 = parecido, 0 = fuera de sitio
const NEAR = {
  POR: [], DFC: ['MCD', 'LI', 'LD'], LI: ['CAI', 'MI', 'DFC'], LD: ['CAD', 'MD', 'DFC'], CAI: ['LI', 'MI'], CAD: ['LD', 'MD'],
  MCD: ['MC', 'DFC'], MC: ['MCD', 'MCO', 'MI', 'MD'], MCO: ['MC', 'DC', 'MI', 'MD'], MI: ['EI', 'MC', 'CAI', 'LI'], MD: ['ED', 'MC', 'CAD', 'LD'],
  EI: ['MI', 'DC'], ED: ['MD', 'DC'], DC: ['EI', 'ED', 'MCO'],
};
export function fit(pos, slot) { if (pos === slot) return 2; return (NEAR[slot] || []).includes(pos) ? 1 : 0; }

// v56: ordena un once (en el orden del 4-4-2 de las plantillas) para otra formación. Reparto óptimo (método
// húngaro, 11×11): pesa que cada uno juegue en su puesto o uno parecido y que no cambie de banda ni de altura.
// Devuelve una lista nueva con los suplentes detrás, sin tocar los objetos de los jugadores.
function hungarian(C) {
  const n = C.length, u = new Array(n + 1).fill(0), v = new Array(n + 1).fill(0), p = new Array(n + 1).fill(0), way = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    p[0] = i; let j0 = 0; const minv = new Array(n + 1).fill(Infinity), used = new Array(n + 1).fill(false);
    do {
      used[j0] = true; const i0 = p[j0]; let d = Infinity, j1 = 0;
      for (let j = 1; j <= n; j++) if (!used[j]) { const c = C[i0 - 1][j - 1] - u[i0] - v[j]; if (c < minv[j]) { minv[j] = c; way[j] = j0; } if (minv[j] < d) { d = minv[j]; j1 = j; } }
      for (let j = 0; j <= n; j++) if (used[j]) { u[p[j]] += d; v[j] -= d; } else minv[j] -= d;
      j0 = j1;
    } while (p[j0] !== 0);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const res = new Array(n); for (let j = 1; j <= n; j++) res[p[j] - 1] = j - 1; return res;   // res[jugador] = puesto
}
export function arrangeXI(list, form) {
  const F = FORMS[form]; if (!F || form === '4-4-2' || list.length < 11) return list;
  // candidatos: el once y el banquillo (un suplente de su puesto entra antes que un titular fuera de sitio)
  const n = list.length, B = FORMS['4-4-2'].slots;
  const C = list.map((p, k) => { const row = F.pos.map((lab, i) => {
    if ((lab === 'POR') !== (p.pos === 'POR')) return 1e6;
    const a = B[Math.min(k, 10)], b = F.slots[i], d = k < 11 ? Math.hypot(a[1] - b[1], a[2] - b[2]) * 1.5 : 12;
    return -(fit(p.pos, lab) * 100 - d + (p.ovr || 0) * 0.6 + (k < 11 ? 6 : 0));
  }); for (let j = 11; j < n; j++) row.push(0); return row; });
  const at = hungarian(C), xi = new Array(11), bench = [];
  at.forEach((slot, k) => { if (slot < 11) xi[slot] = list[k]; else bench.push([k, list[k]]); });
  bench.sort((a, b) => a[0] - b[0]);
  return xi.concat(bench.map(b => b[1]));
}
