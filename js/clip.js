// Clips de goles: graba la repetición del gol (lo que se ve en pantalla) en vídeo, con un rótulo, para compartirlo
// por WhatsApp/TikTok con el menú de compartir del móvil (o descargarlo si el navegador no puede compartir archivos).
// Se dibuja cada fotograma del canvas 3D en un canvas 2D (≤ 720 px de ancho) y se graba ese con MediaRecorder.
import { tx } from './i18n.js';
let rec = null, cv = null, ctx = null, chunks = [], label = '', last = null, src = null, caption = '', vert = false;
// v89: formato vertical 9:16 (TikTok, Shorts, Reels) por defecto; horizontal opcional (Ajustes → Formato de los clips)
export const clipVertical = () => { try { return localStorage.getItem('gl_clipfmt') !== 'h'; } catch (_) { return true; } };
export const setClipVertical = on => { try { localStorage.setItem('gl_clipfmt', on ? 'v' : 'h'); } catch (_) {} };
export const clipCaption = t => { caption = tx(t || ''); };   // p. ej. «CÁMARA LENTA» en la segunda vista de la repetición
const logo = typeof Image !== 'undefined' ? Object.assign(new Image(), { src: 'icons/icon-192.png' }) : null;
const logoOk = () => logo && logo.complete && logo.naturalWidth > 0;
export const clipSupported = () => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
const pickType = () => ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
export function clipStart(source, text) {
  if (!clipSupported() || rec) return false;
  try {
    src = source; label = tx(text); caption = ''; vert = clipVertical();
    cv = document.createElement('canvas');
    if (vert) { cv.width = 720; cv.height = 1280; }
    else { const k = Math.min(1, 720 / source.width); cv.width = Math.round(source.width * k / 2) * 2; cv.height = Math.round(source.height * k / 2) * 2; }
    ctx = cv.getContext('2d'); chunks = [];
    const type = pickType();
    rec = new MediaRecorder(cv.captureStream(30), type ? { mimeType: type, videoBitsPerSecond: 2_500_000 } : undefined);
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.start(250);
    return true;
  } catch (e) { rec = null; return false; }
}
// después de cada renderer.render(): copia el fotograma y pone el rótulo
const FONT = 'system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
function fitText(t, max, size, weight) { let f = size; ctx.font = `${weight} ${f}px ${FONT}`; while (f > 10 && ctx.measureText(t).width > max) { f -= 2; ctx.font = `${weight} ${f}px ${FONT}`; } }
export function clipFrame() {
  if (!rec || !ctx) return;
  const w = cv.width, h = cv.height;
  if (!vert) {
    ctx.drawImage(src, 0, 0, w, h);
    const s = h / 360;
    ctx.fillStyle = '#0b1422d0'; ctx.fillRect(10 * s, h - 40 * s, Math.min(w - 20 * s, (label.length * 8.6 + 150) * s), 30 * s);
    ctx.fillStyle = '#d8ff5a'; ctx.font = `900 ${14 * s}px ${FONT}`; ctx.fillText('ELEVEN REIGN 27', 18 * s, h - 20 * s);
    ctx.fillStyle = '#fff'; ctx.font = `700 ${13 * s}px ${FONT}`; ctx.fillText(label, 150 * s, h - 20 * s);
    if (logoOk()) { const L = 44 * s; ctx.globalAlpha = 0.85; ctx.drawImage(logo, w - L - 10 * s, 10 * s, L, L); ctx.globalAlpha = 1; }
    if (caption) { ctx.font = `900 ${15 * s}px ${FONT}`; const cw = ctx.measureText(caption).width; ctx.fillStyle = '#0b1422c0'; ctx.fillRect(10 * s, 10 * s, cw + 20 * s, 28 * s); ctx.fillStyle = '#fff'; ctx.fillText(caption, 20 * s, 30 * s); }
    return;
  }
  // vertical: fondo con la misma imagen ampliada y oscurecida, el partido en el centro (ancho completo, un poco
  // recortado por los lados para que se vea más grande) y rótulos grandes arriba y abajo
  const sw = src.width, sh = src.height;
  const bgK = h / sh; ctx.drawImage(src, (w - sw * bgK) / 2, 0, sw * bgK, h);
  ctx.fillStyle = 'rgba(6,12,22,0.72)'; ctx.fillRect(0, 0, w, h);
  const crop = Math.min(sw, sh * 1.35), vh = Math.round(w / crop * sh), vy = Math.round((h - vh) / 2 + 40);
  ctx.drawImage(src, (sw - crop) / 2, 0, crop, sh, 0, vy, w, vh);
  ctx.fillStyle = '#d8ff5a'; ctx.fillRect(0, vy - 6, w, 6); ctx.fillRect(0, vy + vh, w, 6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8ff5a'; const G = tx('¡GOLAZO!'); fitText(G, w - 80, 96, 900); ctx.fillText(G, w / 2, vy - 120);
  ctx.fillStyle = '#fff'; fitText(label, w - 60, 40, 800); ctx.fillText(label, w / 2, vy - 50);
  if (caption) { ctx.font = `900 34px ${FONT}`; const cw = ctx.measureText(caption).width + 40; ctx.fillStyle = '#0b1422d8'; ctx.fillRect((w - cw) / 2, vy + 18, cw, 50); ctx.fillStyle = '#fff'; ctx.fillText(caption, w / 2, vy + 55); }
  const by = vy + vh + 50;
  if (logoOk()) ctx.drawImage(logo, w / 2 - 55, by, 110, 110);
  ctx.fillStyle = '#fff'; ctx.font = `900 44px ${FONT}`; ctx.fillText('ELEVEN REIGN 27', w / 2, by + 160);
  ctx.fillStyle = '#9fb3c8'; ctx.font = `700 28px ${FONT}`; ctx.fillText('Rule The Game', w / 2, by + 200);
  ctx.textAlign = 'left';
}
// tarjeta final (1 s): logo y nombre del juego, para que quien vea el vídeo sepa qué es
function endCard() {
  const w = cv.width, h = cv.height, s = Math.min(w, h) / 360;
  ctx.fillStyle = '#081221'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  if (logoOk()) { const L = 120 * s; ctx.drawImage(logo, w / 2 - L / 2, h / 2 - L - 20 * s, L, L); }
  ctx.fillStyle = '#fff'; fitText('ELEVEN REIGN 27', w - 40 * s, 30 * s, 900); ctx.fillText('ELEVEN REIGN 27', w / 2, h / 2 + 30 * s);
  ctx.fillStyle = '#d8ff5a'; ctx.font = `800 ${16 * s}px ${FONT}`; ctx.fillText('Rule The Game', w / 2, h / 2 + 56 * s);
  ctx.textAlign = 'left';
}
export function clipStop() {
  if (!rec) return Promise.resolve(null);
  const r = rec; rec = null;
  return new Promise(res => {
    const stop = () => {
      r.onstop = () => {
        const type = (r.mimeType || 'video/webm').split(';')[0];
        last = chunks.length ? { blob: new Blob(chunks, { type }), type, label } : null; chunks = []; res(last);
      };
      try { r.stop(); } catch (e) { res(last); }
    };
    const t0 = performance.now(); const end = () => { try { endCard(); } catch (e) {} if (performance.now() - t0 < 1000) setTimeout(end, 33); else stop(); };   // 1 s de tarjeta final (medido en tiempo, no en vueltas)
    end();
  });
}
export const lastClip = () => last;
export function clipReset() { last = null; caption = ''; if (rec) { try { rec.stop(); } catch (e) {} rec = null; } }
export async function clipShare(clip = last) {
  if (!clip) return 'none';
  const ext = clip.type.includes('mp4') ? 'mp4' : 'webm';
  const file = new File([clip.blob], `golazo-eleven-reign.${ext}`, { type: clip.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `${tx('¡Golazo!')} ${clip.label} · Eleven Reign 27` }); return 'shared'; } catch (e) { return e && e.name === 'AbortError' ? 'cancel' : 'error'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return 'download';
}
