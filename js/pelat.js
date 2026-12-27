// Pelat nomor: merapikan teksnya, menyusun hurufnya, dan menggambarnya ke kanvas. Tanpa three.js, jadi layar awal juga memakainya untuk contoh.
// Hurufnya garis yang ditebalkan, bukan font. Ukurannya milimeter pelat; satu satuan huruf = tinggi huruf / 24.
export const BAWAAN = 'D 2021 THH', PANJANG = 11, masaPelat = (d = new Date()) => `${String(d.getMonth() + 1).padStart(2, '0')}·${String(d.getFullYear() % 100).padStart(2, '0')}`;  // angka kecil di bawah = bulan dan tahun waktu game dibuka
const BENTUK = /^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/;
// yang boleh cuma A-Z, 0-9, dan spasi. saring() dipakai selama mengetik, rapikan() sesudahnya: yang berbentuk pelat diberi spasi sendiri
export const saring = t => String(t ?? '').normalize('NFD').toUpperCase().replace(/[^A-Z0-9 ]/g, '');
export function rapikan(t) { const s = saring(String(t ?? '').replace(/[\s._-]+/g, ' ')).replace(/ +/g, ' ').trim(), b = s.replace(/ /g, '').match(BENTUK); return b ? b.slice(1).filter(Boolean).join(' ') : s.slice(0, PANJANG).trim(); }

