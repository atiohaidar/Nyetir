// Gedung Serba Guna (gedung H) dan halaman parkir di depannya, dicocokkan dengan foto 360 nomor 140 sampai 172 (30 Desember 2026).
// Ukuran muka gedung dihitung dari foto 154 dan 156; yang masih perkiraan: bagian samping dan bagian dalam yang tidak kelihatan.
// Tidak memakai R/rnd bersama, jadi mengubah berkas ini tidak menggeser pohon di tempat lain. Koordinat denah: x utara, z timur, meter.
import { undi } from './fasad.js';
export const TENGAH = 219; // z sumbu pintu masuk
const KREM = '#dcd6c8', KUNING = '#e0a02c', JINGGA = '#e39237', LIS = '#9c3a34', LISMUDA = '#b9544b', GT = '#54392e', GTM = '#6d4136';
// halaman: a = utara (0) ke selatan (1), b = barat (0) ke timur (1), menurut tepi parkirannya
const titik = (a, b) => { const x = -659.6 + a * -73.4, z0 = 195.6 + a * 2.6, z1 = 229.8 + a * 6; return [x + (b * (1 - a) * 1.2), z0 + (z1 - z0) * b]; };

// garis parkir putih: dua garis panjang di tengah menuju pintu masuk, petak pendek di kedua sisinya dan di sepanjang kedua tepi (foto 152 sampai 158)
export function garisParkir(garis) {
  const cat = (p, w = .11) => garis(11, 1, p, w, .016), A = [.05, .985], n = 26, tepi = (b0, d, ya = () => true) => { for (let i = 0; i <= n; i++) { const a = .05 + .92 * i / n, [x, z] = titik(a, b0); if (ya(x)) cat([[x, z], [x, z + d]], .09); } };
  for (const b of [.425, .47]) cat(A.map(a => titik(a, b)));
  for (let i = 1; i < n; i++) { const a = A[0] + (A[1] - A[0]) * i / n, p = titik(a, .425), q = titik(a, .47); cat([p, [p[0], p[1] - 1.9]], .09); cat([q, [q[0], q[1] + 1.9]], .09); }
  tepi(.018, 1.1); tepi(.982, -1.3, x => Math.abs(x + 701.6) > 3); garis(7, 1, [.02, .5, .93].map(a => titik(a, .992)), .3, .02, { sd: 1 });
}

