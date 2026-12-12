// Copia de la partida sin cuentas: el progreso (Mi Equipo, competiciones, carrera, logros, eventos) se convierte en un
// código de texto que se puede copiar, compartir o (en la web) descargar, y se recupera pegándolo o eligiendo el archivo.
// Pensado para cambiar de móvil en la app de tienda, que no tiene cuentas ni se conecta a internet.
import { snapshot, validateSnapshot, installSnapshot, summary } from './progress-store.js';

const PREFIX_Z = 'ER27Z-', PREFIX_J = 'ER27J-';   // Z: comprimido (gzip), J: JSON sin comprimir (navegadores viejos)

// FNV-1a de 32 bits: detecta códigos cortados o tocados a mano al copiarlos (no es seguridad)
export function checksum(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }

const toB64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64 = str => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }

export async function encodeSave(save, now = Date.now()) {
  const s = validateSnapshot(save), body = JSON.stringify(s);
  const json = JSON.stringify({ app: 'er27', v: 1, t: now, h: checksum(body), s });
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream === 'function') return PREFIX_Z + toB64(await pipe(raw, new CompressionStream('gzip')));
  return PREFIX_J + toB64(raw);
}

// Devuelve { save, t } o lanza Error('backup-invalid' | 'backup-damaged' | 'invalid-save' | ...)
export async function decodeSave(text) {
  const code = String(text || '').replace(/\s+/g, '');
  let bytes;
  try {
    if (code.startsWith(PREFIX_Z)) { if (typeof DecompressionStream !== 'function') throw Error('backup-unsupported'); bytes = await pipe(fromB64(code.slice(PREFIX_Z.length)), new DecompressionStream('gzip')); }
    else if (code.startsWith(PREFIX_J)) bytes = fromB64(code.slice(PREFIX_J.length));
    else throw Error('backup-invalid');
  } catch (e) { throw Error(e.message === 'backup-unsupported' || e.message === 'backup-invalid' ? e.message : 'backup-damaged'); }
  let o; try { o = JSON.parse(new TextDecoder().decode(bytes)); } catch (_) { throw Error('backup-damaged'); }
  if (!o || o.app !== 'er27' || o.v !== 1 || !o.s) throw Error('backup-invalid');
  if (checksum(JSON.stringify(o.s)) !== o.h) throw Error('backup-damaged');
  return { save: validateSnapshot(o.s), t: o.t };
}

const MSG = {
  'backup-invalid': 'Eso no es un código de copia de Eleven Reign 27.',
  'backup-damaged': 'El código está incompleto o dañado. Cópialo otra vez entero.',
  'backup-unsupported': 'Este navegador no puede abrir copias comprimidas. Actualízalo o usa la app.',
  'save-too-large': 'La copia es demasiado grande.',
};
export const backupError = e => MSG[e && e.message] || 'No se pudo leer la copia (datos no válidos).';

// ---------- interfaz (Ajustes → Copia de mi partida) ----------
export function mountBackup({ native = false, onRestored = () => location.reload() } = {}) {
  const $ = id => document.getElementById(id);
  const box = $('bkm'); if (!box) return;
  const code = $('bk-code'), msg = $('bk-msg'), sum = $('bk-sum');
  let mode = 'out', pending = null;
  const say = (t, ok) => { msg.textContent = t || ''; msg.classList.toggle('ok', !!ok); };
  const show = m => {
    mode = m; pending = null; say(''); box.classList.remove('hide');
    box.dataset.mode = m;
    $('bk-title').textContent = m === 'out' ? 'Guardar copia de mi partida' : 'Recuperar mi partida';
    $('bk-help').textContent = m === 'out'
      ? 'Guarda este código en un sitio seguro (notas, correo, WhatsApp). En el móvil nuevo: Ajustes → Copia de mi partida → Recuperar, y pégalo.'
      : 'Pega el código de tu copia o elige el archivo. Lo que tengas ahora en este móvil se sustituirá.';
    code.readOnly = m === 'out'; code.value = ''; sum.textContent = '';
    $('bk-confirm').hidden = true;
    if (m === 'out') {
      let s; try { s = snapshot(); } catch (e) { say(backupError(e)); return; }
      sum.textContent = summary(s);
      encodeSave(s).then(c => { code.value = c; }).catch(e => say(backupError(e)));
    }
  };
  $('o-bk-out').onclick = () => show('out');
  $('o-bk-in').onclick = () => show('in');
  $('bk-close').onclick = () => box.classList.add('hide');
  $('bk-copy').onclick = async () => {
    if (!code.value) return;
    try { await navigator.clipboard.writeText(code.value); say('Código copiado. Pégalo en un sitio seguro.', true); }
    catch (_) { code.focus(); code.select(); say('Selecciona el código y cópialo (mantén pulsado → Copiar).'); }
  };
  const share = $('bk-share');
  share.hidden = !navigator.share;
  share.onclick = async () => { if (!code.value) return; try { await navigator.share({ title: 'Copia de Eleven Reign 27', text: code.value }); } catch (_) {} };
  const dl = $('bk-dl');
  dl.hidden = native;   // la app de Android no descarga archivos: allí se copia o se comparte
  dl.onclick = () => {
    if (!code.value) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' }));
    a.download = 'eleven-reign-27-copia-' + new Date().toISOString().slice(0, 10) + '.txt'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  $('bk-file').onchange = async e => { const f = e.target.files && e.target.files[0]; if (!f) return; code.value = (await f.text()).trim(); e.target.value = ''; check(); };
  async function check() {
    pending = null; $('bk-confirm').hidden = true; sum.textContent = '';
    if (!code.value.trim()) { say('Pega primero el código.'); return; }
    try {
      const r = await decodeSave(code.value); pending = r.save;
      sum.textContent = 'Copia del ' + new Date(r.t).toLocaleDateString('es-ES') + ': ' + summary(r.save);
      say('¿Sustituir lo que tienes ahora por esta copia?'); $('bk-confirm').hidden = false;
    } catch (e) { say(backupError(e)); }
  }
  $('bk-read').onclick = check;
  $('bk-confirm').onclick = () => {
    if (!pending) return;
    try { installSnapshot(pending); say('Partida recuperada. Reiniciando…', true); setTimeout(onRestored, 600); }
    catch (e) { say(backupError(e)); }
  };
  return { show };
}