// ---------- huruf: [lebar, garis tengahnya, garis yang berpangkal di tengah garis lain]. Kotaknya 0..lebar x 0..24, y ke bawah. Garis miring dilebihkan melewati kotaknya supaya ujungnya terpotong rata
const H = {
  A: [8.2, 'M-.52 28L3.1 0H5.1L8.72 28M1.4 16.8H6.8'], B: [10, 'M0 0H5.4Q9.3 0 9.3 4V7.4Q9.3 11.4 5.4 11.4H0M5.4 11.4Q10 11.4 10 15.6V19.8Q10 24 5.8 24H0V0'], C: [10, 'M10 6.2V5A5 5 0 0 0 0 5V19A5 5 0 0 0 10 19V17.8'],
  D: [10, 'M-.5 0H5.6Q10 0 10 4.4V19.6Q10 24 5.6 24H-.5M0 0V24'], E: [9.4, 'M9.4 0H0V24H9.4M0 11.6H7.8'], F: [9.4, 'M9.4 0H0V24M0 11.6H7.8'], G: [10, 'M10 5.6V5A5 5 0 0 0 0 5V19A5 5 0 0 0 10 19V13H6'],
  H: [10, 'M0 0V24M10 0V24M0 11.8H10'], I: [5, 'M0 0H5M0 24H5M2.5 0V24'], J: [9, 'M4 0H9V19.4A4.5 4.6 0 0 1 0 19.4V18'], K: [10, 'M0 0V24', 'M10.6 -3L0 13.5M3.2 8.5L10.2 27'], L: [9.2, 'M0 0V24H9.2'],
  M: [12, 'M0 24V0H.7L6 14L11.3 0H12V24'], N: [10, 'M0 24V0H.6L9.4 24H10V0'], O: [10, 'M0 4.2Q0 0 4.2 0H5.8Q10 0 10 4.2V19.8Q10 24 5.8 24H4.2Q0 24 0 19.8Z'], P: [10, 'M0 24V0H5.8Q10 0 10 4.2V8.8Q10 13 5.8 13H0'],
  Q: [10, 'M0 4.2Q0 0 4.2 0H5.8Q10 0 10 4.2V19.8Q10 24 5.8 24H4.2Q0 24 0 19.8Z', 'M7 20.4L6 18.6L10.8 27.2' /* bolak-balik: pangkalnya jadi bulat */], R: [10, 'M0 24V0H5.8Q10 0 10 4.2V8.6Q10 12.8 5.8 12.8H0', 'M5.2 12.8L10.1 27.5'], S: [10, 'M10 5.8V5A5 5 0 0 0 0 5V6.6Q0 9.9 3.2 11.1L6.8 12.7Q10 14 10 17.3V19A5 5 0 0 1 0 19V18.2'],
  T: [10, 'M0 0H10M5 0V24'], U: [10, 'M0 0V19A5 5 0 0 0 10 19V0'], V: [10, 'M-.7 -4L4.2 24H5.8L10.7 -4'], W: [14, 'M-.5 -4L3 24H3.4L7 7L10.6 24H11L14.5 -4'], X: [10, 'M-.5 -4L10.5 28M10.5 -4L-.5 28'], Y: [10, 'M-.5 -4L5 12.6L10.5 -4M5 12.6V24'], Z: [10, 'M0 0H10L0 24H10'],
  0: [10, 'M0 5A5 5 0 0 1 10 5V19A5 5 0 0 1 0 19Z'], 1: [10, 'M4 4.4L8 .5V0V24' /* berbendera, tanpa kaki; duduk di kanan kotaknya */], 2: [10, 'M0 5.8V5A5 5 0 0 1 10 5V6.4Q10 8.8 8.4 11.4L0 24H10'], 3: [10, 'M0 5A5 5 0 0 1 10 5V7Q10 11.5 5.6 11.5H4.2M5.6 11.5Q10 11.5 10 16V19A5 5 0 0 1 0 19'],
  4: [10, 'M10.1 -4L.2 18.8H10M7.6 17.4V24'], 5: [10, 'M9.6 0H.8V10.4Q2.4 8.8 5 8.8A5 5 0 0 1 10 13.8V19A5 5 0 0 1 0 19'], 6: [10, 'M0 16V19A5 5 0 0 0 10 19V15.6A5 5 0 0 0 0 15.6V5A5 5 0 0 1 10 5'], 7: [10, 'M0 0H10L3.5 28'],
  8: [10, 'M.6 5A4.4 5 0 0 1 9.4 5V6.4A4.4 5 0 0 1 .6 6.4ZM0 16.4A5 5 0 0 1 10 16.4V19A5 5 0 0 1 0 19Z'], 9: [10, 'M10 8.4V5A5 5 0 0 0 0 5V8.4A5 5 0 0 0 10 8.4V19A5 5 0 0 1 0 19'],
};
// ---------- ukuran (mm). Garis tepi terputus di jepitan bingkai: letaknya sebagai bagian dari lebar pelat
const MOBIL = { W: 430, T: 135, tepi: 8, dasar: [27, 30, 35], tulis: [228, 230, 229], bingkai: 4, atas: [.12, .50, .88], bawah: [.138, .855] };
export const JENIS = {
  mobil: MOBIL, avanza: { ...MOBIL, W: 460 }, motor: { ...MOBIL, W: 345, bingkai: 0, atas: [.2, .8], bawah: [] },  // bidang pelat di model Avanza lebih lebar 3 cm
  truk: { W: 460, T: 135, tepi: 7, dasar: [226, 170, 22], tulis: [25, 24, 21], bingkai: 0, atas: [], bawah: [] } };
