import {SPECIAL_CARDS} from './special-cards.js';
import { LANG } from './i18n.js';
import {TOTW_BY_ID,TOTW_WEEK} from './totw-data.js';
// Club and squad data. REAL_ON selects the named squads in real.js; appearance.js supplies stable visual IDs.

// [nombre, corto, media, color1, color2, pantalón, medias, dibujo, [2ª: color1, color2, pantalón, medias, dibujo], portero, nacionalidad base]
const ES = [
  ['Madrid Monarcas', 'MMO', 88, '#f6f6f6', '#c9a227', '#f6f6f6', '#f6f6f6', 'solid', ['#14213d', '#c9a227', '#14213d', '#14213d', 'solid'], '#2ecc71'],
  ['Barcelona Mediterráneo', 'BME', 87, '#a50044', '#004d98', '#004d98', '#a50044', 'stripes', ['#f2c94c', '#a50044', '#f2c94c', '#f2c94c', 'solid'], '#ff8c1a'],
  ['Madrid Tritones', 'MTR', 84, '#cb3524', '#ffffff', '#262e61', '#cb3524', 'stripes', ['#111111', '#cb3524', '#111111', '#111111', 'solid'], '#7d3cff'],
  ['Bilbao Ría', 'BRI', 80, '#e30613', '#ffffff', '#111111', '#111111', 'stripes', ['#1b5e20', '#ffffff', '#1b5e20', '#1b5e20', 'solid'], '#f2c94c'],
  ['Villarreal Naranjos', 'VNR', 81, '#ffe100', '#005187', '#005187', '#ffe100', 'solid', ['#0a2a5e', '#ffe100', '#0a2a5e', '#0a2a5e', 'solid'], '#e5484d'],
  ['Sevilla Triana', 'STR', 80, '#00954c', '#ffffff', '#ffffff', '#00954c', 'stripes', ['#f6f6f6', '#00954c', '#f6f6f6', '#f6f6f6', 'solid'], '#ff5aa5'],
  ['Donostia Bahía', 'DBH', 79, '#0067b1', '#ffffff', '#ffffff', '#0067b1', 'stripes', ['#ff7a1a', '#111111', '#ff7a1a', '#ff7a1a', 'solid'], '#2ecc71'],
  ['Valencia Turia', 'VTU', 77, '#f6f6f6', '#111111', '#111111', '#f6f6f6', 'solid', ['#ff7a1a', '#111111', '#ff7a1a', '#ff7a1a', 'solid'], '#1aa3a3'],
  ['Sevilla Giralda', 'SGI', 77, '#f6f6f6', '#d71920', '#f6f6f6', '#f6f6f6', 'solid', ['#d71920', '#111111', '#d71920', '#d71920', 'solid'], '#2d6bff'],
  ['Girona Onyar', 'GON', 77, '#e4002b', '#ffffff', '#ffffff', '#e4002b', 'stripes', ['#111111', '#e4002b', '#111111', '#111111', 'solid'], '#2ecc71'],
  ['Vigo Atlántico', 'VAT', 76, '#8ac3ee', '#ffffff', '#ffffff', '#8ac3ee', 'solid', ['#c8102e', '#ffffff', '#c8102e', '#c8102e', 'solid'], '#f2c94c'],
  ['Vallecas Barrio', 'VBA', 75, '#f6f6f6', '#e30613', '#f6f6f6', '#f6f6f6', 'sash', ['#111111', '#e30613', '#111111', '#111111', 'sash'], '#2ecc71'],
  ['Pamplona Murallas', 'PMU', 75, '#d91a21', '#0a2240', '#0a2240', '#0a2240', 'solid', ['#f6f6f6', '#d91a21', '#f6f6f6', '#f6f6f6', 'solid'], '#f2c94c'],
  ['Getafe Cerro', 'GCE', 75, '#005999', '#ffffff', '#005999', '#005999', 'solid', ['#e30613', '#ffffff', '#e30613', '#e30613', 'solid'], '#f2c94c'],
  ['Barcelona Tibidabo', 'BTI', 75, '#007fc8', '#ffffff', '#ffffff', '#007fc8', 'stripes', ['#111111', '#00c389', '#111111', '#111111', 'solid'], '#ff8c1a'],
  ['Palma Tramuntana', 'PTR', 74, '#e20613', '#111111', '#111111', '#111111', 'solid', ['#f6f6f6', '#e20613', '#f6f6f6', '#f6f6f6', 'solid'], '#2ecc71'],
  ['Vitoria Llanada', 'VLL', 74, '#0761af', '#ffffff', '#0761af', '#0761af', 'stripes', ['#f2c94c', '#0761af', '#f2c94c', '#f2c94c', 'solid'], '#ff5aa5'],
  ['Elche Palmeral', 'EPA', 73, '#f6f6f6', '#05642c', '#f6f6f6', '#f6f6f6', 'band', ['#05642c', '#f6f6f6', '#05642c', '#05642c', 'solid'], '#f2c94c'],
  ['Valencia Albufera', 'VAB', 72, '#a50044', '#0b4ea2', '#0b4ea2', '#0b4ea2', 'stripes', ['#f6f6f6', '#a50044', '#f6f6f6', '#f6f6f6', 'solid'], '#f2c94c'],
  ['Oviedo Naranco', 'ONA', 72, '#0047ab', '#ffffff', '#ffffff', '#0047ab', 'solid', ['#f6f6f6', '#0047ab', '#f6f6f6', '#f6f6f6', 'solid'], '#e5484d'],
];
const EN = [
  ['Manchester Canal', 'MCN', 88, '#6cabdd', '#ffffff', '#ffffff', '#6cabdd', 'solid', ['#1c2c5b', '#6cabdd', '#1c2c5b', '#1c2c5b', 'solid'], '#f2c94c'],
  ['Londres Halcones', 'LHA', 87, '#ef0107', '#ffffff', '#ffffff', '#ef0107', 'sleeves', ['#f2c94c', '#023474', '#023474', '#f2c94c', 'solid'], '#2ecc71'],
  ['Liverpool Muelles', 'LMU', 87, '#c8102e', '#f6eb61', '#c8102e', '#c8102e', 'solid', ['#f6f6f6', '#c8102e', '#f6f6f6', '#f6f6f6', 'solid'], '#2ecc71'],
  ['Londres Puentes', 'LPU', 84, '#034694', '#ffffff', '#034694', '#ffffff', 'solid', ['#f2c94c', '#034694', '#f2c94c', '#f2c94c', 'solid'], '#ff8c1a'],
  ['Newcastle Acero', 'NAC', 83, '#111111', '#ffffff', '#111111', '#111111', 'stripes', ['#1aa3a3', '#ffffff', '#1aa3a3', '#1aa3a3', 'solid'], '#2ecc71'],
  ['Manchester Fábrica', 'MFA', 82, '#da291c', '#111111', '#ffffff', '#111111', 'solid', ['#f6f6f6', '#da291c', '#f6f6f6', '#f6f6f6', 'solid'], '#2ecc71'],
  ['Birmingham Canales', 'BCN', 82, '#670e36', '#95bfe5', '#ffffff', '#95bfe5', 'sleeves', ['#f6f6f6', '#670e36', '#670e36', '#f6f6f6', 'solid'], '#f2c94c'],
  ['Londres Robles', 'LRO', 81, '#f6f6f6', '#132257', '#132257', '#f6f6f6', 'solid', ['#132257', '#f6f6f6', '#132257', '#132257', 'solid'], '#2ecc71'],
  ['Brighton Muelle', 'BMU', 79, '#0057b8', '#ffffff', '#0057b8', '#ffffff', 'stripes', ['#f2c94c', '#0057b8', '#f2c94c', '#f2c94c', 'solid'], '#111111'],
  ['Londres Torres', 'LTO', 78, '#7a263a', '#1bb1e7', '#ffffff', '#ffffff', 'sleeves', ['#1bb1e7', '#7a263a', '#1bb1e7', '#1bb1e7', 'solid'], '#2ecc71'],
  ['Londres Colinas', 'LCO', 78, '#1b458f', '#c4122e', '#1b458f', '#1b458f', 'stripes', ['#f6f6f6', '#c4122e', '#f6f6f6', '#f6f6f6', 'sash'], '#2ecc71'],
  ['Nottingham Arqueros', 'NAR', 78, '#dd0000', '#ffffff', '#ffffff', '#dd0000', 'solid', ['#f6f6f6', '#dd0000', '#111111', '#f6f6f6', 'solid'], '#2ecc71'],
  ['Liverpool Faro', 'LFA', 77, '#003399', '#ffffff', '#ffffff', '#ffffff', 'solid', ['#f6f6f6', '#003399', '#003399', '#f6f6f6', 'solid'], '#f2c94c'],
  ['Bournemouth Costa', 'BOU', 77, '#da291c', '#111111', '#111111', '#111111', 'stripes', ['#f6f6f6', '#da291c', '#f6f6f6', '#f6f6f6', 'solid'], '#2ecc71'],
  ['Londres Jardines', 'LJA', 76, '#e30613', '#ffffff', '#111111', '#e30613', 'stripes', ['#111111', '#f2c94c', '#111111', '#111111', 'solid'], '#2ecc71'],
  ['Londres Ribera', 'LRB', 76, '#f6f6f6', '#111111', '#111111', '#f6f6f6', 'solid', ['#111111', '#e30613', '#111111', '#111111', 'solid'], '#f2c94c'],
  ['Wolverhampton Fragua', 'WFR', 75, '#fdb913', '#231f20', '#231f20', '#fdb913', 'solid', ['#231f20', '#fdb913', '#231f20', '#231f20', 'solid'], '#2ecc71'],
  ['Leeds Telares', 'LTE', 74, '#f6f6f6', '#1d428a', '#f6f6f6', '#f6f6f6', 'solid', ['#1d428a', '#ffcd00', '#1d428a', '#1d428a', 'solid'], '#2ecc71'],
  ['Lancashire Páramo', 'LPA', 73, '#6c1d45', '#99d6ea', '#f6f6f6', '#6c1d45', 'sleeves', ['#99d6ea', '#6c1d45', '#99d6ea', '#99d6ea', 'solid'], '#f2c94c'],
  ['Sunderland Astillero', 'SAS', 73, '#eb172b', '#ffffff', '#111111', '#111111', 'stripes', ['#111111', '#eb172b', '#111111', '#111111', 'solid'], '#2ecc71'],
];
import { appearanceFor } from './appearance.js';
import { REAL, REAL_ON, realSquad } from './real.js';
import { REAL_NAT } from './real-nat.js';
import { STORE_SQ } from './store-names.js';
const IT = [
  ["Milano Navigli", "MNA", 84, "#0068a8", "#111111", "#111111", "#111111", "stripes", ["#f6f6f6", "#0068a8", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Napoli Vesubio", "NVE", 83, "#12a0d7", "#ffffff", "#ffffff", "#12a0d7", "solid", ["#f6f6f6", "#12a0d7", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Milano Duomo", "MDU", 82, "#d0021b", "#111111", "#ffffff", "#111111", "stripes", ["#f6f6f6", "#d0021b", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Torino Mole", "TMO", 82, "#ffffff", "#111111", "#ffffff", "#ffffff", "stripes", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Bergamo Alta", "BAL", 80, "#1e71b8", "#111111", "#111111", "#111111", "stripes", ["#f6f6f6", "#1e71b8", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Roma Coliseo", "RCO", 80, "#8e1f2f", "#f0bc42", "#8e1f2f", "#8e1f2f", "solid", ["#f6f6f6", "#8e1f2f", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Como Lago", "CLG", 79, "#1a3c8c", "#ffffff", "#ffffff", "#1a3c8c", "solid", ["#f6f6f6", "#1a3c8c", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Roma Tíber", "RTI", 78, "#87d8f7", "#ffffff", "#ffffff", "#87d8f7", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Bologna Torri", "BTO", 77, "#a21c26", "#1a2f48", "#ffffff", "#1a2f48", "stripes", ["#f6f6f6", "#a21c26", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Firenze Arno", "FAR", 77, "#592c82", "#ffffff", "#ffffff", "#592c82", "solid", ["#f6f6f6", "#592c82", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Torino Alpi", "TAL", 75, "#8a1e03", "#ffffff", "#ffffff", "#8a1e03", "solid", ["#f6f6f6", "#8a1e03", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Udine Friuli", "UFR", 74, "#ffffff", "#111111", "#111111", "#ffffff", "stripes", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Genova Puerto", "GPU", 74, "#a7192d", "#002c5f", "#002c5f", "#002c5f", "halves", ["#f6f6f6", "#a7192d", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Parma Ducal", "PDU", 73, "#ffffff", "#ffd200", "#ffffff", "#ffffff", "band", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Cagliari Isola", "CIS", 73, "#a01b20", "#12284c", "#12284c", "#12284c", "halves", ["#f6f6f6", "#a01b20", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Sassuolo Cerámica", "SCE", 73, "#00a651", "#111111", "#111111", "#00a651", "stripes", ["#f6f6f6", "#00a651", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Lecce Barroco", "LBA", 72, "#ffd200", "#d71920", "#111111", "#d71920", "stripes", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Monza Parco", "MPA", 72, "#e30613", "#ffffff", "#ffffff", "#e30613", "band", ["#f6f6f6", "#e30613", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Venezia Laguna", "VLA", 72, "#111111", "#f37021", "#111111", "#111111", "band", ["#f6f6f6", "#111111", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Frosinone Ciociaria", "FCI", 71, "#ffd200", "#004b93", "#004b93", "#ffd200", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
];
const DE = [
  ["Múnich Isar", "MIS", 87, "#dc052d", "#ffffff", "#dc052d", "#dc052d", "solid", ["#f6f6f6", "#dc052d", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Dortmund Ruhr", "DRU", 83, "#fde100", "#111111", "#111111", "#fde100", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Leverkusen Rin", "LRI", 82, "#111111", "#e32221", "#111111", "#e32221", "solid", ["#f6f6f6", "#111111", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Leipzig Sajonia", "LSA", 81, "#ffffff", "#dd0741", "#ffffff", "#ffffff", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Stuttgart Neckar", "SNE", 80, "#ffffff", "#e32219", "#ffffff", "#ffffff", "band", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Fráncfort Meno", "FME", 79, "#111111", "#e1000f", "#111111", "#111111", "solid", ["#f6f6f6", "#111111", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Friburgo Selva", "FSE", 77, "#e30613", "#111111", "#111111", "#e30613", "solid", ["#f6f6f6", "#e30613", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Hoffenheim Kraichgau", "HKR", 76, "#1961b5", "#ffffff", "#ffffff", "#1961b5", "solid", ["#f6f6f6", "#1961b5", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Gladbach Niers", "GNI", 76, "#ffffff", "#00a651", "#111111", "#ffffff", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Maguncia Catedral", "MCT", 75, "#c3141e", "#ffffff", "#ffffff", "#c3141e", "solid", ["#f6f6f6", "#c3141e", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Bremen Hanseático", "BHA", 75, "#1d9053", "#ffffff", "#ffffff", "#1d9053", "solid", ["#f6f6f6", "#1d9053", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Augsburgo Lech", "ALE", 74, "#ba3733", "#46714d", "#ffffff", "#ba3733", "stripes", ["#f6f6f6", "#ba3733", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Berlín Spree", "BSP", 74, "#eb1923", "#ffffff", "#ffffff", "#eb1923", "solid", ["#f6f6f6", "#eb1923", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Colonia Puentes", "CPU", 74, "#ffffff", "#ed1c24", "#ffffff", "#ffffff", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Hamburgo Puerto", "HPU", 74, "#ffffff", "#0a3f86", "#e30613", "#0a3f86", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Gelsenkirchen Emscher", "GEM", 73, "#004d9d", "#ffffff", "#ffffff", "#004d9d", "solid", ["#f6f6f6", "#004d9d", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Paderborn Fuentes", "PFU", 71, "#005ca9", "#111111", "#111111", "#005ca9", "stripes", ["#f6f6f6", "#005ca9", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Elversberg Sarre", "ESA", 70, "#111111", "#ffffff", "#111111", "#111111", "band", ["#f6f6f6", "#111111", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
];
const FR = [
  ["París Sena", "PSE", 86, "#004170", "#da291c", "#004170", "#004170", "solid", ["#f6f6f6", "#004170", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Marsella Calanques", "MCA", 80, "#ffffff", "#2faee0", "#ffffff", "#ffffff", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Mónaco Roca", "MRC", 79, "#e51b22", "#ffffff", "#e51b22", "#e51b22", "halves", ["#f6f6f6", "#e51b22", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Lille Flandes", "LFL", 79, "#e01e13", "#1a2d5a", "#1a2d5a", "#e01e13", "solid", ["#f6f6f6", "#e01e13", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Niza Riviera", "NRV", 76, "#d0021b", "#111111", "#111111", "#111111", "stripes", ["#f6f6f6", "#d0021b", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Lyon Ródano", "LRD", 77, "#ffffff", "#14387f", "#ffffff", "#ffffff", "band", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Lens Minas", "LMI", 77, "#fdd800", "#ed1c24", "#111111", "#fdd800", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Rennes Bretaña", "RBR", 76, "#e13327", "#111111", "#111111", "#111111", "solid", ["#f6f6f6", "#e13327", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Estrasburgo Alsacia", "EAL", 76, "#009fe3", "#ffffff", "#ffffff", "#009fe3", "solid", ["#f6f6f6", "#009fe3", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Brest Océano", "BOC", 74, "#ed1c24", "#ffffff", "#ffffff", "#ed1c24", "solid", ["#f6f6f6", "#ed1c24", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Toulouse Garona", "TGA", 74, "#5a2a82", "#ffffff", "#ffffff", "#5a2a82", "solid", ["#f6f6f6", "#5a2a82", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Lorient Puerto", "LPT", 72, "#f58113", "#111111", "#111111", "#f58113", "solid", ["#f6f6f6", "#f58113", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["París Montmartre", "PMO", 73, "#1a2a4f", "#a5d8f3", "#1a2a4f", "#1a2a4f", "solid", ["#f6f6f6", "#1a2a4f", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Angers Loira", "ALO", 71, "#111111", "#ffffff", "#111111", "#111111", "stripes", ["#f6f6f6", "#111111", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Auxerre Borgoña", "ABO", 72, "#ffffff", "#1a5aa6", "#ffffff", "#ffffff", "solid", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Le Havre Estuario", "LHE", 71, "#76b6e4", "#0d2240", "#0d2240", "#0d2240", "halves", ["#14213d", "#ffffff", "#14213d", "#14213d", "solid"], "#2ecc71"],
  ["Le Mans Circuito", "LMC", 70, "#e30613", "#ffd200", "#e30613", "#e30613", "solid", ["#f6f6f6", "#e30613", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
  ["Troyes Champaña", "TCH", 70, "#004f9f", "#ffffff", "#ffffff", "#004f9f", "solid", ["#f6f6f6", "#004f9f", "#f6f6f6", "#f6f6f6", "solid"], "#2ecc71"],
];
// v48: segundas divisiones y dos ligas nuevas (clubes inventados; se añaden al final para no cambiar los id de las cartas)
const C2 = (name, short, rating, c1, c2, shorts, socks, pattern = 'solid') => {
  const light = parseInt(c1.slice(1, 3), 16) + parseInt(c1.slice(3, 5), 16) + parseInt(c1.slice(5, 7), 16) > 560;
  return [name, short, rating, c1, c2, shorts, socks, pattern, light ? ['#14213d', '#ffffff', '#14213d', '#14213d', 'solid'] : ['#f6f6f6', c1, '#f6f6f6', '#f6f6f6', 'solid'], '#2ecc71'];
};
const ES2 = [
  C2('Gijón Cantábrico', 'GCN', 70, '#d71920', '#ffffff', '#1a2f6b', '#1a2f6b', 'stripes'), C2('Zaragoza León', 'ZLE', 70, '#ffffff', '#1a4b9c', '#1a4b9c', '#ffffff'),
  C2('Santander Sardinero', 'SSA', 69, '#ffffff', '#007a3d', '#111111', '#007a3d', 'band'), C2('Málaga Costa', 'MCO', 69, '#5aa9e6', '#ffffff', '#1a2f6b', '#5aa9e6', 'stripes'),
  C2('Almería Desierto', 'ADE', 70, '#e30613', '#ffffff', '#e30613', '#e30613', 'stripes'), C2('Granada Alhambra', 'GAH', 69, '#e30613', '#ffffff', '#1a2f6b', '#ffffff', 'halves'),
  C2('Valladolid Pisuerga', 'VPI', 68, '#5b2a86', '#ffffff', '#ffffff', '#5b2a86', 'stripes'), C2('Las Palmas Isla', 'LPI', 69, '#ffd200', '#005eb8', '#005eb8', '#005eb8'),
  C2('Huesca Pirineo', 'HPI', 66, '#a50044', '#004d98', '#004d98', '#004d98', 'stripes'), C2('Burgos Castillo', 'BCA', 66, '#ffffff', '#111111', '#111111', '#111111'),
  C2('Albacete Manchego', 'AMA', 66, '#ffffff', '#c8102e', '#ffffff', '#ffffff'), C2('Córdoba Mezquita', 'CME', 67, '#ffffff', '#00843d', '#00843d', '#ffffff', 'stripes'),
  C2('Cádiz Amarillo', 'CAM', 68, '#ffd200', '#003da5', '#003da5', '#ffd200'), C2('Castellón Plana', 'CPL', 66, '#111111', '#ffffff', '#111111', '#111111', 'stripes'),
  C2('Leganés Sur', 'LSU', 67, '#ffffff', '#1a4b9c', '#1a4b9c', '#1a4b9c', 'stripes'), C2('Eibar Valle', 'EVA', 67, '#a50044', '#004d98', '#004d98', '#004d98', 'stripes'),
  C2('Miranda Ebro', 'MEB', 65, '#d71920', '#111111', '#111111', '#d71920'), C2('Andorra Valira', 'AVA', 65, '#1a3c8c', '#ffd200', '#1a3c8c', '#d71920'),
  C2('Ceuta Caballa', 'CCB', 64, '#ffffff', '#111111', '#111111', '#ffffff'), C2('León Cultural', 'LCU', 64, '#ffffff', '#111111', '#ffffff', '#ffffff'),
];
const EN2 = [
  C2('Leeds Blanco', 'LBL', 72, '#ffffff', '#1d428a', '#ffffff', '#ffffff'), C2('Burnley Páramo', 'BPA', 71, '#6c1d45', '#99d6ea', '#ffffff', '#6c1d45'),
  C2('Sheffield Acero', 'SHA', 70, '#e30613', '#ffffff', '#111111', '#111111', 'stripes'), C2('Middlesbrough Rojo', 'MBR', 70, '#e30613', '#ffffff', '#ffffff', '#e30613', 'band'),
  C2('Norwich Catedral', 'NCT', 69, '#fff200', '#00a650', '#00a650', '#fff200'), C2('Coventry Agujas', 'CAG', 69, '#77b5e6', '#ffffff', '#ffffff', '#77b5e6'),
  C2('West Bromwich Forja', 'WBF', 69, '#122f67', '#ffffff', '#ffffff', '#ffffff', 'stripes'), C2('Watford Colne', 'WCO', 68, '#fbee23', '#ed2127', '#111111', '#fbee23'),
  C2('Bristol Puentes', 'BPU', 68, '#e30613', '#ffffff', '#ffffff', '#e30613'), C2('Hull Humber', 'HHU', 67, '#f5a12d', '#111111', '#111111', '#f5a12d', 'stripes'),
  C2('Stoke Trent', 'STN', 67, '#e03a3e', '#ffffff', '#ffffff', '#ffffff', 'stripes'), C2('Swansea Bahía', 'SBA', 67, '#ffffff', '#111111', '#ffffff', '#ffffff'),
  C2('Millwall Isla', 'MWI', 66, '#001d5e', '#ffffff', '#ffffff', '#001d5e'), C2('Preston Ribble', 'PRB', 66, '#ffffff', '#001d5e', '#001d5e', '#ffffff'),
  C2('Derby Peak', 'DPK', 66, '#ffffff', '#111111', '#111111', '#ffffff'), C2('Blackburn Colinas', 'BLC', 66, '#009ee0', '#ffffff', '#ffffff', '#ffffff', 'halves'),
  C2('Portsmouth Marino', 'PMA', 65, '#001489', '#ffffff', '#ffffff', '#e30613'), C2('Oxford Amarillo', 'OAM', 65, '#fff200', '#002147', '#002147', '#fff200'),
  C2('Londres Támesis', 'LTM', 65, '#1d5ba4', '#ffffff', '#ffffff', '#ffffff', 'hoops'), C2('Charlton Rojo', 'CRO', 64, '#d4001f', '#ffffff', '#ffffff', '#d4001f'),
];
const PT = [
  C2('Lisboa Tajo', 'LTJ', 79, '#e30613', '#ffffff', '#ffffff', '#e30613'), C2('Oporto Duero', 'ODU', 79, '#1c4fa1', '#ffffff', '#ffffff', '#1c4fa1', 'stripes'),
  C2('Lisboa Alfama', 'LAF', 80, '#008057', '#ffffff', '#111111', '#008057', 'hoops'), C2('Braga Guerrero', 'BGU', 75, '#e30613', '#ffffff', '#ffffff', '#e30613', 'sleeves'),
  C2('Guimarães Castillo', 'GCS', 72, '#ffffff', '#111111', '#111111', '#ffffff'), C2('Famalicão Azul', 'FAZ', 70, '#1a3c8c', '#ffffff', '#ffffff', '#1a3c8c'),
  C2('Estoril Costa', 'ECO', 69, '#ffd200', '#005eb8', '#005eb8', '#ffd200', 'stripes'), C2('Moreira Verde', 'MVE', 68, '#00843d', '#ffffff', '#ffffff', '#00843d'),
  C2('Vila do Conde Río', 'VCR', 68, '#00843d', '#ffffff', '#ffffff', '#00843d', 'stripes'), C2('Barcelos Gallo', 'BGA', 68, '#e30613', '#1a2f6b', '#1a2f6b', '#e30613'),
  C2('Arouca Amarillo', 'AAM', 67, '#ffd200', '#1a2f6b', '#1a2f6b', '#ffd200'), C2('Lisboa Gansos', 'LGA', 67, '#111111', '#ffffff', '#111111', '#111111'),
  C2('Santa Clara Azores', 'SCA', 67, '#e30613', '#ffffff', '#ffffff', '#e30613'), C2('Funchal Insular', 'FIN', 66, '#111111', '#ffffff', '#111111', '#ffffff', 'stripes'),
  C2('Alverca Ribatejo', 'ARI', 65, '#ffffff', '#e30613', '#ffffff', '#ffffff'), C2('Amadora Estrella', 'AES', 65, '#e30613', '#ffffff', '#00843d', '#e30613', 'halves'),
  C2('Tondela Auriverde', 'TAU', 64, '#ffd200', '#00843d', '#00843d', '#00843d', 'stripes'), C2('Aves Vizela', 'AVZ', 64, '#e30613', '#ffffff', '#ffffff', '#e30613', 'stripes'),
];
const NL = [
  C2('Ámsterdam Mareas', 'AMR', 78, '#ffffff', '#cf152d', '#ffffff', '#ffffff', 'centre'), C2('Eindhoven Luz', 'ELU', 79, '#e30613', '#ffffff', '#111111', '#e30613', 'stripes'),
  C2('Róterdam Puerto', 'RPU', 78, '#ffffff', '#e30613', '#111111', '#111111', 'halves'), C2('Alkmaar Queso', 'AQU', 74, '#e30613', '#ffffff', '#ffffff', '#e30613'),
  C2('Enschede Textil', 'ETX', 74, '#e30613', '#ffffff', '#ffffff', '#e30613'), C2('Utrecht Catedral', 'UCA', 72, '#e30613', '#ffffff', '#ffffff', '#e30613', 'centre'),
  C2('Nimega Sagrado', 'NSA', 70, '#e30613', '#00843d', '#111111', '#111111', 'halves'), C2('Heerenveen Frisia', 'HFR', 70, '#005eb8', '#ffffff', '#ffffff', '#005eb8', 'stripes'),
  C2('Groninga Verde', 'GVE', 69, '#ffffff', '#00843d', '#00843d', '#ffffff'), C2('Sittard Limburgo', 'SLI', 67, '#ffd200', '#00843d', '#00843d', '#ffd200'),
  C2('Zwolle Azul', 'ZAZ', 67, '#005eb8', '#ffffff', '#ffffff', '#005eb8'), C2('Breda Castillo', 'BRC', 66, '#e30613', '#ffffff', '#ffffff', '#e30613', 'halves'),
  C2('Róterdam Mosa', 'RMS', 67, '#e30613', '#ffffff', '#111111', '#111111', 'stripes'), C2('Arnhem Rin', 'ARN', 67, '#ffd200', '#111111', '#ffffff', '#111111'),
  C2('Volendam Naranja', 'VNA', 65, '#f58113', '#111111', '#111111', '#f58113'), C2('Almere Ciudad', 'ACI', 65, '#e30613', '#111111', '#111111', '#e30613'),
  C2('Almelo Hilos', 'AHI', 65, '#111111', '#ffffff', '#111111', '#111111', 'stripes'), C2('Róterdam Delfshaven', 'RDF', 64, '#111111', '#e30613', '#111111', '#111111', 'stripes'),
];
const mk = (a, lg) => ({ name: a[0], short: a[1], rating: a[2], c1: a[3], c2: a[4], shorts: a[5], socks: a[6], pattern: a[7],
  away: { c1: a[8][0], c2: a[8][1], shorts: a[8][2], socks: a[8][3], pattern: awayPat(a[0], a[8][4]) }, gk: a[9], league: lg });
// v91: las segundas equipaciones lisas toman un diseño propio de cada club (degradado, rayas finas, pico, paneles…)
function awayPat(name, p) { if (p !== 'solid') return p; let h = 7; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ['solid', 'fade', 'pinstripes', 'chevron', 'panels', 'diagonal', 'sash', 'thinhoops'][h % 8]; }
export const CLUBS = [...ES.map(a => mk(a, 0)), ...EN.map(a => mk(a, 1)), ...IT.map(a => mk(a, 2)), ...DE.map(a => mk(a, 3)), ...FR.map(a => mk(a, 4)),
  ...ES2.map(a => mk(a, 5)), ...EN2.map(a => mk(a, 6)), ...PT.map(a => mk(a, 7)), ...NL.map(a => mk(a, 8))];
// Modo prueba con nombres reales (js/real.js): se quita antes de publicar en tiendas
if (REAL_ON) CLUBS.forEach((c, i) => { const R = REAL[i], q = realSquad(i); if (!R) return; c.name = R[0]; c.short = R[1]; c.real = true;
  if (R[3]) [c.c1, c.c2, c.shorts, c.socks, c.pattern] = R[3];
  if (q) c.rating = Math.round(q.slice(0, 11).reduce((a, p) => a + p.ovr, 0) / 11); });
// Versión de tienda: plantillas con nombres inventados que recuerdan a los reales (js/store-names.js, tools/store-names.cjs)
const storeSquad = ci => !REAL_ON && STORE_SQ[ci] ? STORE_SQ[ci].split(', ').map(s => { const m = s.match(/^(.*\S)\s+(\d+)\s+([a-z-]*)$/); return m ? { name: m[1], ovr: +m[2], cc: m[3] } : null; }) : null;
if (!REAL_ON) CLUBS.forEach((c, i) => { const q = storeSquad(i); if (q) c.rating = Math.round(q.slice(0, 11).reduce((a, p) => a + p.ovr, 0) / 11); });
// La identidad se define en los datos del juego, sin ediciones locales de clubes.
const LG = (n, f, t) => ({ name: n, from: f, to: t });
export const LEAGUES = REAL_ON
  ? [LG('LaLiga', 0, 20), LG('Premier League', 20, 40), LG('Serie A', 40, 60), LG('Bundesliga', 60, 78), LG('Ligue 1', 78, 96)]
  : [LG('Liga Ibérica', 0, 20), LG('Liga Inglesa', 20, 40), LG('Liga Itálica', 40, 60), LG('Liga Germana', 60, 78), LG('Liga Gala', 78, 96)];
// v48: las ligas nuevas (mismos nombres en las dos versiones: clubes inventados)
LEAGUES.push(LG('Segunda Ibérica', 96, 116), LG('Segunda Inglesa', 116, 136), LG('Liga Lusa', 136, 154), LG('Liga Neerlandesa', 154, 172));

// Nombres inventados por estilo/nacionalidad
const NAT = {
  es: [['Adrián', 'Álvaro', 'Borja', 'Dani', 'Diego', 'Fran', 'Gonzalo', 'Hugo', 'Íñigo', 'Javi', 'Jorge', 'Juanma', 'Luis', 'Marcos', 'Mario', 'Nacho', 'Óscar', 'Pablo', 'Rubén', 'Samu', 'Unai', 'Víctor', 'Aitor', 'Ander', 'Gorka', 'Mikel', 'Oier', 'Asier', 'Manu', 'Alberto', 'Pedro', 'Iván'],
       ['Arrieta', 'Bellido', 'Cabezas', 'Doménech', 'Echarri', 'Fuster', 'Hidalgo', 'Ibarra', 'Lacasa', 'Navarrete', 'Olano', 'Peral', 'Quesada', 'Robles', 'Toral', 'Urquiza', 'Vidaurre', 'Almagro', 'Escolano', 'Galindo', 'Huertas', 'Iriarte', 'Nogales', 'Orozco', 'Salcedo', 'Tejero', 'Yáñez', 'Bermejo', 'Cifuentes', 'Dorado', 'Espinar', 'Frutos', 'Gamboa', 'Lasarte', 'Mediavilla', 'Ocaña', 'Prieto', 'Rueda', 'Tapia', 'Velasco', 'Zubiri', 'Larrañaga', 'Mendizabal', 'Ugalde', 'Goikoetxea', 'Etxeberria', 'Montoya', 'Carrión', 'Bustamante', 'Peralta']],
  br: [['Caio', 'Davi', 'Gustavo', 'Heitor', 'Igor', 'João', 'Lucca', 'Matheus', 'Otávio', 'Renan', 'Wesley', 'Wellington', 'Guilherme', 'Bruno'],
       ['Albuquerque', 'Bezerra', 'Cavalcanti', 'Dantas', 'Farias', 'Gusmão', 'Linhares', 'Macedo', 'Nogueira', 'Pimentel', 'Queiroz', 'Resende', 'Siqueira', 'Tavares', 'Valadares', 'Brandão']],
  fr: [['Baptiste', 'Clément', 'Damien', 'Étienne', 'Florian', 'Gaël', 'Julien', 'Loïc', 'Mathis', 'Nolan', 'Quentin', 'Romain', 'Théo', 'Ibrahima', 'Moussa', 'Bakary'],
       ['Arnaud', 'Bertin', 'Chevalier', 'Delorme', 'Fabre', 'Garnier', 'Lacroix', 'Marchand', 'Perrin', 'Renaud', 'Vasseur', 'Bamba', 'Coulibaly', 'Diakité', 'Sangaré', 'Konaté']],
  en: [['Aaron', 'Billy', 'Callum', 'Danny', 'Elliot', 'Freddie', 'George', 'Harvey', 'Jack', 'Kieran', 'Lewis', 'Nathan', 'Ollie', 'Sam', 'Tom', 'Will', 'Jamie', 'Ryan', 'Josh', 'Alfie'],
       ['Ashworth', 'Bennett', 'Carver', 'Dawson', 'Kendrick', 'Lowther', 'Marsh', 'Pickering', 'Radford', 'Thornton', 'Whitlock', 'Yardley', 'Holloway', 'Brennan', 'Cartwright', 'Ellison', 'Fairbairn', 'Harrow', 'Langley', 'Moorcroft', 'Pennington', 'Rowntree', 'Stanforth', 'Wakefield']],
  de: [['Jonas', 'Lukas', 'Felix', 'Niklas', 'Timo', 'Jannik', 'Lars', 'Sven', 'Bram', 'Daan', 'Joris', 'Sem', 'Mikkel', 'Emil', 'Oskar', 'Rasmus'],
       ['Hoffmann', 'Krämer', 'Lindner', 'Vogt', 'Wendt', 'Ziegler', 'Bakker', 'Visser', 'Mulder', 'Smit', 'Dekker', 'Brouwer', 'Lund', 'Strand', 'Nyberg', 'Dahl']],
  sa: [['Facundo', 'Nahuel', 'Valentín', 'Exequiel', 'Matías', 'Agustín', 'Joaquín', 'Franco', 'Santiago', 'Thiago'],
       ['Acosta', 'Benítez', 'Cabral', 'Domínguez', 'Ferreyra', 'Ledesma', 'Quiroga', 'Sosa', 'Villalba', 'Arévalo', 'Olmedo', 'Correa']],
  pt: [['Rúben', 'Gonçalo', 'Tiago', 'Diogo', 'Rafael', 'Nuno', 'André', 'Vasco'], ['Barreto', 'Esteves', 'Leitão', 'Pacheco', 'Sampaio', 'Teixeira', 'Varela', 'Magalhães', 'Pinheiro']],
  it: [['Alessandro', 'Davide', 'Federico', 'Giacomo', 'Lorenzo', 'Matteo', 'Nicolò', 'Riccardo', 'Simone', 'Tommaso', 'Andrea', 'Marco', 'Luca', 'Pietro', 'Gianluca', 'Stefano'],
       ['Bellucci', 'Caruso', 'De Santis', 'Ferrara', 'Galli', 'Lombardi', 'Mancuso', 'Moretti', 'Orlandi', 'Pagano', 'Rinaldi', 'Sartori', 'Testa', 'Valentini', 'Vitale', 'Zanetti', 'Marchetti', 'Bianchi', 'Gentile', 'Palumbo']],
  nl: [['Daan', 'Sem', 'Bram', 'Thijs', 'Jesse', 'Lars', 'Ruben', 'Stijn', 'Wout', 'Joep', 'Teun', 'Luuk'], ['de Vries', 'van Dijk', 'Jansen', 'de Boer', 'Bakker', 'Visser', 'Smit', 'Meijer', 'van Leeuwen', 'Kuipers', 'Hendriks', 'Verbeek', 'Postma']],
  af: [['Amadou', 'Cheikh', 'Kwame', 'Kofi', 'Yaw', 'Chidi', 'Emeka', 'Ousmane', 'Seydou', 'Tunde'], ['Camara', 'Diop', 'Ndiaye', 'Mensah', 'Owusu', 'Okonkwo', 'Nwosu', 'Abubakar', 'Asante', 'Oyelaran']],
};
// v48: bandera del país de los jugadores inventados. v53: los reales llevan la de su selección según Wikipedia (real-nat.js)
const AFN = { Diop: 'sn', Ndiaye: 'sn', Camara: 'sn', Mensah: 'gh', Owusu: 'gh', Asante: 'gh' };
const FL = { es: '🇪🇸', br: '🇧🇷', fr: '🇫🇷', en: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', de: '🇩🇪', sa: '🇦🇷', pt: '🇵🇹', it: '🇮🇹', nl: '🇳🇱', sn: '🇸🇳', gh: '🇬🇭', ng: '🇳🇬' };
const NATNAME = { es: 'España', br: 'Brasil', fr: 'Francia', en: 'Inglaterra', de: 'Alemania', sa: 'Argentina', pt: 'Portugal', it: 'Italia', nl: 'Países Bajos', sn: 'Senegal', gh: 'Ghana', ng: 'Nigeria' };
const SUBFLAG = { 'gb-eng': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'gb-sct': '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 'gb-wls': '🏴󠁧󠁢󠁷󠁬󠁳󠁿', 'gb-nir': '🇬🇧' };
const SUBNAME = { 'gb-eng': 'Inglaterra', 'gb-sct': 'Escocia', 'gb-wls': 'Gales', 'gb-nir': 'Irlanda del Norte', xk: 'Kosovo' };
let DN = null;
const isoName = c => { if (SUBNAME[c]) return SUBNAME[c]; try { DN = DN || new Intl.DisplayNames([LANG], { type: 'region' }); return DN.of(c.toUpperCase()); } catch { return c.toUpperCase(); } };
const isoFlag = c => SUBFLAG[c] || String.fromCodePoint(...[...c.toUpperCase()].map(ch => 0x1F1A5 + ch.charCodeAt(0)));
// código del país de un jugador real: por club y puesto en la plantilla, o por nombre (cartas guardadas, Equipo de la Semana)
const natAt = (ci, i) => REAL_ON && REAL_NAT[ci] ? REAL_NAT[ci].split(',')[i] || '' : '';
let NATBY = null;
export function realNat(name) {
  if (!REAL_ON || !name) return '';
  if (!NATBY) { NATBY = new Map(); REAL.forEach((R, ci) => { const q = realSquad(ci) || []; q.forEach((x, i) => { const c = x && natAt(ci, i); if (c && !NATBY.has(x.name)) NATBY.set(x.name, c); }); }); }
  return NATBY.get(name) || '';
}
export function country(p) {
  if (!p) return null;
  if (p.realName || p.cc) { const c = p.cc || realNat(p.name); return c ? { flag: isoFlag(c), name: isoName(c) } : null; }
  if (!p.nat) return null;
  let c = p.nat; if (c === 'af') c = AFN[(p.name || '').split(' ').pop()] || 'ng';
  if (FL[c]) return { flag: FL[c], name: NATNAME[c] };
  return /^[a-z]{2}$/.test(c) ? { flag: isoFlag(c), name: isoName(c) } : null;   // cartas especiales con código ISO (p. ej. 'ar')
}
// bandera lista para pintar junto al nombre ('' si no se sabe)
export const flagHTML = p => { const c = country(p); return c ? `<i class="flag" title="${c.name}">${c.flag}</i>` : ''; };
const MIX = [
  { es: 62, br: 8, fr: 8, sa: 10, pt: 5, af: 7 },
  { en: 38, br: 10, fr: 13, pt: 9, de: 12, af: 10, es: 4, sa: 4 },
  { it: 55, br: 8, fr: 8, sa: 10, de: 7, af: 8, es: 4 },
  { de: 60, fr: 8, af: 10, br: 6, en: 6, es: 4, pt: 6 },
  { fr: 60, af: 22, br: 6, pt: 6, es: 6 },
  { es: 80, sa: 8, af: 6, pt: 3, fr: 3 },
  { en: 72, af: 10, fr: 6, de: 6, pt: 6 },
  { pt: 60, br: 22, af: 12, es: 6 },
  { nl: 60, af: 12, br: 6, de: 8, en: 6, fr: 8 },
];

// Posiciones del 4-4-2 (mismo orden que FORM en main.js) y suplentes
export const POS = ['POR', 'LI', 'DFC', 'DFC', 'LD', 'MI', 'MC', 'MC', 'MD', 'DC', 'DC'];
export const ROLE = { POR: 'GK', LI: 'DF', DFC: 'DF', LD: 'DF', MI: 'MF', MC: 'MF', MD: 'MF', DC: 'FW' };
const SUBS = ['POR', 'DFC', 'LD', 'MC', 'MI', 'DC', 'DC'];

function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const cl = (v) => Math.max(25, Math.min(99, Math.round(v)));
function pickNat(r, mix) { let x = r() * 100; for (const [k, w] of Object.entries(mix)) { if ((x -= w) < 0) return k; } return 'es'; }

function makePlayer(r, pos, ovr, used, mix) {
  const nat = pickNat(r, mix), [F, L] = NAT[nat];
  let name;
  do { name = F[(r() * F.length) | 0][0] + '. ' + L[(r() * L.length) | 0]; } while (used.has(name));
  used.add(name);
  const role = ROLE[pos], v = () => (r() - 0.5) * 12;
  //             pac  sho  pas  dri  def  sta  gk
  const b = { GK: [-25, -40, -15, -30, -25, -10, 0], DF: [-4, -18, -6, -8, 4, 2, -60], MF: [-2, -4, 4, 2, -10, 4, -60], FW: [4, 4, -6, 3, -30, -2, -60] }[role];
  return {
    name, pos, role, ovr, nat,
    pac: cl(ovr + b[0] + v()), sho: cl(ovr + b[1] + v()), pas: cl(ovr + b[2] + v()), dri: cl(ovr + b[3] + v()),
    def: cl(ovr + b[4] + v()), sta: cl(ovr + b[5] + v()), gk: cl(ovr + b[6] + v()),
    skin: nat === 'af' ? 3 : nat === 'br' ? (r() * 4) | 0 : (r() * 3) | 0, hair: (r() * 5) | 0, hairCol: nat === 'de' || nat === 'en' ? (r() * 4) | 0 : r() < 0.8 ? 0 : 3,
  };
}

// Generic appearance is used only for fictional squads. Real squads use individual visual profiles.
const SKIN_BY = { af: [5, 6, 7, 4], br: [1, 2, 3, 4, 5, 6], sa: [1, 2, 3, 4], es: [0, 1, 2, 3], pt: [1, 2, 3, 4, 5], it: [0, 1, 2, 3], fr: [0, 1, 2, 4, 5, 6, 7], en: [0, 0, 1, 2, 5, 6], nl: [0, 0, 1, 5, 6], de: [0, 0, 1, 2, 5] };
const HAIRC_BY = { de: [0, 1, 2, 3, 4, 5], en: [0, 1, 2, 3, 4, 5], fr: [0, 1, 2], it: [0, 1, 2], es: [0, 0, 1, 2], pt: [0, 0, 1], br: [0, 0, 1, 3], sa: [0, 0, 1, 2], af: [0, 0, 0, 3], nl: [0, 1, 2, 3, 4, 5] };
function lookFor(id, nat) {
  const r = rng(55331 + id * 2654435), pick = (a) => a[(r() * a.length) | 0];
  const skin = pick(SKIN_BY[nat] || [0, 1, 2, 3]), darkSk = skin >= 5;
  const hairCol = darkSk ? (r() < 0.85 ? 0 : 3) : pick(HAIRC_BY[nat] || [0, 1, 2]);
  const hair = darkSk ? pick([1, 2, 6, 8, 7, 0, 5, 10, 11, 12, 14]) : pick([0, 0, 1, 3, 4, 5, 9, 9, 6, 7, 10, 13, 13, 15, 14]);
  return { skin, hairCol: hair === 7 ? 0 : hairCol, hair, beard: r() < 0.45 ? 0 : 1 + ((r() * 4) | 0), height: +(0.93 + r() * 0.12).toFixed(3), build: +(0.92 + r() * 0.16).toFixed(3) };
}
const cache = new Map();
export function squad(ci) {
  if (cache.has(ci)) return cache.get(ci);
  const c = CLUBS[ci], r = rng(1000 + ci * 7919), used = new Set(), mix = MIX[c.league];
  const star = 9 + ((r() * 2) | 0), mid = 6 + ((r() * 2) | 0), def = 2 + ((r() * 2) | 0);
  const list = POS.map((pos, i) => {
    let o = c.rating + Math.round((r() - 0.5) * 7);
    if (i === star) o = c.rating + 4 + ((r() * 4) | 0);
    if (i === mid) o = c.rating + 3 + ((r() * 3) | 0);
    if (i === def) o = c.rating + 2 + ((r() * 3) | 0);
    return makePlayer(r, pos, Math.min(95, o), used, mix);
  });
  for (const pos of SUBS) list.push(makePlayer(r, pos, c.rating - 7 + ((r() * 5) | 0), used, mix));
  const nums = [1, 3, 4, 5, 2, 11, 8, 6, 7, 9, 10, 13, 15, 12, 16, 14, 19, 18];
  const rq = realSquad(ci);
  if (rq) list.forEach((p, i) => { const q = rq[i]; if (!q) return; const d = q.ovr - p.ovr; p.name = q.name; p.ovr = q.ovr; p.realName = true; p.cc = natAt(ci, i) || undefined;
    for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'sta', 'gk']) p[k] = cl(p[k] + d); });
  const sq = rq ? null : storeSquad(ci);
  if (sq) list.forEach((p, i) => { const q = sq[i]; if (!q) return; const d = q.ovr - p.ovr; p.name = q.name; p.ovr = q.ovr; p.cc = q.cc || undefined;
    for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'sta', 'gk']) p[k] = cl(p[k] + d); });
  list.forEach((p, i) => { p.num = nums[i]; p.id = ci * 100 + i; p.club = ci; Object.assign(p, (rq || sq) && ci < 96 ? appearanceFor(p.id) : lookFor(p.id, p.nat)); });
  cache.set(ci, list);
  return list;
}
// Cartas del Equipo de la Semana: la carta normal del jugador real con su media subida (o su ficha propia)
const totwCache = new Map();
function totwCard(id) {
  const e = TOTW_BY_ID[id]; if (!e) return null;
  if (totwCache.has(id)) return totwCache.get(id);
  let base = null;
  if (e.base && REAL_ON) { const ci = CLUBS.findIndex(c => c.short === e.base[0]); if (ci >= 0) base = squad(ci).find(p => p.name === e.base[1]) || null; }
  let p;
  if (base) {
    const d = e.ovr - base.ovr; p = { ...base, baseId: base.id, ovr: e.ovr };
    for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'sta', 'gk']) p[k] = Math.max(1, Math.min(99, base[k] + (k === 'gk' && e.pos !== 'POR' ? 0 : d)));
  } else {
    const o = e.own || {}, ref = e.base ? 0 : 1;
    p = { name: e.name || (e.base && e.base[1]) || 'Jugador', nat: 'es', pac: e.ovr, sho: e.ovr, pas: e.ovr, dri: e.ovr, def: e.ovr - 20, sta: e.ovr, gk: 10, skin: 1, hair: 1, hairCol: 0, beard: 0, height: 1, build: 1, ...o, club: o.historicalClub ? 0 : ref, clubKey: o.historicalClub ? 'h:' + o.historicalClub.short : undefined };
  }
  Object.assign(p, { id, ovr: e.ovr, pos: e.pos, role: ROLE[e.pos], num: p.num || 7, totw: true, special: true, edition: 'Equipo de la Semana · ' + TOTW_WEEK.label, fact: e.fact });
  totwCache.set(id, Object.freeze(p)); return p;
}
export const card = (id) => ({ ...(SPECIAL_CARDS[id] || totwCard(id) || squad(Math.floor(id / 100))[id % 100]) });
export const cardClub = p => p.historicalClub || CLUBS[p.club];
export const teamOvr = (sq) => Math.round(sq.slice(0, 11).reduce((a, p) => a + p.ovr, 0) / 11);
export function lineRatings(sq) {
  const avg = (ids) => Math.round(ids.reduce((a, i) => a + sq[i].ovr, 0) / ids.length);
  return { atq: avg([9, 10]), med: avg([5, 6, 7, 8]), def: avg([0, 1, 2, 3, 4]) };
}
export const ALL_IDS = CLUBS.flatMap((_, ci) => Array.from({ length: 18 }, (_, i) => ci * 100 + i));

// Si las camisetas se parecen, el visitante usa la segunda equipación
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => { const x = hex(a), y = hex(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
export function kitsFor(h, a) {
  const ak = dist(h.c1, a.c1) < 140 || (dist(h.shorts, a.shorts) < 60 && dist(h.c1, a.c1) < 200) ? { ...a, ...a.away } : a;
  return [h, ak];
}

// Escudo genérico (forma + colores + siglas), nunca el escudo real
export function drawCrest(g, c, s) {
  g.save(); g.scale(s / 100, s / 100);
  g.beginPath(); g.moveTo(10, 8); g.lineTo(90, 8); g.lineTo(90, 52); g.quadraticCurveTo(90, 84, 50, 96); g.quadraticCurveTo(10, 84, 10, 52); g.closePath();
  g.fillStyle = c.c1; g.fill(); g.lineWidth = 6; g.strokeStyle = /^#f[0-9a-f]f/i.test(c.c2) || c.c2 === '#ffffff' ? '#222' : c.c2; g.stroke();
  g.clip();
  g.fillStyle = c.c2;
  if (c.pattern === 'stripes') for (let x = 18; x < 90; x += 22) g.fillRect(x, 0, 11, 100);
  else if (c.pattern === 'hoops') for (let y = 14; y < 100; y += 22) g.fillRect(0, y, 100, 11);
  else if (c.pattern === 'halves') g.fillRect(50, 0, 50, 100);
  else if (c.pattern === 'sash') { g.beginPath(); g.moveTo(0, 20); g.lineTo(20, 0); g.lineTo(100, 80); g.lineTo(80, 100); g.fill(); }
  else if (c.pattern === 'band') g.fillRect(0, 40, 100, 18);
  else g.fillRect(0, 8, 100, 18);
  g.restore(); g.save(); g.scale(s / 100, s / 100);
  g.font = '900 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = '#000a'; g.strokeText(c.short, 50, 54); g.fillStyle = '#fff'; g.fillText(c.short, 50, 54);
  g.restore();
}
const crestCache = {};
export function crestURL(c, s = 64) {
  const k = c.short + c.c1 + c.c2 + s; if (crestCache[k]) return crestCache[k];
  const cv = document.createElement('canvas'); cv.width = cv.height = s; drawCrest(cv.getContext('2d'), c, s); return (crestCache[k] = cv.toDataURL());
}
