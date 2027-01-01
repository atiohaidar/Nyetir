// Mencari jalan untuk film: dari titik ke titik lewat jalan kampus, di lajur kiri, dengan tikungan yang halus. Tanpa three.js, jadi bisa diuji di Node.
// Petak jalannya sama dengan yang dipakai patroli (js/peta-patroli.js): 1 m, sudah lega 1,2 m dari semua benda.
import { PETA } from '../peta-patroli.js';
const { x: X, y: Y, w: W, h: H } = PETA, jepit = (v, a, b) => Math.min(b, Math.max(a, v));
export const putar = a => Math.atan2(Math.sin(a), Math.cos(a));
let B = null, LEGA = null, PETAK = null;  // B = petak jalan, LEGA = kira-kira berapa meter ke tepi
// K = Tabrakan yang petanya sudah lengkap: petak yang ternyata ada tiang atau bendanya tidak dipakai (js/peta-patroli.js bisa sedikit lebih tua daripada petanya)
export function siapkanJalan(K) { B = null; PETAK = K; siap(); const P = []; for (let a = -1.1; a <= 1.11; a += .2) for (let b = -1.1; b <= 1.11; b += .2) if (a * a + b * b < 1.25) P.push([a, b]); for (let c = 0; c < W * H; c++) if (B[c]) { const [x, y] = tempat(c); for (const [a, b] of P) if (K.petak(x + a, y + b) === 2) { B[c] = 0; break; } } ukur(); }
function siap() {
  if (B) return; B = new Uint8Array(W * H); let c = 0, v = 0; for (const a of PETA.isi.split(',')) { const n = parseInt(a, 36); if (v) B.fill(1, c, c + n); c += n; v = 1 - v; } ukur();
}
function ukur() {
  LEGA = new Float32Array(W * H); const T = [[-1, 1], [-W, 1], [-W - 1, 1.41], [1 - W, 1.41]]; for (let i = 0; i < W * H; i++) LEGA[i] = B[i] ? 99 : 0;
  for (let i = W + 1; i < W * H; i++) for (const [g, d] of T) LEGA[i] = Math.min(LEGA[i], LEGA[i + g] + d); for (let i = W * H - W - 2; i >= 0; i--) for (const [g, d] of T) LEGA[i] = Math.min(LEGA[i], LEGA[i - g] + d);
}
const nomor = (x, y) => { const i = Math.floor(x - X), j = Math.floor(y - Y); return i < 1 || j < 1 || i >= W - 1 || j >= H - 1 ? -1 : j * W + i; }, tempat = c => [X + c % W + .5, Y + Math.floor(c / W) + .5];
export const diJalan = (x, y) => { siap(); const c = nomor(x, y); return c >= 0 && !!B[c]; };
// petak jalan terdekat; null kalau lebih jauh dari r meter
export function rapat(x, y, r = 30) { siap(); let d = r * r + 1, n = null; const R = Math.ceil(r); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const e = a * a + b * b; if (e >= d) continue; const c = nomor(x + a, y + b); if (c >= 0 && B[c]) { d = e; n = c; } } return n == null ? null : { titik: d ? tempat(n) : [x, y], jauh: Math.sqrt(d) }; }

