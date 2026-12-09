// Clips de goles: graba la repetición del gol (lo que se ve en pantalla) en vídeo, con un rótulo, para compartirlo
// por WhatsApp/TikTok con el menú de compartir del móvil (o descargarlo si el navegador no puede compartir archivos).
// Se dibuja cada fotograma del canvas 3D en un canvas 2D (≤ 720 px de ancho) y se graba ese con MediaRecorder.
let rec = null, cv = null, ctx = null, chunks = [], label = '', last = null, src = null;
export const clipSupported = () => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
const pickType = () => ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
export function clipStart(source, text) {
  if (!clipSupported() || rec) return false;
  try {
    src = source; label = text;
    const k = Math.min(1, 720 / source.width);
    cv = document.createElement('canvas'); cv.width = Math.round(source.width * k / 2) * 2; cv.height = Math.round(source.height * k / 2) * 2;
    ctx = cv.getContext('2d'); chunks = [];
    const type = pickType();
    rec = new MediaRecorder(cv.captureStream(30), type ? { mimeType: type, videoBitsPerSecond: 2_500_000 } : undefined);
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.start(250);
    return true;
  } catch (e) { rec = null; return false; }
}
// después de cada renderer.render(): copia el fotograma y pone el rótulo
export function clipFrame() {
  if (!rec || !ctx) return;
  const w = cv.width, h = cv.height;
  ctx.drawImage(src, 0, 0, w, h);
  const s = h / 360;
  ctx.fillStyle = '#0b1422d0'; ctx.fillRect(10 * s, h - 40 * s, Math.min(w - 20 * s, (label.length * 8.6 + 150) * s), 30 * s);
  ctx.fillStyle = '#d8ff5a'; ctx.font = `900 ${14 * s}px system-ui,sans-serif`; ctx.fillText('ELEVEN REIGN 27', 18 * s, h - 20 * s);
  ctx.fillStyle = '#fff'; ctx.font = `700 ${13 * s}px system-ui,sans-serif`; ctx.fillText(label, 150 * s, h - 20 * s);
}
export function clipStop() {
  if (!rec) return Promise.resolve(null);
  const r = rec; rec = null;
  return new Promise(res => {
    r.onstop = () => {
      const type = (r.mimeType || 'video/webm').split(';')[0];
      last = chunks.length ? { blob: new Blob(chunks, { type }), type, label } : null; chunks = []; res(last);
    };
    try { r.stop(); } catch (e) { res(last); }
  });
}
export const lastClip = () => last;
export function clipReset() { last = null; if (rec) { try { rec.stop(); } catch (e) {} rec = null; } }
export async function clipShare(clip = last) {
  if (!clip) return 'none';
  const ext = clip.type.includes('mp4') ? 'mp4' : 'webm';
  const file = new File([clip.blob], `golazo-eleven-reign.${ext}`, { type: clip.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `¡Golazo! ${clip.label} · Eleven Reign 27` }); return 'shared'; } catch (e) { return e && e.name === 'AbortError' ? 'cancel' : 'error'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return 'download';
}
