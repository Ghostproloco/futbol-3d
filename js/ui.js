import * as THREE from '../lib/three.module.min.js';
import { setControlGuideContext } from './gesture-guide.js';
import './fit-text.js';   // v105: nombres de carta que caben
import { CLUBS, LEAGUES, squad, teamOvr, lineRatings, crestURL, flagHTML } from './data.js';
import { My, faces, TOTW_ON } from './myteam.js';
import * as Blitz from './blitz.js';
import { pitchHTML, miniCard } from './lineup.js';
import { faceKey } from './portrait.js';
import { Music } from './music.js';
import { Sound } from './audio.js';
import { Native, NATIVE } from './native.js';
import { DRILLS } from './situations.js';
import { tx } from './i18n.js';
import { FORMS } from './formations.js';
import { Comp, COMP_NAME, GROUPS } from './competitions.js';
import { Events } from './events.js';
import { Career, money, valueOf } from './career.js';
import { Ach, ACH } from './achievements.js';
import { coachFor, coachBoost, hireable, STYLES } from './coaches.js';

// texto bajo tu jugador mientras una acción espera en la cola (js/actionqueue.js)
const QUEUED = { tackle: 'ENTRADA…', pass: 'PASE…', through: 'AL HUECO…', shot: 'TIRO…', cross: 'CENTRO…', skill: 'REGATE…' };
// v117: opciones del joystick (js/stick.js): nombre y explicación de cada valor
const JOY_TXT = {
  scheme: { clasico: ['Clásico', 'Un botón, una acción: deslizar el dedo no la cambia'], avanzado: ['Avanzado', 'Desliza al soltar: vaselina, rosca, pared, ruleta…'] },
  mode: { fijo: ['Fijo', 'Siempre en el mismo sitio'], flotante: ['Flotante', 'Si tocas fuera del círculo, va debajo del pulgar'], dinamico: ['Dinámico', 'Aparece donde pongas el pulgar en la mitad izquierda'] },
  sens: { baja: ['Baja', 'Más recorrido: apuntar y andar con precisión'], media: ['Media', 'Equilibrada'], alta: ['Alta', 'Con un gesto corto ya corres a tope'] },
  dead: { pequena: ['Pequeña', 'Responde al mínimo roce'], media: ['Media', 'No se mueve si sólo apoyas el pulgar'], grande: ['Grande', 'Para pulgares que se mueven sin querer'] },
};

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const SCREENS = ['achm', 'carm', 'sqvm', 'modesm', 'evm', 'compm', 'trainm', 'home', 'menu', 'rivalm', 'prem', 'setm', 'endm', 'pausem', 'perfm', 'subm', 'mym', 'squadm'];