const TINGGI = 66, TEBAL = 9, LANGSING = .92, ATAS = 16.5, JARAK = 6, JEDA = 24, KIRI = 15, KANAN = 20, MASA = { atas: 95, tinggi: 23, angka: 17, tebal: 4, titik: 3.3, jeda: 4, sela: 8.7 }, LEBAR_MASA = 4 * MASA.angka + 2 * (MASA.jeda + MASA.titik + MASA.sela);
// huruf yang harus dirampingkan ikut lebih tipis supaya lubangnya tidak tertutup
const tebal = k => TEBAL * Math.min(1, .4 + .7 * k), satuan = k => (TINGGI - tebal(k)) / 24, datar = k => satuan(k) * k * LANGSING, lebar = (c, k) => H[c][0] * datar(k) + tebal(k);
// letak tiap huruf: x = tepi kiri, l = lebarnya, k = berapa kali dirampingkan. Nomor pelat memenuhi lebarnya seperti aslinya (kode di kiri, huruf di kanan); teks lain di tengah
export function susun(teks, W = JENIS.mobil.W) {
  const kata = teks.split(' ').filter(Boolean), muat = W - KIRI - KANAN; let k = 1, L, isi; const pelat = BENTUK.test(kata.join('')) && kata.length > 1, jarak = q => (pelat && !/\d/.test(q) ? 8.5 : JARAK) * Math.max(.6, k) /* huruf belakang di foto lebih renggang dari angkanya */, hitung = () => { L = kata.map(q => [...q].reduce((a, c) => a + lebar(c, k), (q.length - 1) * jarak(q))); isi = L.reduce((a, b) => a + b, 0) + (kata.length - 1) * JEDA; };
  for (hitung(); isi > muat && k > .3; k -= .01) hitung();
  const sisa = Math.max(0, muat - isi), n = kata.length - 1; let lega = 0, X;
  if (pelat && n === 2) { const pakai = Math.min(muat, isi + 2 * 62), a = KIRI + (muat - pakai) / 2, z = a + pakai, t = ((a + L[0] + z - L[2]) / 2 + W / 2) / 2, kiri = a + L[0] + JEDA, kanan = z - L[2] - JEDA - L[1]; X = [a, Math.min(kanan, Math.max(kiri, t - L[1] / 2)), z - L[2]]; }
  else { const huruf = kata.reduce((a, q) => a + q.length - 1, 0), jeda = JEDA + (n ? Math.min(sisa / n, pelat ? 34 : 10) : 0); lega = huruf ? Math.min((sisa - (jeda - JEDA) * n) / huruf, 7) : 0; const P = kata.map((q, i) => L[i] + (q.length - 1) * lega); let x = (W - P.reduce((a, b) => a + b, 0) - jeda * n) / 2; X = P.map(l => { const v = x; x += l + jeda; return v; }); }
  const huruf = kata.flatMap((q, i) => { let x = X[i]; return [...q].map(c => { const l = lebar(c, k), o = { c, x, l }; x += l + jarak(q) + lega; return o; }); }), a = pelat ? 1 : -1;
  return { huruf, k, tengah: a > 0 ? Math.max(KIRI + LEBAR_MASA / 2, X[1] + L[1] + (kata[1].length - 1) * lega - LEBAR_MASA / 2) : W / 2 }; // tengahnya masa berlaku: rata kanan dengan angkanya
}