// ---------- satu jalur: titik tiap JARAK meter. s = meter dari awal
const JARAK = .5;
// di tikungan yang hampir sebesar putaran setirnya, mobil yang kencang melebar keluar: lajunya dikurangi
export const cengkeram = (grip, k) => Math.min(grip, .36 + jepit((1 / (Math.abs(k) + 1e-4) - 7) / 16, 0, 1) * .5);
export class Jalur {
  constructor(titik) { this.ubah(titik); }
  ubah(titik) {
    const P = [titik[0]]; for (const q of titik) if (Math.hypot(q[0] - P.at(-1)[0], q[1] - P.at(-1)[1]) > .02) P.push(q); if (P.length < 2) P.push([P[0][0] + .1, P[0][1]]);
    const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.panjang = S.at(-1); const n = Math.max(2, Math.round(this.panjang / JARAK) + 1); this.n = n; this.d = this.panjang / (n - 1); this.x = new Float64Array(n); this.y = new Float64Array(n); this.k = new Float64Array(n);
    for (let i = 0, j = 0; i < n; i++) { const s = Math.min(this.panjang, i * this.d); while (j < S.length - 2 && S[j + 1] < s) j++; const q = (s - S[j]) / (S[j + 1] - S[j]); this.x[i] = P[j][0] + (P[j + 1][0] - P[j][0]) * q; this.y[i] = P[j][1] + (P[j + 1][1] - P[j][1]) * q; }
    const g = Math.max(1, Math.round(2 / this.d)); for (let i = 0; i < n; i++) { const a = jepit(i - g, 0, n - 1), b = jepit(i + g, 0, n - 1); if (a === i || b === i) continue; const ax = this.x[i] - this.x[a], ay = this.y[i] - this.y[a], bx = this.x[b] - this.x[i], by = this.y[b] - this.y[i], l = Math.hypot(ax, ay) * Math.hypot(bx, by) * Math.hypot(ax + bx, ay + by); this.k[i] = l > 1e-9 ? 2 * (ax * by - ay * bx) / l : 0; }
  }
  // letak di meter s, w meter ke kiri dari garisnya: [x, y, arah]. Lewat ujungnya diteruskan lurus
  di(s, w = 0) { const f = jepit(s / this.d, 0, this.n - 1.000001), i = Math.floor(f), q = f - i, a = Math.max(0, i - 1), b = Math.min(this.n - 1, i + 2), t = Math.atan2(this.y[b] - this.y[a], this.x[b] - this.x[a]), lebih = s < 0 ? s : s > this.panjang ? s - this.panjang : 0, c = Math.cos(t), n = Math.sin(t); return [this.x[i] + (this.x[i + 1] - this.x[i]) * q + c * lebih - n * w, this.y[i] + (this.y[i + 1] - this.y[i]) * q + n * lebih + c * w, t]; }
  lengkung(s) { return this.k[jepit(Math.round(s / this.d), 0, this.n - 1)]; }
  // meter terdekat dengan (x, y), dicari dari s0 - mundur sampai s0 + maju. w = meter ke kiri dari garisnya
  cari(x, y, s0 = null, mundur = 4, maju = 12) { let a = 0, b = this.n - 1; if (s0 != null) { a = jepit(Math.floor((s0 - mundur) / this.d), 0, this.n - 1); b = jepit(Math.ceil((s0 + maju) / this.d), 0, this.n - 1); } let d = 1e18, n = a; for (let i = a; i <= b; i++) { const e = (this.x[i] - x) ** 2 + (this.y[i] - y) ** 2; if (e < d) { d = e; n = i; } } const [X, Y, t] = this.di(n * this.d), f = (x - X) * Math.cos(t) + (y - Y) * Math.sin(t), w = (y - Y) * Math.cos(t) - (x - X) * Math.sin(t); return { s: jepit(n * this.d + jepit(f, -this.d, this.d), 0, this.panjang), w, jauh: Math.sqrt(d) }; }
  // laju tercepat tiap titik (m/s) kalau menikung paling keras grip (g) dan mengerem rem (m/s2); akhir = laju di ujungnya
  laju(grip, rem, puncak, akhir = 1e9, sempit = 6.2) { const V = new Float64Array(this.n); for (let i = 0; i < this.n; i++) V[i] = Math.min(puncak, Math.sqrt(cengkeram(grip, this.k[i]) * 9.81 / (Math.abs(this.k[i]) + 1e-4)), B && diJalan(this.x[i], this.y[i]) && lega(this.x[i], this.y[i]) < 2 ? sempit : 1e9); V[this.n - 1] = Math.min(V[this.n - 1], akhir); for (let i = this.n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * rem * this.d)); return V; }
}
export const lega = (x, y) => { const c = nomor(x, y); return c < 0 ? 0 : LEGA[c]; };
const haluskan = (P, kali, bebas) => { for (let z = 0; z < kali; z++) { const Q = P.map(p => p.slice()); for (let i = 1; i < P.length - 1; i++) { const x = (P[i - 1][0] + P[i][0] * 2 + P[i + 1][0]) / 4, y = (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4; if (lega(x, y) >= Math.min(2, lega(P[i][0], P[i][1]))) { Q[i][0] = x; Q[i][1] = y; } } if (bebas && Q.length > 6) { Q[0] = [0, 1].map(k => Q[1][k] * 2 - Q[2][k]); } P = Q; } return P; };

// jalan terpendek dari a ke b lewat petak jalan. arah = arah hadap mobilnya: ia tidak boleh langsung berbalik. Hasil: deret petak, atau null
function telusur(a, b, arah, lebar) {
  const c0 = nomor(...a), c1 = nomor(...b); if (c0 === c1) return [a, b]; const G = new Float64Array(W * H).fill(Infinity), D = new Int32Array(W * H).fill(-1), P = [], [bx, by] = b;
  const naik = (f, c) => { let i = P.length; P.push([f, c]); while (i) { const j = i - 1 >> 1; if (P[j][0] <= f) break; P[i] = P[j]; i = j; } P[i] = [f, c]; }, ambil = () => { const o = P[0], q = P.pop(); if (P.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= P.length) break; if (j + 1 < P.length && P[j + 1][0] < P[j][0]) j++; if (P[j][0] >= q[0]) break; P[i] = P[j]; i = j; } P[i] = q; } return o[1]; };
  const larang = c => { if (arah == null) return false; const [x, y] = tempat(c), dx = x - a[0], dy = y - a[1], d = Math.hypot(dx, dy); return d > 2 && d < 16 && (dx * Math.cos(arah) + dy * Math.sin(arah)) / d < -.25; }, sisa = c => { const [x, y] = tempat(c); return Math.hypot(x - bx, y - by); };
  const T = [[1, 1], [-1, 1], [W, 1], [-W, 1], [W + 1, 1.414], [W - 1, 1.414], [1 - W, 1.414], [-1 - W, 1.414]]; G[c0] = 0; naik(sisa(c0), c0); const beres = new Uint8Array(W * H);
  while (P.length) { const c = ambil(); if (beres[c]) continue; beres[c] = 1; if (c === c1) break; for (const [g, d] of T) { const k = c + g; if (!B[k] || beres[k] || larang(k) || lebar === true && LEGA[k] < 1.2 && k !== c1 && G[c] > 6) continue; const l = G[c] + d * (1 + (lebar ? 4 : 1.4) * Math.max(0, 3 - LEGA[k])); if (l < G[k]) { G[k] = l; D[k] = c; naik(l + sisa(k), k); } } }
  if (D[c1] < 0) return null; const o = []; for (let c = c1; c !== -1; c = D[c]) o.push(tempat(c)); return o.reverse();
}
// tikungan yang lebih tajam daripada putaran setir mobil dilebarkan
function luruskan(Q) { for (let z = 0; z < 60; z++) { const J = new Jalur(Q), T = Q.map(() => false); let ada = false; for (let i = 0; i < Q.length; i++) { const { s } = J.cari(...Q[i], i * J.panjang / (Q.length - 1), 6, 6); if (Math.abs(J.lengkung(s)) > .165) { ada = true; for (let j = -4; j <= 4; j++) T[i + j] = true; } } if (!ada) break; Q = Q.map((p, i) => { if (!T[i] || i < 1 || i > Q.length - 2) return p; const q = [0, 1].map(k => (Q[i - 1][k] + p[k] * 2 + Q[i + 1][k]) / 4); return diJalan(...q) ? q : p; }); if (T[1]) Q[0] = [0, 1].map(k => Q[1][k] * 2 - Q[2][k]); } return Q; }
// Garis digeser menjauh dari benda menurut sapuan badannya: moncong mobil menyapu ke luar tikungan, ekor truk memotong ke dalam.
// badan = { a, b: ujung belakang dan depan dari poros belakang, l: setengah lebar, ekor: { engsel, panjang, belakang, depan, l } }
const MOBIL = { a: -.95, b: 3.75, l: 1.1 };
export const BADAN_TRUK = { a: -.95, b: 5.1, l: 1.45, ekor: { engsel: .55, panjang: 5.1, belakang: -6.5, depan: .7, l: 1.45 } };
function renggangkan(Q, badan = MOBIL) {
  if (!PETAK) return Q; for (let z = 0; z < 16; z++) {
    const J = new Jalur(Q), n = Math.ceil(J.panjang), dorong = new Float64Array(n + 1); let ada = false, te = J.di(0)[2]; const E = badan.ekor;
    const sapu = (x, y, t, a, b, l, i) => { const c = Math.cos(t), s = Math.sin(t); for (let f = a; f <= b + .01; f += .3) for (const w of [-l, -l * .6, l * .6, l]) if (PETAK.petak(x + f * c - w * s, y + f * s + w * c) === 2) { ada = true; const g = -Math.sign(w) * (Math.abs(w) === l ? .22 : .4), m = Math.round(i + Math.max(0, f) * .6); for (let j = -5; j <= 5; j++) { const k = m + j; if (k < 0 || k > n) continue; const h = g * (1 - Math.abs(j) / 6); if (Math.abs(h) > Math.abs(dorong[k])) dorong[k] = h; } } };
    for (let i = 0; i <= n; i++) { const [x, y, t] = J.di(i); sapu(x, y, t, badan.a, badan.b, badan.l, i); if (E) { te += Math.sin(t - te) / E.panjang; sapu(x + E.engsel * Math.cos(t), y + E.engsel * Math.sin(t), te, E.belakang, E.depan, E.l, i); } }
    if (!ada) break; Q = haluskan(Array.from(dorong, (w, i) => J.di(i, w).slice(0, 2)), 1);
  } return Q;
}
// titik = [[x, y], ...] yang dilewati berurutan. kiri = seberapa jauh ke lajur kiri (0 = tengah jalan, 1 = penuh). Hasil: Jalur, atau { salah: nomor ruas yang tidak tersambung }
export function rutekan(titik, { arah = null, kiri = 1, awal = null, lebar = false, badan } = {}) {
  siap(); const P = []; let hadap = arah; for (let i = 0; i < titik.length - 1; i++) { const q = telusur(titik[i], titik[i + 1], hadap, lebar) || (hadap != null ? telusur(titik[i], titik[i + 1], null, lebar) : null) || (lebar ? telusur(titik[i], titik[i + 1], hadap, 1) || telusur(titik[i], titik[i + 1], null, 1) : null); if (!q) return { salah: i }; P.push(...(P.length ? q.slice(1) : q)); const n = q.length; hadap = n > 6 ? Math.atan2(q[n - 1][1] - q[n - 6][1], q[n - 1][0] - q[n - 6][0]) : hadap; }
  if (P.length < 4) return new Jalur([titik[0], titik.at(-1)]); const J = new Jalur(haluskan(P, lebar ? 90 : 24)), n = Math.ceil(J.panjang), geser = [];
  // lajur kiri: sejauh yang muat di jalannya, paling banyak 1,7 m dari tengah. Di lapangan luas tidak ada lajur
  for (let i = 0; i <= n; i++) { let a = 0, b = 0; while (a < 7 && diJalan(...J.di(i, a + .5))) a += .5; while (b < 7 && diJalan(...J.di(i, -b - .5))) b += .5; const lebar = a + b; geser.push(lebar >= 11 ? 0 : (a - b) / 2 + kiri * Math.min(1.7, Math.max(0, lebar / 2 - .4))); }
  const halus = geser.map((_, i) => { let t = 0, m = 0; for (let j = -9; j <= 9; j++) { const q = geser[jepit(i + j, 0, n)], w = 10 - Math.abs(j); t += q * w; m += w; } return t / m; }); let Q = halus.map((w, i) => { w = jepit(w, -3, 3); let p = J.di(i, w); for (let n = 0; n < 6 && lega(p[0], p[1]) < 2; n++) p = J.di(i, w *= .7); return p.slice(0, 2); }); Q = renggangkan(luruskan(haluskan(Q, 14, true)), badan);
  if (awal) { /* mobilnya sedang di tempat lain dari garisnya: pindah pelan-pelan ke garis itu */ const [dx, dy] = [awal[0] - Q[0][0], awal[1] - Q[0][1]]; Q = Q.map((p, i) => { const q = Math.max(0, 1 - i / 14), r = q * q * (3 - 2 * q); return [p[0] + dx * r, p[1] + dy * r]; }); }
  return new Jalur(Q);
}
// langkah relatif: [{ lurus: 30 }, { belok: 'kanan', derajat: 90, radius: 9 }, { mundur: 8 }, { berhenti: 2 }] dari (x, y, t). Hasil: ruas = [{ J, arah: 1 | -1, diam }]
export function langkahkan([x, y, t], L) {
  const R = []; let P = [[x, y]], arah = 1; const tutup = diam => { if (P.length > 1) R.push({ J: new Jalur(P), arah, diam: diam || 0 }); else if (diam) { if (R.length) R.at(-1).diam += diam; else R.push({ J: new Jalur([[x, y], [x + .2 * Math.cos(t), y + .2 * Math.sin(t)]]), arah: 1, diam, tunggu: true }); } P = [[x, y]]; };
  const maju = (d, k, ke) => { if (ke !== arah) { tutup(0); arah = ke; } const n = Math.max(1, Math.ceil(d / .25)); for (let i = 0; i < n; i++) { const e = d / n * ke, a = k * d / n; x += Math.cos(t + a / 2) * e; y += Math.sin(t + a / 2) * e; t += a; P.push([x, y]); } };
  for (const q of L) { if (q.lurus) maju(q.lurus, 0, 1); else if (q.mundur) maju(q.mundur, 0, -1); else if (q.belok) { const r = q.radius, a = q.derajat * Math.PI / 180; maju(r * a, (q.belok === 'kiri' ? 1 : -1) / r, 1); } else if (q.berhenti) tutup(q.berhenti); }
  tutup(0); return R;
}