export function createMatchUI(view) {
  const { $, camera, players, ball, hostEv, onlineGuest, minuteStr, shortOf, clamp, QNAME } = view;

  const starsOf = o => clamp(Math.round((o - 62) / 5), 1, 5);

  let bannerT = null;
  function flash(text, ms) {
    hostEv({ k: 'f', t: String(text), ms });
    // v98: avisos de gestión (cambios, lesiones, táctica, fuera de juego, tiempo añadido) van a la franja bajo el
    // marcador, como en la tele; el centro de la pantalla queda para lo gordo (gol, parada, palo, descanso…)
    if (TICKER_RE.test(text)) { ticker(text, ms); return; }
    const b = $('banner'); b.textContent = text; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), ms);
  }
  const TICKER_RE = /^(CAMBIO ·|🚑|⇄|TÁCTICA|PLAN:|💧|🚩|\+\d+ MIN|SIN CAMBIOS|📺)/;
  let tickT = null;
  function ticker(text, ms = 2600) {
    const el = $('ticker'); if (!el) return;
    const k = /^🚑/.test(text) ? 'inj' : /^(🚩|📺)/.test(text) ? 'ref' : /^\+\d+ MIN/.test(text) ? 'time' : /^(TÁCTICA|PLAN)/.test(text) ? 'tac' : 'sub';
    el.dataset.k = k; el.dataset.e = /^[🚑⇄🚩💧📺]/u.test(text) ? '1' : ''; el.firstElementChild.textContent = text;   // (el texto entero: así lo traduce el diccionario)
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(tickT); tickT = setTimeout(() => el.classList.remove('on'), Math.max(2200, ms));
  }

  // botón "Compartir golazo": aparece unos segundos al acabar la repetición y en el final del partido
  let shareT = 0;
  function showShareGoal() { const b = $('share-goal'); if (!b) return; b.hidden = false; clearTimeout(shareT); shareT = setTimeout(() => { b.hidden = true; }, 9000); }

  const radar = $('radar'), rg = radar.getContext('2d');
  function drawHUD() {
    const { state, ctrl, shootHeld, shootPow, passHeld, passPow, setPiece, restart } = view;
    if (state === 'menu') return;
    // v98: radar de retransmisión: campo con sus líneas, puntos con el color de cada equipo y el tuyo resaltado
    const W = radar.width, H = radar.height, sx = W / 110, sz = H / 72;
    rg.clearRect(0, 0, W, H);
    rg.fillStyle = '#0a1a12d0'; rg.fillRect(0, 0, W, H);
    rg.strokeStyle = '#ffffff55'; rg.lineWidth = 1.2; rg.strokeRect(2.5 * sx, 2 * sz, 105 * sx, 68 * sz);
    rg.beginPath(); rg.moveTo(W / 2, 2 * sz); rg.lineTo(W / 2, H - 2 * sz); rg.stroke();
    rg.beginPath(); rg.arc(W / 2, H / 2, 9.15 * sx, 0, 7); rg.stroke();
    for (const s of [-1, 1]) { const gx = W / 2 + s * 52.5 * sx; rg.strokeRect(s < 0 ? gx : gx - 16.5 * sx, H / 2 - 20.15 * sz, 16.5 * sx, 40.3 * sz); rg.strokeRect(s < 0 ? gx : gx - 5.5 * sx, H / 2 - 9.15 * sz, 5.5 * sx, 18.3 * sz); }
    const mr = onlineGuest() ? -1 : 1, P = (x, z) => [(x * mr + 55) * sx, (z * mr + 36) * sz];   // invitado: radar girado como su cámara
    const kc = view.kits || [], col = t => (kc[t] && kc[t].c1) || (t ? '#ff4b4b' : '#4d8dff');
    for (const p of players) {
      if (p === ctrl) continue;
      const [x, y] = P(p.x, p.z); rg.fillStyle = col(p.team); rg.strokeStyle = '#000a'; rg.lineWidth = 1;
      rg.beginPath(); rg.arc(x, y, 3.4, 0, 7); rg.fill(); rg.stroke();
    }
    if (ctrl) { const [x, y] = P(ctrl.x, ctrl.z); rg.fillStyle = col(ctrl.team); rg.strokeStyle = '#d5ff5f'; rg.lineWidth = 2.2; rg.beginPath(); rg.arc(x, y, 4.6, 0, 7); rg.fill(); rg.stroke(); }
    const [bx, by] = P(ball.x, ball.z); rg.fillStyle = '#fff'; rg.strokeStyle = '#000'; rg.lineWidth = 1; rg.beginPath(); rg.arc(bx, by, 2.8, 0, 7); rg.fill(); rg.stroke();
    sbTick(state);
    $('pw').style.height = (shootHeld ? shootPow * 100 : 0) + '%';
    $('sw').style.height = Math.round((ctrl ? ctrl.sta : 1) * 100) + '%';
    $('ppw').style.height = (passHeld ? passPow * 100 : 0) + '%';
    const att = ball.owner === ctrl, thr = att && setPiece === 'throw' && state === 'freeze';
    const guideBall=new THREE.Vector3(ball.x,ball.y,ball.z).project(camera);
    setControlGuideContext({attacking:att,incoming:!ball.owner&&ball.target===ctrl&&ball.last===ctrl?.team,restart:!!restart&&state==='freeze',throwing:thr,keeper:!!ctrl?.holdBall,passLong:passHeld&&passPow>=.42,passCharge:passHeld?passPow:null,shotCharge:shootHeld?shootPow:null,ball:guideBall.z<1?{x:(guideBall.x+1)*innerWidth/2,y:(1-guideBall.y)*innerHeight/2}:null});
    setTxt('b-pass', thr ? 'SACAR' : att ? (passHeld&&passPow>=.42?'PASE LARGO':'PASE') : 'CAMBIO');
    setTxt('b-shoot', thr ? 'LARGO' : att ? 'TIRO' : 'ENTRADA');
    setTxt('b-long', att ? 'AL HUECO' : 'PRESIÓN');
    setTxt('b-cross',att ? 'CENTRO' : 'CONTENER');
    setTxt('b-sprint', att ? 'SPRINT\nregate' : 'SPRINT');
  }
  let clockTxt = '';
  // ===== v100: marcador de retransmisión =====
  // reloj con la parte (1T/2T), barra de lo que va de parte, DESC./FINAL; tiempo añadido que sale del reloj;
  // tarjetas de estadísticas que salen bajo el marcador en los minutos 15, 30, 60 y 75 (si no hay un aviso)
  let sbHalf = '', sbFrac = -1, sbAdd = '', statT = 0, statDone = {}, statQ = null;
  const STAT_AT = [15, 30, 60, 75];
  function sbTick(state) {
    const ms = state === 'half' ? 'DESC.' : state === 'end' ? 'FINAL' : minuteStr();
    if (ms !== clockTxt) {
      clockTxt = ms; const [m, add] = ms.split('+'), ct = $('clockt');
      ct.textContent = /^\d/.test(m) ? m + "'" : m; $('clock').classList.toggle('word', !/^\d/.test(m));
      const a = add ? '+' + add : '';
      if (a !== sbAdd) { sbAdd = a; let em = $('clock').querySelector('em'); if (!em) { em = document.createElement('em'); $('clock').appendChild(em); } em.textContent = a; $('clock').classList.toggle('add', !!a); }
    }
    const h = (view.half || 1) === 1 ? '1T' : '2T'; if (h !== sbHalf) { sbHalf = h; $('sbhalf').textContent = h; }
    const f = Math.round((view.halfFrac || 0) * 200) / 200; if (f !== sbFrac) { sbFrac = f; $('clockbar').style.transform = 'scaleX(' + f + ')'; }
    if (state === 'play' && view.statRows && !view.isOnline) {
      const min = view.minute || 0, at = STAT_AT.find(x => min >= x && min < x + 3 && !statDone[x]);
      if (at != null) { statDone[at] = 1; statQ = at; }
      if (statQ != null && !$('ticker').classList.contains('on') && !$('sbgoals').classList.contains('on')) { showStat(statQ); statQ = null; }
    }
  }
  function showStat(at) {
    const rows = view.statRows(), kc = view.kits || [], el = $('statcard');
    const kind = at === 15 || at === 60 ? 'pos' : 'shots';
    let lab, a, b, wa;
    if (kind === 'pos') { const r = rows[0]; lab = 'POSESIÓN'; a = r[1]; b = r[2]; wa = parseInt(a) || 50; }
    else { const t = rows[1], o = rows[2]; lab = 'TIROS (A PUERTA)'; a = t[1] + ' (' + o[1] + ')'; b = t[2] + ' (' + o[2] + ')'; wa = (+t[1] + +t[2]) ? +t[1] / (+t[1] + +t[2]) * 100 : 50; }
    el.querySelector('small').textContent = lab;
    const bs = el.querySelectorAll('b'); bs[0].textContent = a; bs[1].textContent = b;
    const is = el.querySelectorAll('span i'); is[0].style.width = wa + '%'; is[1].style.width = (100 - wa) + '%';
    el.style.setProperty('--c0', (kc[0] && kc[0].c1) || '#4d8dff'); el.style.setProperty('--c1', (kc[1] && kc[1].c1) || '#ff4b4b');
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(statT); statT = setTimeout(() => el.classList.remove('on'), 5200);
  }
  // goleadores bajo el marcador unos segundos después de cada gol (como en la tele)
  let goalsT = 0;
  function showScorers() {
    const g = view.goals || [], el = $('sbgoals');
    for (const t of [0, 1]) {
      const by = {}; for (const x of g) if (x.team === t) (by[x.name || '—'] = by[x.name || '—'] || []).push(x.min + "'");
      $('sbg' + t).textContent = Object.entries(by).map(([n, m]) => n + ' ' + m.join(', ')).join(' · ');
    }
    el.classList.toggle('one', !g.some(x => x.team === 0) || !g.some(x => x.team === 1));
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(goalsT); goalsT = setTimeout(() => el.classList.remove('on'), 7000);
  }
  const txtCache = {};
  function setTxt(id, t) { if (txtCache[id] !== t) { txtCache[id] = t; $(id).querySelector('span').textContent=t; $(id).classList.toggle('long', Math.max(...t.split(/\s+/).map(l=>l.length)) > 7); } }   // v69: etiquetas largas (CONTENER) más pequeñas: antes se cortaban
  const tagV = new THREE.Vector3();
  function placeTag() {
    const { ctrl, shootHeld, shootPow, passHeld, passPow, setPiece, firstTime } = view;
    const el = $('tag'); if (el.classList.contains('hide')) return;
    tagV.set(ctrl.x, 2.65, ctrl.z).project(camera);
    el.style.left = ((tagV.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - tagV.y) / 2 * innerHeight) + 'px';
    if (el.dataset.p !== ctrl.name) { el.dataset.p = ctrl.name; el.querySelector('b').textContent = ctrl.name; el.querySelector('i').textContent = ctrl.ovr; }
    const lv = ctrl.sta > 0.6 ? 'hi' : ctrl.sta > 0.35 ? 'mid' : 'lo';
    if (el.dataset.s !== lv) { el.dataset.s = lv; el.className = 'st-' + lv; }
    const sw = Math.round((ctrl.sta ?? 1) * 50) * 2; if (el.dataset.w !== String(sw)) { el.dataset.w = sw; $('tagsta').firstElementChild.style.width = sw + '%'; }   // v98: resistencia bajo el nombre
    // barra de potencia encima del jugador mientras se mantiene TIRO o PASE (la del botón queda bajo el pulgar).
    // Tiro: verde → amarillo → rojo (al máximo puede irse por encima). Pase: corto = raso, pasada la marca = por alto.
    const held = ball.owner === ctrl && (shootHeld || passHeld), v = shootHeld ? shootPow : passPow, pb = $('powbar');
    pb.classList.toggle('hide', !held);
    if (held) {
      const kind = shootHeld ? (setPiece === 'throw' ? 'pase' : 'tiro') : 'pase';
      pb.dataset.k = kind; $('powfill').style.width = Math.round(v * 100) + '%';
      pb.dataset.z = kind === 'tiro' ? (v > 0.95 ? 'r' : v >= 0.55 && v <= 0.72 && setPiece !== 'throw' ? 'p' : v > 0.72 ? 'y' : 'g') : (v < 0.2 ? 'g' : 'b');   // v94: «p» = franja del golpeo perfecto
      $('powlbl').textContent = '';   // sin texto: el tipo de pase o tiro lo dice la flecha en el campo (antes ponía «POR ALTO» desde 0,2 aunque el pase salía raso hasta 0,42)
    }
    // acción preparada (se ejecuta una vez al llegar el balón o al recuperarse; se borra con pérdida, falta o saque)
    const q = firstTime && firstTime.p === ctrl ? { k: firstTime.kind, txt: 'DE PRIMERAS: ' + ({ pass: 'PASE', through: 'HUECO', shot: 'TIRO' })[firstTime.kind] }
      : view.queuedKind ? { k: view.queuedKind, txt: QUEUED[view.queuedKind] } : null, ql = $('qlbl');
    ql.classList.toggle('hide', !q);
    if (q && ql.dataset.src !== q.txt) { ql.dataset.src = q.txt; ql.textContent = q.txt; ql.dataset.k = q.k; }
  }
  let giT = null;
  function showGoalInfo(team, p, min) {
    const { clubs } = view;
    const el = $('goalinfo');
    el.innerHTML = `<img src="${crestURL(clubs[team], 48)}" alt=""><div><small>GOL · <span></span></small><b></b></div><i></i>`;   // v98: rótulo de gol como en la tele
    el.querySelector('span').textContent = clubs[team].short; el.querySelector('b').textContent = p ? p.name : clubs[team].name; el.querySelector('i').textContent = min + "'";
    el.style.setProperty('--tc', (view.kits && view.kits[team] && view.kits[team].c1) || '#d5ff5f');
    el.classList.add('on'); clearTimeout(giT); giT = setTimeout(() => el.classList.remove('on'), 3200);
  }
  function updateScore() {
    const { score } = view;
    const el = $('sc'), txt = score[0] + ' - ' + score[1], changed = el.dataset.s !== undefined && el.dataset.s !== txt;
    const prev = (el.dataset.s || '').split(' - ').map(Number);
    el.dataset.s = txt; el.innerHTML = `<span>${score[0]}</span><s>-</s><span>${score[1]}</span>`;   // v98: dos casillas
    if (changed) {
      // v100: el equipo que marca se enciende con su color y «GOL»; su número entra girando; luego salen los goleadores
      const sb = $('score'), up = [0, 1].filter(t => score[t] > (prev[t] || 0));
      sb.classList.remove('pop', 'g0', 'g1'); void sb.offsetWidth; sb.classList.add('pop'); for (const t of up) { sb.classList.add('g' + t); el.children[t * 2].classList.add('flip'); }
      clearTimeout(updateScore.t); updateScore.t = setTimeout(() => sb.classList.remove('g0', 'g1'), 2600);
      if (up.length) setTimeout(showScorers, 2700);
    }
  }

  function drawRestartPanel(ctx, visible, autoplay) {
    $('restart-panel').classList.toggle('hide',!visible);
    if(!visible)return;
    $('restart-label').textContent=ctx.rules.label;
    $('restart-help').textContent=ctx.phase==='stoppage'?'Juego detenido':ctx.phase==='formation'?'Recolocando los equipos…':ctx.team!==0||autoplay?'Saca el rival':ctx.phase==='setup'?'Preparando el saque…':ctx.phase==='windup'?'Lanzando…':ctx.kind==='throw'?'PASE corto · TIRO / CENTRO largo':'Elige dirección · PASE o TIRO';
    $('restart-receiver').textContent=ctx.selection?ctx.selection.name:'';
    $('restart-next').classList.toggle('hide',ctx.team!==0||!ctx.placed||ctx.phase==='formation'||ctx.phase==='windup');
    const wallOn=ctx.kind==='fk'&&ctx.team!==0&&!autoplay&&ctx.wallN>0&&ctx.phase!=='formation'&&ctx.phase!=='windup';   // v79: el que defiende elige la barrera
    $('restart-wall').classList.toggle('hide',!wallOn);if(wallOn)$('restart-wall-n').textContent=ctx.wallN;
    if(wallOn&&ctx.team!==0)$('restart-help').textContent='Falta del rival · toca 🧱 para cambiar la barrera';
  }

  function drawShootout() {
    const { shootout, clubs } = view;
    const el = $('pens'); if (!el) return;
    if (!shootout) { el.classList.add('hide'); return; }
    const row = t => { const m = shootout.marks[t]; let h = ''; for (let i = 0; i < Math.max(5, m.length); i++) h += `<i class="${m[i] === true ? 'g' : m[i] === false ? 'x' : ''}"></i>`; return h; };
    el.innerHTML = `<div><b>${esc(clubs[0].short)}</b>${row(0)}<em>${shootout.k[0]}</em></div><div><b>${esc(clubs[1].short)}</b>${row(1)}<em>${shootout.k[1]}</em></div>`;
    el.classList.remove('hide');
  }

  const rowsHTML = rows => `<tr><th>${esc(view.clubs[0].short)}</th><th></th><th>${esc(view.clubs[1].short)}</th></tr>` + rows.map(([k, a, b]) => `<tr><td>${a}</td><th>${k}</th><td>${b}</td></tr>`).join('');

  function go(id) {
    if (id === 'mym') { view.openMyTab('club'); return; }
    for (const s of SCREENS) $(s).classList.toggle('hide', s !== id);
    if (id === 'home') renderHome();
    if (id === 'setm') syncOpts();
    if (id === 'modesm') renderModes();
    if (id === 'carm') renderCareer();
    if (id === 'evm') renderEvents();
  }

  function renderHome() {
    const { selHome, selAway } = view;
    $('mycoinsm').textContent=My.coins.toLocaleString('es-ES');$('mygemsm').textContent=My.gems.toLocaleString('es-ES');
    // Mi Equipo
    const mc = My.club(), o = My.ovr(), se = My.season, dl = My.daily;
    $('home-mycrest').src = crestURL(mc, 96); $('home-myname').textContent = /^mi equipo$/i.test(mc.name.trim()) ? 'Tu club' : mc.name;   // v105: sin «MI EQUIPO» repetido
    $('home-mystars').textContent = '★'.repeat(starsOf(o)) + '☆'.repeat(5 - starsOf(o));
    $('t-my-sub').textContent = 'Media ' + o + ' · Química ' + My.chem;
    $('home-myinfo').innerHTML = `<li><span>División ${My.div}</span><b>${se.p ? My.pos + 'º · ' : ''}${se.pts} pts</b></li><li><span>Temporada</span><b>Partido ${Math.min(7, se.p + 1)} de 7</b></li><li><span>Objetivos de hoy</span><b>${dl.list.filter(x => x.done).length}/${dl.list.length}</b></li>${TOTW_ON ? `<li class="home-totw"><span>★ Equipo de la Semana</span><b>${My.totw.filter(x => x.got).length}/${My.totw.length}</b></li>` : ''}`;
    // partido rápido
    $('featured-home').src = crestURL(CLUBS[selHome], 96); $('featured-away').src = crestURL(CLUBS[selAway], 96);
    $('featured-names').textContent = CLUBS[selHome].short + ' contra ' + CLUBS[selAway].short;
    // modos: lo que tengas a medias
    const act = ['league', 'cup', 'champ'].map(k => [k, Comp.stateOf(k)]).filter(([, st]) => st && !st.done);
    $('home-modes-sub').textContent = act.length ? act.map(([k]) => COMP_NAME[k] + ': ' + ((Comp.use(k).next() || {}).label || '')).join(' · ') : 'Liga · Copa · Copa de Europa';
    // eventos
    const ev = Events.list(), left = ev.filter(e => !e.done);
    $('home-ev-coins').textContent = left.reduce((a, e) => a + e.reward, 0).toLocaleString('es-ES');
    $('home-ev-sub').textContent = (ev.length - left.length) + ' de ' + ev.length + ' retos de la semana';
    // v111: Reto Relámpago: récord de hoy (o aviso de que hay reto nuevo) y racha de días
    { const b = Blitz.load(), hoy = b.day === Blitz.today() && b.dayBest > 0;
      $('home-blitz-best').textContent = hoy ? 'Hoy: ' + b.dayBest.toLocaleString('es-ES') + ' pts' + (b.streakDays > 1 ? ' · 🔥' + b.streakDays : '') : 'Nuevo reto cada día'; }
    // plantillas: una estrella distinta cada día
    const st = starOfDay(), img = $('home-star');
    img.dataset.face = faceKey(st); $('home-star-name').textContent = st.name; $('home-star-pos').textContent = st.pos + ' · ' + CLUBS[st.club].short + ' · ' + st.ovr;
    faces($('t-squads'));
    renderNews(mc, o, se, dl, act, left, st);
    $('t-music').title=Music.error||('Rise to Glory · '+(Music.enabled?'Silenciar':'Activar música'));
    $('t-music').setAttribute('aria-label',$('t-music').title);$('t-music').setAttribute('aria-pressed',String(Music.enabled));$('t-music').dataset.muted=String(!Music.enabled);
  }
  // v99: noticias en directo en el inicio (lo que tienes a medias, el partido destacado, la estrella del día…)
  function renderNews(mc, o, se, dl, act, left, st) {
    const el = $('home-news-t'); if (!el) return;
    const { selHome, selAway } = view, items = [
      ['PARTIDO DESTACADO', CLUBS[selHome].name + ' vs ' + CLUBS[selAway].name],
      ['ESTRELLA DEL DÍA', st.name + ' · ' + st.ovr],
      ['MI EQUIPO', mc.name + ' · ' + o],
      ['OBJETIVOS DE HOY', dl.list.filter(x => x.done).length + '/' + dl.list.length],
      ['EVENTOS', left.reduce((a, e) => a + e.reward, 0).toLocaleString('es-ES') + ' 🪙'],
      ...act.map(([k]) => [COMP_NAME[k], (Comp.use(k).next() || {}).label || '']).filter(x => x[1]),
      ['TEMPORADA', se.pts + ' pts · ' + Math.min(7, se.p + 1) + '/7'],
    ];
    const one = items.map(([k, v]) => `<span><em>${esc(k)}</em>${esc(v)}</span>`).join('');
    const key = one; if (el.dataset.k === key) return; el.dataset.k = key;
    el.innerHTML = one + one;   // dos veces: la cinta da la vuelta sin salto
    el.style.setProperty('--dur', Math.max(28, items.length * 6) + 's');
  }
  let starPool = null;
  function starOfDay() {
    if (!starPool) { starPool = []; for (let i = 0; i < CLUBS.length; i++) for (const p of squad(i)) if (p.ovr >= 84) starPool.push(p); starPool.sort((a, b) => b.ovr - a.ovr); if (!starPool.length) starPool = [squad(0)[0]]; }
    const d = new Date(), k = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
    return starPool[k % starPool.length];
  }

  function renderSquads() {
    const { sqLg, sqClub } = view;
    const v = $('sqvview');
    if (sqClub == null) {
      $('sqvm').classList.remove('sqpitch'); $('sqv-title').textContent = 'Plantillas';
      const L = LEAGUES[sqLg], out = [];
      for (let i = L.from; i < L.to; i++) { const c = CLUBS[i], o = teamOvr(squad(i)); out.push(`<button class="clubbtn" data-sq="${i}"><img src="${crestURL(c, 48)}" alt=""><div><b>${esc(c.name)}</b><span>${'★'.repeat(starsOf(o))} ${o}</span></div></button>`); }
      v.innerHTML = `<div class="tabs" id="sqtabs">${LEAGUES.map((L, i) => `<button data-l="${i}" class="${i === sqLg ? 'on' : ''}">${esc(L.name)}</button>`).join('')}</div><div class="clubgrid">${out.join('')}</div>`;
      return;
    }
    const c = CLUBS[sqClub], list = squad(sqClub);
    $('sqvm').classList.add('sqpitch');
    $('sqv-title').textContent = c.name;
    v.innerHTML = `<div class="xiwrap sqv"><aside class="xiside"><img class="sqcrest" src="${crestURL(c, 96)}" alt=""><b>${esc(c.name)}</b><small>Media ${teamOvr(list)} · 4-4-2</small>
        <button class="cta" id="sqv-play">Jugar con ${esc(c.short)}</button></aside>
      ${pitchHTML(list.slice(0, 11), '4-4-2')}
      <aside class="subs"><h4>SUPLENTES <small>${list.length - 11}</small></h4><div class="subsgrid">${list.slice(11).map(p => miniCard(p)).join('')}</div></aside></div>`;
    faces(v);
  }

  function renderModes() {
    for (const k of ['league', 'cup', 'champ']) {
      const st = Comp.stateOf(k);
      $('hs-' + k).textContent = !st ? 'Empezar' : st.done ? (st.champion ? '🏆 Campeón' : 'Terminada') : (Comp.use(k).next() || {}).label || '';
    }
    $('hs-ach').textContent = Ach.count + ' de ' + ACH.length;
    { const c = Career.state, nx = Career.next(); $('hs-career').textContent = !c ? 'Empezar' : c.fired ? 'Despedido' : c.over ? 'Fin de temporada ' + c.season : 'T' + c.season + ' · ' + (nx ? nx.label : ''); }
    const ev = Events.list(); $('hs-events').textContent = ev.filter(e => e.done).length + ' de ' + ev.length + ' retos esta semana';
  }

  const DESC = {
    league: '8 equipos de la liga de tu club, todos contra todos a una vuelta (7 jornadas). Gana quien más puntos sume. Premio: hasta 1.500 monedas.',
    cup: '8 equipos, eliminatorias a partido único: cuartos, semifinal y final. Si hay empate, tanda de penaltis. Premio: 1.200 monedas.',
    champ: 'Tu club y los 15 mejores de las 5 ligas. Fase de grupos (4 grupos de 4, 3 jornadas, pasan los 2 primeros) y después cuartos, semifinal y final (empate = penaltis). Premio: 3.000 monedas.',
  };
  function renderComp() {
    const { compKind, selHome } = view;
    Comp.use(compKind);
    const st = Comp.state, v = $('compview');
    $('comp-title').textContent = COMP_NAME[compKind];
    const crest = (i, n = 28) => `<img src="${crestURL(CLUBS[i], n)}" alt="">`;
    if (!st) {
      v.innerHTML = `<p class="help">${DESC[compKind]}</p>
        <label class="compsel">Tu club <select id="comp-club">${CLUBS.map((c, i) => `<option value="${i}" ${i === selHome ? 'selected' : ''}>${esc(c.name)} (${c.rating})</option>`).join('')}</select></label>
        <button class="cta" id="comp-start">Empezar ${COMP_NAME[compKind].toLowerCase()}</button>`;
      return;
    }
    const nx = Comp.next();
    const tbl = (rows, cls = '', q = 0) => `<table class="ltable ${cls}"><tr><th>#</th><th class="l">Club</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts</th></tr>${rows.map((r, i) =>
      `<tr class="${r.id === st.me ? 'me' : ''}${i < q ? ' q' : ''}"><td>${i + 1}</td><td class="l">${crest(r.id, 20)} ${esc(q ? CLUBS[r.id].short : CLUBS[r.id].name)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.dg > 0 ? '+' : ''}${r.dg}</td><td><b>${r.pts}</b></td></tr>`).join('')}</table>`;
    const bracket = (rounds, names) => `<div class="bracket">${rounds.map((rd, i) => `<div class="rd"><small>${names[i]}</small>${rd.map(([a, b]) => `<div class="tie${a === st.me || b === st.me ? ' me' : ''}">${crest(a, 22)} ${esc(CLUBS[a].short)} <em>vs</em> ${crest(b, 22)} ${esc(CLUBS[b].short)}</div>`).join('')}</div>`).join('')}</div>`;
    let body = '';
    if (st.kind === 'league') body = `<div class="tblwrap">${tbl(Comp.table())}</div>`;
    else if (st.kind === 'cup') body = bracket(st.bracket, ['Cuartos', 'Semifinal', 'Final']);
    else body = (st.bracket.length ? bracket(st.bracket, ['Cuartos', 'Semifinal', 'Final']) : '')
      + `<div class="groups">${Comp.groupTables().map((t, i) => `<div><small>GRUPO ${GROUPS[i]}</small>${tbl(t, 'gt', 2)}</div>`).join('')}</div>`;
    const res = st.results.map(r => `<span>${esc(CLUBS[r.rival].short)} ${r.gf}-${r.ga}${r.pens ? ' (pen. ' + r.pens[0] + '-' + r.pens[1] + ')' : ''}</span>`).join('');
    const endTxt = st.kind === 'league' ? (st.pos === 1 ? '🏆 ¡Campeón de liga!' : 'Terminaste ' + st.pos + 'º') : st.champion ? '🏆 ¡Campeón de ' + COMP_NAME[st.kind].toLowerCase() + '!' : st.pos === 'grupos' ? 'Eliminado en la fase de grupos' : 'Eliminado';
    v.innerHTML = (st.done ? `<div class="compend">${endTxt}${st.prize ? `<small> · +${st.prize} monedas</small>` : ''}</div>`
        : `<div class="compnext">${crest(st.me, 40)}<div><small>${esc(nx.label)}</small><b>${esc(CLUBS[st.me].name)} vs ${esc(CLUBS[nx.rival].name)}</b></div>${crest(nx.rival, 40)}</div><button class="cta" id="comp-play">Jugar</button>`)
      + body + (res ? `<p class="help results">Tus partidos: ${res}</p>` : '') + `<button class="link" id="comp-quit">${st.done ? 'Nueva competición' : 'Abandonar'}</button>`;
  }

  function renderCareer() {
    const { selHome, carTab, carSel, carSign, carMsg } = view;
    const st = Career.state, v = $('carview');
    const crest = (i, n = 28) => `<img src="${crestURL(CLUBS[i], n)}" alt="">`;
    if (!st) {
      v.innerHTML = `<p class="help">Eres el entrenador. Cada temporada juegas una liga de 8 (7 jornadas) y una copa por eliminatorias. La directiva te pone un objetivo y su confianza sube o baja con tus resultados: si llega a 0, te despiden. Tus jugadores cumplen años: los jóvenes mejoran y los veteranos bajan. Con el presupuesto fichas en el mercado.</p>
        <label class="compsel">Tu club <select id="car-club">${CLUBS.map((c, i) => `<option value="${i}" ${i === selHome ? 'selected' : ''}>${esc(c.name)} (${c.rating})</option>`).join('')}</select></label>
        <button class="cta" id="car-start">Empezar carrera</button>`;
      return;
    }
    const head = `<div class="carhead">${crest(st.club, 44)}<div><b>${esc(CLUBS[st.club].name)}</b><small>Temporada ${st.season} · Presupuesto ${money(st.budget)}</small>
      <div class="conf"><i style="width:${st.conf}%;background:${st.conf > 55 ? '#3ddc84' : st.conf > 30 ? '#ffd23c' : '#ff6b6b'}"></i></div><small>Confianza de la directiva: ${st.conf}% · Objetivo: ${esc(st.obj.text)}</small></div></div>`;
    if (st.fired) {
      v.innerHTML = head + `<div class="compend">❌ Despedido en la temporada ${st.season}</div><p class="help">La directiva ha perdido la confianza. Puedes empezar otra carrera con el club que quieras.</p>${histHTML(st)}<button class="cta" id="car-new">Nueva carrera</button>`;
      return;
    }
    if (st.over && st.summary) {
      const m = st.summary, up = m.changes.filter(c => c.dv > 0).sort((a, b) => b.dv - a.dv), dn = m.changes.filter(c => c.dv < 0).sort((a, b) => a.dv - b.dv);
      v.innerHTML = head + `<div class="compend">${m.pos === 1 ? '🏆 ¡Campeón de liga!' : 'Liga: ' + m.pos + 'º'}${m.cupWon ? ' · 🏆 Copa' : ''}</div>
        <p class="help"><b>${m.ok ? '✅ Objetivo cumplido' : '❌ Objetivo no cumplido'}</b> (${esc(m.obj)}) · Premios: +${money(m.prize)}${m.top && m.top.goals ? ' · Máximo goleador: ' + esc(m.top.name) + ' (' + m.top.goals + ')' : ''}</p>
        <div class="carprog"><div><small>MEJORAN</small>${up.map(c => `<span>${esc(c.name)} <em class="up">+${c.dv} → ${c.ovr}</em></span>`).join('') || '<span>—</span>'}</div>
        <div><small>BAJAN</small>${dn.map(c => `<span>${esc(c.name)} <em class="dn">${c.dv} → ${c.ovr}</em></span>`).join('') || '<span>—</span>'}</div>
        <div><small>SE RETIRAN · CANTERA</small>${m.retired.map((n, i) => `<span>${esc(n)} → ${esc(m.youth[i])}</span>`).join('') || '<span>—</span>'}</div></div>
        <button class="cta" id="car-next">Empezar temporada ${st.season + 1}</button>`;
      return;
    }
    const unread = carTab === 'news' ? 0 : st.unread || 0;
    const tabs = `<div class="cartabs">${[['temp', 'Temporada'], ['news', 'Noticias' + (unread ? ` <i class="badge">${unread}</i>` : '')], ['plant', 'Plantilla'], ['merc', 'Mercado'], ['hist', 'Historial']].map(([k, n]) => `<button data-ctab="${k}" class="${carTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    // v54: decisión pendiente del mánager (oferta, prensa, plan) arriba de todo
    const pn = Career.pendingNews;
    const decHTML = pn ? `<div class="newsdec"><b>${pn.icon} ${esc(pn.title)}</b><small>${esc(pn.text)}</small><div>${pn.dec.map(([k, t]) => `<button class="cta sm" data-dec="${k}">${esc(t)}</button>`).join('')}</div></div>` : '';
    const mor = Career.morale, morTxt = `<span class="morale">Moral del vestuario <i><b style="width:${mor}%;background:${mor >= 60 ? '#3ddc84' : mor >= 40 ? '#ffd23c' : '#ff6b6b'}"></b></i> ${mor}</span>`;
    let body = '';
    if (carTab === 'temp') {
      const nx = Career.next();
      const tbl = `<table class="ltable"><tr><th>#</th><th class="l">Club</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts</th></tr>${Career.table().map((r, i) =>
        `<tr class="${r.id === st.club ? 'me' : ''}${i < st.obj.pos ? ' q' : ''}"><td>${i + 1}</td><td class="l">${crest(r.id, 20)} ${esc(CLUBS[r.id].name)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.dg > 0 ? '+' : ''}${r.dg}</td><td><b>${r.pts}</b></td></tr>`).join('')}</table>`;
      const cup = st.cupWon ? '🏆 Campeón de copa' : st.cupOut ? 'Eliminado de la copa' : ['Cuartos', 'Semifinal', 'Final'][st.cround] + ' de copa';
      const res = st.results.map(r => `<span>${r.cup ? '🏆 ' : ''}${esc(CLUBS[r.rival].short)} ${r.gf}-${r.ga}${r.pens ? ' (pen. ' + r.pens[0] + '-' + r.pens[1] + ')' : ''}</span>`).join('');
      const inj = st.squad.filter(p => p.inj > 0), low = st.squad.slice(0, 11).filter(p => !(p.inj > 0) && p.role !== 'GK' && (p.fit ?? 100) < 75);
      // v56: plan de entrenamiento de la semana
      const tr = Career.train, trHTML = `<div class="trainrow"><span>🏋️ Entrenamiento:</span>${[['fis', '💪 Físico', 'Cansan menos y recuperan antes'], ['tac', '📋 Táctico', '+1 a todo el equipo en el partido'], ['tec', '⚽ Técnica', 'Los jóvenes progresan']].map(([k, t, d]) => `<button data-train="${k}" class="${tr === k ? 'on' : ''}" title="${d}">${t}</button>`).join('')}</div>`;
      body = decHTML + morTxt + trHTML + (inj.length ? `<p class="help">🚑 Lesionados: ${inj.map(p => esc(p.name) + ' (' + p.inj + ')').join(', ')}</p>` : '') + (low.length ? `<p class="help">🔋 Cansados: ${low.map(p => esc(p.name) + ' ' + p.fit + '%').join(', ')}${low.some(p => p.fit < 65) ? ' · los de menos de 65% rotan' : ''}</p>` : '') + (nx ? `<div class="compnext">${crest(st.club, 40)}<div><small>${esc(nx.label)}</small><b>${esc(CLUBS[st.club].name)} vs ${esc(CLUBS[nx.rival].name)}</b></div>${crest(nx.rival, 40)}</div><button class="cta" id="car-play">Jugar</button>` : '')
        + `<div class="tblwrap">${tbl}</div><p class="help">Copa: ${cup}${res ? '<br>Tus partidos: ' + res : ''}</p>`;
    } else if (carTab === 'plant') {
      const sq = st.squad, tag = p => `<small class="age">${p.age} años · ${p.apps} PJ · ${p.goals} G</small>`;
      body = `<p class="help">Toca dos jugadores para cambiarlos de sitio (titular ↔ suplente). Los porteros sólo se cambian entre ellos.</p>
        <div class="carplant">${pitchHTML(sq, '4-4-2', { per: (i, p) => ({ sel: carSel === p.id }) })}<div class="bench">${sq.slice(11).map(p => miniCard(p, { sel: carSel === p.id })).join('')}</div></div>
        <div class="carlist">${sq.map(p => `<span><b>${p.pos}</b> ${flagHTML(p)} ${esc(p.name)} <em>${p.ovr}</em> ${tag(p)}</span>`).join('')}</div>`;
    } else if (carTab === 'merc') {
      const m = Career.market();
      if (carSign) {
        const inP = m.find(p => p.id === carSign);
        body = inP ? `<p class="help">¿A quién sustituye <b>${esc(inP.name)}</b> (${inP.pos}, ${inP.ovr}, ${money(inP.price)})? El que sale se vende por el 80 % de su valor.</p>
          <div class="bench">${st.squad.filter(p => (p.role === 'GK') === (inP.role === 'GK')).map(p => `<div class="mkt">${miniCard(p)}<small>venta ${money(+(valueOf(p) * 0.8).toFixed(1))}</small><button class="cta sm" data-out="${p.id}">Sale</button></div>`).join('')}</div>
          <button class="link" id="car-cancel">Cancelar</button>` : '';
      } else body = `<p class="help">Presupuesto: <b>${money(st.budget)}</b>. Las ofertas cambian cada temporada.</p>
        <div class="bench">${m.map(p => `<div class="mkt">${miniCard(p)}<small>${p.age} años · ${money(p.price)}</small><button class="cta sm" data-buy="${p.id}">Fichar</button></div>`).join('') || '<p class="help">No quedan ofertas esta temporada.</p>'}</div>`;
    } else if (carTab === 'news') {
      Career.readNews();
      body = decHTML + morTxt + `<div class="newslist">${Career.news.map(n => `<div class="newsit ${n.kind}"><span>${n.icon}</span><div><b>${esc(n.title)}</b><small>${esc(n.text)}</small>${n.result ? `<em>${esc(n.result)}</em>` : ''}</div></div>`).join('') || '<p class="help">Aún no hay noticias: juega el primer partido.</p>'}</div>`;
    } else body = histHTML(st);
    v.innerHTML = head + tabs + (carMsg ? `<p class="help carmsg">${esc(carMsg)}</p>` : '') + body + `<button class="link" id="car-quit">Abandonar carrera</button>`; view.carMsg = '';
    faces(v);
  }
  const histHTML = st => `<div class="carhist">${st.history.length ? st.history.map(h => `<span>Temporada ${h.season}: ${h.pos}º${h.cup ? ' · 🏆 Copa' : ''} ${h.ok ? '✅' : '❌'}</span>`).join('') : '<span>Aún no has terminado ninguna temporada.</span>'}</div>`;

  function showAchievements() {
    const l = Ach.list();
    $('achview').innerHTML = `<p class="help">${l.filter(a => a.done).length} de ${l.length} logros · ${Ach.played} partidos jugados. Cada logro da sus monedas una sola vez.</p><div class="achlist">${l.map(a => `<div class="ach${a.done ? ' done' : ''}"><span>${a.icon}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div><em>${a.done ? '✓' : a.coins ? '+' + a.coins : ''}</em></div>`).join('')}</div>`;
    go('achm');
  }

  function renderEvents() {
    const { selHome } = view;
    const list = Events.list();
    $('evview').innerHTML = `<p class="help">Retos de un partido. Cada uno da monedas de Mi Equipo la primera vez que lo superas cada semana (se renuevan el lunes).</p>
      <label class="compsel">Tu club <select id="ev-club">${CLUBS.map((c, i) => `<option value="${i}" ${i === selHome ? 'selected' : ''}>${esc(c.name)} (${c.rating})</option>`).join('')}</select></label>
      <div class="evlist">${list.map(e => `<div class="evc${e.done ? ' done' : ''}"><b>${e.icon} ${esc(e.name)}</b><small>${esc(e.desc)}</small><em>${e.done ? '✓ Superado esta semana' : '+' + e.reward + ' monedas'}</em><button class="cta" data-ev="${e.id}">Jugar</button></div>`).join('')}</div>`;
  }

  function renderTrain() {
    $('trlist').innerHTML = DRILLS.map((dr, i) => `<button class="drill" data-dr="${i}"><b>${esc(dr.name)}</b><small>${esc(dr.hint)}</small></button>`).join('');
  }

  function renderClubGrid(k) {
    const { gridLg } = view;
    if (k === 'rv') gridLg.rv = gridLg.rv || 0;
    $(k + 'tabs').innerHTML = LEAGUES.map((L, i) => `<button data-l="${i}" class="${i === gridLg[k] ? 'on' : ''}">${esc(L.name)}</button>`).join('');
    const L = LEAGUES[gridLg[k]], out = [];
    for (let i = L.from; i < L.to; i++) {
      const c = CLUBS[i], o = teamOvr(squad(i));
      out.push(`<button class="clubbtn" data-ci="${i}"><img src="${crestURL(c, 48)}" alt=""><div><b>${esc(c.name)}</b><span>${'★'.repeat(starsOf(o))} ${o}</span></div></button>`);
    }
    $(k + 'grid').innerHTML = out.join('');
  }

  function lineupPitchHTML(club, list, form, coach) {
    // v52: entrenador del equipo (estilo y nota; el plus que da a los jugadores)
    const b = coach ? coachBoost(coach.rating) : 0, S = coach && STYLES[coach.style];
    const ch = coach ? `<div class="coachrow" title="${esc(S.desc)}"><span class="cicon">🧑‍💼</span><b>${esc(coach.name)}</b><span class="cstyle">${S.icon} ${S.name}</span><span class="crat">${coach.rating}${b ? ` <i>${b > 0 ? '+' : ''}${b}</i>` : ''}</span></div>${coach.note ? `<div class="coachnote">📋 ${esc(form)} · ${esc(coach.note)}</div>` : `<div class="coachnote">📋 ${esc(form)}</div>`}` : '';
    return `<h4><img src="${crestURL(club, 48)}" alt="">${esc(club.name)}<em class="lovr">${teamOvr(list)}</em></h4>${ch}<div class="prepitch">${pitchHTML(list, FORMS[form] ? form : '4-4-2', { small: true })}</div>`;
  }
  const coachOf = (club, my) => my ? hireable(My.data.coach) : coachFor(Math.max(0, CLUBS.indexOf(club)), club.rating || 72);

  function openPrem(back) {
    const { mode, selHome, selAway, userForm, MATCH_SECONDS } = view;
    view.premBack = back;
    const h = mode === 'my' ? { club: My.club(), list: My.lineup() } : mode === 'career' && Career.state ? { club: Career.club(), list: Career.squad() } : { club: CLUBS[selHome], list: squad(selHome) };
    const a = { club: CLUBS[selAway], list: squad(selAway) };
    // v56: cada equipo con la formación de su entrenador (la tuya, la elegida o "Del entrenador") y su once colocado
    const f0 = view.formFor(0), f1 = view.formFor(1);
    $('lu0').innerHTML = lineupPitchHTML(h.club, mode === 'my' ? h.list : view.arrangeXI(h.list, f0), f0, coachOf(h.club, mode === 'my')); $('lu1').innerHTML = lineupPitchHTML(a.club, view.arrangeXI(a.list, f1), f1, coachOf(a.club, false));
    faces($('lu0')); faces($('lu1'));
    $('pmvs').innerHTML = `<img src="${crestURL(h.club, 64)}" alt=""><span>VS</span><img src="${crestURL(a.club, 64)}" alt="">`;
    for (const x of $('dur').children) x.classList.toggle('on', +x.dataset.m * 60 === MATCH_SECONDS);
    go('prem');
  }

  function renderSubs() {
    const { teams, subsLeft, subSel, formName0, benches } = view;
    const t = 0, bySlot = []; for (const p of teams[t]) bySlot[p.idx] = p;
    const info = bySlot.map(p => p && { ...p.info, ovr: p.ovr, name: p.name });
    $('subinfo').textContent = `Quedan ${subsLeft[t]} cambios · ` + (subSel ? (subSel.team != null ? `Sale ${subSel.name}: toca quién entra o a quién le cambias el puesto` : `Entra ${subSel.name}: toca a quién sustituye`) : 'Toca un jugador');
    const per = (i, x) => ({ sel: subSel && bySlot[i] === subSel, sta: bySlot[i] ? bySlot[i].sta : null, warn: bySlot[i] && bySlot[i].sta < 0.35 });
    $('subview').innerHTML = `<div class="xiwrap subx"><div>${pitchHTML(info, formName0, { per })}</div>
      <aside class="subs"><h4>SUPLENTES <small>${benches[t].length}</small></h4><div class="subsgrid">${benches[t].map(b => miniCard(b, { sel: subSel === b, sta: 1 })).join('') || '<p class="help">Sin suplentes</p>'}</div></aside></div>`;
    faces($('subview'));
  }

  const VOICES = { duo: 'Toni y Rafa', off: 'No' };   // v102: los dos comentaristas

  // Celebraciones: la favorita (ajustes) o, justo tras marcar, la que elijas con los botones
  const CELES = ['Brazos arriba', 'De rodillas', 'Brazos en cruz', 'Saludo', 'Rodillazo', 'Avión', 'Al cielo', 'Puño y salto'];
  let celePref = -1;
  function bindCelebrations() {
    try { celePref = +(localStorage.getItem('gl_cele') ?? -1); } catch (_) {}
    if (!(celePref >= -1 && celePref < CELES.length)) celePref = -1;
    $('o-cele').onclick = () => { celePref = celePref + 1 >= CELES.length ? -1 : celePref + 1; try { localStorage.setItem('gl_cele', celePref); } catch (_) {} syncOpts(); };
  }

  function syncOpts() {
    const { vibOn, quality } = view;
    const T = (id, on, txt) => { $(id).textContent = txt; $(id).classList.toggle('on', on); };
    T('o-cele', celePref >= 0, celePref < 0 ? 'Aleatoria' : CELES[celePref]);
    T('o-snd', Sound.on, Sound.on ? 'Sí' : 'No');
    T('o-voice', Sound.voice !== 'off', VOICES[Sound.voice]);
    T('o-mus',Music.enabled,Music.enabled?'Sí':'No');
    $('o-musvol').value=Math.round(Music.opts.vol*100);$('o-mus-volume').textContent=Math.round(Music.opts.vol*100)+'%';
    T('o-musm', !!Music.opts.match, Music.opts.match ? 'Sí' : 'No');
    T('o-vib', vibOn, vibOn ? 'Sí' : 'No');
    T('o-cine', view.cineOn, view.cineOn ? 'Sí' : 'No');
    if (NATIVE) T('o-notif', Native.on, Native.on ? 'Sí' : 'No');
    T('o-q', true, QNAME[quality]);
    T('o-fps', view.fpsOn, view.fpsOn ? 'Sí' : 'No');
    T('o-perf', view.perfOn, view.perfOn ? 'Sí' : 'No');
    T('o-cap', true, view.fpsCapName);
    const J = view.joyOpts;
    for (const [id, k] of [['o-joy', 'mode'], ['o-sens', 'sens'], ['o-dead', 'dead'], ['o-scheme', 'scheme']]) { const [n, d] = JOY_TXT[k][J[k]]; T(id, true, n); $(id + '-d').textContent = d; }
    T('o-rim', J.rim, J.rim ? 'Sí' : 'No');
  }

  function setScoreboard() {
    const { kits } = view;
    for (const t of [0, 1]) {
      const el = $('sb' + t), k = kits[t];
      el.textContent = shortOf(t); el.style.background = ''; el.style.color = '';
      $('sbt' + t).style.setProperty('--tc', k.c1); $('sbt' + t).dataset.gol = tx('GOL');   // v98: franja con el color de la camiseta y el escudo al lado
      const cr = $('sbc' + t); if (cr && view.clubs && view.clubs[t]) cr.src = crestURL(view.clubs[t], 48);
    }
    // v100: pestaña de la competición y entrada animada del marcador al empezar
    const md = view.mode, ck = view.compKind;
    $('sbcomp').textContent = view.isOnline ? 'ONLINE' : md === 'league' ? 'LIGA' : md === 'cup' ? 'COPA' : md === 'champ' ? 'COPA DE EUROPA' : md === 'career' ? (ck === 'cup' ? 'COPA · CARRERA' : 'LIGA · CARRERA')
      : md === 'my' ? 'MI EQUIPO' : md === 'event' ? 'EVENTO' : md === 'train' ? 'ENTRENAMIENTO' : 'AMISTOSO';
    statDone = {}; statQ = null; clockTxt = ''; sbHalf = ''; sbFrac = -1; sbAdd = ''; $('statcard').classList.remove('on'); $('sbgoals').classList.remove('on');
    const sb = $('score'); sb.classList.remove('intro', 'g0', 'g1'); void sb.offsetWidth; sb.classList.add('intro');
  }

  function renderPick() {
    const { selHome, selAway } = view;
    for (const t of [0, 1]) {
      const ci = t === 0 ? selHome : selAway, c = CLUBS[ci], sq = squad(ci), lr = lineRatings(sq), el = $('pk' + t), o = teamOvr(sq);
      el.querySelector('img').src = crestURL(c, 96);
      el.querySelector('b').textContent = c.name;
      el.querySelector('.stars').textContent = '★'.repeat(starsOf(o)) + '☆'.repeat(5 - starsOf(o));
      el.querySelector('.ovr').textContent = o;
      el.querySelector('.lines').textContent = `ATQ ${lr.atq} · MED ${lr.med} · DEF ${lr.def}`;
      el.querySelector('.lg').textContent = LEAGUES[c.league].name + ' ⇄';
      const top = sq.slice(0, 11).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 3);
      el.querySelector('.keys').innerHTML = '⭐ ' + top.map(p => `<em>${p.ovr}</em> ${flagHTML(p)}${esc(p.name)}`).join(' · ');
    }
    renderHome();
    try { localStorage.setItem('gl_home', selHome); localStorage.setItem('gl_away', selAway); } catch (e) {}
  }

  function showSquad(t) {
    const { selHome, selAway } = view;
    const ci = t === 0 ? selHome : selAway, sq = squad(ci);
    $('sqtitle').textContent = CLUBS[ci].name;
    $('sqtable').innerHTML = '<tr><th>Pos</th><th class="l">Jugador <small>(toca ✎ para renombrar)</small></th><th>Media</th><th>VEL</th><th>TIR</th><th>PAS</th><th>REG</th><th>DEF</th><th>FIS</th></tr>' +
      sq.map((p, i) => `<tr class="${i === 11 ? 'sub' : ''}"><td>${p.pos}</td><td class="l">${p.num} · ${flagHTML(p)} <span class="nm">${esc(p.name)}</span></td><td><b>${p.ovr}</b></td><td>${p.pac}</td><td>${p.pos === 'POR' ? p.gk : p.sho}</td><td>${p.pas}</td><td>${p.dri}</td><td>${p.def}</td><td>${p.sta}</td></tr>`).join('');
    $('squadm').classList.remove('hide');
  }

  let netPill = null;
  function netMsg(t) { if (!netPill) { netPill = document.createElement('div'); netPill.id = 'netpill'; document.body.appendChild(netPill); } netPill.textContent = t; netPill.style.display = t ? '' : 'none'; }
  function onStatus(t, err) { const e = $('on-status'); e.textContent = t || ''; e.classList.toggle('err', !!err); }

  return {
    flash, showShareGoal, drawHUD, placeTag, showGoalInfo, updateScore, drawShootout, rowsHTML,
    go, renderHome, renderSquads, renderModes, renderComp, renderCareer, showAchievements,
    renderEvents, renderTrain, renderClubGrid, openPrem, renderSubs, bindCelebrations, syncOpts,
    setScoreboard, renderPick, showSquad, netMsg, onStatus, drawRestartPanel,
    get celePref() { return celePref; },
  };
}