// ---------- gambar
const acak = n => { let a = n; return () => { a = Math.imul(a, 1664525) + 1013904223 >>> 0; return a / 4294967296; }; }, warna = (w, a = 1) => `rgb(${w.map(Math.round).join(' ')}/${a})`;
const kotak = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
function garisHuruf(c, h, x, y, sx, sy, t) { c.save(); c.beginPath(); c.rect(x - 20, y, 24 * sx + 60, 24 * sy + t); c.clip(); c.lineWidth = t; H[h].slice(1).forEach((d, i) => { const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix([sx, 0, 0, sy, x + t / 2, y + t / 2])); c.lineCap = i ? 'butt' : 'square'; c.stroke(p); }); c.restore(); }
// tulisan, garis tepi, dan jepitan bingkai dengan satu warna: dipakai untuk warna dan untuk peta timbul
const MASA_KINI = masaPelat();
function cetak(c, teks, J, w, jepit) {
  const { huruf, k, tengah } = susun(teks, J.W), t = J.tepi; c.strokeStyle = c.fillStyle = w; c.lineCap = 'square'; c.lineJoin = 'round'; c.miterLimit = 3;
  c.save(); if (J.atas.length) { c.beginPath(); c.rect(0, 0, J.W, J.T); for (const [L, y] of [[J.atas, 0], [J.bawah, J.T - 20]]) for (const f of L) c.rect(f * J.W - 6.5, y, 13, 20); c.clip('evenodd'); } kotak(c, t, t, J.W - 2 * t, J.T - 2 * t, 9); c.lineWidth = 2.7; c.stroke(); c.restore();
  for (const { c: h, x } of huruf) garisHuruf(c, h, x, ATAS, datar(k), satuan(k), tebal(k));
  { const { atas: y, tinggi, angka: l, tebal: e, titik, jeda, sela } = MASA; let x = tengah - LEBAR_MASA / 2; MASA_KINI.split('·').forEach((q, i) => { if (i) { c.beginPath(); c.arc(x + sela + titik, y + tinggi / 2, titik, 0, 7); c.fill(); x += 2 * (sela + titik); } garisHuruf(c, q[0], x, y, (l - e) / 10, (tinggi - e) / 24, e); garisHuruf(c, q[1], x + l + jeda, y, (l - e) / 10, (tinggi - e) / 24, e); x += 2 * l + jeda; }); }
  if (jepit) { c.fillStyle = jepit; for (const [L, y] of [[J.atas, -5], [J.bawah, J.T - 9]]) for (const f of L) { kotak(c, f * J.W - 5, y, 10, 14, 2); c.fill(); } }
}
export function gambarPelat(kanvas, teks, jenis = 'mobil', aus = true) {
  const J = JENIS[jenis], c = kanvas.getContext('2d'), R = acak(77), [w, h] = [kanvas.width, kanvas.height]; c.setTransform(w / J.W, 0, 0, h / J.T, 0, 0); c.fillStyle = 'rgb(13 14 15)'; c.fillRect(0, 0, J.W, J.T);
  const b = J.bingkai, g = c.createLinearGradient(0, 0, J.W * .25, J.T); g.addColorStop(0, warna(J.dasar.map(v => v * 1.07))); g.addColorStop(1, warna(J.dasar.map(v => v * .93))); if (b) kotak(c, b, b, J.W - 2 * b, J.T - 2 * b, 9); else kotak(c, 0, 0, J.W, J.T, 9); c.fillStyle = g; c.fill();
  if (aus && w > 300) for (let i = 0; i < 260; i++) { c.fillStyle = warna(i % 2 ? [255, 255, 255] : [0, 0, 0], .014); c.beginPath(); c.ellipse(R() * J.W, R() * J.T, 6 + R() * 26, 3 + R() * 9, R() * 3, 0, 7); c.fill(); }
  cetak(c, teks, J, warna(J.tulis), b && 'rgb(17 18 20)'); if (!aus || w <= 300) return kanvas;
  // cat terkelupas kecil dan goresan halus, lalu debu yang mengumpul di bawah
  for (let i = 0; i < 190; i++) { c.fillStyle = warna(J.dasar, .55); c.beginPath(); c.arc(R() * J.W, R() * J.T, .25 + R() * R() * .8, 0, 7); c.fill(); } c.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = R() * J.W, y = R() * J.T, l = 6 + R() * 26; c.strokeStyle = warna(i % 3 ? [150, 146, 138] : J.dasar, .22); c.lineWidth = .3 + R() * .3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + (R() - .5) * 7); c.stroke(); }
  const d = c.createLinearGradient(0, J.T * .35, 0, J.T); d.addColorStop(0, 'rgb(158 144 122/.02)'); d.addColorStop(1, 'rgb(158 144 122/.10)'); c.fillStyle = d; c.fillRect(0, 0, J.W, J.T);
  for (let i = 0; i < 420; i++) { c.fillStyle = 'rgb(168 154 132/.16)'; c.beginPath(); c.arc(R() * J.W, J.T * (1 - R() * R()), .3 + R() * .7, 0, 7); c.fill(); }
  return kanvas;
}
// arah permukaan huruf yang dicetak dari belakang (RGB) dan kasarnya (A), dari tinggi yang dilembutkan. Baris pertama = tepi atas pelat
function timbul(teks, jenis, w, h) {
  const J = JENIS[jenis], k = document.createElement('canvas'); k.width = w; k.height = h; const c = k.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.setTransform(w / J.W, 0, 0, h / J.T, 0, 0); cetak(c, teks, J, '#f00', J.bingkai && '#ff0'); if (J.bingkai) { c.strokeStyle = '#ff0'; c.lineWidth = J.bingkai * 2; c.strokeRect(0, 0, J.W, J.T); }
  const P = c.getImageData(0, 0, w, h).data, n = w * h, q = Math.max(1, Math.round(w / 700)); let A = new Float32Array(n), B = new Float32Array(n); for (let i = 0; i < n; i++) A[i] = P[i * 4] / 255;
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0; for (let j = -q; j <= q; j++) a += A[Math.min(h - 1, Math.max(0, y + j * dy)) * w + Math.min(w - 1, Math.max(0, x + j * dx))]; B[y * w + x] = a / (2 * q + 1); } [A, B] = [B, A]; }
  const D = new Uint8Array(n * 4), R = acak(5), kuat = 1.5 * w / 1024 * 2; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = (A[y * w + Math.max(0, x - 1)] - A[y * w + Math.min(w - 1, x + 1)]) * kuat, b = (A[Math.max(0, y - 1) * w + x] - A[Math.min(h - 1, y + 1) * w + x]) * kuat, l = 127 / Math.hypot(a, b, 1); D[i * 4] = 128 + a * l; D[i * 4 + 1] = 128 + b * l; D[i * 4 + 2] = 128 + l; D[i * 4 + 3] = 255 * (P[i * 4 + 1] > 127 ? .24 : .50 - .08 * A[i] + .12 * (y / h) ** 2 + (R() - .5) * .05); }
  return D;
}

