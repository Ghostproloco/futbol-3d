// Audio: comentarista grabado (dos voces), ambiente de estadio y efectos.
// Todo pasa por "master" para poder silenciarlo de golpe.
import { isEN } from './i18n.js';
let ac = null, master = null, crowdGain = null, crowdSrc = null, lines = null, allLines = null;
const buf = {};
// v102: dos comentaristas que hablan entre ellos: el narrador (carpeta n) canta la jugada y el analista (carpeta c,
// frases que empiezan por c_) opina después. Sustituyen a las voces de antes ('a' Clásico y 'b' Épico).
let soundOn = true, voice = 'duo';        // 'duo' o 'off'
let speaking = null, speakPrio = 0, lastKey = {}, lastIdx = {}, keyDir = {};
try { soundOn = localStorage.getItem('gl_snd') !== '0'; voice = localStorage.getItem('gl_voz') === 'off' ? 'off' : 'duo'; } catch (e) {}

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
  // narrador + analista (en inglés, si algún día se graban, irían en n_en y c_en; si no, se usan las españolas)
  const dn = isEN && allLines.n_en ? 'n_en' : 'n', dc = isEN && allLines.c_en ? 'c_en' : 'c';
  lines = {}; keyDir = {};
  for (const [d, src] of [[dn, allLines[dn] || {}], [dc, allLines[dc] || {}]]) for (const k in src) { lines[k] = src[k]; keyDir[k] = d; }
  // primero lo importante (goles, árbitro), luego el resto, de 6 en 6 para no saturar el móvil
  const keys = Object.keys(lines).sort((a, b) => (/goal|team|save|kickoff|^k_/.test(b) ? 1 : 0) - (/goal|team|save|kickoff|^k_/.test(a) ? 1 : 0));
  const list = []; for (const k of keys) for (let i = 0; i < lines[k]; i++) list.push([`${keyDir[k]}/${k}${i}`, `assets/voz/${keyDir[k]}/${k}${i}.mp3`]);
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

// v54: himno original de la Copa de Europa (sintetizado, composición propia): coro "ah" (sierras desafinadas por dos
// filtros de formante), metales con la melodía, timbales y reverberación. ~20 s; devuelve una función para pararlo.
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
// acordes (notas MIDI) y melodía: dos notas por acorde; el último acorde se mantiene
const ANTHEM = [
  [[50, 57, 62, 66], [69, 74]], [[47, 59, 62, 66], [78, 74]], [[43, 59, 62, 67], [71, 74]], [[45, 57, 61, 64], [76, 73]],
  [[50, 57, 62, 66], [69, 78]], [[42, 57, 61, 66], [81, 78]], [[43, 59, 62, 67], [79, 71]], [[45, 57, 61, 64], [73, 76]],
  [[47, 59, 62, 66], [74, 78]], [[43, 59, 62, 67], [79, 76]], [[45, 57, 61, 64], [76, 73]], [[38, 57, 62, 66, 69], [74]],
];
let reverb = null;
function hall() {
  if (reverb) return reverb;
  const n = ac.sampleRate * 2.6, ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
  reverb = ac.createConvolver(); reverb.buffer = ir; const g = ac.createGain(); g.gain.value = 0.55; reverb.connect(g).connect(master); return reverb;
}
function anthem(vol = 1) {
  const t0 = ac.currentTime + 0.05, BAR = 1.62, out = ac.createGain(); out.gain.value = 0.8 * vol;
  out.connect(master); out.connect(hall());
  const nodes = [];
  const env = (g, a, peak, t, len, rel = 0.6) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + len - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + len + rel); };
  // coro: cada voz, tres sierras desafinadas → formantes de "a" (≈ 730 y 1090 Hz) con vibrato lento
  const choir = ac.createGain(); choir.gain.value = 0.9;
  const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 730; f1.Q.value = 4;
  const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1090; f2.Q.value = 5;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
  choir.connect(f1).connect(out); choir.connect(f2).connect(out); choir.connect(lp); const lpg = ac.createGain(); lpg.gain.value = 0.25; lp.connect(lpg).connect(out);
  const vib = ac.createOscillator(), vibG = ac.createGain(); vib.frequency.value = 5.2; vibG.gain.value = 4; vib.connect(vibG); vib.start(t0); nodes.push(vib);
  ANTHEM.forEach(([ch, mel], i) => {
    const t = t0 + i * BAR, last = i === ANTHEM.length - 1, len = last ? 3.4 : BAR + 0.05, swell = 0.5 + 0.5 * (i / (ANTHEM.length - 1));
    for (const m of ch) for (const det of [-7, 0, 7]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = mtof(m + 12 * (m < 48 ? 1 : 0)); o.detune.value = det; vibG.connect(o.detune);
      env(g, last ? 0.4 : 0.25, (m < 48 ? 0.035 : 0.05) * swell, t, len, last ? 1.6 : 0.35); o.connect(g).connect(choir); o.start(t); o.stop(t + len + 1.8); nodes.push(o);
    }
    // bajo de cuerda y timbal en cada parte fuerte
    { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = mtof(ch[0] - 12); env(g, 0.08, 0.22 * swell, t, len, 0.5); o.connect(g).connect(out); o.start(t); o.stop(t + len + 1); nodes.push(o); }
    if (i % 2 === 0 || last) for (const [dt, k] of last ? [[0, 1], [0.18, 0.7], [0.36, 1.2]] : [[0, 0.8]]) {
      const tt = t + dt, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(mtof(ch[0] - 12) * 1.5, tt); o.frequency.exponentialRampToValueAtTime(mtof(ch[0] - 12), tt + 0.25);
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.5 * k * swell, tt + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.9); o.connect(g).connect(out); o.start(tt); o.stop(tt + 1); nodes.push(o);
    }
    // metales: melodía con ataque brillante (filtro que abre y cierra)
    mel.forEach((m, j) => {
      const tt = t + j * BAR / 2, ln = last ? 3.2 : BAR / 2, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = o2.frequency.value = mtof(m); o2.detune.value = 5; f.type = 'lowpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(500, tt); f.frequency.exponentialRampToValueAtTime(3200 * (0.7 + 0.3 * swell), tt + 0.07); f.frequency.exponentialRampToValueAtTime(1300, tt + 0.4);
      env(g, 0.04, 0.09 * (0.6 + 0.4 * swell), tt, ln, last ? 1.5 : 0.18); o.connect(f); o2.connect(f); f.connect(g).connect(out);
      o.start(tt); o2.start(tt); o.stop(tt + ln + 1.6); o2.stop(tt + ln + 1.6); nodes.push(o, o2);
    });
  });
  const total = ANTHEM.length * BAR + 3.4;
  return { dur: total, stop() { const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 0.8); setTimeout(() => { for (const n of nodes) try { n.stop(); } catch (e) {} out.disconnect(); }, 900); } };
}
let anthemNow = null;

