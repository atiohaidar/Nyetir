// Lingkar Fakultas Elektro di selatan jalan lapangan: gedung C sampai G, N, O, P, Student Center, kantin, parkiran motor, dan masjid.
// Jalannya dicocokkan dengan foto 360 dari atap mobil (30 Desember 2026). Tapak gedung dan jalan dari OpenStreetMap (© kontributor OpenStreetMap, ODbL),
// jumlah lantai dan warnanya dari foto. Yang masih perkiraan: tinggi, pembagian jendela, letak tiap pohon dan mobil, dan muka gedung yang tidak kelihatan dari jalan.
// Koordinat denah: x utara, z timur, meter.
import { rinci } from './rinci.js';
import { JALAN } from './kampus.js';
import { jalanDaerah, luarJalan, diJalan, geserGaris } from './simpang.js';
import { motorParkir, deretMotor } from './motor.js';
const PI = Math.PI, kot = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const ALAS = [[-640, 401], [-644, 420], [-652, 470], [-792, 470], [-912, 440], [-912, 50], [-653, 50], [-653, 401]];
const S = JALAN.lingkar[0];
// tapak gedung. L = lantai, g = gaya mukanya
const GEDUNG = [
  { n: 'C', g: 'bata', L: 3, p: [[-650.7, 329.5], [-648.1, 329.4], [-650.2, 285.4], [-673.7, 286.5], [-672.2, 316.7], [-722.8, 319.1], [-721.7, 342.8], [-655.4, 339.6], [-655.6, 336.7], [-650.4, 336.4]] },
  { n: 'D', g: 'bata', L: 3, p: [[-676, 238.9], [-674.2, 262.3], [-720.4, 265.9], [-722.1, 242.4]] },
  { n: 'E', g: 'bata', L: 3, p: [[-768.2, 339.1], [-752, 338.4], [-753.6, 298.1], [-745.5, 297.8], [-747.3, 253.2], [-762.8, 253.9], [-761.2, 292.9], [-770, 293.2]] },
  { n: 'F', g: 'bata', L: 3, p: [[-791.3, 294.8], [-801.6, 295.3], [-803.6, 253.8], [-819.8, 254.5], [-817.5, 301.3], [-809.6, 300.9], [-807.7, 340.3], [-789.2, 339.4]] },
  { n: 'G', g: 'bata', L: 3, p: [[-689.2, 274.8], [-723.6, 276.5], [-721.9, 309.6], [-687.5, 307.9]] },
  { n: 'N', g: 'putih', L: 3, p: [[-811.8, 167.6], [-823.1, 168.2], [-826.6, 103.4], [-755.5, 99.6], [-752, 165], [-764.2, 165.6], [-766.7, 117.9], [-814.3, 120.4]] },
  { n: 'O', g: 'krem', L: 3, p: [[-745.7, 137.3], [-745, 152], [-741.3, 151.8], [-740.4, 172.4], [-744.3, 172.6], [-743.8, 183.4], [-732.2, 182.8], [-732.5, 176.5], [-727, 176.2], [-728.5, 142], [-733.9, 142.2], [-734.1, 136.8]] },
  { n: 'P', g: 'krem', L: 3, p: [[-657.8, 94.7], [-663.1, 95], [-663.8, 84.7], [-694.9, 83.6], [-699.5, 86.3], [-698.4, 103.4], [-691.7, 102.9], [-692.1, 97.4], [-676.3, 96.4], [-676, 101], [-672.9, 100.8], [-671.9, 116.9], [-656.4, 115.9]] },
  { g: 'krem', L: 3, p: [[-680.8, 122.2], [-679.1, 148.2], [-674, 147.8], [-673.6, 153.3], [-659, 152.4], [-661.4, 117.2], [-676.4, 118.2], [-676.1, 121.9]] },
  { g: 'krem', L: 3, p: [[-654.5, 153.4], [-673.5, 154.6], [-670.1, 173.1], [-687.2, 174.2], [-687.8, 165.4], [-695.4, 165.9], [-694.2, 184.6], [-689.6, 184.3], [-689.1, 192.5], [-664.8, 190.9], [-665.1, 185.4], [-657.7, 184.9], [-658.3, 175.1], [-653, 174.7]] },
  { n: 'STUDENT AFFAIRS', g: 'aula', L: 2, p: [[-741.9, 192.6], [-739.1, 244.3], [-764, 245.7], [-764.5, 236.7], [-824.8, 239.9], [-826.8, 202.7], [-767.2, 199.5], [-767.5, 194]] },
  { g: 'kisi', L: 2, p: [[-736.9, 302], [-750.5, 302.1], [-748.9, 344.9], [-735, 344.8]] },
  { g: 'toko', L: 1, p: [[-853.5, 226.8], [-873.4, 227.7], [-872.6, 245.3], [-868.4, 245.1], [-867.3, 269.2], [-871.2, 269.4], [-870.7, 280.6], [-851, 279.7]] },
  { g: 'toko', L: 1, p: [[-850.1, 303], [-877, 304.6], [-875.6, 327], [-848.6, 325.3]] },
  { g: 'toko', L: 1, p: [[-891.2, 226.5], [-905.5, 227.3], [-904.3, 248.3], [-890, 247.5]] },
  { g: 'toko', L: 2, p: [[-889.4, 256], [-903.4, 256.4], [-902.8, 278.2], [-888.8, 277.9]] },
  { g: 'toko', L: 1, p: [[-905, 285.8], [-904, 311.1], [-886.4, 310.2], [-886.8, 301.5], [-878, 301], [-878.6, 284.3]] },
  { g: 'krem', L: 1, p: [[-742.2, 88.9], [-756.7, 90], [-756.1, 97.9], [-741.6, 96.8]] },
];
// los parkir motor di timur dan los pool kendaraan
const LOS = [[[-741.7, 381.6], [-764, 382.3], [-763.7, 390.2], [-741.5, 389.5]], [[-741.2, 394.5], [-762.7, 395.1], [-762.7, 399.7], [-741, 399.1]], [[-742.4, 376.8], [-722.4, 376.4], [-722.5, 370.8], [-742.5, 371.1]], [[-763.7, 371.9], [-763.6, 377.4], [-744.1, 376.8], [-744.3, 371.3]], [[-756.3, 458.1], [-756.7, 446.2], [-720.2, 445], [-719.7, 456.8]], [[-761.2, 434.3], [-720.6, 432.9], [-720.2, 444.2], [-760.8, 445.4]],
  [[-793.4, 379.2], [-809.9, 380.1], [-809.6, 384.9], [-793.2, 384.1]], [[-783, 377.5], [-789.2, 377.7], [-787.9, 424.5], [-781.7, 424.3]]];