export function gedungH(D, F, K) {
  const hp = K.hp, C = K.C, W = F.cat, u = -.028, cz = TENGAH, n = hp ? 5 : 8;
  const kot = (x0, x1, z0, z1) => D.sudut((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(z1 - z0), u), tengah = (a, b, y) => [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2];

  // ---------- aula: atap pelana besar berlisplang merah dua susun ----------
  const aula = kot(-811, -756.5, cz - 18.6, cz + 18.6), H = 8.6, NAIK = 8.9; D.dinding(aula, 0, H + .3, KREM);
  { const g = D.geser(aula, 1), o = D.geser(aula, .02), P = (p, y) => [p[0], y, p[1]], a = tengah(g[1], g[2], H + NAIK), b = tengah(g[3], g[0], H + NAIK), turun = (q, d) => [q[0], q[1] - d, q[2]]; // atap dan plafonnya sama-sama miring, jadi tidak ada pelat datar di bawah segitiga
    for (const [p, q] of [[1, 0], [2, 3]]) { const r = [P(g[p], H), P(g[q], H), b, a], s = g[p][1] > cz ? 1 : -1; D.bidang('genteng', r, [0, 2, s], C('#7c4638')); D.bidang('tembok', r.map(v => turun(v, .3)), [0, -2, -s], C('#a39d90')); D.balok(P(g[p], H - .15), P(g[q], H - .15), .16, W(LIS), { h: .4 }); }
    D.bidang('tembok', [P(o[3], H + .1), P(o[0], H + .1), turun(b, .3)], [-1, 0, 0], C(KREM));
    for (const [p, q, r] of [[g[1], g[2], a], [g[3], g[0], b]]) for (const e of [p, q]) { D.balok([e[0], H - .3, e[1]], turun(r, .24), .16, W(LIS), { h: .72 }); D.balok([e[0], H + .14, e[1]], turun(r, -.2), .3, W(LISMUDA), { h: .2 }); } }
  { const g = F.sisi(aula)[1], c = g.L / 2, m = .05, L = (e, y) => F.L3(g, c + e, m, y); D.bidang('tembok', [L(-c, H - .4), L(c, H - .4), L(c, H + .46), L(0, H + NAIK - .1), L(-c, H + .46)], g.N, C(KREM)); // satu bidang dari bahu sampai puncak, tanpa sambungan
    for (const s of [-1, 1]) { for (const y of [5, 7.7]) { const e = c + s * 10.2; g(e - .5, e + .5, y - .06, y + 2.16, '#8d8790', { maju: m + .02 }); if (hp) g(e - .42, e + .42, y, y + 2.1, '#5d5861', { maju: m + .04 }); else for (let i = 0; i < 10; i++) g(e - .42, e + .42, y + .02 + i * .21, y + .16 + i * .21, '#57525b', { maju: m + .04, k: .85 + .3 * undi(i, y) }); } if (!hp) { g(c + s * 12.4 - .16, c + s * 12.4 + .16, 6.4, 6.7, '#8a857b', { maju: m + .02 }); g(c + s * 12.6 - .45, c + s * 12.6 + .45, 9.6, 9.75, '#8a857b', { maju: m + .02 }); } }
    const y = 13.2; g(c - 1.05, c + 1.05, y, y + 1.15, '#8f8a86', { maju: m + .02 }); for (let i = 0; i < (hp ? 1 : 5); i++) g(c - .95, c + .95, y + .08 + i * .21, y + (hp ? 1.05 : .2 + i * .21), '#5b5757', { maju: m + .04 }); // kisi angin beratap segitiga di puncak
    D.bidang('tembok', [L(-1.35, y + 1.2), L(1.35, y + 1.2), L(0, y + 1.95)].map((p, i) => [p[0] + g.N[0] * .35, p[1], p[2] + g.N[2] * .35]), g.N, W('#6e2f2a')); for (const s of [-1, 1]) D.bidang('genteng', [F.L3(g, c + s * 1.45, .4, y + 1.18), F.L3(g, c, .4, y + 2), F.L3(g, c, 0, y + 2), F.L3(g, c + s * 1.45, 0, y + 1.18)], [g.N[2] * -s * .5, 1, g.N[0] * s * .5], C(GTM));
    if (!hp) D.tabung(...tengah(D.geser(aula, .9)[1], D.geser(aula, .9)[2], 0).filter((_, i) => i !== 1), .025, H + NAIK, H + NAIK + 1.1, '#77736c', { n: 4 }); }

  // ---------- kedua sayap: dinding putih polos, atap limas genteng tua berlisplang dua susun ----------
  for (const [a, b] of [[193.4, 208.2], [229.8, 244.4]]) { const p = kot(-763, -743, a, b); D.dinding(p, 0, 4.3, KREM); D.limas(p, 4.4, 3.5, GT, { lebih: 1.4, bawah: '#4a2f29' }); D.dinding(D.geser(p, 1.42), 4.12, 4.46, '#4b2c27'); D.dinding(D.geser(p, .7), 3.85, 4.2, '#5d3a32'); D.plat(D.geser(p, .7), 3.86, '#8b857a', { turun: true }); F.sisi(p).forEach((f, i) => { if (i !== 1) F.jajar(f, Math.max(2, Math.round(f.L / 4.4)), 1.9, 1.2, 2.8, { bagi: 3, kusen: '#4d2a26' }); }); }

  // ---------- badan pintu masuk: atap pelana yang ujungnya terpancung genteng ----------
  const M = kot(-756, -741.5, cz - 6.1, cz + 6.1), f = F.sisi(M)[1], c = f.L / 2, y = 6.35, R = 4, e = c + 1.25, t = 3.3, yt = y + R * (1 - t / e), v = (a, d, h) => F.L3(f, c + a, d, h), N = (s, a, b) => [f.N[0] * a + f.N[2] * s, b, f.N[2] * a - f.N[0] * s], G = C(GTM); D.dinding(M, 0, 6.85, KREM);
  for (const s of [-1, 1]) { D.bidang('genteng', [v(s * e, 1.5, y), v(s * t, 1.5, yt), v(0, -2.4, y + R), v(0, -14, y + R), v(s * e, -14, y)], N(s, 0, 1.6), G); D.balok(v(s * e, 1.5, y - .22), v(s * t, 1.5, yt - .22), .16, W(LIS), { h: .5 }); D.balok(v(s * e, 1.56, y + .08), v(s * t, 1.56, yt + .08), .24, W(LISMUDA), { h: .16 }); D.balok(v(s * e, 1.5, y - .14), v(s * e, -14, y - .14), .16, W(LIS), { h: .36 }); D.bidang('tembok', [v(s * e, 1.5, y - .42), v(s * t, 1.5, yt - .42), v(s * t, 0, yt - .1), v(s * c, 0, 6.7), v(s * e, 0, y - .1)], N(-s, 0, -1.6), C('#b9b3a5')); }
  D.bidang('genteng', [v(-t, 1.5, yt), v(t, 1.5, yt), v(0, -2.4, y + R)], N(0, 1, 1.4), G); D.balok(v(-t, 1.5, yt - .22), v(t, 1.5, yt - .22), .16, W(LIS), { h: .5 }); D.balok(v(-t, 1.56, yt + .08), v(t, 1.56, yt + .08), .24, W(LISMUDA), { h: .16 }); D.bidang('tembok', [v(-t, 1.5, yt - .42), v(t, 1.5, yt - .42), v(t, 0, yt - .1), v(-t, 0, yt - .1)], N(0, 0, -1), C('#b9b3a5')); D.bidang('tembok', [v(-c, 0, 6.85), v(c, 0, 6.85), v(t, 0, yt - .1), v(-t, 0, yt - .1)], f.N, C(KREM));
  // jendela kaca putih berkisi hitam, diapit bidang jingga, dan lis jingga krem di bawah tulisan
  for (const s of [-1, 1]) f.kotak(c + s * 2.25 - .52, c + s * 2.25 + .52, 3.35, 6.3, .16, W(JINGGA)); f.kotak(c - 3.15, c + 3.15, 6.3, 6.56, .62, W(JINGGA)); f.kotak(c - 3.3, c + 3.3, 6.56, 6.84, .74, W('#e6cfa4'));
  F.jendela(f, c - 1.7, c + 1.7, 3.75, 6.22, { bagi: 5, baris: [1, 1, 1, 1], kusen: '#24282a', sela: .09, lebar: .08, kaca: '#b9c9ce', kain: '#d3dadb', tirai: .55, maju: .05 });
  F.tulis(f, c - 2.1, c + 2.9, 6.86, 7.58, { teks: ['Telkom University'], warna: '#a9adae', tebal: 800 }, { maju: .7, titik: 130 }); if (!hp) { f(c - 2.75, c - 2.2, 6.92, 7.4, '#a9adae', { maju: .7 }); f(c - 2.62, c - 2.33, 7.06, 7.4, '#dcd6c8', { maju: .71 }); }
  // huruf H merah berkait
  { const a = c + 4.35, b = 4.95, W0 = W('#a23a31'), k = (p, q, r, s) => f.kotak(a + p, a + q, b + r, b + s, .1, W0); for (const s of [-1, 1]) { k(s * .3 - .11, s * .3 + .11, 0, 1.12); for (const h of [0, .98]) k(s * .3 - .23, s * .3 + .23, h, h + .14); } k(-.2, .2, .48, .64); }
  // lubang pintu gelap yang menjorok, pintu kacanya di dalam, dan bangku putih di depannya
  f(c - 1.95, c + 1.95, .12, 3.02, '#141413', { maju: .05 }); if (!hp) { for (const e of [-.9, 0, .9]) f(c + e - .04, c + e + .04, .14, 2.62, '#2c2925', { maju: .07 }); f(c - 1.95, c + 1.95, 2.62, 2.72, '#4c4841', { maju: .08 }); } f.kotak(c - 1.35, c + 1.35, .1, .5, 1.5, '#d5d0c4', { mulai: 1.05 });

  // ---------- teras masuk: empat tiang pipih kuning di tiap sisi, pelat tipis berusuk di atasnya, jalan beton, bak tanaman bertepi putih ----------
  f.kotak(c - 3.7, c + 3.7, -.1, .14, 7.7, '#8f8b82'); for (const s of [-1, 1]) { for (const d of [1.5, 3.5, 5.5, 7.5]) { const [x, z] = f.titik(c + s * 3.35, d); D.kotak(x, z, .3, .36, 0, 3.02, u, W(KUNING), { atap: false }); } f.kotak(c + s * 3.35 - .13, c + s * 3.35 + .13, 3.02, 3.2, 7.95, W('#c9a045')); f.kotak(c + s * 4.05 - .09, c + s * 4.05 + .09, 0, .42, 6.2, '#dedad0'); }
  { const a = 4.3, k = hp ? 5 : 11; f.kotak(c - a, c + a, 3.32, 3.42, 8.2, '#a59d8c'); D.bidang('tembok', [v(-a, .02, 3.31), v(a, .02, 3.31), v(a, 8.2, 3.31), v(-a, 8.2, 3.31)], [0, -1, 0], C('#c9c3b4')); for (let i = 0; i < k; i++) { const d = .35 + 7.6 * i / (k - 1); f.kotak(c - a - .25, c + a + .25, 3.2, 3.32, .09, '#d3cbb9', { mulai: d }); } f.kotak(c - a - .1, c + a + .1, 3.18, 3.46, .12, '#cdc4b0', { mulai: 8.12 }); }
  // lentera batu di kaki tiang depan, tong hijau, kerucut di mulut jalan masuk, dan dua tiang putih di tepi halaman
  for (const s of [-1, 1]) { const [x, z] = f.titik(c + s * 4.3, 6.8); D.kotak(x, z, .34, .34, 0, .7, u, '#4d5250'); D.kotak(x, z, .5, .5, .7, .78, u, '#5d625f'); D.kotak(x, z, .28, .28, .78, 1.04, u, '#c9c5b4', { atap: false }); D.kotak(x, z, .56, .56, 1.04, 1.14, u, '#454a48'); }
  F.tong(...f.titik(c - 2.7, 5.4), '#2f5b45'); for (const s of [-1.5, .7]) F.kerucut(...f.titik(c + s, 8.9)); for (const z of [228.2, 232.4]) { D.tabung(-732.6, z, .055, 0, 2.25, '#e3e3de', { n, tutup: false }); if (!hp) D.tabung(-732.6, z, .075, .5, .56, '#c4c5c0', { n: 6 }); }
}

// tanaman khas di depan gedung H dan gedung D, dan barisan peneduh rapat di sisi barat halaman
export const LARANG = [[[-744, 189], [-733, 189], [-733, 249], [-744, 249]], [[-723.5, 229], [-674, 227], [-674, 240.5], [-723.5, 243.5]]];
export const JALANMASUK = [[-742, 215.4], [-732, 215.4], [-732, 222.6], [-742, 222.6]]; // tidak ditumbuhi semak
export function tanaman() {
  const u = (i, k, a, b) => a + (b - a) * undi(i, k), hijau = (i, a, b) => { const k = u(i, 9, a, b); return [k * u(i, 8, .86, 1.04), k, k * u(i, 7, .76, .92)]; }, L = [], isi = [];
  for (let i = 0; i < 14; i++) { L.push([-661.5 - i * 5.25 + u(i, 1, -.7, .7), 193.7 + i * .17 + u(i, 2, -.3, .3), [u(i, 3, 1.05, 1.25), u(i, 4, .86, 1.12), u(i, 5, 1.05, 1.25)], u(i, 6, 0, 6.28), hijau(i, .13, .2), 0]); isi.push([-664 - i * 5.25 + u(i, 11, -.8, .8), 193.4 + i * .17, u(i, 12, .85, 1.2), u(i, 13, 0, 6.28), hijau(i + 40, .12, .19), 0]); }
  const palem = [[-739.2, 229.8, .85], [-738.8, 208.6, 1.1], [-691, 235.4, 1], [-714.6, 237, 1.1]].map(([x, z, s], i) => [x, z, s, u(i, 21, 0, 6.28), [.26, .33, .19], 0]);
  // palem berumpun setinggi 5 sampai 6 m dan semak bulat gelap di kebun depan gedung D
  const rumpun = [[-682.4, 235.6], [-687.8, 236.6], [-711.4, 237.6], [-719, 237.8]].flatMap(([x, z], i) => [0, 1, 2].map(k => { const a = k * 2.1 + i, s = u(i, 41 + k, .4, .54); return [x + Math.cos(a) * .7, z + Math.sin(a) * .7, [s * 1.15, s, s * 1.15], u(i, 44 + k, 0, 6.28), [.42, .5, .34], 0]; }));
  for (const [i, [x, z, s]] of [[-679.4, 235, .62], [-685, 234.8, .5], [-693.6, 236.6, .66], [-707.6, 236, .72], [-715.4, 236, .5]].entries()) isi.push([x, z, [s * 1.25, s, s * 1.25], u(i, 47, 0, 6.28), hijau(i + 60, .24, .34), 0]);
  // semak rendah: bak di kiri kanan jalan masuk, sepanjang belakang lorong, dan kebun depan gedung D
  const semak = []; for (let i = 0; i < 16; i++) for (const [z, s] of [[224.4 + i * 1.5, 1], [213.6 - i * 1.5, 2]]) semak.push([-738.3 + u(i, 31 + s, -.7, .7), z, [1.25, u(i, 32 + s, 1.1, 2.1), 1.25]]); for (let i = 0; i < 13; i++) semak.push([-677 - i * 3.5, 234.2 + i * .3 + u(i, 33, -1, 1.6), u(i, 34, .9, 1.5)]); for (const z of [214.2, 223.8]) for (const x of [-736.4, -738, -739.8]) semak.push([x, z, .8]);
  return { rumpun, peneduh: L, belukar: isi, palem, semak: semak.filter(([x, z]) => Math.abs(x + 701.6) > 3.2 || z > 240).map(([x, z, s], i) => [x, z, s, u(i, 35, 0, 6.28), hijau(i + 90, .3, .5), 0]), kuning: [[-668.6, 236.4, 1.62], [-728.8, 239.8, 1.7]] };
}

// ---------- sisi selatan gedung H: Student Affairs, dua sayap mengapit bagian tengah yang menjorok ke dalam, balkon dan tangga baja merah (foto 72 sampai 82) ----------
const DEPAN = -826, POT = [[-832.6, 229.4], [-831.4, 233.6], [-834.8, 236.4], [-830.6, 239], [-833.6, 207.4], [-830.8, 212.2], [-835.6, 213.6]], TAMAN = [[-836.2, 222], [-832.2, 222], [-832.2, 232.4], [-836.2, 232.4]];
export const HALAMAN = [[-839.2, 201.6], [-826, 201.6], [-826, 242], [-839.2, 242]];
export const tanahBelakang = datar => { datar(7, 3, [[-838.4, 202.6], [-825.6, 202.6], [-825.6, 241.4], [-838.4, 241.4]], .03, { e: () => [3, 3], sd: 1 }); datar(4, 2, TAMAN, .045, { sd: 9 }); };
export function belakangH(D, F, K) {
  const hp = K.hp, W = F.cat, cr = '#e0dbcf', MR = W('#a52a24'), LS = W('#521d19'), GTB = '#9a5a3f', z0 = 202.4, z1 = 239.8, a = 215.7, b = 226.5, dalam = DEPAN + 2.6, H = 7.7;
  const p = [[DEPAN, z0], [DEPAN, a], [dalam, a], [dalam, b], [DEPAN, b], [DEPAN, z1], [-808, z1], [-808, z0]], kaki = [[DEPAN, z0], [DEPAN, z1], [-808, z1], [-808, z0]]; D.dinding(p, 0, H, cr);
  D.limas(kaki, H + .1, 3.1, '#6f4838', { lebih: 1.5, bawah: '#4a2622' }); D.dinding(D.geser(kaki, 1.52), H - .22, H + .16, LS); D.kotak(DEPAN - .8, z0 - 1.7, .5, .5, -.1, 0, 0, cr);
  const barat = F.depan([DEPAN, z0], [DEPAN, a]), tengah = F.depan([dalam, a], [dalam, b]), timur = F.depan([DEPAN, b], [DEPAN, z1]), utara = F.depan([-808, z1], [-808, z0]), sisiB = F.depan([-808, z0], [DEPAN, z0]), sisiT = F.depan([DEPAN, z1], [-808, z1]);
  const tritis = (f, u0, u1) => F.tritis(f, u0, u1, 3.72, { dalam: 1.35, naik: .78, warna: GTB, lis: W('#7d2520'), tinggi: .24 }), pilar = (f, U, v1 = H - .3) => F.kolom(f, U, 0, v1, { lebar: .46, tonjol: .24, warna: MR }), celah = (f, u, w = 1.3) => F.jendela(f, u - w / 2, u + w / 2, 2.72, 3.12, { bagi: 2, tirai: 0 });
  for (const f of [barat, timur]) tritis(f, f === barat ? -1.3 : 0, f === barat ? f.L : f.L + 1.3); for (const f of [sisiB, sisiT]) { tritis(f, 0, f.L); pilar(f, F.petak(.3, f.L - .3, 3)); for (let k = 0; k < 3; k++) { const w = f.L / 3; F.jendela(f, (k + .25) * w, (k + .75) * w, 5, 6.5, { bagi: 4, tirai: .2 }); celah(f, (k + .5) * w, 2); } }
  F.jajar(utara, 6, 2.4, 5, 6.5, { bagi: 3 }); D.plat([[DEPAN - 1.9, z0 - .4], [dalam, z0 - .4], [dalam, z1 + .4], [DEPAN - 1.9, z1 + .4]], .15, '#aaa59b'); D.dinding([[DEPAN - 1.9, z0 - .4], [DEPAN - 1.9, z1 + .4], [dalam, z1 + .4], [dalam, z0 - .4]], 0, .15, '#5a5c5c'); // teras rendah bertepi gelap
  // sayap barat: jendela kembar dibelah pilar merah, pintu gelap, celah jendela
  pilar(barat, [.3, 6.9, barat.L - .3]); F.jendela(barat, 4.2, 6.5, 4.95, 6.6, { bagi: 2, baris: [3, 1] }); F.jendela(barat, 7.3, 9.6, 4.95, 6.6, { bagi: 2, baris: [3, 1] }); F.ac(barat, 3.1, 5.4); barat(3.2, 4.5, .15, 2.75, '#1c1e1f', { maju: .05 }); for (const u of [1.7, 5.7, 9.2, 11.2]) celah(barat, u);
  // sayap timur: jendela besar, huruf H, pintu kaca dibelah pilar, bangku kayu, tanjakan hijau berpegangan hitam
  pilar(timur, [.3, timur.L - .3]); F.jendela(timur, 4.6, 8.4, 4.95, 6.6, { bagi: 6, baris: [3, 1] }); F.ac(timur, 3.8, 5.3); { const c = 10.6, v = 5.2, k = (q, r, s, t) => timur.kotak(c + q, c + r, v + s, v + t, .09, W('#a23a31')); for (const s of [-1, 1]) { k(s * .3 - .11, s * .3 + .11, 0, 1.15); for (const h of [0, 1.01]) k(s * .3 - .23, s * .3 + .23, h, h + .14); } k(-.2, .2, .5, .66); }
  for (const u of [1.6, 3.4]) celah(timur, u, 1.5); timur(4.7, 8.5, .15, 3.1, '#3c4242', { maju: .04 }); F.jendela(timur, 4.8, 8.4, .2, 3.05, { bagi: 4, baris: [3, 1], kusen: '#2a2d2e', kaca: '#4a5554', tirai: .1, maju: .05 }); pilar(timur, [6.7], 3.5); timur.kotak(1.1, 3.4, .5, .62, .5, '#8a5a38', { mulai: .3 }); for (const u of [1.3, 3.2]) timur.kotak(u - .06, u + .06, .15, .5, .4, '#6d4429', { mulai: .3 });
  { const P = (u, d, y) => F.L3(timur, u, d, y); D.bidang('tembok', [P(8.7, 1.9, .16), P(10.7, 1.9, .16), P(10.7, 4, .04), P(8.7, 4, .04)], [0, 1, 0], W('#2f7f5c')); for (const u of [8.7, 10.7]) { D.balok(P(u, 1.9, 1), P(u, 3.9, .85), .06, '#26282a'); for (let i = 0; i < (hp ? 2 : 6); i++) { const d = 1.95 + i * (hp ? 1.9 : .38); D.balok(P(u, d, .05), P(u, d, 1), .04, '#26282a'); } } }
  // bagian tengah: kaca di bawah, jendela dan pintu di atas, balkon berpegangan merah di mulutnya
  { const L = tengah.L, dep = DEPAN - .5, o = F.depan([dep, a], [dep, b]); F.jendela(tengah, .7, 4.3, .2, 2.9, { bagi: 4, baris: [3, 1], kusen: '#b9bdbb', kaca: '#5f6f6c', tirai: 0 }); F.jendela(tengah, 5, L - .6, .2, 2.9, { bagi: 5, baris: [1.2, 1, 1], kusen: '#a9adab', kaca: '#3c4745', tirai: 0 }); pilar(tengah, [.3, 4.65, L - .3]); tengah(.7, 1.8, 4.2, 6.6, '#2a2522', { maju: .05 }); F.jendela(tengah, 2.4, 5.4, 5, 6.6, { bagi: 3, baris: [3, 1] }); F.jendela(tengah, 6, 9.8, 5, 6.6, { bagi: 4, baris: [3, 1] });
    D.plat([[dep, a], [dalam, a], [dalam, b], [dep, b]], 4.12, '#8a857b'); D.plat([[dep, a], [dalam, a], [dalam, b], [dep, b]], 3.86, '#2b2321', { turun: true }); o(0, L, 3.8, 4.14, MR); for (const y of [4.5, 4.85, 5.2]) D.balok(F.L3(o, 0, 0, y), F.L3(o, L - (y > 5 ? 0 : 1.6), 0, y), .06, MR); for (let i = 0; i <= 5; i++) D.balok(F.L3(o, (L - 1.6) * i / 5, 0, 4.1), F.L3(o, (L - 1.6) * i / 5, 0, 5.22), .06, MR); for (const u of [.12, L - .12]) D.balok(F.L3(o, u, 0, .1), F.L3(o, u, 0, 3.85), .12, '#2a2422');
    F.tangga(o, L - .6, 4.1, L + 3.4, 1.9, { d: .7, warna: MR }); F.tangga(o, L + 3.9, 1.9, L + 7, .1, { d: 1.9, warna: MR }); D.plat([[dep - 2.6, b + 3.2], [dep - .1, b + 3.2], [dep - .1, b + 4.1], [dep - 2.6, b + 4.1]], 1.92, MR); F.tangga(o, 3.2, 4.1, 8.6, 7.9, { d: -.8, lebar: .9, warna: MR }); }
  // pot pohon melingkar dari batu, payung dan kursi putih, tiang putih, dan tulisan STUDENT AFFAIRS di taman kecil
  for (const [x, z] of POT) { D.tabung(x, z, 1, 0, .27, '#7d7668', { n: hp ? 7 : 14 }); D.tabung(x, z, .78, .27, .29, '#4a4034', { n: hp ? 6 : 12 }); } for (const [x, z, w] of [[-830.2, 204.9, '#6f6d70'], [-829.9, 209, '#6a6a70']]) F.payung(x, z, { warna: w }); for (const [x, z] of [[-836.6, 221.4], [-836.7, 214.8], [-836.6, 233.4]]) D.tabung(x, z, .05, 0, 3.4, '#dedfdb', { n: hp ? 4 : 6 });
  { const g = F.depan([-835.2, 222.5], [-835.2, 231.5]); D.kotak(-835, 227, .1, 9, 0, .3, 0, '#5f6361'); F.tulis(g, 0, 4.6, .3, 1.35, { teks: ['STUDENT'], warna: '#eceae4', tebal: 900 }, { titik: 100 }); F.tulis(g, 4.7, 9, .3, 1.35, { teks: ['AFFAIRS'], warna: '#c9321f', tebal: 900 }, { titik: 100 }); }
}
export function tanamanBelakang() {
  const u = (i, k, a, b) => a + (b - a) * undi(i, k), hijau = (i, a, b) => { const k = u(i, 9, a, b); return [k * u(i, 8, .86, 1.04), k, k * u(i, 7, .76, .92)]; };
  return { peneduh: POT.map(([x, z], i) => [x, z, [u(i, 51, .72, .86), u(i, 52, .84, 1), u(i, 53, .72, .86)], u(i, 54, 0, 6.28), hijau(i + 50, .19, .27), 0]), semak: Array.from({ length: 14 }, (_, i) => [-834.4 + (i % 2) * 1.2, 222.8 + i * .68, i % 2 ? 1.1 : .75, u(i, 55, 0, 6.28), hijau(i + 70, .4, .6), 0]) };
}
