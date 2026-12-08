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

export const Sound = {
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
    crowdGain.gain.setValueAtTime(crowdGain.gain.value, t); crowdGain.gain.linearRampToValueAtTime(level, t + 0.3); crowdGain.gain.linearRampToValueAtTime(0.35, t + dur);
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
