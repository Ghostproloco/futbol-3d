// v54: modo mánager: noticias entre partidos de la carrera (lesiones, rachas, rumores y ofertas de fichaje, rueda de
// prensa y propuestas del cuerpo técnico). Algunas piden una decisión; su efecto se aplica al elegir.
// Funciones puras sobre el estado de la carrera (career.js guarda). Sin DOM.
import { CLUBS } from './data.js';

const pick = a => a[(Math.random() * a.length) | 0];
const nm = p => p.name.split(' ').slice(-1)[0];
const club = i => CLUBS[i].name;
export const MORALE0 = 60;

// lesionados del once (no juegan hasta que se recuperan): ids
export const injured = s => new Set((s.squad || []).filter(p => p.inj > 0).map(p => p.id));

// el once que sale al campo: cada titular lesionado lo cubre el primer suplente sano de su tipo (portero o no)
// v55: y cada titular de campo agotado (forma < 65) descansa si hay un suplente de su tipo fresco (≥ 80): rotación
export const fitOf = p => p.fit ?? 100;
export const TIRED = 65;
export function lineupFor(s) {
  const L = s.squad.slice(), used = new Set();
  for (let i = 0; i < 11 && i < L.length; i++) {
    const gk = L[i].role === 'GK', out = L[i].inj > 0, tired = !gk && fitOf(L[i]) < TIRED;
    if (!out && !tired) continue;
    const j = L.findIndex((q, k) => k >= 11 && !used.has(k) && !(q.inj > 0) && (q.role === 'GK') === gk && (out || fitOf(q) >= 80));
    if (j < 0) continue;
    used.add(j);
    const a = { ...L[j], num: L[i].num, pos: L[i].pos }, b = { ...L[i], num: L[j].num, pos: L[j].pos };
    L[i] = a; L[j] = b;
  }
  // v56: el suplente al que le prometiste minutos sale de titular en lugar del titular más flojo de su tipo
  for (let k = 11; k < L.length; k++) {
    const q = L[k]; if (!(q.promise > 0) || q.inj > 0) continue;
    let w = -1; for (let i = 1; i < 11; i++) if ((L[i].role === 'GK') === (q.role === 'GK') && (w < 0 || L[i].ovr < L[w].ovr)) w = i;
    if (w > 0) { const a = { ...q, num: L[w].num, pos: L[w].pos }, b = { ...L[w], num: q.num, pos: q.pos }; L[w] = a; L[k] = b; }
  }
  return L;
}
// moral (0-100): sube con las victorias y las buenas decisiones. Da un pequeño empujón a las medias del partido.
export const moraleBoost = s => ((s.morale ?? MORALE0) >= 75 ? 2 : (s.morale ?? MORALE0) >= 60 ? 1 : (s.morale ?? MORALE0) < 30 ? -2 : (s.morale ?? MORALE0) < 45 ? -1 : 0);

function add(s, it) { s.news = s.news || []; it.id = (s.newsN = (s.newsN || 0) + 1); it.season = s.season; s.news.unshift(it); if (s.news.length > 24) s.news.length = 24; s.unread = (s.unread || 0) + 1; return it; }
const streak = (res, f) => { let n = 0; for (let i = res.length - 1; i >= 0 && f(res[i]); i--) n++; return n; };
const won = r => r.gf > r.ga || (r.gf === r.ga && r.pens && r.pens[0] > r.pens[1]);
const lost = r => r.gf < r.ga || (r.gf === r.ga && r.pens && r.pens[0] < r.pens[1]);

