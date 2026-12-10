// Audio: comentarista grabado (dos voces), ambiente de estadio y efectos.
// Todo pasa por "master" para poder silenciarlo de golpe.
let ac = null, master = null, crowdGain = null, crowdSrc = null, lines = null, allLines = null;
const buf = {};
let soundOn = true, voice = 'a';          // 'a' Clásico, 'b' Épico, 'off'
let speaking = null, speakPrio = 0, lastKey = {}, lastIdx = {};
try { soundOn = localStorage.getItem('gl_snd') !== '0'; voice = localStorage.getItem('gl_voz') || 'a'; } catch (e) {}

async function load(name, url) {
  if (buf[name]) return buf[name];
  try {
    const r = await fetch(url); if (!r.ok) return null;
    const ab = await r.arrayBuffer();
    buf[name] = await new Promise((res, rej) => ac.decodeAudioData(ab, res, rej));
    return buf[name];
  } catch (e) { return null; }
}
async function loadVoice() {
  if (voice === 'off' || !ac) return;
  if (!allLines) { try { allLines = await (await fetch('assets/voz/lines.json')).json(); } catch (e) { allLines = {}; } }
  lines = allLines[voice] || {};
  // primero lo importante (goles, árbitro), luego el resto, de 6 en 6 para no saturar el móvil
  const keys = Object.keys(lines).sort((a, b) => (/goal|team|save|kickoff|^k_/.test(b) ? 1 : 0) - (/goal|team|save|kickoff|^k_/.test(a) ? 1 : 0));
  const list = []; for (const k of keys) for (let i = 0; i < lines[k]; i++) list.push([`${voice}/${k}${i}`, `assets/voz/${voice}/${k}${i}.mp3`]);
  for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(([n, u]) => load(n, u)));
}
function play(b, gain = 1, rate = 1, dest = master) {
  if (!ac || !b) return null;
  const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
  const g = ac.createGain(); g.gain.value = gain; s.connect(g).connect(dest); s.start();
  return s;
}

// v51: efectos sintetizados (sin ficheros): palo, red, choques, plancha, cabezazo, guante, aplausos, pitos del
// público, bote, clics del menú y brillo de sobre. Cada receta es una mezcla corta de ruido filtrado y osciladores.
let noiseBuf = null, baseCrowd = 0.35, uiLast = 0;
function noise() {
  if (noiseBuf) return noiseBuf;
  const n = ac.sampleRate * 2; noiseBuf = ac.createBuffer(1, n, ac.sampleRate); const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return noiseBuf;
}
// ruido filtrado con envolvente: tipo de filtro, frecuencia, Q, ganancia, ataque, caída, retardo
function nz(type, f, q, g, a, d, t0 = 0, f2 = null) {
  const t = ac.currentTime + t0, s = ac.createBufferSource(); s.buffer = noise(); s.loop = true;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q; if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  const e = ac.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  s.connect(fl).connect(e).connect(master); s.start(t, Math.random()); s.stop(t + a + d + 0.05);
}
// oscilador con caída: forma, frecuencia inicial y final, ganancia, ataque, caída, retardo
function osc(type, f, f2, g, a, d, t0 = 0) {
  const t = ac.currentTime + t0, o = ac.createOscillator(), e = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f, t); if (f2 && f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  o.connect(e).connect(master); o.start(t); o.stop(t + a + d + 0.05);
}
const FX = {
  post(k = 1) {   // metal: parciales inarmónicos con caída larga + golpe seco
    nz('lowpass', 900, 0.7, 0.5 * k, 0.002, 0.08);
    for (const [f, g, d] of [[392, 0.22, 1.1], [1046, 0.14, 0.8], [1688, 0.1, 0.55], [2417, 0.07, 0.4], [3301, 0.04, 0.3]]) osc('sine', f, f * 0.995, g * k, 0.003, d);
  },
  net() { nz('bandpass', 2600, 0.8, 0.35, 0.02, 0.45, 0, 1200); nz('lowpass', 300, 0.7, 0.3, 0.01, 0.2); },   // la red al recibir el balón
  thud(k = 1) { osc('sine', 120, 45, 0.5 * k, 0.004, 0.16); nz('lowpass', 600, 0.6, 0.35 * k, 0.003, 0.1); },   // choque de cuerpos
  slide() { nz('bandpass', 1500, 0.5, 0.18, 0.05, 0.42, 0, 500); },   // plancha sobre el césped
  head() { osc('sine', 210, 120, 0.4, 0.003, 0.09); nz('highpass', 1800, 0.7, 0.15, 0.002, 0.05); },
  glove() { nz('bandpass', 900, 1.2, 0.45, 0.003, 0.12); osc('sine', 160, 80, 0.3, 0.003, 0.1); },   // balón contra los guantes
  bounce(k = 0.5) { osc('sine', 95, 60, 0.25 * k, 0.003, 0.08); nz('lowpass', 400, 0.7, 0.12 * k, 0.002, 0.05); },
  applause(dur = 2.5, k = 1) {   // muchas palmadas: ruido con golpes aleatorios
    for (let i = 0; i < dur * 45; i++) nz('bandpass', 1400 + Math.random() * 1600, 1.4, (0.05 + Math.random() * 0.06) * k, 0.002, 0.05 + Math.random() * 0.04, Math.random() * dur * (0.6 + 0.4 * Math.random()));
  },
  boo(dur = 2) {   // pitos del público: silbidos agudos desafinados con vibrato
    for (let i = 0; i < 14; i++) { const t = Math.random() * 0.5, f = 1800 + Math.random() * 1400, o = ac.createOscillator(), e = ac.createGain(), lf = ac.createOscillator(), lg = ac.createGain();
      o.frequency.value = f; lf.frequency.value = 5 + Math.random() * 4; lg.gain.value = 30 + Math.random() * 50; lf.connect(lg).connect(o.frequency);
      const t0 = ac.currentTime + t; e.gain.setValueAtTime(0.0001, t0); e.gain.exponentialRampToValueAtTime(0.018, t0 + 0.15); e.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * (0.5 + Math.random() * 0.5));
      o.connect(e).connect(master); o.start(t0); lf.start(t0); o.stop(t0 + dur + 0.1); lf.stop(t0 + dur + 0.1); }
    nz('bandpass', 400, 0.6, 0.12, 0.2, dur * 0.8);   // murmullo grave de enfado
  },
  click() { osc('sine', 1300, 900, 0.09, 0.002, 0.05); },
  whoosh() { nz('bandpass', 600, 1.5, 0.12, 0.08, 0.22, 0, 2400); },
  sparkle() { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => osc('triangle', f, f, 0.08, 0.005, 0.35, i * 0.06)); nz('highpass', 6000, 0.7, 0.05, 0.05, 0.5); },
  coin() { osc('square', 988, 988, 0.05, 0.002, 0.07); osc('square', 1319, 1319, 0.05, 0.002, 0.25, 0.07); },
};

