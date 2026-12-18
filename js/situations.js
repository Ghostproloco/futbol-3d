// Situaciones de ataque reproducibles. Las usan las pruebas (tests/attack.cjs) y el modo Entrenamiento con el MISMO
// motor del partido: sólo colocan jugadores y balón. Coordenadas "de ataque": ax hacia la portería rival (52.5),
// z a lo ancho (negativo = banda lejana en pantalla). El equipo 0 ataca.
// a: atacantes [rol, ax, z] (el primero lleva el balón), d: defensores [rol, ax, z], gk: con portero rival.
// opt: la opción razonable que debe existir (para las pruebas): { kind: 'raso'|'alto'|'hueco'|'tiro'|'centro', to }.
export const SITUATIONS = [
  { id: 'salida_portero', name: 'Salida desde el portero', hint: 'Pasa raso a un central abierto o al mediocentro.',
    a: [['GK', -48, 0], ['DF', -40, -16], ['DF', -40, 16], ['MF', -28, 0], ['MF', -22, -20], ['MF', -22, 20], ['FW', -6, 0]],
    d: [['FW', -30, -6], ['FW', -30, 7], ['MF', -18, 0], ['MF', -14, -15], ['MF', -14, 15]], opt: { kind: 'raso' } },
  { id: 'centro', name: 'Progresión por el centro', hint: 'Busca al pivote entre líneas o al delantero.',
    a: [['MF', -12, 0], ['MF', -6, -14], ['MF', -6, 14], ['MF', 4, 0], ['FW', 16, -4], ['FW', 16, 6]],
    d: [['MF', 0, -8], ['MF', 0, 8], ['MF', 4, -20], ['DF', 20, -10], ['DF', 20, 0], ['DF', 20, 10]], opt: { kind: 'raso' } },
  { id: 'banda_izq', name: 'Progresión por la banda (arriba)', hint: 'Combina con el lateral que sube o con el interior.',
    a: [['MF', 0, -26], ['DF', -10, -22], ['MF', 6, -12], ['FW', 18, -18], ['FW', 20, 2]],
    d: [['MF', 6, -24], ['DF', 20, -24], ['DF', 22, -10], ['MF', 10, -8], ['DF', 22, 4]], opt: { kind: 'raso' } },
  { id: 'banda_der', name: 'Progresión por la banda (abajo)', hint: 'Combina con el lateral que sube o con el interior.',
    a: [['MF', 0, 26], ['DF', -10, 22], ['MF', 6, 12], ['FW', 18, 18], ['FW', 20, -2]],
    d: [['MF', 6, 24], ['DF', 20, 24], ['DF', 22, 10], ['MF', 10, 8], ['DF', 22, -4]], opt: { kind: 'raso' } },
  { id: 'pared', name: 'Pared', hint: 'Conduce hacia el defensor, pasa al compañero y pulsa AL HUECO mientras le llega: te la devuelve de primeras a la espalda.',
    a: [['MF', 9, -4], ['FW', 20.5, 2.5]], d: [['DF', 18, -4], ['DF', 28, 8.5], ['DF', 30, -7]], gk: true, opt: { kind: 'raso', to: 1 } },
  { id: 'hueco', name: 'Pase al hueco', hint: 'L / AL HUECO cuando el delantero arranca.',
    a: [['MF', 10, -7], ['FW', 22, -3], ['FW', 22, 11]], d: [['DF', 25, -15], ['DF', 25, 2], ['DF', 25, 11], ['MF', 14, 6]], gk: true, opt: { kind: 'hueco' } },
  { id: 'cambio', name: 'Cambio de orientación', hint: 'Mantén PASE hacia la banda contraria: balón largo al extremo libre.',
    a: [['MF', 4, -22], ['MF', 0, -8], ['MF', 18, 26], ['FW', 20, 0]],
    d: [['MF', 6, -18], ['MF', 4, -10], ['DF', 20, -14], ['DF', 22, -4], ['DF', 22, 6]], opt: { kind: 'alto', to: 2 } },
  { id: 'dos_contra_uno', name: 'Dos contra uno', hint: 'Fija al defensor conduciendo y pasa cuando salga a por ti.',
    a: [['MF', 22, -5], ['FW', 22, 7]], d: [['DF', 32, 1]], gk: true, opt: { kind: 'raso', to: 1 } },
  { id: 'contra_tres_dos', name: 'Contraataque 3 contra 2', hint: 'Conduce, atrae y suelta al que queda libre.',
    a: [['MF', 2, 0], ['FW', 4, -16], ['FW', 4, 15]], d: [['DF', 20, -6], ['DF', 20, 6]], gk: true, opt: { kind: 'raso' } },
  { id: 'centro_remate', name: 'Centro y remate', hint: 'I / CENTRO desde la banda; remata con TIRO.',
    a: [['MF', 38, -27], ['FW', 40, -2], ['FW', 36, 6], ['MF', 30, 0]], d: [['DF', 44, -4], ['DF', 44, 4], ['MF', 34, -18]], gk: true, opt: { kind: 'centro' } },
  { id: 'pase_atras', name: 'Pase atrás desde la línea de fondo', hint: 'Desde el fondo, pase raso hacia atrás al que llega.',
    a: [['FW', 48, -13], ['MF', 38, -3], ['FW', 44, 4]], d: [['DF', 48, -6], ['DF', 47, 2], ['MF', 40, -12]], gk: true, opt: { kind: 'raso', to: 1 } },
  { id: 'bloque', name: 'Ataque contra bloque bajo', hint: 'Mueve el balón de lado a lado hasta abrir un hueco.',
    a: [['MF', 18, 0], ['MF', 20, -16], ['MF', 20, 16], ['FW', 30, -6], ['FW', 30, 6], ['DF', 8, -10], ['DF', 8, 10]],
    d: [['DF', 36, -15], ['DF', 37, -5], ['DF', 37, 5], ['DF', 36, 15], ['MF', 28, -12], ['MF', 27, -3], ['MF', 27, 4], ['MF', 28, 12]], gk: true, opt: { kind: 'raso' } },
  { id: 'transicion', name: 'Recuperación y transición', hint: 'Roba y sal rápido antes de que se ordenen.',
    a: [['MF', -2, 4], ['FW', 10, -12], ['FW', 12, 12], ['MF', -10, -6]],
    d: [['MF', -1, 5], ['DF', 14, -3], ['DF', 15, 6], ['MF', 4, -10]], gk: true, opt: { kind: 'raso' }, defOwns: true },
];
// Ejercicios del entrenamiento: situaciones simples para una sola habilidad (mismo formato)
export const DRILLS = [
  { id: 'conduccion', name: 'Conducción', hint: 'Conduce hasta el área rival sin que te roben: amaga y cambia de ritmo ante cada defensa.',
    a: [['MF', -20, 0]], d: [['DF', 0, -4], ['DF', 12, 5]], goal: 'llegar', target: 30 },
  { id: 'pase', name: 'Pase y recepción', hint: 'J / PASE apuntando al compañero; recibe y vuelve a pasar.',
    a: [['MF', -22, 0], ['MF', -8, -10], ['MF', -8, 10]], d: [['MF', -14, 0]], goal: 'pases', target: 4 },   // en campo propio: sin fuera de juego
  { id: 'hueco', name: 'Pase al hueco', hint: 'L / AL HUECO cuando el delantero arranca hacia la portería.',
    a: [['MF', 10, -7], ['FW', 22, -3]], d: [['DF', 25, -12], ['DF', 25, 4]], gk: true, goal: 'recibe_delante' },
  { id: 'centro', name: 'Centro y remate', hint: 'I / CENTRO desde la banda y remata con TIRO.',
    a: [['MF', 38, -27], ['FW', 40, -2]], d: [['DF', 44, 5], ['DF', 47, 9]], gk: true, goal: 'gol' },
  { id: 'tiro', name: 'Tiro', hint: 'K / TIRO: mantén para más potencia; apunta con el stick.',
    a: [['FW', 30, 0]], d: [], gk: true, goal: 'gol' },
  { id: 'defensa', name: 'Defensa y entradas', hint: 'Mantén I / CONTENER para ponerte delante del rival; K / ENTRADA cuando se aleje el balón.',
    a: [['DF', -20, 0]], d: [['FW', -6, 0]], gk: false, goal: 'robo', defOwns: true },
  // v115: practicar el regate: un defensa delante; hay que dejarlo atrás con el balón
  { id: 'regate', name: 'Regate 1 contra 1', hint: 'Llega hasta el defensa y, a unos 2 m, toca SPRINT con el stick hacia el lado libre; luego acelera.',
    a: [['FW', 14, 0]], d: [['MF', 24, 0]], gk: true, goal: 'regate' },
];
