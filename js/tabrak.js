// Tabrakan: peta 10 cm dari bentuk asli map (maps/telyu/data/jalur/mobil.bin), ditambah kotak mobil parkir dan kerucut.
// Isi petak: 0 jalan, 1 kanstin atau tanah tinggi (ban harus memanjat), 2 tertutup (bodi tidak bisa lewat), 3 tanpa lantai.
import { LERENG } from '../maps/telyu/perkakas/lereng.js'; import { tinggiTanah, landaiTanah } from './landai.js';
import { UKURAN as U, ATUR as A } from './gerak.js'; import { ERTIGA, KENDARAAN } from './kendaraan.js'; import { JENIS, kekasaran, licin } from './tanah.js'; import { KOTAK, MASUK, KELUAR, bawah, tinggiLantai, batasKamera, teduh, keDenah, keSetempat, naikDi } from '../maps/telyu/tempat/basemen/denah.js';
// mobil parkir = benda padat berbobot, keempat bannya terkunci. Beratnya perkiraan menurut jenis
const BERAT = { hatch: 1050, suv: 1350, mpv: 1250, sedan: 1200, klasik: 1000, pembatas: 110 /* plastik, airnya sedikit */ };
const kotak = m => { const M = BERAT[m.tipe] || 1200, p = m.panjang, l = m.lebar; return { x: m.x, y: m.y, t: m.t, c: Math.cos(m.t), s: Math.sin(m.t), p: p / 2, l: l / 2, vx: 0, vy: 0, w: 0, M, im: 1 / M, ii: 12 / (M * (p * p + l * l)), bangun: false, x0: m.x, y0: m.y, miring: 0, vMiring: 0, angguk: 0, vAngguk: 0 }; };
// lawan balapan: kotak yang mengikuti Mobil sungguhan (gerak.js). taruh = dari mobil ke kotak, ambil = dorongan benturan kembali ke mobil. Ukuran dan beratnya menurut mobilnya (m.spek)
// yang tidak membawa spek (truk) punya badan sendiri lewat m.tumbukan() dan m.kotakBadan()
const spekDari = m => m.spek || ERTIGA;
export const badanMobil = (m, { UKURAN: U, ATUR: A, BADAN } = spekDari(m)) => ({ m, x: 0, y: 0, t: 0, c: 1, s: 0, p: U.P / 2, l: U.W / 2, vx: 0, vy: 0, w: 0, M: A.massa, im: 1 / A.massa, ii: 1 / BADAN.putar, bangun: false, kena: false, x0: 0, y0: 0, miring: 0, angguk: 0, lawan: true });
// pemain lain ganti mobil: kotak yang sama memakai ukuran dan berat mobil barunya, jadi semua yang memegang kotaknya tetap benar
export const gantiBadan = (k, m) => { const { UKURAN: U, ATUR: A, BADAN } = spekDari(m); k.m = m; k.p = U.P / 2; k.l = U.W / 2; k.M = A.massa; k.im = 1 / A.massa; k.ii = 1 / BADAN.putar; return k; };
export const taruh = k => { const { m } = k, TENGAH = spekDari(m).TENGAH, c = k.c = Math.cos(m.t), s = k.s = Math.sin(m.t), ly = m.vl + m.w * TENGAH; k.t = m.t; k.x = k.x0 = m.x + TENGAH * c; k.y = k.y0 = m.y + TENGAH * s; k.vx = m.v * c - ly * s; k.vy = m.v * s + ly * c; k.w = m.w; k.kena = false; };
export const ambil = k => { const { m } = k, TENGAH = spekDari(m).TENGAH, { c, s } = k; m.x = k.x - TENGAH * c; m.y = k.y - TENGAH * s; m.t = k.t; m.v = k.vx * c + k.vy * s; m.w = k.w; m.vl = k.vy * c - k.vx * s - k.w * TENGAH; m.tBentur = 1; k.kena = false; };
const GESEK = .35, LANGKAH_KELUAR = .004;
// tepi bodi dengan pojok membulat 25 cm, jarak antar titik paling jauh 8 cm
export const buatTepi = (a, b, w, r) => { const o = [], garis = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / .08); for (let i = 0; i < n; i++) o.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, (y1 - y0) / d, -(x1 - x0) / d]); }, busur = (x, y, q) => { for (let i = 0; i < 5; i++) { const g = (q + i / 5) * Math.PI / 2; o.push([x + Math.cos(g) * r, y + Math.sin(g) * r, Math.cos(g), Math.sin(g)]); } };
  garis(a, -w + r, a, w - r); busur(a - r, w - r, 0); garis(a - r, w, b + r, w); busur(b + r, w - r, 1); garis(b, w - r, b, -w + r); busur(b + r, -w + r, 2); garis(b + r, -w, a - r, -w); busur(a - r, -w + r, 3); return o; };
for (const S of Object.values(KENDARAAN)) { const U = S.UKURAN; S.TEPI = buatTepi(U.L + U.depan, -U.belakang, U.W / 2, Math.min(.25, U.W * .3)); }

