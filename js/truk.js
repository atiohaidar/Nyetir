// Gerak truk: satu kepala 4x2 dan satu ekor peti kemas, dua benda padat yang disatukan king pin. Satuan, arah, dan antarmukanya sama dengan Mobil di gerak.js.
// Titik acuan kepala = tengah gandar belakangnya. Titik acuan ekor = king pin, jadi semua yang di belakangnya bernilai negatif.
import { buatTepi } from './tabrak.js'; import { PULANG, pulangkan, lepasSetir } from './gerak.js'; import { banKasar, sifat } from './tanah.js'; import { landaiTanah } from './landai.js';
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), dekati = (v, t, d) => v + Math.sign(t - v) * Math.min(Math.abs(t - v), d), G = 9.81;

// ---------- ukuran (bentuk.md) dan berat. Berat, titik berat, pegas, dan cengkeram adalah perkiraan
export const KEPALA = { L: 3.60, W: 2.49, P: 5.90, depan: 1.35, belakang: .95, pin: .55, kabin: 2.20, tinggiKabin: 2.80, jejakDepan: 2.05, jejakBelakang: 1.86, rodaR: .526, rodaL: .275, tinggiPin: 1.25, kolong: .30,
  massa: 6500, b: 2.44, tinggi: 1.0, putar: 19200, angguk: 17000, miring: 5200 };
export const EKOR = {
  20: { nama: '20 kaki', W: 2.48, P: 7.20, depan: .70, belakang: 6.50, gandar: [4.45, 5.76], jejak: 1.84, kaki: 2.45, peti: [-.39, -6.448], lantai: 1.50, atap: 4.09, massa: 20000, b: 3.40, tinggi: 2.2, putar: 80000, angguk: 72000, miring: 22000 },
  // hanya untuk dibandingkan dengan tabel fakta: terlalu panjang untuk jalan kampus
  40: { nama: '40 kaki', W: 2.48, P: 12.20, depan: 1.00, belakang: 11.20, gandar: [7.19, 8.50, 9.81], jejak: 1.84, kaki: 2.45, peti: [.95, -11.24], lantai: 1.50, atap: 4.09, massa: 26000, b: 5.30, tinggi: 2.2, putar: 330000, angguk: 320000, miring: 28000 },
};
export const ATUR_TRUK = {
  putaran: 2.25, kunci: .68, lajuTangan: .94, lajuPompa: 1.5,           // putaran setir ke satu sisi, sudut roda mentok, putaran per detik biasa dan paling cepat
  cengkeram: .7, kaku: 5.5,                                            // batas ban, dan kekakuan menyamping dikali bebannya (per radian)
  gulir: .007, udara: 4.2, rem: 4.5, abs: .85, remPelan: .4,           // rem penuh m/s2; di bawah 5 km/jam kaki cukup 40 persen
  mati: .25, naik: .4, lepasMati: .1, lepas: .35, parkir: 1.8, matiParkir: .3, naikParkir: .5, // rem angin: diam dulu, lalu naik. Rata-rata terlambat 0,45 detik
  merayapMaju: .667, merayapMundur: .471, tarikRayap: 13000, tarik: 27000, tarikMundur: 24000, remMesin: .15, laju: 11.1,
  gigi: [9.647, 6.993, 5.021, 3.636, 2.653, 1.923, 1.38, 1], gigiMundur: 13.636, akhir: 5.428, guling: .5126, langsam: 650, naikGigi: 1700, turunGigi: 1000, jeda: .45,
};
const K = KEPALA, A = ATUR_TRUK;
// Setir truk yang dilepas waktu maju: rumusnya sama dengan mobil (lepasSetir di gerak.js), langsung bergerak dan makin kencang makin cepat. Setirnya lebih besar dan berat, bannya lebih lebar, dan minyak power steering menahan lebih kuat, jadi pulangnya lebih tenang daripada mobil.
// Perkiraan, bukan data pabrik
export const SETIR_TRUK = {
  J: .16, jejakBan: .03, habis: .3, jejakKaster: .025, kingpin: .12, lengan: .05, puntir: 900, gelinding: .5,
  gesek: .8, redam: 2.6, redamLaju: .8, batasMotor: 9, redamMotor: .6, pusat: 9, pusatLaju: .4, pusatMaks: 16, sekitar: .3, tangan: .04, terus: 1,
};
// pegas per sisi gandar (N/m), peredam, dan pasangan ban. bahu = setengah lebar tapak
const PEGAS = { depan: [260000, 14000], belakang: [520000, 24000], ekor: [620000, 26000] }, PIRING = { w: .42, k: 5e6, c: 9e4 }, TURUN = .09;

// Laju putar roda, cari sudut bengkok yang tenang untuk satu sudut setir: sin(g) = k (L2 - a cos g)
export const bengkokTenang = (delta, L2, a = K.pin) => { const k = Math.tan(delta) / K.L; let g = 0; for (let n = 0; n < 200; n++) { const s = k * (L2 - a * Math.cos(g)); if (Math.abs(s) >= 1) return null; g = Math.asin(s); } return g; };
// panjang ekor yang terasa: dua gandar yang berjejer sedikit saling menyeret
export const panjangEkor = E => E.gandar.reduce((a, x) => a + x * x, 0) / E.gandar.reduce((a, x) => a + x, 0);
// kabin menyentuh peti: pojok belakang kabin bertemu sisi peti
export const sudutMentok = E => { const x = K.L + K.depan - K.kabin - K.pin, y = K.W / 2, r = Math.hypot(x, y); return Math.PI - Math.atan2(y, x) - Math.asin(E.W / 2 / r); };