const MASJID = [[-686.3, 386.4], [-652.7, 399.3], [-665.3, 432.5], [-698.9, 419.6]], PENDOPO = [[-857.4, 197.2], [-876.5, 197.7], [-876.1, 214.7], [-856.9, 214.2]], PUSAT = [[-861.5, 102.5], [-898.3, 102.7], [-897.3, 142], [-867.6, 141], [-867.8, 135.6], [-860.6, 135.4]], TENIS = kot(-900, 155, -858, 190);
const PARKIR = [[-659.6, 197.5], [-653.5, 208.3], [-653.2, 216.5], [-657.5, 227.5], [-732.7, 233], [-733.1, 200.4]], PMOTOR = [[-717.5, 364.5], [-775, 366], [-774, 441], [-758.9, 460.5], [-717.3, 460.5]], PANAHAN = kot(-783, 368, -777, 421);
const TOKO = [[-845.9, 215.5], [-852.6, 215.5], [-851, 281], [-849, 302], [-848, 318], [-846.6, 318], [-846.2, 300]];
const TERPAKAI = [...GEDUNG.map(q => q.p), ...LOS, MASJID, PENDOPO, PUSAT, TENIS];

export async function bangun({ T, K, lantai, tanam, jeda, mobil: mobilParkir }) {
  const g = await lantai(tanah); await jeda(); g.add(...(await bangunan(K)).children); await jeda();
  const m = []; for (const [a, b, c] of LOS.slice(0, 6)) { const z0 = Math.min(a[1], c[1]), z1 = Math.max(a[1], c[1]), x0 = Math.min(a[0], b[0], c[0]), x1 = Math.max(a[0], b[0], c[0]); for (let z = z0 + 1.4; z < z1 - .8; z += 2.9) m.push([x0 + 1.5, x1 - 1.5, z, .5]); }
  g.add(motorParkir(K, T, deretMotor(K, m))); g.add(...(await pohon(K, tanam))); if (mobilParkir) g.add(await mobilParkir(mobil(K))); return g;
}

