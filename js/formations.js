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
};
export const FORM_NAMES = Object.keys(FORMS);
// ¿encaja un jugador de posición `pos` en un puesto `slot`? 2 = su puesto, 1 = parecido, 0 = fuera de sitio
const NEAR = {
  POR: [], DFC: ['MCD', 'LI', 'LD'], LI: ['CAI', 'MI', 'DFC'], LD: ['CAD', 'MD', 'DFC'], CAI: ['LI', 'MI'], CAD: ['LD', 'MD'],
  MCD: ['MC', 'DFC'], MC: ['MCD', 'MCO', 'MI', 'MD'], MCO: ['MC', 'DC', 'MI', 'MD'], MI: ['EI', 'MC', 'CAI', 'LI'], MD: ['ED', 'MC', 'CAD', 'LD'],
  EI: ['MI', 'DC'], ED: ['MD', 'DC'], DC: ['EI', 'ED', 'MCO'],
};
export function fit(pos, slot) { if (pos === slot) return 2; return (NEAR[slot] || []).includes(pos) ? 1 : 0; }