// ---------- dua badan pada satu sendi. Kecepatannya cukup empat angka: laju king pin (x, y) dan putaran tiap badan, jadi sambungannya tidak pernah lepas
class Sendi {
  constructor(p, e, jp, je) { this.p = p; this.e = e; this.jp = jp; this.je = je; this.q = [0, 0, 0, 0]; this.o = [0, 0, 0, 0]; }  // jp, je = jarak titik berat dari king pin, searah badan
  siap(tp, te) {
    const { p, e } = this, a = this.ax = this.jp * Math.cos(tp), b = this.ay = this.jp * Math.sin(tp), c = this.bx = this.je * Math.cos(te), d = this.by = this.je * Math.sin(te);
    this.d1 = 1 / (p.I + p.M * this.jp ** 2); this.d2 = 1 / (e.I + e.M * this.je ** 2); this.b11 = -p.M * b; this.b12 = -e.M * d; this.b21 = p.M * a; this.b22 = e.M * c;
    const m = p.M + e.M, xx = m - this.b11 ** 2 * this.d1 - this.b12 ** 2 * this.d2, yy = m - this.b21 ** 2 * this.d1 - this.b22 ** 2 * this.d2, xy = -this.b11 * this.b21 * this.d1 - this.b12 * this.b22 * this.d2, D = xx * yy - xy * xy;
    this.sxx = yy / D; this.syy = xx / D; this.sxy = -xy / D;
  }
  // momentum umum menjadi laju umum
  pecah(x, y, u, w, o) { const X = x - this.b11 * this.d1 * u - this.b12 * this.d2 * w, Y = y - this.b21 * this.d1 * u - this.b22 * this.d2 * w; o[0] = this.sxx * X + this.sxy * Y; o[1] = this.sxy * X + this.syy * Y; o[2] = this.d1 * (u - this.b11 * o[0] - this.b21 * o[1]); o[3] = this.d2 * (w - this.b12 * o[0] - this.b22 * o[1]); return o; }
  // laju kedua badan menjadi laju umum: momentum dan putarannya utuh, energinya tidak bisa bertambah
  masuk(fx = 0, fy = 0, fp = 0, fe = 0) { const { p, e } = this; this.pecah(p.M * p.vx + e.M * e.vx + fx, p.M * p.vy + e.M * e.vy + fy, p.I * p.w + p.M * (this.ax * p.vy - this.ay * p.vx) + fp, e.I * e.w + e.M * (this.bx * e.vy - this.by * e.vx) + fe, this.q); }
  keluar() { const { p, e, q } = this; p.w = q[2]; e.w = q[3]; p.vx = q[0] - q[2] * this.ay; p.vy = q[1] + q[2] * this.ax; e.vx = q[0] - q[3] * this.by; e.vy = q[1] + q[3] * this.bx; }
  // dipakai Tabrakan: ax, ay = titik sentuh dari titik berat badan itu
  mudah(b, ax, ay, nx, ny) { const k = b === this.p, x = ax + (k ? this.ax : this.bx), y = ay + (k ? this.ay : this.by), r = x * ny - y * nx, o = this.pecah(nx, ny, k ? r : 0, k ? 0 : r, this.o); return nx * o[0] + ny * o[1] + r * (k ? o[2] : o[3]); }
  dorong(b, ax, ay, fx, fy) { const k = b === this.p, x = ax + (k ? this.ax : this.bx), y = ay + (k ? this.ay : this.by), r = x * fy - y * fx, o = this.pecah(fx, fy, k ? r : 0, k ? 0 : r, this.o), q = this.q; for (let i = 0; i < 4; i++) q[i] += o[i]; this.keluar(); }
  geser(b, ax, ay, fx, fy) { const k = b === this.p, x = ax + (k ? this.ax : this.bx), y = ay + (k ? this.ay : this.by), r = x * fy - y * fx, o = this.pecah(fx, fy, k ? r : 0, k ? 0 : r, this.o); for (let i = 0; i < 4; i++) this.g[i] += o[i]; }
}