async function tanah({ datar, garis, kanstin, smooth, jeda }) {
  datar(5, 6, ALAS, -.012, { sd: 16 }); await jeda();
  // halaman beton di kaki gedung, trotoar di kedua sisi jalan
  for (const q of GEDUNG) { const c = q.p.reduce((s, p, i) => { const b = q.p[(i + 1) % q.p.length]; return s + p[0] * b[1] - b[0] * p[1]; }, 0) > 0 ? 1 : -1; const n = q.p.length, luar = i => { const a = q.p[i], b = q.p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l * c, -(b[0] - a[0]) / l * c]; }; datar(7, 3, q.p.map((p, i) => { const a = luar((i + n - 1) % n), b = luar(i), k = Math.max(.4, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) / k * 1.8, p[1] + (a[1] + b[1]) / k * 1.8]; }), .024, { e: () => [3, 3], sd: 1 }); }
  await jeda(); const T = smooth(S, false); for (const [e, a, b] of [[4.35, 0, 1], [-4.1, 0, .32]]) garis(7, 3, geserGaris(T.slice(Math.floor(T.length * a), Math.ceil(T.length * b)), e), 2.6, .06, { sd: 1 });
  await jeda(); jalanDaerah('elektro', { datar, garis, kanstin, smooth });
  // pelataran parkir dan halaman
  await jeda(); datar(0, 3, PARKIR, .012); datar(0, 3, PMOTOR, .012); datar(0, 3, TOKO, .017); datar(5, 2, PANAHAN, .02, { sd: 16 }); datar(9, 3, kot(-858, 122, -849, 158), .02); datar(7, 3, MASJID.map(([x, z]) => [-675.8 + (x + 675.8) * 1.22, 409.5 + (z - 409.5) * 1.22]), .03, { e: () => [3, 3], sd: 1 }); datar(10, 1, TENIS, .03); datar(10, 1, kot(-866, 74, -850, 96), .03);
  for (const p of [PARKIR, PMOTOR]) for (const q of luarJalan(p, smooth, { tutup: true })) kanstin(q, false, { sd: 41 });
  await jeda(); for (const q of [[[-719.6, 360.5], [-720.4, 350], [-733.5, 350.6], [-737.3, 275.8], [-738.6, 246.5]], [[-737.3, 275.8], [-663, 270.9], [-649.9, 270.7], [-648.2, 295.6]], [[-835, 250.6], [-755, 246.8], [-738.6, 245.8]], [[-838, 193], [-772.9, 189.7], [-741.1, 188.3]], [[-809, 190], [-809.9, 125.1], [-775.1, 123.9], [-773, 189]], [[-731, 80.5], [-731.5, 113.5], [-722.5, 134.6], [-698.5, 136.8], [-684.5, 113.6]]]) garis(8, 2, q, 2.4, .04, { sd: 3 });
}