const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
const pojok = k => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [k.x + a * k.p * k.c - b * k.l * k.s, k.y + a * k.p * k.s + b * k.l * k.c]);
const keliling = k => [-1, -.5, 0, .5, 1].flatMap(a => [[a * k.p, k.l, 0, -1], [a * k.p, -k.l, 0, 1]]).concat([-.5, 0, .5].flatMap(b => [[k.p, b * k.l, -1, 0], [-k.p, b * k.l, 1, 0]])).map(([f, w, p, q]) => [k.x + f * k.c - w * k.s, k.y + f * k.s + w * k.c, p * k.c - q * k.s, p * k.s + q * k.c]);
// titik di dalam kotak: sisi terdekat, arah keluarnya, dan dalamnya
const dalamKotak = (k, x, y, tepi = 0) => { const dx = x - k.x, dy = y - k.y, f = dx * k.c + dy * k.s, w = dy * k.c - dx * k.s, a = k.p - Math.abs(f), b = k.l - Math.abs(w); if (a <= 0 || b <= 0 || a < tepi && b < tepi) return null; const p = a < b, g = Math.sign(p ? f : w) || 1; return { nx: p ? g * k.c : -g * k.s, ny: p ? g * k.s : g * k.c, d: Math.min(a, b) }; };
// dua kotak pasti tidak bersentuhan (ada celah lebih dari 5 cm di salah satu dari empat sumbunya): ratusan titik tepinya tidak perlu diperiksa. Mobil yang mengejar hampir selalu dekat tapi belum menempel
const pisah = (k, x, y, c, s, p, l) => { const dx = k.x - x, dy = k.y - y, C = Math.abs(c * k.c + s * k.s), S = Math.abs(c * k.s - s * k.c); return Math.abs(dx * c + dy * s) > p + k.p * C + k.l * S + .05 || Math.abs(dy * c - dx * s) > l + k.p * S + k.l * C + .05 || Math.abs(dx * k.c + dy * k.s) > k.p + p * C + l * S + .05 || Math.abs(dy * k.c - dx * k.s) > k.l + p * S + l * C + .05; };
const laju = ({ a, o, ax, ay, ox, oy }) => [a.vx - a.w * ay - (o ? o.vx - o.w * oy : 0), a.vy + a.w * ax - (o ? o.vy + o.w * ox : 0)];
// kendaraan bersambung (truk): badan yang punya .sambungan membagi dorongannya ke semua badan lewat sendinya
const dorong = ({ a, o, ax, ay, ox, oy }, x, y) => { if (a.sambungan) a.sambungan.dorong(a, ax, ay, x, y); else { a.vx += x * a.im; a.vy += y * a.im; a.w += (ax * y - ay * x) * a.ii; } if (o) { o.vx -= x * o.im; o.vy -= y * o.im; o.w -= (ox * y - oy * x) * o.ii; } };