// tras cada partido: recupera lesiones, ajusta la moral y genera noticias. last = { rival, gf, ga, pens, cup }
export function afterMatch(s, last, scorers = [], { played = [], hurt = [] } = {}) {
  if (s.morale == null) s.morale = MORALE0;
  // v55: forma física. Jugar cansa (más a los veteranos), descansar recupera. Por debajo de 65 el jugador rota.
  const pl = new Set(played);
  for (const p of s.squad) {
    const f = fitOf(p); delete p.hurt;
    const fis = s.train === 'fis' ? 3 : 0;   // v56: semana de físico: cansan menos y recuperan más
    p.fit = Math.round(Math.max(30, Math.min(100, pl.has(p.id) ? f + 3 + fis - (p.role === 'GK' ? 4 : 9 + Math.max(0, (p.age || 26) - 29) * 1.5) : f + 15 + fis)));
    p.idle = pl.has(p.id) ? 0 : (p.idle || 0) + 1;   // partidos seguidos sin jugar   // +3: los días entre partidos
  }
  for (const p of s.squad) if (p.inj > 0) { p.inj--; if (!p.inj) { delete p.inj; add(s, { kind: 'alta', icon: '💪', title: nm(p) + ' recibe el alta médica', text: 'Vuelve a estar disponible para el próximo partido.' }); } }
  const w = won(last), l = lost(last);
  s.morale = Math.max(0, Math.min(100, s.morale + (w ? 6 : l ? -7 : 1)));
  // crónica
  const big = Math.abs(last.gf - last.ga) >= 3, rv = club(last.rival);
  if (w) add(s, { kind: 'cronica', icon: '📰', title: big ? `Goleada ante el ${rv} (${last.gf}-${last.ga})` : `Victoria ante el ${rv} (${last.gf}-${last.ga})`, text: scorers.length ? 'Goles de ' + [...new Set(scorers)].join(', ') + '.' : 'Tres puntos de oficio.' });
  else if (l) add(s, { kind: 'cronica', icon: '📰', title: big ? `Varapalo ante el ${rv} (${last.gf}-${last.ga})` : `Derrota ante el ${rv} (${last.gf}-${last.ga})`, text: 'El vestuario pide reaccionar.' });
  else add(s, { kind: 'cronica', icon: '📰', title: `Empate ante el ${rv} (${last.gf}-${last.ga})`, text: 'Reparto de puntos.' });
  // rachas
  const ws = streak(s.results, won), ls = streak(s.results, lost);
  if (ws === 3 || ws === 5) add(s, { kind: 'racha', icon: '🔥', title: ws + ' victorias seguidas', text: 'La afición sueña: el estadio se llenará el próximo partido.' });
  if (ls === 3) add(s, { kind: 'racha', icon: '⚠️', title: 'Tres derrotas seguidas', text: 'La directiva empieza a impacientarse.' });
  const top = s.squad.slice().sort((a, b) => b.goals - a.goals)[0];
  if (top && top.goals >= 3 && scorers.includes(top.name) && Math.random() < 0.5) add(s, { kind: 'goleador', icon: '⚽', title: nm(top) + ' ya lleva ' + top.goals + ' goles', text: 'Es el máximo goleador del equipo esta temporada.' });
  // v55: lesionados en el propio partido (entradas fuertes)
  for (const id of hurt) { const p = s.squad.find(q => q.id === id); if (!p || p.inj > 0) continue; const n = 1 + ((Math.random() * 3) | 0); p.inj = n;
    add(s, { kind: 'lesion', icon: '🚑', title: nm(p) + ' se retiró lesionado', text: `${pick(['Golpe en el tobillo tras una entrada', 'Contusión en la rodilla', 'Esguince tras una plancha'])}: baja ${n === 1 ? 'un partido' : n + ' partidos'}.` }); }
  // rotación: quién descansará el próximo partido por cansancio
  const next = new Set(lineupFor(s).slice(0, 11).map(p => p.id));
  const tired = s.squad.slice(0, 11).filter(p => p.role !== 'GK' && !(p.inj > 0) && fitOf(p) < TIRED && !next.has(p.id));
  if (tired.length) add(s, { kind: 'forma', icon: '🔋', title: 'Rotación: ' + tired.map(nm).join(', ') + (tired.length > 1 ? ' descansan' : ' descansa'), text: 'El cuerpo técnico los ve fundidos (forma < ' + TIRED + '%): juegan suplentes frescos.' });
  // lesión por sobrecarga (22 %, menos si ya hubo lesión en el partido; más a los cansados): un titular de campo, 1-3 partidos
  if (Math.random() < (hurt.length ? 0.06 : 0.18)) {
    const cand = s.squad.slice(0, 11).filter(p => p.role !== 'GK' && !(p.inj > 0));
    if (cand.length) { const p = cand.slice().sort((a, b) => fitOf(a) - fitOf(b) + (Math.random() - 0.5) * 40)[0], n = 1 + ((Math.random() * 3) | 0); p.inj = n;
      add(s, { kind: 'lesion', icon: '🚑', title: nm(p) + ' se lesiona', text: `${pick(['Molestias en el isquiotibial', 'Esguince de tobillo', 'Golpe en la rodilla', 'Sobrecarga en el gemelo'])}: baja ${n === 1 ? 'un partido' : n + ' partidos'}. Juega el suplente.` }); }
  }
  // v56: semana de técnica: algún joven progresa
  if (s.train === 'tec' && Math.random() < 0.3) {
    const kids = s.squad.filter(p => (p.age || 26) <= 23 && p.ovr < 90);
    if (kids.length) { const p = pick(kids); p.ovr++; for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'phy']) if (p[k] != null && Math.random() < 0.5) p[k]++;
      add(s, { kind: 'progreso', icon: '📈', title: nm(p) + ' progresa en los entrenamientos', text: 'Sube a ' + p.ovr + ' de media gracias a la semana de técnica.' }); }
  }
  // v56: promesas de minutos: si no juega, se enfada el vestuario
  for (const p of s.squad) if (p.promise > 0) {
    if (pl.has(p.id)) delete p.promise;
    else if (--p.promise <= 0) { delete p.promise; s.morale = Math.max(0, s.morale - 6); add(s, { kind: 'queja', icon: '😠', title: nm(p) + ' se siente engañado', text: 'Le prometiste minutos y no ha jugado. La moral del vestuario baja.' }); }
  }
  // decisiones (una pendiente como mucho)
  if (!s.pending) {
    // v56: un buen suplente que lleva 3 partidos sin jugar pide minutos
    const xi = s.squad.slice(0, 11), avg = xi.reduce((a, p) => a + p.ovr, 0) / Math.max(1, xi.length);
    const angry = s.squad.slice(11).find(p => (p.idle || 0) >= 3 && p.ovr >= avg - 3 && !(p.inj > 0) && !p.promise && p.role !== 'GK');
    if (angry && Math.random() < 0.5) { complain(s, angry); return; }
    const r = Math.random();
    if (r < 0.16) offer(s);
    else if (r < 0.34) press(s, w, l);
    else if (r < 0.46) staff(s);
  }
}
// oferta por uno de tus mejores jugadores: aceptar (dinero) o rechazar (moral)
function offer(s) {
  const mine = s.squad.slice(0, 14).filter(p => !(p.inj > 0)).sort((a, b) => b.ovr - a.ovr).slice(0, 4);
  if (!mine.length) return;
  const p = pick(mine), buyers = CLUBS.map((c, i) => i).filter(i => i !== s.club && CLUBS[i].rating >= CLUBS[s.club].rating - 1);
  if (!buyers.length) return;
  const by = pick(buyers), price = +(Math.max(1, (p.ovr - 55) ** 2 / 60) * (p.age <= 24 ? 1.6 : 1.1)).toFixed(1);
  const it = add(s, { kind: 'oferta', icon: '💼', title: `El ${club(by)} ofrece ${price} M por ${nm(p)}`, text: `Quieren cerrar el traspaso antes del próximo partido. Si aceptas, sube un juvenil de la cantera a su puesto.`,
    dec: [['acepta', 'Aceptar ' + price + ' M'], ['rechaza', 'Rechazar']], data: { pid: p.id, by, price } });
  s.pending = it.id;
}
function complain(s, p) {
  const it = add(s, { kind: 'queja', icon: '🗣️', title: nm(p) + ' pide minutos', text: `Lleva ${p.idle} partidos sin jugar y cree que merece una oportunidad.`,
    dec: [['promete', 'Prometer minutos'], ['banquillo', 'Tendrá que ganárselo']], data: { pid: p.id } });
  s.pending = it.id;
}
function press(s, w, l) {
  const q = w ? '¿Puede tu equipo ganar el título?' : l ? '¿Está en peligro tu puesto?' : '¿Qué le falta al equipo?';
  const it = add(s, { kind: 'prensa', icon: '🎤', title: 'Rueda de prensa', text: q,
    dec: w ? [['ambicion', '"Vamos a por todo"'], ['humilde', '"Partido a partido"']] : [['defiende', '"Confío en mis jugadores"'], ['exige', '"Tienen que dar más"']] });
  s.pending = it.id;
}
function staff(s) {
  const it = add(s, { kind: 'tactica', icon: '📋', title: 'El segundo entrenador propone un plan', text: 'Para el próximo partido: ¿presionamos arriba o esperamos y salimos a la contra?',
    dec: [['press', 'Presión alta'], ['counter', 'Contraataque'], ['balanced', 'Lo de siempre']] });
  s.pending = it.id;
}
// aplica la decisión `k` de la noticia pendiente. Devuelve un texto con lo que pasó.
export function decide(s, k, youthFor) {
  const it = (s.news || []).find(n => n.id === s.pending); if (!it || !it.dec || !it.dec.some(d => d[0] === k)) return null;
  s.pending = null; it.chosen = k; let msg = '';
  if (it.kind === 'oferta') {
    const i = s.squad.findIndex(p => p.id === it.data.pid);
    if (k === 'acepta' && i >= 0) {
      const p = s.squad[i]; s.budget = +(s.budget + it.data.price).toFixed(1); s.squad[i] = youthFor(s, p); s.morale = Math.max(0, s.morale - 4);
      msg = `${p.name} se va al ${club(it.data.by)} por ${it.data.price} M. Sube ${s.squad[i].name} de la cantera.`;
    } else { s.morale = Math.min(100, s.morale + 5); msg = 'El jugador agradece tu confianza: la moral del vestuario sube.'; }
  } else if (it.kind === 'prensa') {
    const eff = { ambicion: [4, 3], humilde: [2, 1], defiende: [6, -2], exige: [-5, 3] }[k];
    s.morale = Math.max(0, Math.min(100, s.morale + eff[0])); s.conf = Math.max(1, Math.min(100, s.conf + eff[1]));
    msg = { ambicion: 'La afición se ilusiona y la directiva aplaude la ambición.', humilde: 'Mensaje de calma: todos contentos.', defiende: 'El vestuario se siente respaldado (moral +6), aunque la directiva esperaba más autocrítica.', exige: 'La directiva valora la exigencia, pero algunos jugadores no lo encajan bien.' }[k];
  } else if (it.kind === 'queja') {
    const p = s.squad.find(q => q.id === it.data.pid);
    if (k === 'promete' && p) { p.promise = 1; s.morale = Math.min(100, s.morale + 2); msg = `${p.name} será titular en el próximo partido (moral +2).`; }
    else { s.morale = Math.max(0, s.morale - 3); msg = 'Se lo toma mal y el vestuario lo nota (moral −3).'; }
  } else if (it.kind === 'tactica') {
    s.tactic = k; msg = 'Plan para el próximo partido: ' + { press: 'presión alta', counter: 'contraataque', balanced: 'equilibrado' }[k] + '.';
  }
  it.result = msg; return msg;
}
