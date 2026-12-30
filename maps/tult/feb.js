// Halaman Fakultas Ekonomi dan Bisnis, kebun pohon di antara halaman itu dan jalan utama, serta lapangan olahraga dan parkiran motor
// di seberang jalannya. Dipanggil aula.js. Letaknya dari OpenStreetMap (© kontributor OpenStreetMap, ODbL) dan foto 360 atap mobil (30 Desember 2026).
import { JALAN, FEB_JALAN } from './kampus.js';
import { HALAMAN } from './fks.js'; import { diJalan, geserGaris, jarakGaris } from './simpang.js';
import { fasad, undi } from './fasad.js'; import { susurPagar } from './plants.js'; import { motorParkir } from './motor.js';
// Sumbu yang sama dengan kedua fakultas: s = meter ke timur laut, m = meter ke tenggara (lihat aula.js)
const L0 = [-303.4, 262.3], ds = [.81, .5864], dm = [-.5864, .81];
export const pt = (s, m) => [L0[0] + ds[0] * s + dm[0] * m, L0[1] + ds[1] * s + dm[1] * m];
const balik = (x, z) => [(x - L0[0]) * ds[0] + (z - L0[1]) * ds[1], (x - L0[0]) * dm[0] + (z - L0[1]) * dm[1]];
const kot = (s0, s1, m0, m1) => [pt(s0, m0), pt(s1, m0), pt(s1, m1), pt(s0, m1)], PUTAR = Math.atan2(ds[1], ds[0]), HADAP = Math.atan2(dm[1], dm[0]);
const di = (T, m) => { let i = 1; while (i < T.length - 1 && T[i][0] < m) i++; const [a, b] = [T[i - 1], T[i]]; return a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); };
// jalan utama dan tepi timur kebun sebagai [m, s]
const UTAMA = [...JALAN.aula[2][0], ...[...JALAN.masuk[0]].reverse().slice(1)].map(p => balik(...p).reverse()), TEPI = [[33, 115.4], [38, 116.8], [72, 116.8], [78, 117.6], [86, 116.4], [101, 116.4], [106, 118.2], [114, 122.6], [122, 127.4], [128, 128.6], [137, 128.6]];
const sumbu = m => di(UTAMA, m), kerb = m => sumbu(m) + (m < 84 ? 3.55 : 4), UJUNG = 136, langkah = (a, b, d) => Array.from({ length: Math.ceil((b - a) / d) + 1 }, (_, i) => Math.min(b, a + i * d));
const pita = (a, b, e0, e1) => { const M = langkah(a, b, 4); return [...M.map(m => pt(sumbu(m) + e0, m)), ...M.reverse().map(m => pt(sumbu(m) + e1, m))]; };
const KEBUN = [...langkah(33, UJUNG, 4).map(m => pt(sumbu(m) + 6.5, m)), ...TEPI.filter(q => q[0] < UJUNG).reverse().map(([m, s]) => pt(s, m))];
const tumpul = (s0, s1, m0, m1, r) => [[s0 + r, m0], [s1 - r, m0], [s1 - r * .3, m0 + r * .3], [s1, m0 + r], [s1, m1 - r], [s1 - r * .3, m1 - r * .3], [s1 - r, m1], [s0 + r, m1], [s0 + r * .3, m1 - r * .3], [s0, m1 - r], [s0, m0 + r], [s0 + r * .3, m0 + r * .3]].map(q => pt(...q));
// jarak ke sumbu jalan kecil; pulau tikungan, petak, dan kerucut mundur sendiri kalau sumbunya digeser
const lega = p => jarakGaris(FEB_JALAN, ...p);
// pulau taman di halaman: semak bulat dan tiang, puring kuning, dan pulau di tikungan
const PULAU = [tumpul(125.1, 129, 34.4, 38, 1), tumpul(120.6, 124.3, 34.2, 37.4, .8), tumpul(119.4, 124.4, 70.4, 75.6, 1.4).map(p => { while (lega(p) < 3.2) p = [p[0] - ds[0] * .1, p[1] - ds[1] * .1]; return p; })];
const CKOL = [141.5, 174.3], LAPANGAN = [75.5, 95, 70, 100], MOTOR = [60, 74, 64.6, 104];
// daerah yang pohonnya diatur di berkas ini
export const diFeb = (x, z) => { const [s, m] = balik(x, z); return s > sumbu(m) - 1 && s < 175 && m > 13 && m < UJUNG || s > 20 && s <= sumbu(m) && m > 62.6 && m < 106; };

