// Angka yang berubah sepanjang shot. Di naskah: 5 (tetap), [2, 10] (dari awal sampai akhir), [2, 10, 4] (dibagi rata), atau { "0": 2, "1.5": 10 } (detik: nilai). Tanpa three.js.
// Bentuk bakunya { T: [detik], V: [nilai] }. Lewat mulus di tiap titik, pelan di awal dan akhir, dan tidak pernah melampaui nilai yang ditulis.
export const berubah = v => Array.isArray(v) && v.length > 1 || !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every(k => Number.isFinite(+k));
export function buatKurva(v, lama) { if (Array.isArray(v)) return { T: v.map((_, i) => lama * i / (v.length - 1)), V: v.slice() }; const k = Object.keys(v).sort((a, b) => a - b); return { T: k.map(Number), V: k.map(q => v[q]) }; }
export function nilai(C, e) {
  if (C == null || typeof C === 'number') return C; const { T, V } = C, n = T.length - 1; if (e <= T[0]) return V[0]; if (e >= T[n]) return V[n]; let j = 0; while (T[j + 1] <= e) j++;
  const miring = k => { if (k < 1 || k >= n) return 0; const a = (V[k] - V[k - 1]) / (T[k] - T[k - 1]), b = (V[k + 1] - V[k]) / (T[k + 1] - T[k]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, L = T[j + 1] - T[j], q = (e - T[j]) / L, r = q * q, c = r * q;
  return V[j] * (2 * c - 3 * r + 1) + V[j + 1] * (3 * r - 2 * c) + miring(j) * L * (c - 2 * r + q) + miring(j + 1) * L * (c - r);
}
export const rata = C => typeof C === 'number' || C == null ? C : C.V.reduce((a, b) => a + b, 0) / C.V.length;
// gerak lambat yang berubah di tengah shot: W = waktu adegan yang sudah lewat di tiap gambar
export function pasangLambat(S, C, fps) { const n = Math.round(S.detik * fps), W = [0]; for (let i = 0; i < n; i++) W.push(W[i] + nilai(C, (i + .5) / fps) / fps); S.W = W; S.fps = fps; S.lambat = W[n] / S.detik; }
// detik shot e menjadi waktu adegan sejak shotnya mulai. Di luar shot diteruskan dengan laju ujungnya
export function waktuShot(S, e) { if (!S.W) return e * S.lambat; const { W, fps } = S, n = W.length - 1, f = e * fps; if (f <= 0) return f * W[1]; if (f >= n) return W[n] + (f - n) * (W[n] - W[n - 1]); const i = Math.floor(f); return W[i] + (W[i + 1] - W[i]) * (f - i); }
export const lajuWaktu = (S, e) => S.W ? (waktuShot(S, e + .02) - waktuShot(S, e - .02)) / .04 : S.lambat;
