// v105: los nombres largos de las cartas se encogen hasta caber (antes salían cortados con «…»). Vigila el DOM y
// ajusta cada nombre nuevo una vez; si aun así no cabe al 58 % del tamaño, deja los puntos suspensivos de siempre.
const SEL = '.pc .pn, .mc .mn';
function fit(el) {
  if (!el.isConnected || el.dataset.fit === el.textContent) return;
  el.style.fontSize = ''; el.style.letterSpacing = '';
  const w = el.clientWidth; if (!w) return;   // escondido: se intentará otra vez cuando se vea
  el.dataset.fit = el.textContent;
  if (el.scrollWidth <= w + 1) return;
  const base = parseFloat(getComputedStyle(el).fontSize) || 12;
  el.style.letterSpacing = '0';
  const min = el.classList.contains('mn') ? 0.7 : 0.58;     // en las cartas pequeñas del campo, no más chico que el 70 %
  for (let k = 0.94; k >= min && el.scrollWidth > w + 1; k -= 0.06) el.style.fontSize = (base * k).toFixed(1) + 'px';
}
let queued = false;
function run() { queued = false; document.querySelectorAll(SEL).forEach(fit); }
export function fitNames() { if (!queued) { queued = true; requestAnimationFrame(run); } }
if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
  new MutationObserver(fitNames).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('resize', () => { document.querySelectorAll(SEL).forEach(e => delete e.dataset.fit); fitNames(); });
}