const TEPI_KEPALA = buatTepi(K.L + K.depan, -K.belakang, K.W / 2, .2);
export class Truk {
  constructor(x = 0, y = 0, t = 0, gigi = 'P', { ekor = '20', bengkok = 0 } = {}) {
    const E = this.E = typeof ekor === 'object' ? ekor : EKOR[ekor], badan = (o) => ({ vx: 0, vy: 0, w: 0, z: null, vz: 0, angguk: 0, vAngguk: 0, miring: 0, vMiring: 0, gx: 0, gy: 0, kx: 0, ky: 0, aku: true, im: 1 / o.M, ii: 1 / o.I, ...o });
    this.kepala = badan({ nama: 'kepala', M: K.massa, I: K.putar, Ia: K.angguk, Im: K.miring, b: K.b, h: K.tinggi, lebar: K.W, t });
    this.ekor = badan({ nama: 'ekor', M: E.massa, I: E.putar, Ia: E.angguk, Im: E.miring, b: -E.b, h: E.tinggi, lebar: E.W, t: t - bengkok });
    this.sendi = new Sendi(this.kepala, this.ekor, K.b - K.pin, -E.b); this.kepala.sambungan = this.ekor.sambungan = this.sendi; this.mentok = sudutMentok(E); this.L2 = panjangEkor(E);
    // beban diam tiap gandar dari keseimbangan berat
    const L2 = E.gandar.reduce((a, b) => a + b) / E.gandar.length, pin = E.massa * G * (1 - E.b / L2), nd = (K.massa * G * K.b + pin * K.pin) / K.L; this.bebanPin = pin;
    const sisi = (b, f, w, N, [k, c], bahu) => [1, -1].map(s => ({ b, f, w: s * w / 2, N, k, c, bahu }));
    this.roda = [...sisi(this.kepala, K.L, K.jejakDepan, nd / 2, PEGAS.depan, .1), ...sisi(this.kepala, 0, K.jejakBelakang, (K.massa * G + pin - nd) / 2, PEGAS.belakang, .26), ...E.gandar.flatMap(g => sisi(this.ekor, -g, E.jejak, (E.massa * G - pin) / 2 / E.gandar.length, PEGAS.ekor, .26))];
    this.gandar = this.roda.filter((_, i) => i % 2 === 0).map((r, i) => ({ b: r.b, f: r.f, i: i * 2, depan: i === 0, dorong: i === 1, jl: 0, jb: 0 }));
    // titik badan yang bisa menyentuh tanah kalau terguling: [maju, kiri, tinggi dari jalan]
    this.sudutBadan = [[K.L + K.depan, K.tinggiKabin], [K.L + K.depan - K.kabin, K.tinggiKabin], [K.L + K.depan, .5], [-K.belakang, 1]].flatMap(([f, z]) => [1, -1].map(s => ({ b: this.kepala, f, w: s * (z === 1 ? .43 : K.W / 2), z }))).concat(E.peti.flatMap(f => [E.lantai, E.atap].flatMap(z => [1, -1].map(s => ({ b: this.ekor, f, w: s * 1.219, z })))));
    this.kepala.tepi = TEPI_KEPALA; this.ekor.tepi = buatTepi(E.depan, -E.belakang, E.W / 2, .08); this.kepala.jauh = 6; this.ekor.jauh = E.P / 2 + 3; this.kepala.kolong = K.kolong; this.ekor.kolong = .45;
    for (const b of [this.kepala, this.ekor]) b.roda = this.roda.filter(r => r.b === b).map(r => [r.f, r.w, r.f > 0 ? -1 : 1]);
    this.ban = this.roda.map(() => 0); this.beban = this.roda.map(r => r.N); this.angkat = this.roda.map(() => 0); this.naikRoda = this.roda.map(() => false);
    Object.assign(this, { gigi, s: 0, vs: 0, vTangan: 0, dorong: 0, tBentur: 0, tLepas: 0, vPulang: 0, gas: 0, rem: 0, kaki: 0, tekanan: gigi === 'P' ? 1 : 0, parkir: gigi === 'P' ? 1 : 0, a: 0, aSamping: 0, k: 0, naik: 0, selip: 0, no: 1, jedaGigi: 0, rpm: A.langsam, terguling: false, terangkat: false, melipat: false, desis: 0, bantu: true, lamaSetir: 0, gigiTadi: gigi, gigit: true, membalik: false, jeda: 0, batas: 0, jejak: Array(40).fill([0, gigi === 'P' ? 1 : 0]).flat() });
    this.letak(x, y, t, t - bengkok);
  }
  // ---------- antarmuka yang sama dengan Mobil
  get ukuran() { return { ...K, ekor: this.E, total: this.panjang }; }
  get panjang() { return K.L + K.depan - K.pin + this.E.belakang; }
  get putaran() { return A.putaran; }
  get mentokSetir() { return A.kunci; }
  get t() { return this.kepala.t; } get w() { return this.kepala.w; } set w(v) { this.kepala.w = v; }
  get x() { return this.kepala.x - K.b * Math.cos(this.t); } get y() { return this.kepala.y - K.b * Math.sin(this.t); }
  set x(v) { const d = v - this.x; this.kepala.x += d; this.ekor.x += d; } set y(v) { const d = v - this.y; this.kepala.y += d; this.ekor.y += d; }
  set t(v) { this.letak(this.x, this.y, v, v - this.bengkok); }
  get v() { const b = this.kepala; return b.vx * Math.cos(b.t) + b.vy * Math.sin(b.t); }
  get vl() { const b = this.kepala; return b.vy * Math.cos(b.t) - b.vx * Math.sin(b.t) - b.w * K.b; }
  set v(n) { if (n === 0) { for (const b of [this.kepala, this.ekor]) b.vx = b.vy = b.w = 0; return; } const d = n - this.v; for (const b of [this.kepala, this.ekor]) { b.vx += d * Math.cos(b.t); b.vy += d * Math.sin(b.t); } }
  set vl(n) { const b = this.kepala, d = n - this.vl; b.vx -= d * Math.sin(b.t); b.vy += d * Math.cos(b.t); }
  get z() { return this.kepala.z; } get angguk() { return this.kepala.angguk; } get miring() { return this.kepala.miring; }
  get bengkok() { const d = this.kepala.t - this.ekor.t; return Math.atan2(Math.sin(d), Math.cos(d)); }  // positif = kepala menghadap lebih ke kiri daripada ekor
  get delta() { return Math.atan(Math.tan(A.kunci) * this.s / A.putaran); }
  letak(x, y, t, te) { const p = this.kepala, e = this.ekor, px = x + K.pin * Math.cos(t), py = y + K.pin * Math.sin(t); p.t = t; e.t = te; p.x = x + K.b * Math.cos(t); p.y = y + K.b * Math.sin(t); e.x = px - this.E.b * Math.cos(te); e.y = py - this.E.b * Math.sin(te); }
  tempat() { return [this.x, this.y, this.t, this.ekor.t]; }
  kembali([x, y, t, te = t]) { this.letak(x, y, t, te); for (const b of [this.kepala, this.ekor]) { b.vx = b.vy = b.w = b.vz = b.vAngguk = b.vMiring = b.angguk = b.miring = 0; b.z = null; } this.vTangan = this.dorong = this.tBentur = 0; }
  titik(f, w) { const c = Math.cos(this.t), s = Math.sin(this.t); return [this.x + f * c - w * s, this.y + f * s + w * c]; }
  pin() { return this.titik(K.pin, 0); }
  titikEkor(f, w) { const c = Math.cos(this.ekor.t), s = Math.sin(this.ekor.t), [x, y] = this.pin(); return [x + f * c - w * s, y + f * s + w * c]; }  // f dari king pin, ke belakang negatif
  pojok() { const f = K.L + K.depan, b = -K.belakang, w = K.W / 2; return [this.titik(f, w), this.titik(f, -w), this.titik(b, -w), this.titik(b, w)]; }
  pojokEkor() { const f = this.E.depan, b = -this.E.belakang, w = this.E.W / 2; return [this.titikEkor(f, w), this.titikEkor(f, -w), this.titikEkor(b, -w), this.titikEkor(b, w)]; }
  ujung(d, w) { return this.titikEkor(-this.E.belakang - d, w); }
  sudutRoda() { const k = Math.tan(this.delta) / K.L; if (Math.abs(k) < 1e-6) return [0, 0]; const r = 1 / k; return [Math.atan(K.L / (r - K.jejakDepan / 2)), Math.atan(K.L / (r + K.jejakDepan / 2))]; }
  // untuk kamera dan gambar
  tengah() { const [a, b] = this.titik(K.L + K.depan, 0), [c, d] = this.titikEkor(-this.E.belakang, 0); return [(a + c) / 2, (b + d) / 2]; }
  mata() { return [...this.titik(K.L + .35, -.62), 2.3]; }  // sopir duduk di kanan
  spion(sisi) { const s = sisi === 'kiri' ? 1 : -1; return { titik: [...this.titik(K.L + 1.05, s * 1.42), 2.25], arah: this.t + Math.PI - s * .1 }; }  // tempat cermin, dan arah pandangnya ke belakang sedikit ke luar
  // usul untuk kamera belakang: kepala dan seluruh ekor masuk layar. jauh dan tinggi dari pusat, dalam meter
  kamera() { return { pusat: this.tengah(), arah: this.t - this.bengkok / 2, jauh: this.panjang + 5, tunduk: .34, tinggi: 2 }; }
  gambar() { const satu = (b, x, y) => ({ x, y, t: b.t, z: b.z ?? 0, angguk: b.angguk, miring: b.miring, b: b.b, h: b.h }); return { kepala: satu(this.kepala, this.x, this.y), ekor: satu(this.ekor, ...this.pin()) }; }
  potret() { return { x: this.x, y: this.y, t: this.t, te: this.ekor.t }; }  // bisa dihaluskan antar langkah
  salinan() { return JSON.stringify([this.kepala, this.ekor].map(b => ['x', 'y', 't', 'vx', 'vy', 'w', 'z', 'vz', 'angguk', 'vAngguk', 'miring', 'vMiring'].map(k => b[k]))); }
  pulihkan(s) { JSON.parse(s).forEach((v, i) => ['x', 'y', 't', 'vx', 'vy', 'w', 'z', 'vz', 'angguk', 'vAngguk', 'miring', 'vMiring'].forEach((k, j) => { (i ? this.ekor : this.kepala)[k] = v[j]; })); }
  otomatis(i, h) { return otomatisTruk(this, i, h); }
  energi() { return [this.kepala, this.ekor].reduce((a, b) => a + b.M * (b.vx ** 2 + b.vy ** 2) / 2 + b.I * b.w ** 2 / 2, 0); }