// ringkasan peta per 8 x 8 petak, dihitung waktu pertama kali dilewati: puncak kanstin tertingginya, Infinity kalau ada tembok, jurang, atau tepi peta, -Infinity kalau rata.
// Di jalan yang kosong ratusan titik bodi dan ban tidak perlu diperiksa satu per satu, dan hasilnya tetap sama persis
const BLOK = 8, luasTepi = new WeakMap(), luas = L => { let q = luasTepi.get(L); if (!q) luasTepi.set(L, q = L.reduce((a, [f, w]) => [Math.min(a[0], f), Math.max(a[1], f), Math.min(a[2], w), Math.max(a[3], w)], [1e9, -1e9, 1e9, -1e9])); return q; };
// f(k) untuk k = 0..n-1, tapi empat petak yang isi[awal + k] & topeng semuanya nol dilewati sekaligus: hampir seluruh peta begitu, dan memeriksanya satu per satu terasa di HP tiap ubin datang
function perEmpat(isi, awal, n, topeng, f) { let k = 0; if ((isi.byteOffset + awal) % 4 === 0) { const E = new Uint32Array(isi.buffer, isi.byteOffset + awal, n >> 2); for (let w = 0; w < E.length; w++) if (E[w] & topeng) for (let c = w * 4; c < w * 4 + 4; c++) f(c); k = E.length * 4; } for (; k < n; k++) f(k); }
// motor dan mobil parkir di dalam peta (nilai 5 dan 6, lihat alat/lantai.mjs): biasanya tertutup seperti tembok, waktu balapan petaknya kembali jadi jalan. Hasil: nomor petak -> isi di bawahnya
export const pisahkanParkir = (isi, n) => { const P = new Map(); perEmpat(isi, 0, n, 0xfcfcfcfc, c => { if (isi[c] > 4) { P.set(c, isi[c] - 5); isi[c] = 2; } }); return P; };
export const bukaParkir = (isi, P, ya) => { for (const [c, v] of P) isi[c] = ya ? v : 2; };
export class Tabrakan {
  constructor(info, isi) { this.D = info; this.isi = isi; this.mobil = []; this.kerucut = []; this.W = Math.round(info.lebar * info.petak); this.H = Math.round(info.tinggi * info.petak); this.awal = info.lebar * info.tinggi; this.parkir = pisahkanParkir(isi, this.awal); this.sepi = false; this.undak = new Map(); this.lebarBlok = Math.ceil(info.lebar / BLOK); this.blok = new Float32Array(this.lebarBlok * Math.ceil(info.tinggi / BLOK)).fill(NaN); if (info.basemen) this.gali(info.basemen); }
  // basemen TULT: lantai dan temboknya dihitung dari denahnya (maps/telyu/tempat/basemen/denah.js), karena peta ini hanya menyimpan tinggi sampai 1,27 m. nol = titik nol game di denah.
  // Trotoar ramp dan teras lobi = kanstin yang dipanjat ban (1); puncaknya di undak, ditandai 128 di lapis tinggi
  gali(nol) { const D = this.D, [u, v] = this.bawah = nol, s = D.petak, W2 = this.W * 2, G = this.awal * 2 + this.W * this.H; for (let j = Math.floor((KOTAK[1] - v - D.z) / s); j <= (KOTAK[3] - v - D.z) / s; j++) for (let i = Math.floor((KOTAK[0] - u - D.x) / s); i <= (KOTAK[2] - u - D.x) / s; i++) { const x = D.x + (i + .5) * s + u, z = D.z + (j + .5) * s + v, h = bawah(x, z, true), c = j * D.lebar + i; if (h === undefined) continue; const naik = h !== null && naikDi(...keSetempat(x, z)) > 0; this.isi[c] = h === null ? 2 : naik ? 1 : 0; if (naik) { this.isi[this.awal + this.W * this.H + c] = 128; this.undak.set(c, h); } this.isi[G + (j / 5 | 0) * W2 + (i / 5 | 0)] = 0; } }
  // balapan: motor dan mobil parkir di peta tidak ada. Mobil di pasang() diatur pemanggilnya
  tanpaParkir(ya) { if (this.sepi === ya) return; this.sepi = ya; bukaParkir(this.isi, this.parkir, ya); this.blok.fill(NaN); this.luas?.tanpaParkir(ya); }
  // tinggi langit-langit untuk kamera, dan seberapa gelap (0 sampai 1) di situ
  atap(x, y) { return this.bawah ? batasKamera(x + this.bawah[0], this.bawah[1] - y) : Infinity; }
  gelap(x, y) { return this.bawah ? teduh(x + this.bawah[0], this.bawah[1] - y) : 0; }
  // truk setinggi 4 m tertahan ambang mulut basemen yang 2,4 m
  ambang(tutup) { if (!this.bawah) return; const D = this.D, [u, v] = this.bawah; for (const [a, b] of [MASUK, KELUAR]) for (let p = a + .05; p < b; p += .06) for (let q = 34.3; q < 35.2; q += .06) { const [x, z] = keDenah(p, q), i = Math.floor((x - u - D.x) / D.petak), j = Math.floor((z - v - D.z) / D.petak); this.isi[j * D.lebar + i] = tutup || bawah(D.x + (i + .5) * D.petak + u, D.z + (j + .5) * D.petak + v, true) === null ? 2 : this.undak.has(j * D.lebar + i) ? 1 : 0; this.blok[(j >> 3) * this.lebarBlok + (i >> 3)] = NaN; } }
  // basah = aspal yang disiram di latihan drift (js/drift.js), dipasang sesudah pasang()
  pasang(mobil, kerucut = []) { this.basah = null; this.mobil = mobil.map(kotak); this.kerucut = kerucut.map(([x, y]) => ({ x, y, r: .14, vx: 0, vy: 0, jatuh: false, rebah: 0, ax: 1, ay: 0 })); }
  petak(x, y) { const D = this.D, i = Math.floor((x - D.x) / D.petak), j = Math.floor((-y - D.z) / D.petak); return i < 0 || j < 0 || i >= D.lebar || j >= D.tinggi ? 3 : this.isi[j * D.lebar + i]; }
  // tanjakan dan turunan (landai.js) hanya ada di peta kampus; lapangan uji buatan sendiri tetap rata. nisbi = tinggi z dihitung dari tanah di titik itu: petak(), puncak(), padat(), dan bebas() semuanya memakai tinggi dari tanah datar
  lereng(x, y) { return this.bawah ? tinggiTanah(x, y) : 0; }
  nisbi(z, x, y) { return z == null ? 0 : z - this.lereng(x, y); }
  tinggi(x, y) { return this.tinggiDasar(x, y) + this.lereng(x, y); }
  // tinggi jalan (m) dari petak 1 m, dihaluskan, tanpa lerengnya
  tinggiDasar(x, y) { if (this.bawah) { const h = tinggiLantai(x + this.bawah[0], this.bawah[1] - y, true); if (h !== undefined) return h; } const D = this.D, { W, H, awal: o, isi } = this, u = x - D.x - .5, v = -y - D.z - .5, i = Math.floor(u), j = Math.floor(v); let a = 0, b = 0; for (let n = 0; n < 4; n++) { const p = n & 1, q = n >> 1, I = i + p, J = j + q; if (I < 0 || J < 0 || I >= W || J >= H) continue; const h = isi[o + J * W + I]; if (h === 127) continue; const k = (p ? u - i : 1 - u + i) * (q ? v - j : 1 - v + j); a += k * (h > 127 ? h - 256 : h); b += k; } return b > .01 ? a / b / 100 : 0; }
  // yang tertinggi di petak i0..i1, j0..j1, dibulatkan ke luar sampai batas bloknya
  tertinggi(i0, i1, j0, j1) {
    const { lebar, tinggi } = this.D; if (i0 < 0 || j0 < 0 || i1 >= lebar || j1 >= tinggi) return Infinity; let t = -Infinity;
    for (let b = j0 >> 3; b <= j1 >> 3; b++) for (let a = i0 >> 3; a <= i1 >> 3; a++) { const n = b * this.lebarBlok + a; let q = this.blok[n];
      if (q !== q) { q = -Infinity; const o = this.awal + this.W * this.H; for (let j = b * BLOK; j < Math.min(tinggi, (b + 1) * BLOK) && q < Infinity; j++) for (let i = a * BLOK; i < Math.min(lebar, (a + 1) * BLOK); i++) { const c = j * lebar + i, p = this.isi[c]; if (p > 1) { q = Infinity; break; } if (p === 1) { const h = this.isi[o + c]; q = Math.max(q, h === 128 && this.undak.get(c) || (h > 127 ? h - 256 : h) / 200); } } this.blok[n] = q; }
      if (q > t) t = q; if (t === Infinity) return t; }
    return t;
  }
  // true = tidak ada satu titik tepi pun yang bisa menyentuh tembok, kanstin tinggi, atau jurang
  bebas(x, y, c, s, tepi, z, kolong) { const D = this.D, [f0, f1, w0, w1] = luas(tepi), f = (f0 + f1) / 2, w = (w0 + w1) / 2, p = (f1 - f0) / 2, l = (w1 - w0) / 2, X = x + f * c - w * s, Y = y + f * s + w * c, dx = Math.abs(c) * p + Math.abs(s) * l + .05, dy = Math.abs(s) * p + Math.abs(c) * l + .05;
    return this.tertinggi(Math.floor((X - dx - D.x) / D.petak), Math.floor((X + dx - D.x) / D.petak), Math.floor((-Y - dy - D.z) / D.petak), Math.floor((-Y + dy - D.z) / D.petak)) - z <= kolong - .01; } // sesenti lebih ketat: peta bloknya cuma 32 bit
  // benda ringan yang masih bisa didorong di dekat sini (js/benda.js). Rambu dan pohon diurus terjang()
  ringan(x, y, r) { return this.benda ? this.benda.dekat(x, y, r).filter(k => k.jenis === 'benda') : []; }
  dalamMobil(x, y) { for (const k of this.mobil) { const dx = x - k.x, dy = y - k.y; if (Math.abs(dx * k.c + dy * k.s) < k.p && Math.abs(dy * k.c - dx * k.s) < k.l) return true; } return false; }
  // tinggi permukaan persis di satu petak (m); null kalau bukan kanstin atau tanah tinggi
  puncak(i, j) { const D = this.D; if (i < 0 || j < 0 || i >= D.lebar || j >= D.tinggi) return null; const c = j * D.lebar + i; if (this.isi[c] !== 1) return null; const h = this.isi[this.awal + this.W * this.H + c]; return h === 128 && this.undak.get(c) || (h > 127 ? h - 256 : h) / 200; }
  // jenis permukaan (tanah.js) dari petak setengah meter: dua bit untuk yang rata, dua bit untuk yang di atas kanstin. Lapangan uji tanpa peta itu = rata
  jenis(x, y, naik) { const D = this.D, W = this.W * 2, i = Math.floor((x - D.x) * 2), j = Math.floor((-y - D.z) * 2), g = i < 0 || j < 0 || i >= W || j >= this.H * 2 ? 0 : this.isi[this.awal * 2 + this.W * this.H + j * W + i] || 0; return JENIS[naik ? g >> 2 : g & 3]; }
  // ban bundar menggelinding di permukaan: tinggi titik bawah ban dan kemiringannya. Pinggir kanstin jadi lengkungan seukuran ban
  ban(x, y, c, s, r = U.rodaR, bahu = .08, maks = .24) {
    const D = this.D, R = Math.ceil(r / .1 - .2), z0 = this.tinggiDasar(x, y), o = { z: z0, x: (this.tinggiDasar(x + .1, y) - z0) / .1, y: (this.tinggiDasar(x, y + .1) - z0) / .1, naik: false }, I = Math.floor((x - D.x) / D.petak), J = Math.floor((-y - D.z) / D.petak);
    { const h = this.puncak(I, J); o.naik = h !== null && h > z0 && h - z0 <= maks; o.jenis = this.jenis(x, y, h !== null); o.gesek = this.basah && !o.jenis.lunak ? o.jenis.gesek * licin(this.basah, x, y) : o.jenis.gesek; o.gulir = o.jenis.gulir; o.bintik = kekasaran(x, y); o.halus = this.tenang; }  // naik = petak di bawah as rodanya sendiri, jadi tidak berkedip di tanah tinggi yang permukaannya naik turun setengah senti
    if (!(Math.abs(I) < 1e7 && Math.abs(J) < 1e7) || this.tertinggi(I - R, I + R, J - R, J + R) === -Infinity) return this.landaikan(o, x, y);
    for (let j = J - R; j <= J + R; j++) for (let i = I - R; i <= I + R; i++) {
      const h = this.puncak(i, j); if (h === null || h - z0 > maks) continue;
      const px = jepit(x, D.x + i * D.petak, D.x + (i + 1) * D.petak) - x, py = -jepit(-y, D.z + j * D.petak, D.z + (j + 1) * D.petak) - y, f = px * c + py * s, w0 = py * c - px * s, w = Math.sign(w0) * Math.max(0, Math.abs(w0) - bahu) * 3, d2 = f * f + w * w; if (d2 >= r * r * .98) continue;
      const q = Math.sqrt(r * r - d2), z = h + q - r; if (z <= o.z) continue; const gf = Math.min(2.5, Math.abs(f) / q) * Math.sign(f), gw = Math.min(2.5, Math.abs(w) * 3 / q) * Math.sign(w); o.z = z; o.x = gf * c - gw * s; o.y = gf * s + gw * c;
    }
    return this.landaikan(o, x, y);
  }
  landaikan(o, x, y) { const z = this.lereng(x, y); if (this.bawah && LERENG.aktif) { const [a, b] = landaiTanah(x, y); o.z += z; o.x += a; o.y += b; } return o; }
  // tembok, tiang, pohon, dan undakan yang lebih tinggi dari kolong mobil
  padat(x, y, z = 0, kolong = .24) { const p = this.petak(x, y); if (p === 2) return true; if (p !== 1) return false; const D = this.D, i = Math.floor((x - D.x) / D.petak), j = Math.floor((-y - D.z) / D.petak), h = this.puncak(i, j); if (this.undak.size && i >= 0 && i < D.lebar && this.undak.has(j * D.lebar + i)) z = this.tinggiDasar(x, y); /* di ramp basemen: dibanding jalan di sampingnya, bukan tinggi mobilnya, karena mobilnya miring 20 persen */ return h - z > kolong; }
  // arah dorongan keluar dari benda diam. bx, by = arah ke dalam badan mobil di titik itu, dipakai untuk benda kecil seperti tiang
  normal(x, y, bx, by, uji) { let nx = 0, ny = 0, n = 0, t = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { if (i * i + j * j > 10) continue; t++; if (uji(x + i * .1, y + j * .1)) { nx -= i; ny -= j; n++; } } const d = Math.hypot(nx, ny); if (n < t * .3 || d < 1 || (nx * bx + ny * by) / d < .1) return [bx, by]; return [nx / d, ny / d]; }