export async function tanahFeb({ datar, garis, kanstin, jeda }) {
  const putus = (a, b, n = 5) => { for (let i = 0; i < n; i++) garis(11, 1, [0, .55].map(e => pt(a[0] + (b[0] - a[0]) * (i + e) / n, a[1] + (b[1] - a[1]) * (i + e) / n)), .13, .036); };
  // alas aspal dan tanah di bawah kanstin, supaya rumput tidak mengintip di sela trotoar dan jalan
  datar(6, 4, pita(30, UJUNG, -4.6, 7), .012); datar(6, 4, kot(82, 108, 22, 62), .012); datar(8, 4, kot(24, 79, 33, 56), .0125, { sd: 3 }); datar(4, 4, kot(13, 24, 22.6, 62), .013, { sd: 53 }); datar(4, 4, kot(13, 78, 56, 64.8), .011, { sd: 53 }); datar(4, 4, kot(13, 44, 22.6, 38), .011, { sd: 53 });
  // paving halaman dari kanopi sampai tikungan, aspal di depan pintu, selokan beton di sela kedua lajur
  await jeda(); datar(0, 3, [pt(110.6, 11), pt(124.4, 11), pt(124.4, 21.4), pt(141.5, 21.4), pt(141.5, 74), pt(131, 80), pt(117, 80), pt(116, 38), pt(115, 33), pt(109.4, 32)], .021, { sd: 2 });
  { const J = FEB_JALAN.slice(3, 10); garis(6, 2, J, 5.6, .029); datar(6, 2, [pt(129.6, 29.6), pt(140.6, 28.6), pt(140.6, 40), pt(135.4, 40), pt(133, 36)], .028); }
  datar(7, 2, kot(124.45, 125, 38.4, 70), .034, { sd: 1 }); datar(7, 2, kot(119.6, 120.4, 23, 34), .034, { sd: 1 });
  // petak parkir bergaris putus di kedua sisi jalan; dua petak ujungnya bergaris kuning
  await jeda(); for (let m = 42.6; m < 69; m += 2.55) putus([136.2, m], [139.6, m]); for (let m = 38.6; m < 70; m += 2.6) if (lega(pt(130.3, m)) > 2.7) putus([125.1, m], [130.3, m], 7); for (let m = 38.6; m < 69; m += 2.6) if (lega(pt(130.35, m + 2.6)) > 2.7) putus([130.35, m], [130.35, m + 2.6], 3); for (let s = 126.6; s < 140; s += 2.6) putus([s, 23.7], [s, 24.6], 2);
  for (const [a, b] of [[39, 44], [58, 63]]) for (const [p, q] of [[[125.5, a], [130, a]], [[125.5, b], [130, b]], [[125.5, a], [125.5, b]], [[130, a], [130, b]]]) garis(12, 1, [pt(...p), pt(...q)], .14, .038);
  // taman di kaki gedung, di kaki blok D, dan pulau
  await jeda(); for (const [p, g] of [[kot(139.8, 141.5, 41, 69.4), [pt(141.4, 41), pt(139.8, 41), pt(139.8, 69.4), pt(141.4, 69.4)]], [[pt(126.4, 21.4), pt(141.4, 21.4), pt(141.4, 23.4), pt(126.4, 23.4)], [pt(126.4, 21.5), pt(126.4, 23.4), pt(140.6, 23.4)]], [kot(122.4, 124.5, 1.5, 21.6), [pt(124.4, 1.5), pt(122.4, 1.5), pt(122.4, 21.6), pt(124.4, 21.6)]]]) { datar(4, 2, p, .04, { sd: 53 }); kanstin(g, false, { sisi: 1, sd: 21 }); }
  for (const p of PULAU) { datar(4, 2, p, .11, { sd: 54 }); kanstin(p, true, { sd: 22 }); }
  // kebun gelap, trotoar aspal di antara tembok rendah dan kanstin jalan utama
  await jeda(); datar(4, 3, KEBUN, .03, { sd: 43 }); datar(6, 2, pita(32, UJUNG, 3.6, 6.5), .1); kanstin([pt(kerb(32), 31.8), pt(112.4, 32), pt(114.6, 32.8), pt(115.4, 34), ...TEPI.filter(q => q[0] > 36 && q[0] < 80).map(([m, s]) => pt(s, m))], false, { sisi: -1, sd: 24 });
  // marka jalan utama: garis putus di tengah, garis tepi di sisi barat, zebra di dekat lapangan
  await jeda(); for (let m = -2; m < 132; m += 5.2) if (m < 62 || m > 67) garis(11, 1, [pt(sumbu(m), m), pt(sumbu(m + 2.1), m + 2.1)], .12, .034); for (const [a, b] of [[-4, 26], [35, 50], [70, 132]]) garis(11, 1, langkah(a, b, 4).map(m => pt(sumbu(m) - 2.85, m)), .13, .034); for (let e = -3; e < 3.1; e += .95) garis(11, 1, [pt(sumbu(64) + e, 63.6), pt(sumbu(66) + e, 66.2)], .48, .035);
  datar(6, 2, [[99.9, 34.3], [101.1, 34.3], [102.5, 36], [101.3, 49.5], [100.2, 51.2], [99.9, 51.2], [98.4, 49.6], [98.4, 36]].map(q => pt(...q)), .1); datar(4, 3, tumpul(85.2, 91.3, 34.3, 51.2, 2), .1, { sd: 54 });
  // seberang jalan: tanah bertanaman di tepi parkiran, sudut beraspal, parkiran motor berpaving, lapangan
  await jeda(); datar(4, 3, kot(22, 76, 61.2, 64.8), .03, { sd: 53 }); datar(6, 3, [pt(76, 61.2), pt(98, 61.2), pt(99.8, 63.4), pt(100, 104), pt(74, 104), pt(74, 64.6), pt(76, 64.6)], .09); /* parkiran motor: paving berlajur beton di samping lapangan (foto 504, 505); lebih ke barat cuma tanah berumput tipis */ datar(0, 3, kot(...MOTOR), .024, { sd: 5 }); for (const s of [63.2, 67, 70.8]) datar(7, 2, kot(s - .55, s + .55, 65.2, 103.4), .032, { sd: 2 }); for (const s of [77, 65.5, 51]) datar(8, 2, kot(s - .8, s + .8, 61, 64.8), .1, { sd: 2 });
}