export const Sound = {
  // efecto sintetizado por nombre (ver FX)
  fx(name, ...a) { if (!ac || !master || !FX[name] || ac.state !== 'running') return; try { FX[name](...a); } catch (e) {} },
  // clic de interfaz con un mínimo de 60 ms entre clics
  ui(name = 'click') { const t = performance.now(); if (t - uiLast < 60) return; uiLast = t; this.fx(name); },
  // nivel de fondo del público según la jugada (0,3 tranquilo … 0,6 ocasión clara); el griterío vuelve a este nivel
  tension(k) { if (!crowdGain || !ac) return; const lv = 0.3 + 0.3 * Math.max(0, Math.min(1, k)); if (Math.abs(lv - baseCrowd) < 0.02) return; baseCrowd = lv;
    const t = ac.currentTime; if (crowdGain._busyTo > t) return; crowdGain.gain.cancelScheduledValues(t); crowdGain.gain.setValueAtTime(crowdGain.gain.value, t); crowdGain.gain.linearRampToValueAtTime(lv, t + 0.8); },
  get on() { return soundOn; }, get voice() { return voice; }, get speaking() { return !!speaking; },
  init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = soundOn ? 1 : 0; master.connect(ac.destination);
    crowdGain = ac.createGain(); crowdGain.gain.value = 0.35; crowdGain.connect(master);
    load('crowd', 'assets/sfx/crowd.mp3').then(b => { if (b && !crowdSrc) { crowdSrc = ac.createBufferSource(); crowdSrc.buffer = b; crowdSrc.loop = true; crowdSrc.connect(crowdGain); crowdSrc.start(); } });
    for (const n of ['roar', 'ooh', 'whistle', 'whistle3', 'kick']) load(n, `assets/sfx/${n}.mp3`);
    loadVoice();
  },
  setSound(on) { soundOn = on; try { localStorage.setItem('gl_snd', on ? '1' : '0'); } catch (e) {} if (master) master.gain.value = on ? 1 : 0; },
  setVoice(v) { voice = v; try { localStorage.setItem('gl_voz', v); } catch (e) {} loadVoice(); },
  kick(power) {
    if (!ac) return;
    if (buf.kick) { play(buf.kick, 0.25 + power * 0.75, 0.85 + power * 0.35); return; }
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, ac.currentTime); o.frequency.exponentialRampToValueAtTime(50, ac.currentTime + 0.08);
    g.gain.setValueAtTime(0.4 * power + 0.1, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.1);
    o.connect(g).connect(master); o.start(); o.stop(ac.currentTime + 0.12);
  },
  whistle(n = 1) { if (!ac) return; play(n >= 3 ? buf.whistle3 : buf.whistle, 0.55); if (n === 2) setTimeout(() => play(buf.whistle, 0.55), 450); },
  roar() { if (!ac) return; play(buf.roar, 0.9); this.crowd(0.6, 5); },
  ooh() { if (!ac) return; play(buf.ooh, 0.7); },
  crowd(level, dur) {
    if (!crowdGain) return; const t = ac.currentTime; crowdGain.gain.cancelScheduledValues(t);
    crowdGain.gain.setValueAtTime(crowdGain.gain.value, t); crowdGain.gain.linearRampToValueAtTime(level, t + 0.3); crowdGain.gain.linearRampToValueAtTime(baseCrowd, t + dur); crowdGain._busyTo = t + dur;
  },
  // Comentarista. prio: 1 jugadas, 2 árbitro, 3 goles. "then" encadena otra frase.
  say(key, prio = 1, then = null, idx = null) {
    if (!ac || voice === 'off' || !lines || !lines[key]) return false;
    const now = performance.now();
    if (speaking && prio <= speakPrio) return false;
    if (prio === 1 && now - (lastKey[key] || 0) < 4000) return false;
    let i = idx;
    if (i === null) { const n = lines[key]; i = (Math.random() * n) | 0; if (n > 1 && i === lastIdx[key]) i = (i + 1) % n; }
    if (i >= lines[key]) i = lines[key] - 1;
    const b = buf[`${voice}/${key}${i}`]; if (!b) return false;
    if (speaking) { try { speaking.stop(); } catch (e) {} }
    lastKey[key] = now; lastIdx[key] = i;
    const s = play(b, 1.15); speaking = s; speakPrio = prio;
    if (crowdGain) this.crowd(0.26, 0.1);
    s.onended = () => { if (speaking === s) { speaking = null; speakPrio = 0; if (then) this.say(then[0], 4, null, then[1]); } };
    return true;
  },
};