async function bangunan(K) {
  const D = K.daerah('elektro'), A = rinci(D, K), TL = 3.7;
  // atap genteng yang mengikuti bentuk tapaknya: miring di tepi, rata di tengah
  const atap = (p, y, { w = '#9a5038', lebih = 1.2, masuk = 4.4, naik = 2.7, b = 'genteng' } = {}) => { const o = D.geser(p, lebih), r = D.geser(p, -masuk), c = K.C(w); p.forEach((_, i) => { const j = (i + 1) % p.length, a = o[i], e = o[j], N = D.mukaKe(p, i).N; D.bidang(b, [[a[0], y, a[1]], [e[0], y, e[1]], [r[j][0], y + naik, r[j][1]], [r[i][0], y + naik, r[i][1]]], [N[0], 1.4, N[2]], c.map(v => v * (i % 2 ? .95 : 1))); }); D.plat(r, y + naik, w, { b }); D.plat(o, y - .02, '#5b5048', { turun: true }); };
  const GAYA = {
    // bata merah: ujungnya hampir tanpa jendela, sisi panjangnya balkon putih dan kolom merah, tritisan genteng di tiap lantai
    bata: (p, L) => { const H = L * TL; D.dinding(p, 0, H, '#b1623f'); p.forEach((_, i) => { const f = D.mukaKe(p, i), n = Math.max(1, Math.round(f.L / 4.2)), w = f.L / n; if (f.L < 9) return; if (f.L < 21) { for (let j = 0; j < L; j++) D.deret(f, 2, 1.1, j * TL + 1.1, 1.5, { a: f.L * .3, z: f.L * .7, kaca: '#262b2d', kusen: '#e4e0d6' }); return; }
      f(0, f.L, 0, H, '#dcd6c9', { maju: .02 }); for (let j = 0; j < L; j++) { const y = j * TL; D.deret(f, n, w * .62, y + 1.15, 1.75, { kaca: '#232a2e', kusen: '#d8d2c4', bagi: 3 }); if (j) { f.kotak(0, f.L, y - .18, y + .1, 1.3, '#d9d5ca'); f.kotak(0, f.L, y + .1, y + 1, .1, '#ece9e1', { mulai: 1.2 }); const N = f.N, q = (u, d, v) => { const [x, z] = f.titik(u, d); return [x, v, z]; }; D.bidang('genteng', [q(0, 2.1, y - .75), q(f.L, 2.1, y - .75), q(f.L, 1.28, y - .2), q(0, 1.28, y - .2)], [N[0], 1.5, N[2]], K.C('#9a5038')); } }
      for (let k = 0; k <= n; k++) { const u = Math.min(f.L - .2, Math.max(.2, k * w)); f.kotak(u - .17, u + .17, 0, H, 1.42, '#9c3a35'); } }); atap(p, H); },
    // putih berpita merah, kolom abu
    putih: (p, L) => { const H = L * TL + .6; D.dinding(p, 0, H, '#e3e2dc'); p.forEach((_, i) => { const f = D.mukaKe(p, i), n = Math.max(1, Math.round(f.L / 4.4)), w = f.L / n; if (f.L < 6) return; for (let j = 0; j < L; j++) { D.deret(f, n, w * .66, j * TL + 1.05, 1.8, { kaca: '#232c31', kusen: '#cfd0cc', bagi: 3 }); if (j) f.kotak(0, f.L, j * TL - .22, j * TL + .3, .22, '#b0452f'); } for (let k = 0; k <= n; k++) { const u = Math.min(f.L - .2, Math.max(.2, k * w)); f.kotak(u - .2, u + .2, 0, H - 1, .34, '#8f9391'); } f.kotak(0, f.L, H - 1, H + .7, .5, '#b0452f'); }); D.plat(p, H - .3, '#8f8c86'); D.dinding(p, H - .3, H + .7, '#cfccc4', { dalam: true, kaki: 1 }); },
    // krem, kisi dan kusen merah, kolom miring abu tua
    krem: (p, L) => { const H = L * TL; D.dinding(p, 0, H + .9, '#d3c7ae'); p.forEach((_, i) => { const f = D.mukaKe(p, i), n = Math.max(1, Math.round(f.L / 4)), w = f.L / n; if (f.L < 4.5) return; for (let j = 0; j < L; j++) { D.deret(f, n, w * .56, j * TL + 1.1, 1.6, { kaca: '#262b2d', kusen: '#94413a', bagi: 2 }); f.kotak(0, f.L, (j + 1) * TL - .15, (j + 1) * TL + .12, .16, '#e3dccb'); } if (L > 1 && f.L > 9) for (let k = 0; k <= n; k += 2) { const a = f.titik(Math.min(f.L, k * w), 1.5), b = f.titik(Math.min(f.L, k * w), .15); D.balok([a[0], 0, a[1]], [b[0], H, b[1]], .3, '#55595b'); } }); D.plat(p, H + .3, '#8f8c86'); D.dinding(p, H + .3, H + .9, '#c3b89f', { dalam: true, kaki: 1 }); },
    aula: (p, L) => { const H = 8.4; D.dinding(p, 0, H, '#e2ddcf'); p.forEach((_, i) => { const f = D.mukaKe(p, i), n = Math.max(1, Math.round(f.L / 5)), w = f.L / n; if (f.L < 8) return; for (const y of [.9, 4.9]) D.deret(f, n, w * .6, y, 2.1, { kaca: '#262b2d', kusen: '#a13d38', bagi: 3 }); f.kotak(0, f.L, 3.8, 4.25, .5, '#a13d38'); for (let k = 0; k <= n; k++) { const u = Math.min(f.L - .2, Math.max(.2, k * w)); f.kotak(u - .18, u + .18, 0, H, .3, '#efece4'); } }); atap(p, H, { masuk: 6, naik: 3.4 }); D.limas([[-742, 197], [-764, 198], [-762.5, 240], [-740, 239]], H + 3, 5, '#9a5038', { pelana: true, ujung: '#e2ddcf' }); },
    kisi: (p, L) => { const H = 8; D.dinding(p, 0, H, '#c77a45'); p.forEach((_, i) => { const f = D.mukaKe(p, i); f(0, f.L, 0, 1, '#8b8e8d'); if (f.L > 20) return D.deret(f, 9, 2.4, 1.4, 5.6, { kaca: '#33424a', kusen: '#e9e8e3', bagi: 3 }); f(.6, f.L - .6, 1, 7.2, '#3a4a52', { b: 'kaca' }); for (let k = 0; k <= 8; k++) f.kotak(.6 + (f.L - 1.2) * k / 8 - .07, .6 + (f.L - 1.2) * k / 8 + .07, 1, 7.2, .12, '#eceae4'); for (let y = 1; y < 7.3; y += 1.24) f.kotak(.6, f.L - .6, y - .06, y + .06, .12, '#eceae4'); }); D.limas(p, H, 2.2, '#b3b0a8', { b: 'seng', pelana: true, ujung: '#c77a45' }); },
    toko: (p, L) => { const H = L * 3.9; D.dinding(p, 0, H, '#e6e2d8'); p.forEach((_, i) => { const f = D.mukaKe(p, i), n = Math.max(1, Math.round(f.L / 5)), w = f.L / n; if (f.L < 7) return; for (let j = 0; j < L; j++) for (let k = 0; k < n; k++) { f(k * w + .4, (k + 1) * w - .4, j * 3.9 + (j ? 1 : .15), j * 3.9 + 2.9, '#222a2e', { b: 'kaca' }); f.kotak(k * w - .12, k * w + .12, j * 3.9, j * 3.9 + 3.1, .16, '#c9c9c4'); } f.kotak(0, f.L, H - .75, H + .55, 1, i % 2 ? '#8e9293' : '#a5332f'); }); D.plat(p, H, '#7f7d78'); D.dinding(p, H, H + .55, '#c3bfb5', { dalam: true, kaki: 1 }); },
  };
  for (const q of GEDUNG) { await K.jeda(); GAYA[q.g](q.p, q.L); }
  // huruf besar di gedung bata, papan di gedung lain
  await K.jeda(); if (!K.hp) for (const q of GEDUNG) if (q.n) { let k = 0, d = 1e9; q.p.forEach((a, i) => { const b = q.p[(i + 1) % q.p.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = K.keGaris(S, ...m) - Math.min(L, 24) * .6; if (L > 8 && e < d) { d = e; k = i; } }); const f = D.mukaKe(q.p, k), satu = q.n.length < 2; A.nama(f, q.n, { y: satu ? q.L * TL - 1.4 : 7.6, h: satu ? 1.7 : 1, w: satu ? 2 : 11, latar: satu ? '#8e2f36' : '#a13d38', maju: 1.5 }); }
  // los motor dan pool kendaraan: atap genteng di atas tiang bata
  await K.jeda(); LOS.forEach((p, i) => { D.limas(p, 2.6, i < 4 ? 1.3 : 2.1, i < 6 ? '#a8573b' : '#a9a69d', { b: i < 6 ? 'genteng' : 'seng', lebih: .5, pelana: i > 5 }); p.forEach((a, k) => { const b = p[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 5)); if (L < 9 && k % 2) return D.kotak(...a, .3, .3, 0, 2.6, 0, '#a8654a', { atap: false }); for (let j = 0; j < n; j++) D.kotak(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, .3, .3, 0, 2.6, 0, '#a8654a', { atap: false }); }); });
  // masjid: dinding berkisi, serambi keliling, atap limas bertingkat
  await K.jeda(); { const H = 9.6, d = D.geser(MASJID, -4); D.dinding(d, 0, H, '#dcd8cc'); for (let i = 0; i < 4; i++) { const f = D.mukaKe(d, i), g = D.mukaKe(MASJID, i); for (const y of [.6, 5.2]) D.deret(f, 7, 2.3, y, 3.3, { kaca: '#2a3336', kusen: '#8a6b4a', bagi: 3 }); for (let k = 0; k <= 7; k++) { const u = Math.min(g.L - .3, Math.max(.3, k * g.L / 7)); g.kotak(u - .3, u + .3, 0, 4.6, .3, '#c9c3b4', { mulai: -.4 }); } }
    atap(MASJID, 4.6, { masuk: 4, naik: 1.6, lebih: 1.4, w: '#8c4a35' }); D.limas(d, H, 9.5, '#8c4a35', { lebih: 1.6 }); const c = [-675.8, 409.5]; D.tabung(...c, .16, 18.4, 21.6, '#c9b26a', { n: 7, r1: .03 }); D.kotak(-706, 398, 3, 3, 0, 23, .37, '#dcd8cc'); D.kotak(-706, 398, 3.8, 3.8, 18, 18.6, .37, '#c9c3b4', { bawah: true }); D.limas(D.sudut(-706, 398, 3, 3, .37), 23, 4.2, '#8c4a35', { lebih: .4 }); }
  // pendopo joglo
  await K.jeda(); D.kotak(-866.7, 206, 18, 16, 0, .45, .02, '#b9b2a2'); { const p = PENDOPO, i = D.geser(p, -5.6); atap(p, 3, { masuk: 5.6, naik: 1.9, lebih: .9 }); D.limas(i, 4.9, 3.4, '#9a5038', { lebih: .2 }); for (const q of [D.geser(p, -.6), i]) q.forEach((a, k) => { const b = q[(k + 1) % 4]; for (const t of [0, .33, .67]) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; D.kotak(x, z, .5, .5, .45, .85, 0, '#c9a23f'); D.kotak(x, z, .22, .22, .85, q === i ? 4.9 : 3, 0, '#6d4a34', { atap: false }); } }); }
  // Student Center: muka merah berjendela panjang, kanopi abu
  await K.jeda(); { const H = 9.5; D.dinding(PUSAT, 0, H, '#9b9d9c'); PUSAT.forEach((_, i) => { const f = D.mukaKe(PUSAT, i), depan = f.N[0] > .8; if (f.L < 7) return; if (depan) { f.kotak(0, f.L, 0, H + 1.3, .7, '#a5302c'); D.deret(D.muka(f.titik(0, .7), f.titik(f.L, .7), 0, f.N[0] * (f.titik(f.L)[1] - f.titik(0)[1]) > 0 ? 1 : -1), Math.max(2, Math.round(f.L / 4)), 1.5, 1, 6.6, { kaca: '#26343b', kusen: '#d9d6cd' }); if (f.L > 20) { f.kotak(f.L / 2 - 5, f.L / 2 + 5, 3.3, 3.65, 4.6, '#8b9092'); for (const u of [-4.5, 4.5]) { const [x, z] = f.titik(f.L / 2 + u, 4.9); D.tabung(x, z, .14, 0, 3.3, '#7f8587', { n: 7 }); } A.nama(f, 'STUDENT CENTER', { y: 9.4, h: 1.1, w: 12, latar: '#a5302c', maju: .8 }); } } else D.deret(f, Math.round(f.L / 5), 2.6, 5.4, 1.8, { kaca: '#262e32', kusen: '#c9cac6', bagi: 2 }); }); D.plat(PUSAT, H, '#85837d'); D.dinding(PUSAT, H, H + 1, '#a9aaa8'); }
  // lapangan beratap membran putih di atas rangka baja
  await K.jeda(); { const [x0, x1, z0, z1] = [-900, -858, 155, 190], n = 8, P = (i, z) => { const t = i / n; return [x0 + (x1 - x0) * t, 6.5 + 4.6 * Math.sin(PI * t), z]; }; for (let i = 0; i < n; i++) { const a = PI * (i + .5) / n, N = [-Math.cos(a) * .5, 1, 0]; D.bidang('tenda', [P(i, z0), P(i + 1, z0), P(i + 1, z1), P(i, z1)], N, K.C('#e9e9e4')); for (let z = z0; z <= z1 + .1; z += 8.75) D.balok(P(i, z), P(i + 1, z), .16, '#c5c8c8'); } for (let z = z0; z <= z1 + .1; z += 8.75) for (const x of [x0, x1]) D.tabung(x, z, .16, 0, 6.5, '#b9bdbd', { n: 7, tutup: false }); for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]]]) for (const y of [.1, 1.2, 2.4, 3.4]) D.balok([a[0], y, a[1]], [b[0], y, b[1]], .05, '#2d3231'); }
  // gapura beton di atas jalan, penyeberangan beratap baja
  await K.jeda(); for (const e of [-4, 4]) for (const z of [249, 252]) D.kotak(-840.3 + e, z, .4, .4, 0, 4.1, .05, '#e6e4dd'); D.kotak(-840.3, 250.5, 10.6, 4.4, 4.1, 4.6, .05, '#e9e7e0', { bawah: true }); for (const e of [-4.3, 4.3]) for (const x of [-714, -718.4]) D.tabung(x, 358.5 + e, .09, 0, 3.6, '#8b9092', { n: 7, tutup: false }); D.kotak(-716.2, 358.5, 6, 10, 3.6, 3.75, .04, '#a3a7a7', { bawah: true });
  // tembok panel di batas barat, lampu di sepanjang jalan
  await K.jeda(); D.pagar([[-650, 61.5], [-706, 65.4], [-815, 71.6], [-849, 74]], 2.5, '#a9a69c', '#94918a'); D.pagar([[-849, 74], [-868, 75.4], [-910, 78]], 2.5, '#a9a69c', '#94918a');
  if (!K.hp) A.sepanjang(S, JALAN.lingkar[1], { jarak: 30, mulai: 14, geser: 1.1, hindar: (x, z) => [PARKIR, TOKO, PMOTOR].some(p => K.dalam(p, x, z)) });
  // rumah warga di selatan dan timurnya
  await K.jeda(); const RM = K.rumah(67); for (const [x, z, w, d, r, h] of [[-858, 390.5, 16, 12, .08, 6.6], [-856.5, 366, 9, 8, -.64, 3.6], [-846, 375.5, 9, 8.6, -.64, 6.4], [-837, 384, 6, 5.6, -.64, 3.4], [-836.6, 356.6, 11.6, 19, .75, 3.8], [-837, 415, 14, 22, .08, 6.2], [-799.2, 438.7, 7, 26, -.76, 3.6], [-800.4, 419, 5.4, 18, -.76, 3.4], [-786.3, 429.6, 10, 6.6, 0, 3.4], [-871.5, 371, 14, 15, .08, 6.4], [-885, 357, 9, 9, .3, 3.6], [-898, 349, 11, 8, .1, 6.2], [-900.5, 365.5, 11, 9, .1, 3.5], [-901, 376, 13, 6.4, .1, 6], [-886.5, 371.4, 8, 8.6, 0, 3.5], [-898, 393, 13, 7, .15, 3.6], [-884, 394.6, 8.6, 8.8, .13, 6.1], [-876, 408, 13, 12, .1, 3.6]]) RM.rumah({ x, z, w, d, h, r, tb: 1.8 });
  await K.jeda(); const G = await D.jadi(); await K.jeda(); G.add(K.jadiRumah(RM)); return G;
}