export async function bangunFeb(K, T, { C, motor = [] } = {}) {
  const D = K.daerah('feb'), { hp } = K, F = fasad(T, D, K), tegak = (p, y0, y1, t, w) => D.balok([p[0], y0, p[1]], [p[0], y1, p[1]], t, w), PT = '#dcdcd6';
  const pipa = (P, t, w) => { for (let i = 1; i < P.length; i++) D.balok(P[i - 1], P[i], t, w); };
  // penghalang pipa putih yang bisa digeser, di tepi mulut halaman
  for (const [s, m, a] of [[112.6, 21.2, .35], [114.4, 17.4, .9], [120.6, 22.6, -.25]]) { const [x, z] = pt(s, m), u = PUTAR + a, p = (e, y, q = 0) => [x + Math.cos(u) * e - Math.sin(u) * q, y, z + Math.sin(u) * e + Math.cos(u) * q]; pipa([p(-1.2, 0, .5), p(-1.2, .08), p(-1.2, .85), p(-1.05, 1), p(1.05, 1), p(1.2, .85), p(1.2, .08), p(1.2, 0, .5)], .08, PT); D.balok(p(-1.2, .3), p(1.2, .3), .06, PT); if (!hp) for (let e = -.9; e < 1; e += .3) D.balok(p(e, .3), p(e, 1), .035, PT); }
  // tembok putih rendah kebun, dengan bak batu gelap di beberapa tempat; ada celah setapak di dekat papan nama
  await K.jeda(); { const W = '#cdc6b0', ruas = [[33.4, 47], [49.4, UJUNG - 1]]; for (const [a, b] of ruas) { const M = langkah(a, b, 4.6); for (let i = 1; i < M.length; i++) { const p = pt(sumbu(M[i - 1]) + 6.5, M[i - 1]), q = pt(sumbu(M[i]) + 6.5, M[i]); D.kotak((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) + .06, .26, -.05, .5, Math.atan2(q[1] - p[1], q[0] - p[0]), W); } }
    for (const m of [38, 44.4, 52.6]) { const c = pt(sumbu(m) + 6.95, m); D.kotak(...c, 1, 3.2, 0, .82, PUTAR, '#d6d2c4'); D.kotak(...c, .7, 2.9, .8, .84, PUTAR, '#33353a'); } }
  // papan nama fakultas di kebun
  { const f = F.depan(pt(113.6, 49.4), pt(114.4, 53.2)); f.kotak(0, f.L, .25, 1.75, .16, '#e6e8e4', { mulai: -.16 }); f.kotak(0, f.L, .25, .62, .02, '#4fa79b'); F.tulis(f, .5, f.L - .15, .7, 1.65, { teks: ['Fakultas Ekonomi dan Bisnis', 'School of Economics and Business', 'Telkom University'], latar: '#e6e8e4', warna: '#2f6f73', rata: 'left', ukuran: [1, .8, 1] }, { maju: .02, titik: 120 }); f(.12, .4, .8, 1.5, '#b5302a', { maju: .03 }); }
  // cermin ganda di pojok kebun, tiang lampu, batu pembatas belang, tong kuning, rantai di antara kedua lajur
  F.cermin(...pt(113.6, 34), PUTAR + Math.PI + .5); for (const [s, m] of [[127.2, 36.6], [121, 72.6]]) { const [x, z] = pt(s, m); D.kotak(x, z, .5, .5, .1, .3, PUTAR, '#bdbbb2'); D.tabung(x, z, .07, .3, 6.6, '#cfd1d0', { n: 7, r1: .045 }); D.balok([x, 6.5, z], [x + ds[0] * 1.1, 6.8, z + ds[1] * 1.1], .06, '#cfd1d0'); }
  { const [x, z] = pt(124, 34.9); F.papan(F.depan(pt(123.6, 35), pt(124.5, 34.8)), 0, .9, 2.35, 2.65, { teks: ['PARKIR'], latar: '#dfe3df', warna: '#2f8f88' }); tegak([x, z], 0, 2.7, .07, '#d5d7d4'); }
  D.kotak(...pt(118.4, 33.6), .5, .5, 0, .62, PUTAR, '#24262a'); D.kotak(...pt(118.4, 33.6), .2, .53, 0, .64, PUTAR, '#dcdcd6'); if (!hp) F.tong(...pt(125.4, 23.8), '#c39a2a');
  for (let m = 40; m < 70; m += 4.8) { tegak(pt(124.7, m), 0, .85, .06, '#2b2d30'); if (m < 65 && !hp) { const [a, b] = [pt(124.7, m), pt(124.7, m + 4.8)]; D.balok([a[0], .72, a[1]], [b[0], .72, b[1]], .025, '#9a9c98'); } }
  // semak bulat bertingkat dua di pulau depan pintu
  { const [x, z] = pt(126.9, 35.7); for (const [y, q] of [[.35, .78], [1.35, .66]]) for (const [a, b, u, v] of [[0, .3, .62, 1], [.3, .62, 1, .96], [.62, .95, .96, .5]]) D.tabung(x, z, q * u, y + a, y + b, '#3f5a2c', { b: 'atapkebun', n: hp ? 7 : 11, r1: q * v }); D.tabung(x, z, .07, 0, 1.4, '#5b4a3a', { n: 5 }); }
  // petak difabel hijau di sebelah pintu dan papan biru kecil di tamannya
  D.plat(kot(136.2, 139.6, 40.2, 42.5), .046, '#3f7f63'); if (!hp) for (const m of [44, 49, 54, 59, 64]) { const f = F.depan(pt(140, m - .35), pt(140, m + .35)); tegak(pt(140.05, m), 0, .8, .04, '#4a4d50'); f(0, .7, .62, .92, '#2f62a4', { b: 'tembok' }); }
  for (const [s, m] of [[129.4, 45], [129.2, 57.6], [126.2, 63.6]]) if (lega(pt(s, m)) > 3.3) F.kerucut(...pt(s, m));

  // ---------- lapangan olahraga: lantai biru bercorak kuning, pagar kawat hijau, tenda putih di sisi jalan ----------
  await K.jeda(); { const [s0, s1, m0, m1] = LAPANGAN, lt = (p, y, w) => D.plat(p, y, w); lt(kot(s0, s1, m0, m1), .1, '#3d8cab'); const L = s1 - s0, M = m1 - m0, q = (a, b) => pt(s0 + a * L, m0 + b * M);
    lt([q(0, 0), q(.34, 0), q(.2, .1), q(.12, .24), q(0, .3)], .112, '#c2a04a'); lt([q(1, .16), q(1, .46), q(.8, .42), q(.7, .3), q(.82, .18)], .112, '#c2a04a'); lt([q(0, .55), q(.22, .62), q(.34, .8), q(.2, 1), q(0, 1)], .112, '#c2a04a'); lt([q(.55, 1), q(.62, .82), q(.86, .74), q(1, .8), q(1, 1)], .112, '#74a9b4');
    const garis = (a, b) => { const p = q(...a), r = q(...b); D.balok([p[0], .118, p[1]], [r[0], .118, r[1]], .08, '#e3e4e0', { h: .012 }); }; for (const [a, b] of [[[.06, .05], [.94, .05]], [[.94, .05], [.94, .95]], [[.94, .95], [.06, .95]], [[.06, .95], [.06, .05]], [[.06, .5], [.94, .5]], [[.36, .05], [.36, .25]], [[.64, .05], [.64, .25]], [[.36, .25], [.64, .25]], [[.36, .95], [.36, .75]], [[.64, .95], [.64, .75]], [[.36, .75], [.64, .75]]]) garis(a, b);
    F.pagarkawat([q(0, 0), q(1, 0), q(1, 1), q(0, 1), q(0, 0)], 4.2, { warna: '#5f9a8c', kawat: '#4f8f7d', palang: [.02, .28, .62, 1] });
    if (!hp) for (const e of [0, 1]) { const [x, z] = q(.5, e ? .97 : .03), n = e ? -1 : 1; tegak([x, z], 0, 3.2, .14, '#cfd2cf'); D.balok([x, 3, z], [x + dm[0] * n, 3.1, z + dm[1] * n], .1, '#cfd2cf'); D.kotak(x + dm[0] * n, z + dm[1] * n, 1.7, .06, 2.7, 3.7, PUTAR, '#e4e5e1'); } }
  // tenda putih di trotoar, papan peta, tiang belang, kotak listrik, dan monumen putih berbentuk buku terbuka
  for (const m of [76, 81.4]) { const c = pt(97.2, m); D.limas(D.sudut(...c, 4.4, 5, PUTAR), 2.9, 1.5, '#e4e4de', { lebih: .2 }); for (const e of [-2.3, 2.3]) { const a = pt(95.2, m + e), b = pt(95.6, m + e), d = pt(99.2, m + e); pipa([[a[0], 0, a[1]], [b[0], 3.3, b[1]], [d[0], 2.9, d[1]]], .12, '#e2e3e0'); } } { const f = F.depan(pt(92.6, 68.2), pt(90, 68.4)); for (const u of [.2, 2.4]) tegak(f.titik(u, -.06), 0, 3.4, .09, '#c9ccca'); F.papan(f, 0, 2.6, 1.3, 3.4, { teks: [''], latar: '#d5d8d2' }); f(.7, 1.9, 1.7, 3, '#b59f5e', { maju: .14 }); f(1.1, 1.6, 2, 2.6, '#c9c4a2', { maju: .15 }); for (let y = 0; y < 2.4; y += .4) tegak(pt(88.9, 68.2), y, y + .4, .16, y % .8 < .1 ? '#b5302a' : '#dddcd6'); D.kotak(...pt(94.6, 63.3), .8, .8, 0, 1.1, PUTAR, '#c9cac5'); D.kotak(...pt(94.6, 63.3), 1, 1, 1.1, 1.22, PUTAR, '#b5b6b1'); }
  { const c = pt(86, 63.6), f = F.depan(pt(87.9, 63.2), pt(84.1, 63.2)); D.kotak(...c, 3, .7, 0, .4, PUTAR, '#222427'); f.kotak(0, 3.8, .4, 1.45, .9, '#dcdcd7', { mulai: -.9 }); D.plat(kot(84.1, 87.9, 63.2, 64.1), 1.45, '#cfcfca'); for (const e of [0, 1.92]) D.bidang('tembok', [f.titik(e, 0), f.titik(e + 1.88, 0), f.titik(e + 1.88, -.9), f.titik(e, -.9)].map(([x, z], i) => [x, e ? (i % 3 ? 1.5 : 1.78) : (i % 3 ? 1.78 : 1.5), z]), [0, 1, 0], K.C(F.MR)); for (const e of [0, 1.92]) D.bidang('tembok', [[...f.titik(e, .02)], [...f.titik(e + 1.88, .02)]].flatMap(([x, z], i) => { const y = e ? [1.78, 1.5][i] : [1.5, 1.78][i]; return i ? [[x, y, z], [x, 1.45, z]] : [[x, 1.45, z], [x, y, z]]; }), f.N, K.C(F.MR)); }
  // pagar pipa putih parkiran motor, papan petunjuk, dan lampu bola di sudut pulau
  F.pagarpipa([pt(22, 64.7), pt(50, 64.7)], { h: .9, warna: '#c9cac4' }); F.pagarpipa([pt(52.2, 64.7), pt(64.6, 64.7)], { h: .9, warna: '#c9cac4' }); F.pagarpipa([pt(66.6, 64.7), pt(75.4, 64.7)], { h: .9, warna: '#8f918c' });
  for (const [s, m] of [[100.6, 37.2], [100.4, 50], [90.2, 35.8], [97, 62.4]]) F.bola(...pt(s, m)); F.rambu(...pt(99.6, 27.4), PUTAR, 'masuk', { h: 1.2, s: .6 }); F.kerucut(...pt(99.2, 26.2)); F.rambu(...pt(61.8, 62), HADAP + Math.PI, 'parkir');
  const G = F.pasang(await D.jadi()); if (!hp) G.add(motorParkir(K, T, Array.from({ length: 7 }, (_, i) => [...pt(67.6 + i * .95, 66.6), HADAP * -1 + 1.57 + .14 * (undi(i, 3) - .5)]).filter((_, i) => undi(i, 9) < .8))); return G;
}

