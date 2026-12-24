// Descompresor gzip mínimo (RFC 1951/1952) para navegadores sin DecompressionStream (Safari anterior a 16.4).
// js/mm.js sólo lo descarga cuando hace falta. Comprueba el tamaño y el CRC: si el fichero llega roto, lanza un error.
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CL = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
// tabla directa de 15 bits: índice = bits leídos (al revés), valor = símbolo << 4 | longitud
function table(len) {
  const max = Math.max(1, ...len), cnt = new Uint16Array(17), nxt = new Uint16Array(17), t = new Uint16Array(1 << max); for (const l of len) if (l) cnt[l]++;
  let c = 0; for (let i = 1; i <= max; i++) { nxt[i] = c; c = c + cnt[i] << 1; }
  len.forEach((l, s) => { if (!l) return; let v = nxt[l]++, r = 0; for (let i = 0; i < l; i++) { r = r << 1 | v & 1; v >>= 1; } for (; r < t.length; r += 1 << l) t[r] = s << 4 | l; });
  return { t, m: t.length - 1 };
}
export function gunzipSync(buf) {
  const s = new Uint8Array(buf); if (s[0] !== 0x1f || s[1] !== 0x8b || s[2] !== 8) throw new Error('gzip: cabecera');
  let p = 10; const fl = s[3]; if (fl & 4) p += 2 + (s[p] | s[p + 1] << 8); if (fl & 8) while (s[p++]); if (fl & 16) while (s[p++]); if (fl & 2) p += 2;
  const v = new DataView(s.buffer, s.byteOffset + s.length - 8, 8), crc = v.getUint32(0, true), out = new Uint8Array(v.getUint32(4, true)); let w = 0, hold = 0, nb = 0;
  const need = n => { while (nb < n) { hold |= (p < s.length ? s[p] : 0) << nb; p++; nb += 8; if (p > s.length + 4) throw new Error('gzip: cortado'); } };
  const bits = n => { if (!n) return 0; need(n); const r = hold & (1 << n) - 1; hold >>>= n; nb -= n; return r; };
  const sym = T => { need(15); const e = T.t[hold & T.m], l = e & 15; if (!l) throw new Error('gzip: código'); hold >>>= l; nb -= l; return e >> 4; };
  let fixed = null, last = 0;
  while (!last) {
    last = bits(1); const type = bits(2); let L, D;
    if (type === 0) { p -= nb >> 3; hold = nb = 0; const n = s[p] | s[p + 1] << 8; p += 4; if (p + n > s.length || w + n > out.length) throw new Error('gzip: cortado'); out.set(s.subarray(p, p + n), w); p += n; w += n; continue; }
    if (type === 1) { fixed = fixed || [table(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)), table(new Array(30).fill(5))]; [L, D] = fixed; }
    else if (type === 2) {
      const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Array(19).fill(0); for (let i = 0; i < hc; i++) cl[CL[i]] = bits(3);
      const C = table(cl), len = []; while (len.length < hl + hd) { const c = sym(C); if (c < 16) len.push(c); else { const v = c === 16 ? len[len.length - 1] : 0; for (let n = c === 16 ? 3 + bits(2) : c === 17 ? 3 + bits(3) : 11 + bits(7); n > 0; n--) len.push(v); } }
      L = table(len.slice(0, hl)); D = table(len.slice(hl, hl + hd));
    } else throw new Error('gzip: bloque');
    for (;;) {
      const c = sym(L); if (c < 256) { if (w >= out.length) throw new Error('gzip: tamaño'); out[w++] = c; continue; } if (c === 256) break;
      const n = LB[c - 257] + bits(LE[c - 257]), ds = sym(D), d = DB[ds] + bits(DE[ds]); if (d > w || w + n > out.length) throw new Error('gzip: distancia'); for (const e = w + n; w < e; w++) out[w] = out[w - d];
    }
  }
  if (w !== out.length || crc32(out) !== crc) throw new Error('gzip: comprobación'); return out.buffer;
}
function crc32(a) { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xedb88320 : c >>> 1; t[i] = c; } let c = ~0; for (let i = 0; i < a.length; i++) c = t[(c ^ a[i]) & 255] ^ c >>> 8; return ~c >>> 0; }