// letak mobil parkir: petak di kedua sisi lajur parkiran, dan yang sejajar di depan kantin
function mobil(K) {
  const { R } = K, L = [], JENIS = [['mpv', 'putih'], ['hatch', 'perak'], ['mpv', 'hitam'], ['suv', 'putih'], ['sedan', 'abu'], ['hatch', 'marun'], ['mpv', 'perakmuda'], ['suv', 'hitam']], taruh = (x, z, r) => { const [type, warna] = JENIS[L.length * 5 % 8]; L.push({ x, z, y: 0, angle: Math.atan2(Math.cos(r), Math.sin(r)), length: 4.3, width: 1.72, type, warna, debu: R(.15, .7) }); };
  for (let i = 0; i < 26; i++) for (const z of [203.4, 214.6, 228.6]) if (R(0, 1) < .3) taruh(-664 - i * 2.55, z + (z > 220 ? i * .04 : 0), PI / 2 + (R(0, 1) < .5 ? PI : 0) + R(-.04, .04));
  for (let i = 0; i < 12; i++) if (R(0, 1) < .4) taruh(-855.5, 128 + i * 2.6 > 157 ? 156 : 126 + i * 2.7, R(-.04, .04)); return L;
}

async function pohon(K, tanam) {
  const { R, tebarAlon, dalam, keGaris } = K, dekat = (p, x, z, d) => dalam(p, x, z) || keGaris([...p, p[0]], x, z) < d, hijau = (a, b) => { const k = R(a, b); return [k * R(.92, 1.18), k, k * R(.72, .94)]; }, W = (L, a, b, c, d) => L.map(([x, z]) => [x, z, R(a, b), R(0, 6.28), hijau(c, d), 0]);
  const sela = (x, z, d) => diJalan(x, z, 1.4) || TERPAKAI.some(p => dekat(p, x, z, d)) || [PARKIR, TOKO].some(p => dekat(p, x, z, 1)) || keGaris([[-650, 61.5], [-815, 71.6], [-910, 78]], x, z) < 2.5 || Math.hypot(x + 706, z - 398) < 5;
  await K.jeda(); const tepi = []; for (const [e, ya] of [[-5.6, () => true], [5.6, () => true]]) { const g = geserGaris(S, e); let sisa = 6; for (let i = 0; i < g.length - 1; i++) { const [a, b] = [g[i], g[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; sisa < l; sisa += 9.5) { const x = a[0] + (b[0] - a[0]) * sisa / l, z = a[1] + (b[1] - a[1]) * sisa / l; if (ya(x, z) && !sela(x, z, 1.6) && z > 68 && R(0, 1) < .85) tepi.push([x, z]); } sisa -= l; } }
  await K.jeda(); const kebun = await tebarAlon([[-645, 366], [-712, 366], [-712, 465], [-655, 465]], 8.5, (x, z) => sela(x, z, 6)), dalamnya = await tebarAlon([[-655, 88], [-832, 90], [-832, 350], [-655, 350]], 10.5, (x, z) => sela(x, z, 3.4) || diJalan(x, z, 4)), luar = await tebarAlon([[-790, 372], [-850, 335], [-908, 335], [-908, 84], [-850, 84], [-850, 100], [-908, 100], [-908, 436], [-790, 464]], 11, (x, z) => sela(x, z, 4.5) || diJalan(x, z, 5) || z > 350 && R(0, 1) < .55);
  await K.jeda(); return [tanam('peneduhelektro', 'peneduhjauh', W([...kebun, ...luar], .8, 1.3, .22, .4)), tanam('pohonelektro', 'pohonhalaman', [...W(tepi, .9, 1.35, .32, .5), ...W(dalamnya, .85, 1.35, .32, .52)])];
}
