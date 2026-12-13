// Idiomas del juego (v89): español (original) e inglés.
// El texto original está en español en el HTML y en el código. En inglés, este módulo cambia en pantalla cada texto
// que aparece (al cargar y cada vez que el juego escribe algo nuevo) buscándolo en el diccionario js/lang/en.js, cuya
// clave es la frase en español. Las frases con números o nombres usan marcas: «{n} monedas» → «{n} coins».
// Para el texto que se dibuja en un canvas (clips, cartas) el código llama a t('frase').
// Herramienta: tools/i18n-missing.cjs recorre las pantallas y lista lo que sigue en español.
import EN from './lang/en.js';

const KEY = 'gl_lang';
const W = typeof window !== 'undefined' ? window : {};
function pick() {
  if (typeof document === 'undefined') return 'es';   // pruebas de Node: el original
  try { const v = localStorage.getItem(KEY); if (v === 'es' || v === 'en') return v; } catch (_) {}
  if (typeof navigator !== 'undefined' && navigator.webdriver) return 'es';   // pruebas automáticas (Playwright, en-US): en español salvo que elijan idioma
  const nav = (typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'es';
  return /^es\b/i.test(nav) ? 'es' : 'en';
}
export const LANG = pick();
export const isEN = LANG === 'en';
export function setLang(l) { try { localStorage.setItem(KEY, l); } catch (_) {} }

const exact = new Map(), patterns = [];
const LETTERS = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2}/;
const norm = s => s.replace(/\s+/g, ' ');   // espacios y saltos de línea del HTML cuentan como uno
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const [es, en] of Object.entries(EN)) {
  if (!/\{\w+\}/.test(es)) { exact.set(norm(es), en); continue; }
  const names = [];
  const re = new RegExp('^' + esc(norm(es)).replace(/\\\{(\w+)\\\}/g, (_, n) => { names.push(n); return n[0] === 'n' ? '([-+]?[\\d.,]+)' : '(.+?)'; }) + '$');
  patterns.push({ re, names, en });
}
const miss = new Set(), cache = new Map();
// traduce una frase entera (sin espacios alrededor); devuelve null si no está en el diccionario
function lookup(s, depth = 0) {
  s = norm(s);
  const e = exact.get(s); if (e !== undefined) return e;
  if (depth === 0) { const c = cache.get(s); if (c !== undefined) return c; }
  let out = null;
  for (const p of patterns) {
    const m = p.re.exec(s); if (!m) continue;
    const v = {}; p.names.forEach((n, i) => { v[n] = m[i + 1]; });
    out = p.en.replace(/\{(\w+)\}/g, (_, n) => { const x = v[n]; return x === undefined ? '' : (depth < 3 && lookup(x, depth + 1)) ?? x; });
    break;
  }
  if (out === null && depth < 3) {
    // símbolos o emojis delante (★ ○ ⚡ 🎯…) o flechas detrás (→ › ↗): se conservan y se traduce el resto
    const pre = /^([^A-Za-zÁÉÍÓÚÜÑáéíóúüñ¿¡0-9"«(+\-−]+)(\S[\s\S]*)$/.exec(s), post = /^([\s\S]*?\S)(\s*[→›↗▶…:]+)$/.exec(s);
    if (pre) { const r = lookup(pre[2], depth + 1); if (r !== null) out = pre[1] + r; }
    if (out === null && post) { const r = lookup(post[1], depth + 1); if (r !== null) out = r + post[2]; }
    // frases compuestas con « · »: cada trozo por separado (los nombres se quedan igual)
    if (out === null && s.includes(' · ')) {
      let any = false; const parts = s.split(' · ').map(x => { const r = lookup(x, depth + 1); if (r !== null) { any = true; return r; } if (W.__i18nMiss && LETTERS.test(x)) miss.add(x); return x; });
      if (any) out = parts.join(' · ');
    }
  }
  if (depth === 0) { if (cache.size > 4000) cache.clear(); cache.set(s, out); }
  return out;
}
// para el código: t('Copia del {fecha}', { fecha }) o t('Jugar')
export function t(es, vars) {
  let s = isEN ? (exact.get(norm(es)) ?? es) : es;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, n) => (vars[n] !== undefined ? vars[n] : '{' + n + '}'));
  return s;
}
// para texto compuesto que se dibuja en canvas (marcador del estadio, clips): igual que en pantalla
export const tx = s => (isEN && s ? lookup(String(s)) ?? s : s);
// traduce un texto dejando igual los espacios del principio y del final
function trText(raw) {
  if (!raw || !LETTERS.test(raw)) return null;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw), core = m[2];
  const out = lookup(core);
  if (out === null) { if (W.__i18nMiss && core.length < 400) miss.add(core); return null; }
  return m[1] + out + m[3];
}
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CANVAS', 'svg', 'SVG']);
const done = new WeakMap();   // nodo → texto ya puesto por nosotros (para no traducir dos veces)
function trNode(n) {
  if (n.nodeType === 3) {
    const p = n.parentNode; if (!p || SKIP.has(p.nodeName) || p.closest?.('[data-noi18n]')) return;
    const v = n.nodeValue; if (done.get(n) === v) return;
    const o = trText(v); if (o !== null && o !== v) { n.nodeValue = o; } done.set(n, n.nodeValue);
    return;
  }
  if (n.nodeType !== 1 || SKIP.has(n.nodeName) || n.hasAttribute('data-noi18n')) return;
  for (const a of ATTRS) { const v = n.getAttribute(a); if (v) { const o = trText(v); if (o !== null && o !== v) n.setAttribute(a, o); } }
  for (let c = n.firstChild; c; c = c.nextSibling) trNode(c);
}
export function translateTree(root = document.body) { if (isEN && root) trNode(root); }
export const missing = () => [...miss];

if (isEN && typeof document !== 'undefined') {
  document.documentElement.lang = 'en';
  const start = () => {
    translateTree(document.body);
    new MutationObserver(list => {
      for (const r of list) {
        if (r.type === 'characterData') trNode(r.target);
        else if (r.type === 'attributes') trNode(r.target);
        else for (const n of r.addedNodes) trNode(n);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  W.__i18n = { missing, t, tx, LANG };
}