export const Sound = {
  // v54: himno de la Copa de Europa (para en stopAnthem o al acabar)
  anthem(vol = 1) { if (!ac || !master || ac.state !== 'running') return 0; this.stopAnthem(); try { anthemNow = anthem(vol); return anthemNow.dur; } catch (e) { return 0; } },
  stopAnthem() { if (anthemNow) { anthemNow.stop(); anthemNow = null; } },
  // efecto sintetizado por nombre (ver FX)
  fx(name, ...a) { if (!ac || !master || !FX[name] || ac.state !== 'running') return; try { FX[name](...a); } catch (e) {} },
  // clic de interfaz con un mínimo de 60 ms entre clics
  ui(name = 'click') { const t = performance.now(); if (t - uiLast < 60) return; uiLast = t; this.fx(name); },
  // nivel de fondo del público según la jugada (0,3 tranquilo … 0,6 ocasión clara); el griterío vuelve a este nivel
  tension(k) { if (!crowdGain || !ac) return; const lv = 0.3 + 0.3 * Math.max(0, Math.min(1, k)); if (Math.abs(lv - baseCrowd) < 0.02) return; baseCrowd = lv;
    const t = ac.currentTime; if (crowdGain._busyTo > t) return; crowdGain.gain.cancelScheduledValues(t); crowdGain.gain.setValueAtTime(crowdGain.gain.value, t); crowdGain.gain.linearRampToValueAtTime(lv, t + 0.8); },
  get on() { return soundOn; }, get voice() { return voice; }, get speaking() { return !!speaking; },
  init() {
    // iPhone: tras una llamada o una alarma Safari deja el audio en 'interrupted' (no 'suspended'); se reanuda con cualquier toque
    if (ac) { if (ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = soundOn ? 1 : 0; master.connect(ac.destination);
    crowdGain = ac.createGain(); crowdGain.gain.value = 0.35; crowdGain.connect(master);
    load('crowd', 'assets/sfx/crowd.mp3').then(b => { if (b && !crowdSrc) { crowdSrc = ac.createBufferSource(); crowdSrc.buffer = b; crowdSrc.loop = true; crowdSrc.connect(crowdGain); crowdSrc.start(); } });
    for (const n of ['roar', 'ooh', 'whistle', 'whistle3', 'kick']) load(n, `assets/sfx/${n}.mp3`);
    loadVoice();
  },
  setSound(on) { soundOn = on; try { localStorage.setItem('gl_snd', on ? '1' : '0'); } catch (e) {} if (master) master.gain.value = on ? 1 : 0; },
  setVoice(v) { voice = v === 'off' ? 'off' : 'duo'; try { localStorage.setItem('gl_voz', voice); } catch (e) {} loadVoice(); },
  has(key) { return !!(lines && lines[key]); },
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
  // Comentaristas. prio: 1 jugadas, 2 árbitro, 3 goles. "then" encadena otra frase: [clave, índice] o una lista de
  // ellas ([[clave, índice], [clave, índice]...]); las claves c_ las dice el analista. Si la siguiente no existe, se para.
  say(key, prio = 1, then = null, idx = null) {
    if (!ac || voice === 'off' || !lines || !lines[key]) return false;
    const now = performance.now();
    if (speaking && prio <= speakPrio) return false;
    if (prio === 1 && now - (lastKey[key] || 0) < 4000) return false;
    let i = idx;
    if (i === null) { const n = lines[key]; i = (Math.random() * n) | 0; if (n > 1 && i === lastIdx[key]) i = (i + 1) % n; }
    if (i >= lines[key]) i = lines[key] - 1;
    const b = buf[`${keyDir[key]}/${key}${i}`]; if (!b) return false;
    if (speaking) { try { speaking.stop(); } catch (e) {} }
    lastKey[key] = now; lastIdx[key] = i;
    const s = play(b, 1.15); speaking = s; speakPrio = prio;
    if (crowdGain) this.crowd(0.26, 0.1);
    const gap = keyDir[key] && then && keyDir[Array.isArray(then[0]) ? then[0][0] : then[0]] !== keyDir[key] ? 180 : 0;   // al cambiar de voz, una pausa corta
    s.onended = () => { if (speaking === s) { speaking = null; speakPrio = 0; if (then) {
      const seq = Array.isArray(then[0]) ? then : [then], [k, i2] = seq[0], rest = seq.length > 1 ? seq.slice(1) : null;
      const go = () => { if (!speaking) this.say(k, 4, rest, i2 ?? null); };
      if (gap) setTimeout(go, gap); else go(); } } };
    return true;
  },
};