// ---------- pelat yang sedang dipakai. Kendaraan mendaftar lewat bahanPelat(); mengganti teks cuma mengunggah ulang gambarnya
let kini = BAWAAN; const pemakai = new Set();
export const pelatKini = () => kini;
export function pasangPelat(t) { const v = rapikan(t) || BAWAAN; if (v === kini) return v; kini = v; pemakai.forEach(f => f()); return v; }
// T = three.js. halus = mutu tinggi dan ultra: hurufnya timbul dan bingkainya mengilap
export function bahanPelat(T, { jenis = 'mobil', halus = false, aniso = 4, ...o } = {}) {
  const J = JENIS[jenis], w = halus ? 1024 : 512, h = Math.round(w * J.T / J.W), k = document.createElement('canvas'); k.width = w; k.height = h;
  const siap = t => { t.flipY = false; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; return t; }, map = siap(new T.CanvasTexture(k)); map.colorSpace = T.SRGBColorSpace;
  const normalMap = halus ? siap(new T.DataTexture(new Uint8Array(w * h * 4), w, h)) : null, segar = () => { gambarPelat(k, kini, jenis); map.needsUpdate = true; if (normalMap) { normalMap.image.data.set(timbul(kini, jenis, w, h)); normalMap.needsUpdate = true; } }; segar(); pemakai.add(segar);
  const b = new T.MeshStandardMaterial({ map, metalness: 0, roughness: .5, color: new T.Color().setScalar(jenis === 'truk' ? .95 : .78), ...(normalMap && { normalMap }), ...o }); // cat tua berdebu hampir tidak memantulkan langit; tanpa ini hitamnya jadi abu di siang hari. Bingkai plastiknya tetap kilap
  b.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n\tmaterial.specularColor *= ${normalMap ? 'mix( .75, .22, smoothstep( .24, .36, roughnessFactor ) )' : '.22'};`); if (normalMap) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = texture2D( normalMap, vNormalMapUv ).a;'); }; b.customProgramCacheKey = () => 'pelat' + +!!normalMap; return b;
}