  // ---------- satu langkah. i dan K sama seperti di Mobil; i.rem boleh juga angka 0 sampai 1
  satu(h, i, peta) {
    this.tangan(h, i); this.kakiRem(h, i); const v0 = this.v, dorong = this.mesin(h, i, peta?.bawah ? this.beratTanjakan() : 0), M = K.massa + this.E.massa, p = this.kepala, e = this.ekor, S = this.sendi, N = this.beban;
    const L = peta ? this.pegas(h, peta) : this.pegas(h, RATA);
    // arah dihitung di tengah langkah supaya sambungannya tetap pas
    const tp = p.t + p.w * h / 2, te = e.t + e.w * h / 2, cp = Math.cos(tp), sp = Math.sin(tp), ce = Math.cos(te), se = Math.sin(te); S.siap(tp, te);
    const gx = [0, 0], gy = [0, 0], F = [0, 0, 0, 0], tambah = (b, f, w, x, y) => { const k = b === p, c = k ? cp : ce, s = k ? sp : se, u = k ? f - K.pin : f, rx = u * c - w * s, ry = u * s + w * c; F[0] += x * h; F[1] += y * h; F[k ? 2 : 3] += (rx * y - ry * x) * h; gx[k ? 0 : 1] += x; gy[k ? 0 : 1] += y; };
    for (const [b, f, w, x, y] of L.luar) tambah(b, f, w, x, y);
    const Nd = N[2] + N[3], pijak = A.cengkeram * A.abs * Nd * sifat(this, 'gesek', 2, 4), tarik = jepit(dorong, -pijak, pijak); tambah(p, 0, 0, tarik * cp, tarik * sp);
    const uv = Math.hypot(p.vx, p.vy); tambah(p, K.b, 0, -A.udara * uv * p.vx, -A.udara * uv * p.vy);
    // gaya ban per gandar: memanjang (gulir dan rem) dan menyamping (kaku lalu selip), di dalam lingkaran cengkeramnya
    const B = [], total = this.beban.reduce((a, b) => a + b, 0) || 1, d = this.delta;
    for (const g of this.gandar) {
      const n = N[g.i] + N[g.i + 1], k = g.b === p, a = k ? tp + (g.depan ? d : 0) : te, c = Math.cos(a), s = Math.sin(a), u = k ? g.f - K.pin : g.f, x = u * (k ? cp : ce), y = u * (k ? sp : se), mu = A.cengkeram * n * h * sifat(this, 'gesek', g.i, g.i + 2);
      const laju = Math.abs((g.b.vx) * c + g.b.vy * s), rem = Math.min(A.abs * mu, (this.tekanan * A.rem * M * n / total + (g.depan ? 0 : this.parkir * A.parkir * M * n / (total - N[0] - N[1] || 1))) * h) + A.gulir * n * sifat(this, 'gulir', g.i, g.i + 2) * h;
      B.push(this.baris(k, x, y, c, s, 0, rem), this.baris(k, x, y, -s, c, n > 1 ? laju / (A.kaku * n * h) : 0, mu)); const b = B[B.length - 1]; b.mu = mu; b.tarik = g.dorong ? tarik * h : 0; b.lawan = B[B.length - 2]; b.g = g; b.lawan.g = g; this.goyang(b, g.b, k ? cp : ce, k ? sp : se); this.goyang(b.lawan, g.b, k ? cp : ce, k ? sp : se); b.samping = true; b.j = g.jl; b.lawan.j = g.jb;
    }
    for (const [b, f, w, n] of L.sentuh) { const k = b === p, u = k ? f - K.pin : f, c = k ? cp : ce, s = k ? sp : se, x = u * c - w * s, y = u * s + w * c; B.push(this.baris(k, x, y, c, s, 0, .5 * n * h), this.baris(k, x, y, -s, c, 0, .5 * n * h)); }
    S.masuk(F[0], F[1], F[2], F[3]); const q = S.q, beri = (r, j) => { for (let n = 0; n < 4; n++) q[n] += r.o[n] * j; if (r.b) r.b.vMiring += r.lengan * r.b.im2 * j; }; const ex0 = e.vx, ey0 = e.vy;
    for (const r of B) { r.j = jepit(r.j || 0, -r.batas, r.batas); if (r.j) beri(r, r.j); }
    // sudut kepala dan ekor tidak bisa lewat dari kabin yang menyentuh peti
    const g = this.kepala.t - this.ekor.t, sisa = this.mentok - Math.abs(g), arah = Math.sign(g) || 1, uo = sisa < .2 ? S.pecah(0, 0, 1, -1, [0, 0, 0, 0]) : null, uk = uo ? uo[2] - uo[3] : 1; let ju = 0;
    for (let n = 0; n < 30; n++) {
      for (const r of B) { if (r.samping) { const f = r.tarik + r.lawan.j; r.batas = Math.sqrt(Math.max(.05 * r.mu * r.mu, r.mu * r.mu - f * f)); } const u = q[0] * r.nx + q[1] * r.ny + q[r.i] * r.r + (r.b ? r.lengan * r.b.vMiring : 0), j = jepit(r.j - (u + r.lunak * r.j) / (r.k + r.lunak), -r.batas, r.batas); if (j !== r.j) { beri(r, j - r.j); r.j = j; } }
      if (uo) { const u = (q[2] - q[3]) * arah, j = Math.max(0, ju + (u - sisa / h) / uk); for (let m = 0; m < 4; m++) q[m] -= uo[m] * arah * (j - ju); ju = j; }
    }
    this.sentuhPeti = ju / h;
    // benar-benar berhenti kalau remnya kuat dan sisa geraknya cuma pembulatan
    if ((this.tekanan > .2 || this.parkir > .2 || !dorong) && Math.abs(q[0]) + Math.abs(q[1]) < 4e-4 && Math.abs(q[2]) + Math.abs(q[3]) < 1e-4) q[0] = q[1] = q[2] = q[3] = 0;
    S.keluar(); this.selip = 0; p.gb = e.gb = 0;
    for (const r of B) { const k = r.i === 2 ? 0 : 1; gx[k] += r.j * r.nx / h; gy[k] += r.j * r.ny / h; if (r.b) r.b.gb += r.j * r.sisi / h; if (r.g) { if (r.samping) { r.g.jl = r.j; if (N[r.g.i] + N[r.g.i + 1] > 500) this.selip = Math.max(this.selip, Math.abs(q[0] * r.nx + q[1] * r.ny + q[r.i] * r.r)); } else r.g.jb = r.j; } }
    const kx = e.M * (e.vx - ex0) / h - gx[1], ky = e.M * (e.vy - ey0) / h - gy[1], putar = (b, x, y) => { const c = Math.cos(b.t), s = Math.sin(b.t); return [x * c + y * s, y * c - x * s]; };
    // gaya mendatar di jalan dan di king pin, dipakai pegas pada langkah berikutnya: pindah beban saat mengerem dan belok
    [p.gx, p.gy] = putar(p, gx[0], gy[0]); [e.gx, e.gy] = putar(e, gx[1], gy[1]); [p.kx, p.ky] = putar(p, -kx, -ky); [e.kx, e.ky] = putar(e, kx, ky); this.gayaPin = Math.hypot(kx, ky);
    // maju
    for (const b of [p, e]) { b.x += b.vx * h; b.y += b.vy * h; b.t += b.w * h; b.miring += b.vMiring * h; }
    { const x = p.x - (K.b - K.pin) * Math.cos(p.t) - this.E.b * Math.cos(e.t), y = p.y - (K.b - K.pin) * Math.sin(p.t) - this.E.b * Math.sin(e.t); this.renggang = Math.hypot(x - e.x, y - e.y); e.x = x; e.y = y; }
    this.a = (this.v - v0) / h; this.aSamping = (p.gy + p.ky) / p.M; this.k = Math.abs(this.v) > .05 ? this.w / this.v : Math.tan(d) / K.L; this.melipat = Math.abs(this.bengkok) > Math.PI / 2 || ju > 0;
  }
  baris(k, x, y, nx, ny, lunak, batas) { const r = x * ny - y * nx, o = this.sendi.pecah(nx, ny, k ? r : 0, k ? 0 : r, [0, 0, 0, 0]), i = k ? 2 : 3; return { nx, ny, r, i, o, k: nx * o[0] + ny * o[1] + r * o[i], lunak, batas, j: 0 }; }
  // Ban menggesek di tanah, setinggi b.h di bawah titik berat. Jadi badan yang bergoyang ikut menggeser bannya, dan gaya ban ikut menahan goyangannya. Tanpa ini gaya ban memutar badan tanpa keluar tenaga, dan truk terguling hanya karena menyenggol pohon
  goyang(r, b, c, s) { r.sisi = r.ny * c - r.nx * s; r.lengan = r.sisi * b.h * Math.cos(b.miring); r.b = b; b.im2 = 1 / b.Im; r.k += r.lengan ** 2 * b.im2; }
  tangan(h, i) {
    this.jari = !!i.jari;  // dibaca juga oleh garis bantu di truk-dunia.js
    const mau = (i.kiri ? 1 : 0) - (i.kanan ? 1 : 0);
    this.tBentur = Math.max(0, this.tBentur - h); this.dorong += (this.gandar[0].jl / h - this.dorong) * Math.min(1, h * (Math.abs(this.v) + 1) / .5);  // ban depan butuh menggelinding setengah meter sampai gayanya berubah
    if (i.jari) { const T = SETIR_TRUK; this.vTangan = Math.abs(i.setir) >= A.putaran ? 0 : jepit(this.vTangan + ((i.setir - this.s) / h - this.vTangan) * Math.min(1, h / T.tangan), -T.terus, T.terus); this.vs = 0; this.s = i.setir; this.tLepas = this.gigi === 'R' ? PULANG.tunggu : 0; this.vPulang = 0; }  // jari di setir HP: dipakai apa adanya
    else if (i.setir != null) { this.vs = 0; this.s = dekati(this.s, i.setir, (i.laju || A.lajuPompa) * h); }
    else if (mau) { if (this.vs * mau < 0) this.vs = 0; this.vs = dekati(this.vs, mau * A.lajuTangan, 4 * h); this.s += this.vs * h; }
    else { this.vs = 0; if (i.tuju == null && this.v > 0) { this.tLepas = 0; this.s = lepasSetir(this, h, SETIR_TRUK, A.putaran, A.kunci, K.L); } else this.s = pulangkan(this, h, A.putaran, i.tuju ?? 0, i.tuju != null ? 1 : 0); }  // dilepas: ban yang memutar setirnya, atau ke arah yang menjaga jalur latihan. Mundur tanpa bantuan: tinggal di tempat
    this.s = jepit(this.s, -A.putaran, A.putaran);
  }
  // rem angin: perintah kaki sampai ke ruang rem dengan jeda, lalu tekanannya naik
  kakiRem(h, i) {
    // tuas dipindah ke arah lain selagi jalan: remnya diinjak sendiri sampai hampir berhenti, lalu giginya masuk
    const lawan = this.v * (this.gigi === 'R' ? 1 : this.gigi === 'D' ? -1 : 0); if (lawan < .3) this.membalik = false; else if (this.gigi !== this.gigiTadi) this.membalik = true;
    const mau = Math.max(this.membalik ? i.gas ? .7 : .45 : 0, typeof i.rem === 'number' ? jepit(i.rem, 0, 1) : i.rem ? (Math.abs(this.v) > 1.4 ? 1 : Math.max(A.remPelan, this.kaki > .99 ? 1 : 0)) : (i.tahan || 0) / A.rem); this.rem = mau;
    this.kaki = dekati(this.kaki, mau, h / (mau > this.kaki ? .12 : .08)); const J = this.jejak; J.push(this.kaki, this.gigi === 'P' || i.tangan || i.diam ? 1 : 0); const lama = [Math.round(A.mati / h) * 2, Math.round(A.matiParkir / h) * 2], baru = Math.round(A.lepasMati / h) * 2; while (J.length > lama[1] + 2) J.shift();
    const ambil = (n, o) => J[Math.max(0, J.length - 2 - n) + o], ikut = (v, o) => { const a = ambil(lama[o], o), b = ambil(baru, o); return b < v ? dekati(v, b, h / A.lepas) : a > v ? dekati(v, a, h / (o ? A.naikParkir : A.naik)) : v; };
    const t0 = this.tekanan + this.parkir; this.tekanan = ikut(this.tekanan, 0); this.parkir = ikut(this.parkir, 1); this.desis = Math.max(0, (t0 - this.tekanan - this.parkir) / h);
  }
  // mesin diesel dengan gigi yang dipindah sendiri; tenaganya putus sebentar tiap pindah gigi. Hasil: gaya dorong (N, searah kepala)
  // berat truk yang menarik ke belakang di jalan menanjak (N, ke arah hidungnya). Tarikan gigi satu dibatasi supaya di jalan rata berangkatnya halus; di tanjakan batasnya ikut naik separuh berat itu,
  // karena mesinnya memang sanggup dua kali lipat. Tanpa ini gas tiga perempat tidak kuat menaiki tanjakan 26 persen di gerbang batu TULT
  beratTanjakan() { let q = 0; for (const b of [this.kepala, this.ekor]) { const [x, y] = landaiTanah(b.x, b.y); q += b.M * 9.81 * (x * Math.cos(b.t) + y * Math.sin(b.t)); } return q; }
  mesin(h, i, berat = 0) {
    this.gas = dekati(this.gas, +(i.gas || 0), h / (this.gas < +(i.gas || 0) ? .5 : .15)); const arah = this.gigi === 'R' ? -1 : this.gigi === 'D' ? 1 : 0, M = K.massa + this.E.massa, u = this.v * arah;
    const putar = r => Math.abs(this.v) / A.guling * r * A.akhir * 60 / (2 * Math.PI); this.jedaGigi = Math.max(0, this.jedaGigi - h);
    // tuas dipindah selagi masih jalan ke arah lain: giginya baru menggigit waktu hampir berhenti, sampai saat itu seperti N
    if (this.gigi !== this.gigiTadi) { this.gigiTadi = this.gigi; this.gigit = false; } this.gigit ||= u > -.3;
    if (!arah || !this.gigit) { this.no = 1; this.rpm = dekati(this.rpm, A.langsam + this.gas * 1200, 2500 * h); return 0; }
    if (arah > 0 && !this.jedaGigi) { const r = putar(A.gigi[this.no]); if (r > A.naikGigi && this.gas > .3 && this.no < A.gigi.length - 1) { this.no++; this.jedaGigi = A.jeda; } else if (r < A.turunGigi && this.no > 1) { this.no--; this.jedaGigi = this.gas > .3 ? A.jeda * .6 : .1; } }
    const nisbah = arah < 0 ? A.gigiMundur : A.gigi[this.no], r = putar(nisbah), mau = Math.max(A.langsam + this.gas * 450, r); this.rpm = dekati(this.rpm, this.jedaGigi ? Math.max(A.langsam, r * .8) : mau, 3000 * h);
    const torsi = r < 1100 ? 640 + 184 * r / 1100 : r < 1700 ? 824 : Math.max(0, 824 - (r - 1700) * .2 - Math.max(0, r - 2300) * 3), kuat = Math.min((arah < 0 ? A.tarikMundur : A.tarik) + Math.max(0, berat * arah) * .5, torsi * nisbah * A.akhir * .88 / A.guling) * jepit((A.laju - u) / .8, 0, 1);
    const rayap = arah < 0 ? A.merayapMundur : A.merayapMaju; let f = this.jedaGigi ? 0 : this.gas * kuat; if (!i.rem && !i.tahan) f = Math.max(f, A.tarikRayap * jepit((rayap - u) / rayap * 5, 0, 1));
    if (this.gas < .02 && u > rayap) f -= Math.min(1, (u - rayap) * 2) * A.remMesin * M; return f * arah;
  }
  // ---------- pegas: roda berdiri di permukaan, piring roda kelima menopang ekor, dan tiap badan bebas naik, mengangguk, dan miring sampai terguling
  pegas(h, peta) {
    const p = this.kepala, e = this.ekor, luar = [], sentuh = []; this.naik = 0; let angkat = 0;
    const Z = this.roda.map(({ b, f, w, bahu }) => { const c = Math.cos(b.t), s = Math.sin(b.t), o = b === p ? K.b : -this.E.b; return peta.ban(b.x + (f - o) * c - w * s, b.y + (f - o) * s + w * c, c, s, K.rodaR, bahu, .34); });
    const S = banKasar(this, h, Z); this.jenis = Z.map(g => g.jenis); if (p.z == null) this.berdiri(Z);
    for (const b of [p, e]) { b.c = Math.cos(b.t); b.s = Math.sin(b.t); b.cm = Math.cos(b.miring); b.sm = Math.sin(b.miring); b.fz = b.ma = b.mm = 0; }
    this.roda.forEach((r, j) => {
      const { b, f, w } = r, g = Z[j], gx = g.x * b.c + g.y * b.s, gy = g.y * b.c - g.x * b.s, d = f - b.b, ux = b.vx * b.c + b.vy * b.s - b.w * w, uy = b.vy * b.c - b.vx * b.s + b.w * d, laju = jepit(gx * ux + gy * uy, -2.5, 2.5);
      const lat = w * b.cm + b.h * b.sm, z = b.z + d * b.angguk + w * b.sm + b.h * (1 - b.cm), tekan = g.z + S.r[j] - z, vt = laju + S.v[j] - (b.vz + d * b.vAngguk + lat * b.vMiring), n = jepit(r.N + r.k * tekan + r.c * vt + 3e6 * Math.max(0, tekan - .1), 0, 4e5);
      this.beban[j] = n; this.angkat[j] = Math.max(0, z - TURUN - g.z); this.ban[j] = g.z + this.angkat[j]; this.naikRoda[j] = g.naik; if (g.naik) this.naik++; if (n === 0) angkat++;
      b.fz += n; b.ma += n * d; b.mm += n * lat; if (gx || gy) { const X = -n * jepit(gx, -2.5, 2.5), Y = -n * jepit(gy, -2.5, 2.5); luar.push([b, f, w, X * b.c - Y * b.s, X * b.s + Y * b.c]); }
    });
    this.terangkat = angkat > 0;
    // piring roda kelima: dua tumpuan kiri dan kanan di sumbu engselnya, jadi kepala bebas mengangguk tetapi ikut miring
    const q = p.t - e.t, cq = Math.cos(q), sq = Math.sin(q), za = K.tinggiPin - p.h, ze = K.tinggiPin - e.h; let beban = 0;
    for (const w of [PIRING.w, -PIRING.w]) {
      const dp = K.pin - K.b, fe = -w * sq + this.E.b, we = w * cq, lp = w * p.cm - za * p.sm, le = we * e.cm - ze * e.sm, zp = p.z + dp * p.angguk + w * p.sm + za * (p.cm - 1), zq = e.z + fe * e.angguk + we * e.sm + ze * (e.cm - 1);
      const n = jepit(this.bebanPin / 2 + PIRING.k * (zp - zq) + PIRING.c * (p.vz + dp * p.vAngguk + lp * p.vMiring - e.vz - fe * e.vAngguk - le * e.vMiring), -4e5, 6e5); beban += n;
      p.fz -= n; p.ma -= n * dp; p.mm -= n * lp; e.fz += n; e.ma += n * fe; e.mm += n * le;
    }
    this.bebanPiring = beban;
    for (const b of [p, e]) {
      const za2 = K.tinggiPin - b.h, F = b.gx, H = b.gy; b.ma += b.h * F - za2 * b.kx; b.mm += b.h * b.cm * (H - (b.gb || 0)) - za2 * b.cm * b.ky;  // gaya jalan bekerja di bawah titik berat, gaya king pin di tinggi piringnya
      if (Math.abs(b.miring) > .25) for (const r of this.sudutBadan) if (r.b === b) { const d = r.f - b.b, zr = r.z - b.h, lat = r.w * b.cm - zr * b.sm, z = b.z + b.h + d * b.angguk + r.w * b.sm + zr * b.cm, x = b.x + d * b.c - lat * b.s, y = b.y + d * b.s + lat * b.c, dalam = peta.tinggi(x, y) - z; if (dalam > 0) { const n = jepit(Math.max(4e5, 120 * b.M) * dalam - Math.max(4e4, 5 * b.M) * (b.vz + d * b.vAngguk + lat * b.vMiring), 0, 6e5); /* baja di aspal: tenggelam paling 5 cm waktu rebah */ b.fz += n; b.ma += n * d; b.mm += n * lat; sentuh.push([b, r.f, lat, n]); } }
      b.vz += (b.fz * b.im - G) * h; b.vAngguk += b.ma / b.Ia * h; b.vMiring += b.mm / b.Im * h; b.z += b.vz * h; b.angguk += b.vAngguk * h; // miring dimajukan sesudah gaya ban dihitung
    }
    this.terguling = Math.abs(e.miring) > .6 || Math.abs(p.miring) > .6; return { luar, sentuh };
  }
  berdiri(Z) {
    const p = this.kepala, e = this.ekor, z = i => (Z[i].z + Z[i + 1].z) / 2, n = this.roda.length / 2 - 2; let zb = 0; for (let i = 0; i < n; i++) zb += z(4 + 2 * i) / n;
    p.angguk = (z(0) - z(2)) / K.L; p.z = z(2) + K.b * p.angguk; const pin = z(2) + K.pin * p.angguk, L2 = this.E.gandar.reduce((a, b) => a + b) / n; e.angguk = (pin - zb) / L2; e.z = pin - this.E.b * e.angguk;
    p.miring = (Z[2].z - Z[3].z) / K.jejakBelakang; e.miring = Z.slice(4).reduce((a, g, i) => a + (i % 2 ? -g.z : g.z), 0) / n / this.E.jejak; for (const b of [p, e]) b.vz = b.vAngguk = b.vMiring = 0;
  }
  // ---------- dipakai Tabrakan: tiap badan sebagai benda padat, dan sambungannya ikut dihitung di setiap dorongan
  tumbukan() {
    const p = this.kepala, e = this.ekor; this.sendi.siap(p.t, e.t); this.sendi.masuk(); this.sendi.g = [0, 0, 0, 0]; this.sebelum = [p.vx, p.vy, e.vx, e.vy]; const [ex, ey] = this.pin();
    for (const [b, ox, oy, f, l] of [[p, this.x, this.y, (K.L + K.depan - K.belakang) / 2, K.P], [e, ex, ey, (this.E.depan - this.E.belakang) / 2, this.E.P]]) { b.c = Math.cos(b.t); b.s = Math.sin(b.t); b.ox = ox; b.oy = oy; b.kotak = { x: ox + f * b.c, y: oy + f * b.s, c: b.c, s: b.s, p: l / 2, l: b.lebar / 2 }; }
    return [p, e];
  }
  sesudahTumbuk() {
    const p = this.kepala, e = this.ekor, g = this.sendi.g, [px, py] = this.pin(), x = px + g[0], y = py + g[1], [ax, ay, bx, by] = this.sebelum; let kuat = 0;
    p.t += g[2]; e.t += g[3]; p.x = x + (K.b - K.pin) * Math.cos(p.t); p.y = y + (K.b - K.pin) * Math.sin(p.t); e.x = x - this.E.b * Math.cos(e.t); e.y = y - this.E.b * Math.sin(e.t);
    for (const [b, x0, y0] of [[p, ax, ay], [e, bx, by]]) { const dx = b.vx - x0, dy = b.vy - y0, c = Math.cos(b.t), s = Math.sin(b.t), t = (b.h - .8) * b.M; b.vAngguk += (dx * c + dy * s) * t * .4 / b.Ia; b.vMiring += (dy * c - dx * s) * t * .4 / b.Im; kuat = Math.max(kuat, Math.hypot(dx, dy)); }
    return kuat;
  }
  kotakBadan() { const e = this.ekor, [x, y] = this.pin(), c = Math.cos(e.t), s = Math.sin(e.t); return [{ x: this.x, y: this.y, t: this.t, v: this.v, vl: this.vl, w: this.w, a: -K.belakang, b: K.L + K.depan, l: K.W / 2 }, { x, y, t: e.t, v: e.vx * c + e.vy * s, vl: e.vy * c - e.vx * s + e.w * this.E.b, w: e.w, a: -this.E.belakang, b: this.E.depan, l: this.E.W / 2 }]; }
}
const RATA = { ban: () => ({ z: 0, x: 0, y: 0, naik: false }), tinggi: () => 0 };