// kebun rapat dan gelap, palem dan semak di halaman, pohon pulau parkiran FIK, dan pohon parkiran motor. Undiannya sendiri
export async function pohonFeb(K, tanam) {
  const { hp, dalam, keGaris, R } = K, lama = K.benih(488531), hijau = (a, b) => { const k = R(a, b); return [k * R(.86, 1.06), k, k * R(.72, .94)]; }, W = (L, a, b, c, d, y = 0) => L.map(([x, z]) => [x, z, R(a, b), R(0, 6.28), hijau(c, d), y]);
  const boleh = (x, z, r = 1.6) => !diJalan(x, z, r) && jarakGaris(FEB_JALAN, x, z) > 4.6 + r * .4, papan = (x, z) => { const [s, m] = balik(x, z); return m > 47.6 && m < 54.6 && s < 116; };
  await K.jeda(); const isi = (await K.tebarAlon(KEBUN, 4.3, (x, z) => K.dalam(HALAMAN, x, z) || !boleh(x, z) || papan(x, z) || keGaris([...KEBUN, KEBUN[0]], x, z) < .7)), bawah = (await K.tebarAlon(KEBUN, 3.4, (x, z) => K.dalam(HALAMAN, x, z) || !boleh(x, z, .8) || papan(x, z) || keGaris([...KEBUN, KEBUN[0]], x, z) < .9));
  // deret di trotoar jalan utama: batang ramping, tiap ketiga palem raja
  const deret = langkah(36.5, UJUNG - 2, 6.2).map(m => pt(sumbu(m) + (m < 84 ? 4.5 : 5), m)), tepi = langkah(39, 74, 5.4).map(m => pt(115.6, m)).filter(p => !papan(...p)), palem = deret.filter((_, i) => i % 3 === 1), ramping = [...deret.filter((_, i) => i % 3 !== 1), ...tepi, ...isi];
  // pulau di antara jalan utama dan lajur parkiran: tajuk bulat rendah kemerahan; pulau dalam dan tepi parkiran: rindang
  const mahoni = langkah(39, 49, 3.4).map(m => pt(100.3, m)), dalamnya = [[88.4, 37.6], [87.2, 43.2], [88.8, 48.4]].map(q => pt(...q)), lebar = [[72, 63], [69, 63.2], [60, 63], [55, 63.1], [80.6, 62.8], [83.4, 66.4]].map(q => pt(...q)), sudutnya = [[98.6, 66], [98.4, 88], [98.2, 95]].map(q => pt(...q));
  const besar = [[48, 68], [58, 78], [38, 74], [70, 82], [28, 82], [46, 90], [62, 96], [32, 98], [70, 102]].map(q => pt(...q)), pucuk = langkah(23.4, 47.6, 2.5).map(m => pt(m, 62.9 + .4 * undi(m, 2)));
  const semak = langkah(24, 74, 1.7).filter(s => Math.abs(s - 51) > 1.4 && Math.abs(s - 65.5) > 1.4).flatMap(s => [pt(s, 62), pt(s + .8, 63.7)]).filter((_, i) => !hp || i % 2 === 0);
  const kaki = langkah(43, 68, 3.1).map(m => pt(140.7, m)), pal = [[140.6, 44.6], [140.6, 49.6], [140.7, 55], [140.6, 60.4], [140.6, 66], [139.6, 22.3], [132.6, 22.4]].map(q => pt(...q)), tamanfik = [[33.8, 42.4], [36.6, 38.4], [41, 39], [36.4, 49.4], [42.6, 46.4], [57.4, 41.4], [62, 38.6], [65, 42], [57.2, 48.4], [61.4, 46.6], [68.6, 48.4], [70, 41.8], [74, 38.6], [73.6, 48.6], [77, 43]].map(q => pt(...q)).filter(p => boleh(...p, 1)), sampingD = [[127.4, 22.6], [130.6, 22.3], [134.4, 22.6]].map(q => pt(...q));
  const barat = [[16, 23], [13, 30], [12.6, 37], [13, 45], [12, 53], [18, 58], [22, 60]].map(q => pt(...q)), bulat = [[126.9, 35.7, 1.6], [116.2, 35.6, .8], [115.5, 38.4, .9], [115.7, 41.6, .7]].map(([a, b, h]) => [...pt(a, b), h]), puring = [[122.4, 35.8, .5], [128.2, 37.2, .3], [120.9, 36.6, .3]].map(([a, b, k]) => [...pt(a, b), k]);
  const o = [await tanam('peneduhfeb', 'peneduhtinggi', [...W(ramping, .74, 1.02, .11, .19), ...W(sudutnya, .6, .74, .18, .26), ...W([[11.4, 26], [11, 33.5], [10.6, 41], [11.2, 49], [16, 56.5], [6, 30], [5, 45], [21.4, 38]].map(q => pt(...q)), .8, 1, .13, .2)]), await tanam('palemfeb', 'palemraja', [...palem.map(([x, z]) => [x, z, R(.86, 1), R(0, 6.28), [.55, .62, .45], 0]), ...pal.map(([x, z]) => [x, z, [.62, R(.42, .54), .62], R(0, 6.28), [.55, .66, .44], 0])]),
    await tanam('trembesifeb', 'trembesi', [...W(besar, .82, 1.05, .22, .32), ...W(dalamnya, .5, .62, .26, .36)]), await tanam('pohonfeb', 'pohonhalaman', [...mahoni.map(([x, z]) => [x, z, [R(1.1, 1.2), R(1.12, 1.24), R(1.1, 1.2)], R(0, 6.28), [R(.17, .23), R(.15, .2), .08], 0]), ...W(lebar, 1.1, 1.35, .15, .23), ...W(pucuk, .7, .9, .2, .34), ...W(sampingD, .5, .64, .3, .42), ...W([pt(120.6, 73.6)], .5, .55, .3, .4), ...W(tamanfik, .95, 1.3, .15, .25)]),
    await tanam('dadapfeb', 'dadapkuning', puring.map(([x, z, k]) => [x, z, [k * .62, k * .95, k * .62], x, [.6, .46, .06], .1])), await tanam('perdubelukarfeb', 'belukar', [...W(bawah, .5, 1.1, .13, .23), ...W(langkah(22.6, 47, 2.4).map(m => pt(m, 63.4)), .4, .6, .2, .32), ...W(barat, .5, .9, .14, .22)]), await tanam('perdupagarfeb', 'pagartanaman', [...susurPagar([pt(116, 35), pt(116.3, 38), pt(116.3, 72)], { tinggi: .55, tebal: .8, warna: [.2, .3, .14] }), ...langkah(42.4, 68, 3.3).map((m, i) => [...pt(140.7, m), [.6, .7 + .5 * undi(m, 1), 1.2], i, [.2, .31, .13], .05]), ...bulat.slice(1).map(([x, z, h], i) => [x, z, [.8, h, 1.4], i, [.18, .28, .12], .1]), ...susurPagar([pt(123.4, 2.6), pt(123.4, 19)], { tinggi: .4, tebal: .8, warna: [.22, .34, .14] })])];
  o.push(await tanam('semakfeb', 'semakrendah', [...W(semak, 1, 1.6, .26, .42), ...W([...kaki, ...sampingD.map(p => [p[0] + .8, p[1] + .6])], .8, 1.2, .3, .5), ...PULAU.flatMap((p, i) => W([0, 1, 2, 3, 4, 5].map(k => { const a = p.reduce((q, v) => [q[0] + v[0] / p.length, q[1] + v[1] / p.length], [0, 0]); return [a[0] + Math.cos(k * 1.05 + i) * 1.1, a[1] + Math.sin(k * 1.05 + i) * 1.1]; }), .9, 1.3, .5, .7, .1)), ...(hp ? [] : W(langkah(36, 50, 1.8).map(m => pt(87.6 + 2.4 * undi(m, 4), m)), .9, 1.4, .28, .42))]));
  K.benih(lama); return o;
}
