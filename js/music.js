// Mi música: canciones que la persona añade desde su móvil. Se guardan sólo en el navegador (IndexedDB),
// nunca en el repositorio ni en la página publicada. Suenan en los menús (y, si se quiere, flojito en el partido).
const DB = 'golazo-music', STORE = 'tracks';
let db = null, tracks = [], order = [], cur = -1, audio = null, onChange = null, inMatch = false, started = false;
let opts = { match: false, vol: 0.7 };
try { Object.assign(opts, JSON.parse(localStorage.getItem('gl_musopt') || '{}')); } catch (e) {}
const saveOpts = () => { try { localStorage.setItem('gl_musopt', JSON.stringify(opts)); } catch (e) {} };

function openDB() {
  return new Promise(res => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
const tx = (mode, fn) => new Promise(res => {
  if (!db) return res(null);
  try { const t = db.transaction(STORE, mode), st = t.objectStore(STORE), r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => res(null); } catch (e) { res(null); }
});

// Título y artista: etiqueta ID3 (TIT2/TPE1) o nombre del archivo, quitando "Lyrics", "Official Video", etc.
function clean(s) {
  return String(s || '').replace(/\.(mp3|m4a|aac|wav|ogg)$/i, '').replace(/_/g, ' ')
    .replace(/[([](official|lyric|lyrics|letra|audio|video|visualizer|sub\.?|hd|4k)[^)\]]*[)\]]/gi, '')
    .replace(/\b(official\s*(music\s*)?video|official\s*audio|lyrics?|letra|sub\.?\s*español|sub\.?\s*espan\s*ol|video\s*oficial|hd)\b/gi, '')
    .replace(/\s{2,}/g, ' ').replace(/[\s\-–|]+$/, '').trim();
}
function decodeText(b) {
  const enc = b[0], body = b.subarray(1);
  try {
    if (enc === 1 || enc === 2) return new TextDecoder(enc === 1 ? 'utf-16' : 'utf-16be').decode(body).replace(/\0/g, '');
    return new TextDecoder(enc === 3 ? 'utf-8' : 'latin1').decode(body).replace(/\0/g, '');
  } catch (e) { return ''; }
}
async function readTags(file) {
  try {
    const head = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (head[0] !== 0x49 || head[1] !== 0x44 || head[2] !== 0x33) return {};
    const ver = head[3], size = (head[6] << 21) | (head[7] << 14) | (head[8] << 7) | head[9];
    const b = new Uint8Array(await file.slice(10, 10 + Math.min(size, 400000)).arrayBuffer()), out = {};
    for (let i = 0; i + 10 < b.length;) {
      const id = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
      if (!/^[A-Z0-9]{4}$/.test(id)) break;
      const len = ver === 4 ? (b[i + 4] << 21) | (b[i + 5] << 14) | (b[i + 6] << 7) | b[i + 7] : (b[i + 4] << 24) | (b[i + 5] << 16) | (b[i + 6] << 8) | b[i + 7];
      if (id === 'TIT2' || id === 'TPE1') out[id] = decodeText(b.subarray(i + 10, i + 10 + len)).trim();
      i += 10 + len;
    }
    return out;
  } catch (e) { return {}; }
}
export function guess(name, tags = {}) {
  let t = clean(tags.TIT2 || name);
  const parts = t.split(/\s[-–—]\s|\s-\s?|\s?-\s/).map(x => x.trim()).filter(Boolean);
  if (parts.length >= 2) return { artist: parts[0], title: clean(parts.slice(1).join(' - ')) };
  // si sólo hay título en la etiqueta, el artista puede estar en TPE1 (a veces es el nombre del canal)
  return { artist: tags.TPE1 && !/music|records|songs|rock|official|vevo|lyrics/i.test(tags.TPE1) ? clean(tags.TPE1) : '', title: t };
}

export const Music = {
  get tracks() { return tracks; }, get current() { return tracks[order[cur]] || null; }, get opts() { return opts; },
  get playing() { return !!(audio && !audio.paused); },
  async init(cb) {
    onChange = cb; db = await openDB();
    const all = await tx('readonly', st => st.getAll());
    tracks = (all || []).map(t => ({ ...t, url: null }));
    shuffle(); onChange && onChange();
  },
  async add(files) {
    let n = 0;
    for (const f of files) {
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|wav|ogg)$/i.test(f.name)) continue;
      const g = guess(f.name, await readTags(f));
      const t = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), title: g.title || f.name, artist: g.artist, blob: f };
      await tx('readwrite', st => st.put(t));
      tracks.push({ ...t, url: null }); n++;
    }
    shuffle(); onChange && onChange();
    if (n && started && !this.playing && (!inMatch || opts.match)) this.next();
    return n;
  },
  async remove(id) {
    const i = tracks.findIndex(t => t.id === id); if (i < 0) return;
    const wasCur = this.current && this.current.id === id;
    if (tracks[i].url) URL.revokeObjectURL(tracks[i].url);
    tracks.splice(i, 1); await tx('readwrite', st => st.delete(id));
    shuffle(); if (wasCur) { audio && audio.pause(); if (tracks.length) this.next(); }
    onChange && onChange();
  },
  async edit(id, title, artist) {
    const t = tracks.find(x => x.id === id); if (!t) return;
    t.title = title; t.artist = artist;
    await tx('readwrite', st => st.put({ id: t.id, title, artist, blob: t.blob }));
    onChange && onChange();
  },
  swap(id) { const t = tracks.find(x => x.id === id); if (t) this.edit(id, t.artist || t.title, t.artist ? t.title : ''); },
  // Llamar desde un toque del usuario (iOS no deja sonar sin gesto)
  start() { if (started) return; started = true; if (tracks.length && !inMatch) this.next(); },
  next() {
    if (!tracks.length) { onChange && onChange(); return; }
    cur = (cur + 1) % order.length;
    const t = tracks[order[cur]];
    if (!t.url) t.url = URL.createObjectURL(t.blob);
    if (!audio) { audio = new Audio(); audio.addEventListener('ended', () => this.next()); audio.addEventListener('error', () => setTimeout(() => this.next(), 500)); }
    audio.src = t.url; audio.volume = this.vol(); audio.play().catch(() => {});
    toast(t); onChange && onChange();
  },
  vol() { return inMatch ? (opts.match ? opts.vol * 0.35 : 0) : opts.vol; },
  setMatch(on) {
    inMatch = on;
    if (!audio) { if (!on && started) this.next(); return; }
    if (on && !opts.match) fade(0, () => audio.pause());
    else { if (audio.paused && started && tracks.length) audio.play().catch(() => {}); fade(this.vol()); }
  },
  setOpt(k, v) { opts[k] = v; saveOpts(); if (audio) { if (inMatch && !opts.match) audio.pause(); audio.volume = this.vol(); } },
  pause() { audio && audio.pause(); }, resume() { if (audio && started && (!inMatch || opts.match)) audio.play().catch(() => {}); },
};
function shuffle() {
  order = tracks.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  cur = -1;
}
let fadeT = null;
function fade(to, done) {
  clearInterval(fadeT); const from = audio.volume, t0 = performance.now();
  fadeT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 900); audio.volume = from + (to - from) * k; if (k >= 1) { clearInterval(fadeT); done && done(); } }, 50);
}
// Aviso "Sonando ahora": sólo título y artista
let toastT = null;
function toast(t) {
  const el = document.getElementById('np'); if (!el) return;
  el.querySelector('b').textContent = t.title || 'Sin título';
  el.querySelector('i').textContent = t.artist || '';
  el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 6000);
}