// ---------- keyboard dan stik: tombolnya sama dengan mobil. W maju, S mengerem lalu mundur sendiri, A dan D setir, Spasi rem tangan, lepas semua = berhenti
export const MUNDUR_TRUK = 1.1;            // m/s, 4 km/jam. Makin bengkok makin pelan, sampai 2,3 km/jam
export const KETUK = { awal: .15, tunggu: .3, lama: 2 };  // A dan D waktu mundur: ketukan memutar sebagian, ditahan makin dalam
export const BELOK_TRUK = .22;             // batas dorongan ke samping dari keyboard (g). Peti baru terguling di atas 0,35 g
export const NIAT_TRUK = { belok: .27, tangan: 1.6, mundur: .7, lama: .8 };  // tombol dan panah ditekan bareng: batas belok (g, masih di bawah peti terguling), laju setir dibanding biasanya, tambahan laju mundur (m/s), dan detik sampai setir mundurnya penuh
export const setirMaksTruk = (v, g = BELOK_TRUK) => A.putaran * Math.min(1, Math.max(.05, g * G * K.L / (v * v * Math.tan(A.kunci) + 1e-9)));
const DORONG = .05;                        // paling cepat setir yang dilepas mengubah bengkok ke tujuan latihan (radian per meter)
// Setir yang menahan bengkok ekor waktu mundur, dan pelan-pelan meluruskannya. Ini bantuan, dan tenaganya dibatasi
const tahan = (m, luruskan) => { const g = m.bengkok, k = (Math.sin(g) / m.L2 + luruskan) / (1 - K.pin * Math.cos(g) / m.L2); return jepit(k * K.L / Math.tan(A.kunci), -.8, .8) * A.putaran; };  // luruskan = berkurangnya bengkok per meter
export function setirTahan(m) {
  // latihan boleh memberi m.tujuan = bengkok yang diinginkan. Kalau sudah dekat, setir yang dilepas pelan-pelan ke sana; kalau masih jauh cuma ditahan, karena itu tugas sopirnya
  if (m.tujuan == null) return tahan(m, m.bengkok / 8); const e = m.bengkok - m.tujuan; return tahan(m, jepit(e / 3, -DORONG, DORONG) * jepit((.42 - Math.abs(e)) / .2, 0, 1));
}
// Keyboard: A dan D menggeser setir dari posisi menahan. Di latihan yang punya tujuan, tombol ke arah yang benar dibantu, dan ke arah yang salah atau kelewatan makin berat
function setirGeser(m, geser) {
  if (m.tujuan == null) return tahan(m, 0) + geser; const kurang = m.tujuan - m.bengkok, q = Math.abs(kurang); if (geser * kurang >= 0) return tahan(m, 0) + geser * jepit(1 - q / .14, 0, 1);
  const p = Math.min(1, Math.abs(geser) / .3); return tahan(m, -Math.sign(kurang) * .1 * Math.min(1, q / .2) * p) + geser * Math.min(1, q / .15);
}
const sisaMundur = m => MUNDUR_TRUK - .45 * jepit((Math.abs(m.bengkok) - .2) / .4, 0, 1) + m.v, gasMaju = m => m.batas ? jepit((m.batas - m.v) * 1.2, 0, 1) : 1;  // sisa laju sebelum batasnya, untuk keyboard dan HP
export function otomatisTruk(m, i, h) {
  const mau = i.arah ?? (i.kiri ? 1 : 0) - (i.kanan ? 1 : 0), stik = i.arah != null, pijak = i.pijak ?? 1, mundur = m.v < -.03 || i.rem && m.v < .05, o = { auto: true, tangan: !!i.diam }, cepat = i.niatBelok ? NIAT_TRUK.tangan : 1;
  if (i.setir != null) { o.setir = i.setir; o.laju = A.lajuPompa; o.jari = !!i.langsung; }
  else if (mundur) {
    // makin lama ditahan makin dalam setirnya, jadi ketukan pendek hanya menggeser bengkoknya sedikit
    m.lamaSetir = mau ? (m.lamaSetir || 0) + h : 0; const bantu = m.bantu !== false, dasar = bantu ? setirTahan(m) : 0;
    const geser = mau * A.putaran * (stik ? 1 : KETUK.awal + (1 - KETUK.awal) * jepit((m.lamaSetir - KETUK.tunggu * (i.niatBelok ? .4 : 1)) / (i.niatBelok ? NIAT_TRUK.lama : KETUK.lama), 0, 1)); o.setir = jepit(bantu && mau && m.tujuan != null ? setirGeser(m, geser) : dasar + geser, -A.putaran, A.putaran); o.laju = (bantu ? 2.4 : 1.5) * cepat;
  } else { m.lamaSetir = 0; const tuntun = Math.abs(m.v) > .03 || i.gas ? m.tuntun?.(m, mau) : null; if (tuntun != null) { o.setir = tuntun; o.laju = 1.35; } else if (mau) { o.setir = mau * setirMaksTruk(m.v, i.niatBelok ? NIAT_TRUK.belok : BELOK_TRUK); o.laju = (mau * m.s < 0 ? 1.6 : 1.35) * cepat; } else { o.setir = Math.abs(m.v) < .03 && !i.gas ? m.s : 0; o.laju = 3.2; } }
  if (i.gas || i.rem || i.diam) m.jeda = 0; else if (Math.abs(m.v) < .01) m.jeda = (m.jeda || 0) + h;
  if (i.rem) { if (m.v > .05) o.rem = (m.v > 1.4 ? 1 : .45) * pijak; else { m.gigi = 'R'; const s = sisaMundur(m) + (i.niat ? NIAT_TRUK.mundur : 0); o.gas = jepit(.12 + s * 1.6, 0, .9) * pijak; if (s < -.12) o.tahan = .5; } }
  else if (i.gas) { if (m.v < -.05) o.rem = .5; else { m.gigi = 'D'; o.gas = pijak * gasMaju(m); if (m.batas && m.v > m.batas + .3) o.tahan = .6; } }
  else { o.tahan = m.v > 3 ? .4 : 1.5; if (m.jeda > 1.2) m.gigi = 'P'; }
  if (i.diam) { o.gas = 0; if (!i.rem) o.tahan = .01; }  // tuas parkir saja: ban belakang kepala dan ban ekor
  return o;
}
// HP: selama jari memegang setir, putarannya dipakai apa adanya, maju atau mundur. Yang dijaga cuma lajunya: batas mundur dan batas latihan sama dengan keyboard, dan gas yang diinjak dangkal lebih pelan.
// Setir dilepas: mundur = setirnya menahan bengkok, maju = pulang ke lurus atau menjaga jalur latihannya
function kendaliHP(m, i) {
  const o = { ...i }, jalan = Math.abs(m.v) > .03, lepas = !i.jari && m.tLepas <= 0;
  if (m.gigi === 'R') {
    if (i.gas) { const s = sisaMundur(m) - MUNDUR_TRUK * .6 * (1 - i.gas) - .3 * jepit(Math.abs(m.s - setirTahan(m)) / 1.5 - .3, 0, 1); o.gas = jepit(.12 + s * 1.6, 0, .9); if (s < -.12 && !i.rem) o.tahan = .5; }
    if (lepas && jalan && m.v < 0 && m.bantu !== false) { o.setir = setirTahan(m); o.laju = 3; }
  } else { if (m.gigi === 'D' && i.gas) o.gas = i.gas * gasMaju(m); if (lepas && jalan) o.tuju = m.tuntun?.(m, 0) ?? null; }
  return o;
}
export const kendaliTruk = (m, i, h) => m.auto ? otomatisTruk(m, i, h) : kendaliHP(m, i);