  // ---------- benturan: momentum dan putaran dipertukarkan di tiap titik sentuh, dengan gesekan. Hasil: benturan terkuat atau null
  // semua = benda yang bisa ditabrak. Lawan balapan memakai daftarnya sendiri (tanpa dirinya), dan yang sedang terdorong sudah diurus waktu mobil pemain dihitung
  tumbuk(m, h, semua = this.mobil, pemain = semua === this.mobil) {
    const patah = this.benda?.terjang(m, h) || null, { UKURAN: U, ATUR: A, BADAN, RODA, TEPI, TENGAH } = spekDari(m);  // rambu dan pohon kecil
    const c = Math.cos(m.t), s = Math.sin(m.t), b = BADAN.b, ly = m.vl + m.w * b, E = { x: m.x + b * c, y: m.y + b * s, vx: m.v * c - ly * s, vy: m.v * s + ly * c, w: m.w, im: 1 / A.massa, ii: 1 / BADAN.putar, aku: true }, S = [];
    const luar = (x, y, nx, ny, uji) => { let d = 0; while (d < .3 && uji(x + nx * d, y + ny * d)) d += LANGKAH_KELUAR; return d; };
    const diam = (x, y, bx, by, uji, a) => { const [nx, ny] = this.normal(x, y, bx, by, uji); S.push({ a, o: null, x, y, nx, ny, d: luar(x, y, nx, ny, uji), jenis: 'benda' }); }, T = m.tumbukan?.();
    if (T) this.sentuhRangkaian(T, S, diam); else {
    const mz = this.nisbi(m.z, E.x, E.y), uji = (x, y) => this.padat(x, y, mz), jurang = (x, y) => this.petak(x, y) === 3, tx = m.x + TENGAH * c, ty = m.y + TENGAH * s, dekat = semua.filter(k => (k.x - E.x) ** 2 + (k.y - E.y) ** 2 < 36 && !pisah(k, tx, ty, c, s, U.P / 2, U.W / 2)).concat(this.ringan(E.x, E.y, 4)), bebas = this.bebas(m.x, m.y, c, s, TEPI, mz, .24);
    if (!bebas || dekat.length) for (const [f, w, nf, nw] of TEPI) { const x = m.x + f * c - w * s, y = m.y + f * s + w * c, bx = -(nf * c - nw * s), by = -(nf * s + nw * c); if (!bebas && uji(x, y)) diam(x, y, bx, by, uji, E); for (const k of dekat) { const q = dalamKotak(k, x, y); if (q) S.push({ a: E, o: k, x, y, ...q, jenis: 'mobil' }); } }
    if (!bebas) for (const [f, w] of RODA) { const x = m.x + f * c - w * s, y = m.y + f * s + w * c, a = f ? -1 : 1; if (jurang(x, y)) diam(x, y, a * c, a * s, jurang, E); }
    // pojok mobil parkir yang masuk ke badan kita
    const aku = { x: m.x + TENGAH * c, y: m.y + TENGAH * s, c, s, p: U.P / 2, l: U.W / 2 };
    for (const k of dekat) for (const [x, y] of pojok(k)) { const q = dalamKotak(aku, x, y, .12); if (q) S.push({ a: E, o: k, x, y, nx: -q.nx, ny: -q.ny, d: q.d, jenis: 'mobil' }); }
    }
    // mobil parkir yang sedang terdorong bisa menabrak lagi
    if (pemain) for (const k of this.benda ? [...this.mobil, ...this.benda.bangun] : this.mobil) if (k.bangun) { const z = k.ringan ? this.tinggiDasar(k.x, k.y) : 0, lain = k.ringan ? [...this.mobil, ...this.ringan(k.x, k.y, 3)] : this.mobil; for (const [x, y, bx, by] of keliling(k)) { if (this.padat(x, y, z)) diam(x, y, bx, by, (X, Y) => this.padat(X, Y, z), k); for (const l of lain) if (l !== k) { const q = Math.abs(l.x - x) < 3 && Math.abs(l.y - y) < 3 && dalamKotak(l, x, y); if (q) S.push({ a: k, o: l, x, y, ...q, jenis: 'lain' }); } } }
    if (!S.length) return patah;
    let kuat = patah; const X0 = E.vx, Y0 = E.vy;
    for (const q of S) { const { a, o } = q; q.ax = q.x - a.x; q.ay = q.y - a.y; q.ox = o ? q.x - o.x : 0; q.oy = o ? q.y - o.y : 0; q.jn = q.jt = 0; const g = laju(q), n = g[0] * q.nx + g[1] * q.ny; q.pantul = n < -.3 ? -n * (n < -2.5 ? .1 : .2) : 0; const an = q.ax * q.ny - q.ay * q.nx, on = q.ox * q.ny - q.oy * q.nx, at = q.ax * q.nx + q.ay * q.ny, ot = q.ox * q.nx + q.oy * q.ny; q.kn = (a.sambungan ? a.sambungan.mudah(a, q.ax, q.ay, q.nx, q.ny) : a.im + an * an * a.ii) + (o ? o.im + on * on * o.ii : 0); q.kt = (a.sambungan ? a.sambungan.mudah(a, q.ax, q.ay, -q.ny, q.nx) : a.im + at * at * a.ii) + (o ? o.im + ot * ot * o.ii : 0); if (a.aku && n < -.02 && (!kuat || -n > kuat.laju)) kuat = { jenis: o?.ringan ? 'benda' : q.jenis, laju: o?.ringan ? -n * o.M / (o.M + 90) : -n, benda: o, x: q.x, y: q.y, ...(a.nama && { bagian: a.nama }) }; }
    for (let z = 0; z < 10; z++) for (const q of S) { let g = laju(q); const jn = Math.max(0, q.jn + (q.pantul - g[0] * q.nx - g[1] * q.ny) / q.kn); dorong(q, (jn - q.jn) * q.nx, (jn - q.jn) * q.ny); q.jn = jn; g = laju(q); const tx = -q.ny, ty = q.nx, jt = jepit(q.jt - (g[0] * tx + g[1] * ty) / q.kt, -GESEK * jn, GESEK * jn); dorong(q, (jt - q.jt) * tx, (jt - q.jt) * ty); q.jt = jt; }
    // keluarkan bagian yang terlanjur masuk
    let px = 0, py = 0, pt = 0; const dalam = [...S].sort((p, q) => q.d - p.d).slice(0, 4);
    for (const q of dalam) { const d = Math.max(0, q.d - .012) * .5 / dalam.length / q.kn, geser = (e, x, y, r) => { if (e.sambungan) e.sambungan.geser(e, q.ax, q.ay, d * x, d * y); else if (e.aku) { px += d * x * e.im; py += d * y * e.im; pt += r * d * e.ii; } else { e.x += d * x * e.im; e.y += d * y * e.im; e.t += r * d * e.ii; e.c = Math.cos(e.t); e.s = Math.sin(e.t); } }; geser(q.a, q.nx, q.ny, q.ax * q.ny - q.ay * q.nx); if (q.o) geser(q.o, -q.nx, -q.ny, -(q.ox * q.ny - q.oy * q.nx)); }
    for (const q of S) if (q.o && q.jn > 0) q.o.ringan ? this.benda.sentuh(q.o) : q.o[q.o.lawan ? 'kena' : 'bangun'] = true;
    if (T) { const hentak = m.sesudahTumbuk(T); if (kuat) { kuat.hentak = hentak; if (kuat.laju > .25 || m.tBentur > 0) m.tBentur = 1; } return kuat; }
    const t = m.t + pt, C = Math.cos(t), D = Math.sin(t); m.x = E.x + px - b * C; m.y = E.y + py - b * D; m.t = t; m.v = E.vx * C + E.vy * D; m.w = E.w; m.vl = E.vy * C - E.vx * D - E.w * b; if (Math.abs(m.v) < 1e-5) m.v = 0;
    // badan ikut terangguk dan miring karena hentakan setinggi bumper
    const dx = (E.vx - X0) * C + (E.vy - Y0) * D, dy = (E.vy - Y0) * C - (E.vx - X0) * D; m.vAngguk += dx * A.massa * .12 / BADAN.angguk; m.vMiring += dy * A.massa * .12 / BADAN.miring;
    if (kuat) { kuat.hentak = Math.hypot(E.vx - X0, E.vy - Y0); if (m.spek?.REBAH && kuat.laju > m.spek.REBAH.benturan) m.jatuhkan(); if (kuat.laju > .25 || m.tBentur > 0) m.tBentur = 1; } return kuat;  // tBentur: lihat lepasSetir di gerak.js
  }
  // titik sentuh kendaraan bersambung: tiap badan punya tepi, roda, dan kotaknya sendiri
  sentuhRangkaian(T, S, diam) {
    for (const E of T) {
      const { c, s } = E, ez = this.nisbi(E.z, E.x, E.y), uji = (x, y) => this.padat(x, y, ez, E.kolong), jurang = (x, y) => this.petak(x, y) === 3, dekat = this.mobil.filter(k => (k.x - E.kotak.x) ** 2 + (k.y - E.kotak.y) ** 2 < E.jauh ** 2).concat(this.ringan(E.kotak.x, E.kotak.y, E.jauh)), bebas = this.bebas(E.ox, E.oy, c, s, E.tepi, ez, E.kolong) && this.bebas(E.ox, E.oy, c, s, E.roda, 1e9, 0);
      if (!bebas || dekat.length) for (const [f, w, nf, nw] of E.tepi) { const x = E.ox + f * c - w * s, y = E.oy + f * s + w * c, bx = -(nf * c - nw * s), by = -(nf * s + nw * c); if (!bebas && uji(x, y)) diam(x, y, bx, by, uji, E); for (const k of dekat) { const q = dalamKotak(k, x, y); if (q) S.push({ a: E, o: k, x, y, ...q, jenis: 'mobil' }); } }
      if (!bebas) for (const [f, w, a] of E.roda) { const x = E.ox + f * c - w * s, y = E.oy + f * s + w * c; if (jurang(x, y)) diam(x, y, a * c, a * s, jurang, E); }
      for (const k of dekat) for (const [x, y] of pojok(k)) { const q = dalamKotak(E.kotak, x, y, .12); if (q) S.push({ a: E, o: k, x, y, nx: -q.nx, ny: -q.ny, d: q.d, jenis: 'mobil' }); }
    }
  }
  // mobil parkir yang terdorong: ban terkunci menggesek aspal sampai berhenti. Kerucut: terpental, rebah, lalu meluncur
  gerakkan(h) {
    this.benda?.langkah(h); for (const k of this.benda ? [...this.mobil, ...this.benda.bangun] : this.mobil) { if (!k.bangun) continue; const X = k.vx, Y = k.vy, n = k.M / 4, L = A.luncur * A.g * n * h;
      for (const [a, b] of [[.62, .8], [.62, -.8], [-.62, .8], [-.62, -.8]]) { const rx = a * k.p * k.c - b * k.l * k.s, ry = a * k.p * k.s + b * k.l * k.c, ux = k.vx - k.w * ry, uy = k.vy + k.w * rx, u = Math.hypot(ux, uy); if (u < 1e-6) continue; const j = Math.min(L, u * n * .9) / u; k.vx -= ux * j * k.im; k.vy -= uy * j * k.im; k.w -= (rx * uy - ry * ux) * j * k.ii; }
      const ax = (k.vx - X) / h, ay = (k.vy - Y) / h; k.vAngguk += ((ax * k.c + ay * k.s) * .33 - 70 * k.angguk - 6 * k.vAngguk) * h; k.vMiring += ((ay * k.c - ax * k.s) * 1.1 - 90 * k.miring - 7 * k.vMiring) * h; k.angguk += k.vAngguk * h; k.miring += k.vMiring * h;
      k.x += k.vx * h; k.y += k.vy * h; k.t += k.w * h; k.c = Math.cos(k.t); k.s = Math.sin(k.t); if (Math.hypot(k.vx, k.vy) + Math.abs(k.w) < .004) { k.vx = k.vy = k.w = 0; if (Math.abs(k.vAngguk) + Math.abs(k.vMiring) + Math.abs(k.angguk) + Math.abs(k.miring) < .004) { k.angguk = k.miring = k.vAngguk = k.vMiring = 0; k.bangun = false; } } }
    for (const k of this.kerucut) { const u = Math.hypot(k.vx, k.vy); if (u > 0) { const q = Math.max(0, u - .55 * A.g * h) / u; k.vx *= q; k.vy *= q; const x = k.x + k.vx * h, y = k.y + k.vy * h; if (this.padat(x, y) || this.dalamMobil(x, y)) { k.vx *= -.3; k.vy *= -.3; } else { k.x = x; k.y = y; } } if (k.jatuh && k.rebah < 1) k.rebah = Math.min(1, k.rebah + h * (.8 + k.rebah * 5)); }
  }
  // kerucut kena badan mobil: 1,8 kg lawan lebih dari satu ton, jadi mobilnya hampir tidak merasa
  senggol(m, B = m.kotakBadan?.() || [{ x: m.x, y: m.y, t: m.t, v: m.v, vl: m.vl, w: m.w, a: -m.spek.UKURAN.belakang, b: m.spek.UKURAN.L + m.spek.UKURAN.depan, l: m.spek.UKURAN.W / 2 }]) { const kena = []; for (const n of B) { const c = Math.cos(n.t), s = Math.sin(n.t), { a, b, l } = n; for (const k of this.kerucut) { const X = k.x - n.x, Y = k.y - n.y, f = X * c + Y * s, w = Y * c - X * s, qf = jepit(f, a, b), qw = jepit(w, -l, l); let nf = f - qf, nw = w - qw, d = Math.hypot(nf, nw); if (d > k.r) continue;
      if (d < 1e-6) { const p = [[b - f, 1, 0], [f - a, -1, 0], [l - w, 0, 1], [l + w, 0, -1]].sort((p, q) => p[0] - q[0])[0]; nf = p[1]; nw = p[2]; d = -p[0]; } else { nf /= d; nw /= d; }
      const nx = nf * c - nw * s, ny = nf * s + nw * c, uf = n.v - n.w * w, uw = n.vl + n.w * f, un = uf * nf + uw * nw, kn = k.vx * nx + k.vy * ny; k.x += nx * Math.min(.05, k.r - d); k.y += ny * Math.min(.05, k.r - d); if (un > kn) { const j = (un - kn) * 1.25; k.vx += nx * j; k.vy += ny * j; } if (!k.jatuh && un > .05) { k.jatuh = true; k.ax = nx; k.ay = ny; kena.push(k); } } } return kena; }
  // sentuhan pertama dengan mobil lain atau benda, untuk uji
  cek(m) { if (m.salinan) { const s = m.salinan(), o = this.mobil.map(k => ({ ...k })), q = this.tumbuk(m, 1 / 120); m.pulihkan(s); this.mobil.forEach((k, i) => Object.assign(k, o[i])); return q?.jenis || null; } const s = [m.x, m.y, m.t, m.v, m.vl, m.w, m.vAngguk, m.vMiring], o = this.mobil.map(k => ({ ...k })), q = this.tumbuk(m, 1 / 120); [m.x, m.y, m.t, m.v, m.vl, m.w, m.vAngguk, m.vMiring] = s; this.mobil.forEach((k, i) => Object.assign(k, o[i])); return q?.jenis || null; }
  // jarak lurus ke belakang dari bumper, untuk bunyi sensor parkir
  belakang(m, maks = 2) { const U = spekDari(m).UKURAN; for (let d = 0; d < maks; d += .05) for (const w of [-.65, 0, .65]) { const [x, y] = m.ujung ? m.ujung(d, w) : m.titik(-U.belakang - d, w); if (this.petak(x, y) === 2 || this.dalamMobil(x, y)) return d; } return Infinity; }
}
// map versi HP menggambar lebih sedikit benda (alat/hp.mjs): ekor petanya memuat petak yang berbeda, supaya yang ditabrak selalu sama dengan yang tampak. n = banyak petaknya
export function pakaiHP(isi, n) { const m = isi.length - n; perEmpat(isi, m, n, 0xffffffff, k => { if (isi[m + k]) isi[k] = isi[m + k] - 1; }); return isi; }
export async function muatTabrakan(alamat, hp = false, versi = new URL(import.meta.url).search) {
  const [D, B] = await Promise.all([fetch(alamat + 'mobil.json' + versi).then(r => r.json()), fetch(alamat + 'mobil.bin' + versi).then(async r => new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()))]);
  kekasaran(0, 0); if (hp) pakaiHP(B, D.lebar * D.tinggi); return new Tabrakan(D, B);
}
