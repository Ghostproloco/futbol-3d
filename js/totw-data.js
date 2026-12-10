// Equipo de la Semana de la Copa de Europa (cartas EDLS). Datos puros, sin imports: special-cards.js y data.js los leen.
// Jornada 6 de la fase de liga 2026-27 (8 y 9 de diciembre de 2026). Selección del juego a partir de resultados publicados
// (AFP, CBS Sports, Al Jazeera, UEFA.com). No es la lista oficial de UEFA, que sale después de la jornada.
// Para una semana nueva: cambia TOTW_WEEK, sube TOTW_ROUND y sustituye TOTW_LIST con ids nuevos (los viejos se conservan en
// TOTW_OLD para que las cartas ya ganadas sigan siendo válidas en las partidas guardadas).
// base: jugador de una plantilla real (club por siglas + nombre exacto en real.js). Si no está (o la versión de tienda sin
// nombres reales), se usa la ficha propia (stats, aspecto y club histórico).
export const TOTW_ROUND = 6;
export const TOTW_WEEK = Object.freeze({ round: 6, label: 'Jornada 6', dates: '8-9 dic 2026', until: '2026-12-16' });
const porto = { name: 'FC Porto', short: 'POR', c1: '#1c4fa1', c2: '#ffffff', shorts: '#ffffff', socks: '#1c4fa1', pattern: 'stripes', gk: '#ffcc00', league: 5 };
const slavia = { name: 'Slavia Praga', short: 'SLA', c1: '#ffffff', c2: '#d71920', shorts: '#ffffff', socks: '#d71920', pattern: 'halves', gk: '#2ecc71', league: 5 };
// k = objetivo (partidos de liga de Mi Equipo), n = cantidad
export const TOTW_LIST = Object.freeze([
  { id: 991601, pos: 'POR', ovr: 87, base: ['ROM', 'Mile Svilar'], fact: 'Portería a cero ante el Sporting (0-0)', k: 'cleanwin', n: 2, txt: 'Gana 2 partidos sin encajar' },
  { id: 991602, pos: 'LI', ovr: 81, base: null, name: 'Jurásek', fact: 'Gol en el 3-5 histórico del Slavia en Múnich', k: 'g3', n: 1, txt: 'Marca 3 goles o más en un partido',
    own: { nat: 'cz', pac: 82, sho: 70, pas: 77, dri: 78, def: 79, sta: 84, gk: 10, skin: 0, hair: 4, hairCol: 1, beard: 1, height: .99, build: 1, historicalClub: slavia } },
  { id: 991603, pos: 'DFC', ovr: 88, base: ['PSG', 'Willian Pacho'], fact: 'Gol del empate en Villa Park (1-1)', k: 'headers', n: 1, txt: 'Marca 1 gol de cabeza' },
  { id: 991604, pos: 'LD', ovr: 81, base: null, name: 'Alberto Costa', fact: 'Asistencia del 1-2 de Borja Sainz en Anfield', k: 'passes', n: 40, txt: 'Completa 40 pases',
    own: { nat: 'pt', pac: 84, sho: 64, pas: 78, dri: 79, def: 78, sta: 84, gk: 10, skin: 1, hair: 3, hairCol: 0, beard: 1, height: .97, build: .96, historicalClub: porto } },
  { id: 991605, pos: 'MI', ovr: 86, base: ['FCB', 'Fermín López'], fact: 'Gol en el 2-1 al Manchester City', k: 'shots', n: 15, txt: 'Haz 15 tiros' },
  { id: 991606, pos: 'MC', ovr: 92, base: ['RMA', 'Bellingham'], fact: 'Gol en el 2-4 del Emirates', k: 'goals', n: 6, txt: 'Marca 6 goles' },
  { id: 991607, pos: 'MC', ovr: 88, base: ['NAP', 'Kevin De Bruyne'], fact: 'Penalti de la victoria ante el Brujas (2-1)', k: 'win', n: 3, txt: 'Gana 3 partidos' },
  { id: 991608, pos: 'MC', ovr: 85, base: ['BVB', 'Felix Nmecha'], fact: 'Mejor jugador en el 2-1 del Dortmund al Inter', k: 'tackles', n: 20, txt: 'Haz 20 entradas buenas' },
  { id: 991609, pos: 'MD', ovr: 86, base: null, name: 'Pepê', fact: 'Gol y mejor jugador en la remontada en Anfield (1-2)', k: 'comeback', n: 1, txt: 'Gana un partido en el que ibas perdiendo',
    own: { nat: 'br', pac: 89, sho: 82, pas: 82, dri: 88, def: 62, sta: 86, gk: 10, skin: 3, hair: 1, hairCol: 0, beard: 0, height: .95, build: .94, historicalClub: porto } },
  { id: 991610, pos: 'DC', ovr: 96, base: ['RMA', 'Mbappé'], fact: 'Doblete en el Arsenal 2-4 Real Madrid', k: 'brace', n: 2, txt: 'Que un jugador tuyo marque 2 goles en un partido (2 veces)' },
  { id: 991611, pos: 'DC', ovr: 84, base: ['RCL', 'Florian Thauvin'], fact: 'Doblete en el 4-0 del Lens al Bodø/Glimt', k: 'big', n: 1, txt: 'Gana por 3 goles o más' },
]);
export const TOTW_OLD = Object.freeze([]);
export const TOTW_IDS = Object.freeze([...TOTW_LIST.map(e => e.id), ...TOTW_OLD]);
export const TOTW_BY_ID = Object.freeze(Object.fromEntries(TOTW_LIST.map(e => [e.id, e])));
// Sobre EDLS (gemas): un jugador del equipo de la semana que aún no tengas
export const TOTW_PACK = Object.freeze({ gems: 90, dupCoins: 2500 });
// Premio por completar el once entero
export const TOTW_ALL = Object.freeze({ coins: 6000, gems: 40 });
