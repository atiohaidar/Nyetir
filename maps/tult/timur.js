// Sisi timur TULT dan parkiran motor, dicocokkan dengan rekaman drone (Juli sampai November 2026) dan foto satelit:
// tiga gedung di timur laut, saung di kebun, bangunan putih kecil di gerbang, pos kedua, dan motor yang parkir.
// Koordinat denah: x utara, z timur, meter.
import { motorParkir, deretMotor } from './motor.js'; import { fasad, undi } from './fasad.js';
const PUTIH = '#e3e4e3', KACA = '#23292d';

// gedung putih empat lantai (selesai dibangun), rumah beratap pelana, dan kos beratap limas
const G1 = [[72.8, -2.6], [68.7, -20.2], [79.3, -22.8], [83.6, -5.9]], G2 = [[84.6, -5.7], [81, -21.4], [89.6, -23.4], [93, -8]], G3 = [[93.6, -8.7], [90.2, -24.3], [103.2, -27.4], [106.2, -12.3]];

// pos jaga berkaki hitam (foto 374-377): panel merah di bawah, jendela keliling berbingkai krem, atap limas seng
export function posKaki(D, F, K, x, z, r, { s = 3, kaki = .75, panel = '#a93028', kusen = '#ddd3b8', atap = '#a3a5a3' } = {}) {
  const p = D.sudut(x, z, s, s, r), y1 = kaki + .95, y2 = kaki + 2.15; for (const q of D.geser(p, -.12)) D.balok([q[0], -.1, q[1]], [q[0], kaki, q[1]], .14, '#2a2826'); D.dinding(p, kaki, y1, F.cat(panel)); D.plat(p, kaki, '#3a3532', { turun: true }); D.dinding(p, y1, y2, kusen);
  F.sisi(p).forEach((f, i) => { f.kotak(0, f.L, y1 - .05, y1 + .05, .07, kusen); F.jendela(f, .16, f.L - .16, y1 + .14, y2 - .14, { bagi: 3, kusen: '#3a3330', lebar: .03, sela: .14, tirai: 0 }); if (!K.hp) for (const k of [1, 2]) f(f.L * k / 3 - .06, f.L * k / 3 + .06, y1 + .1, y2 - .1, kusen, { maju: .06 }); if (i === 1) { f(f.L - 1.05, f.L - .2, kaki + .05, y2 - .1, '#6d3a30', { maju: .07 }); for (let k = 0; k < 3 && kaki > .5; k++) f.kotak(f.L - 1.1, f.L - .15, 0, kaki * (3 - k) / 4, .28 * (k + 1), '#8d8a83'); } });
  D.limas(p, y2, .85, atap, { b: 'seng', lebih: .6, bawah: '#4a423c' });
}
// satu rumah di balik tembok jalan: muka jalannya dari A ke B (z naik), badannya sedalam d ke utara. isi(f) menghias muka itu
export function rumahTepi(D, F, K, A, B, { d = 8, h = 3, warna = '#b3a893', b = 'tembok', atap = '#7d7a74', limas = 0, pelana = null, mundur = 0, isi } = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [(B[1] - A[1]) / L, -(B[0] - A[0]) / L], g = .28 + mundur, p = [[A[0] + n[0] * g, A[1] + n[1] * g], [B[0] + n[0] * g, B[1] + n[1] * g], [B[0] + n[0] * (d + g), B[1] + n[1] * (d + g)], [A[0] + n[0] * (d + g), A[1] + n[1] * (d + g)]];
  D.dinding(p, 0, h, warna, { b }); if (limas) D.limas(p, h, limas, atap, { lebih: .3, pelana: pelana !== null, sejajar: pelana ?? undefined, ujung: warna }); else D.plat(p, h, atap); const f = F.sisi(p)[0]; isi?.(f); return { p, f };
}

export async function bangun({ T, K, lantai, tanam, hp, jeda }) {
  const G = await lantai(tanahTimur); await jeda(); G.add(...(await bangunanTimur(K)).children); await jeda(); G.add(...(await tepiParkiran(T, K)).children); await jeda(); G.add(motorParkir(K, T, await letakMotor(K))); G.add(await rambatan(K, tanam)); return G;
}

async function bangunanTimur(K) {
  const D = K.daerah('timur'), { R } = K;
  await K.jeda(); { // gedung putih: muka selatan berjendela tegak dan celah mendatar, lantai dasar sebagian terbuka
    const H = 14.2, tl = 3.45; D.dinding(G1, 0, H, [PUTIH, '#8b8e92', PUTIH, PUTIH]); D.bibir(G1, H - .7, H, .25, PUTIH); D.plat(G1, H - .55, '#3b3a3b');
    const s = D.mukaKe(G1, 0), k = s.L; for (let i = 0; i < 4; i++) { const y = i * tl + (i ? .15 : 0), h = i ? 2.75 : 2.6, tegak = u => s(u - .62, u + .62, y, y + h, '#1f2326', { b: 'kaca' }), celah = (a, b) => s(a, b, y + 1.45, y + 1.95, '#1f2326', { b: 'kaca' });
      // dihitung dari ujung timur (u = 0) ke barat
      if (i) { for (const u of [.055, .40, .60, .93]) tegak(k * (1 - [.93, .60, .40, .055][[.055, .40, .60, .93].indexOf(u)])); celah(k * .10, k * .19); celah(k * .21, k * .32); celah(k * .66, k * .76); celah(k * .78, k * .88); } else { s(k * .07, k * .36, 0, 2.9, '#2b2a29', { b: 'hias' }); s.kotak(k * .19, k * .215, 0, 2.9, .06, PUTIH); tegak(k * .43); tegak(k * .60); tegak(k * .93); celah(k * .68, k * .84); } }
    for (const y of [tl, tl * 2, tl * 3]) for (let i = 0; i < 4; i++) { const f = D.mukaKe(G1, i); f(0, f.L, y - .02, y + .03, '#a9aaa9'); }
    const t = D.mukaKe(G1, 3); for (let i = 1; i < 4; i++) { const y = i * tl + .15; t(t.L - 2.4, t.L - .8, y, y + 2.75, KACA, { b: 'kaca' }); t(t.L * .42, t.L * .42 + .3, y + .4, y + 2.2, KACA, { b: 'kaca' }); t(.5, 1.7, y, y + 2.75, KACA, { b: 'kaca' }); } t(.8, 3.4, 0, 2.7, '#2b2a29');
    const u = D.mukaKe(G1, 2); for (let i = 1; i < 4; i++) D.deret(u, 5, 1.1, i * tl + .3, 2.4, { kusen: null });
    D.kotak(77.2, -12.4, 4.4, 4, H - .6, H + 2.5, .24, PUTIH); D.tabung(74.6, -8.4, .55, H - .5, H + 1, '#2c4f86'); }
  await K.jeda(); { // rumah pelana tiga lantai di atas parkir: muka timur berornamen kelabu
    const y0 = 2.8, H = 10.4; D.dinding(G2, y0, H, '#dcdddb'); D.plat(G2, y0, '#7c7a76', { turun: true }); D.limas(G2, H, 2.6, '#4b403c', { pelana: true, ujung: '#dcdddb', lebih: .35, sejajar: 0 });
    const g = D.geser(G2, -.5); for (const p of [...g, [(g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2], [(g[2][0] + g[3][0]) / 2, (g[2][1] + g[3][1]) / 2]]) D.kotak(...p, .4, .4, -.3, y0, .24, '#c9cac8', { atap: false }); D.dinding(D.geser(G2, -1.2), 0, y0, '#8d8a85', { lewat: [3] });
    const f = D.mukaKe(G2, 3), k = f.L; f(k * .30, k * .70, y0 + .4, H - .1, '#5f5b58'); for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) f(k * .30 + (i + .5 + (j % 2 ? .12 : -.12)) * k * .1 - .22, k * .30 + (i + .5 + (j % 2 ? .12 : -.12)) * k * .1 + .22, y0 + .7 + j * .78, y0 + 1.15 + j * .78, '#a7a29c', { maju: .05 });
    for (let i = 0; i < 2; i++) for (const u of [.14, .86]) { f(k * u - .55, k * u + .55, y0 + .9 + i * 3.5, y0 + 3 + i * 3.5, KACA, { b: 'kaca' }); f.kotak(k * u - .7, k * u + .7, y0 + .75 + i * 3.5, y0 + .85 + i * 3.5, .5, '#cfd0ce'); }
    for (const i of [0, 2]) { const s = D.mukaKe(G2, i); for (let j = 0; j < 2; j++) D.deret(s, 4, 1.1, y0 + 1 + j * 3.5, 1.5, { kaca: KACA }); } D.deret(D.mukaKe(G2, 1), 3, 1.2, y0 + 1, 1.5, { kaca: KACA }); }
  await K.jeda(); { // kos: panel cokelat bermotif di muka timur, kisi abu di utara, atap limas di balik tembok
    const H = 11.2; D.dinding(G3, 0, H + .9, '#d6d7d5'); D.dinding(D.geser(G3, -.3), H - 1.2, H + .9, '#c4c5c3', { dalam: true }); D.plat(D.geser(G3, -.3), H - 1.2, '#8c8a86'); D.limas(D.geser(G3, -1.6), H - .6, 3.2, '#463c39', { lebih: .3 });
    const f = D.mukaKe(G3, 3), k = f.L; f.kotak(k * .22, k * .97, 2.9, H - .4, .35, '#5d4a42'); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const u = k * .22 + (i + .5) * k * .75 / 9, v = 3.3 + j * .84, d = .16 + .10 * ((i + j) % 3); f(u - d, u + d, v, v + .42, '#8a7468', { maju: .40 }); } f(k * .3, k * .9, 0, 2.7, '#33302e');
    const u = D.mukaKe(G3, 2); for (let j = 0; j < 8; j++) u.kotak(.6, u.L - .6, 2.2 + j * 1.12, 2.85 + j * 1.12, .16, j % 2 ? '#aeb4b8' : '#c3c8cb'); for (const i of [0, 1]) { const s = D.mukaKe(G3, i); for (let j = 0; j < 3; j++) D.deret(s, 5, 1.1, 1.2 + j * 3.4, 1.5, { kaca: KACA }); } }
  await K.jeda(); { // saung lapuk di kebun: tiang beton, atap pelana papan
    const p = D.sudut(51.4, 13.7, 13.6, 5.6, -.06); for (let i = 0; i <= 4; i++) for (const e of [-1, 1]) { const q = [51.4 + (-6.4 + i * 3.2), 13.7 + e * 2.5 + (6.4 - i * 3.2) * .06]; D.kotak(...q, .24, .24, -.3, 2.6, 0, '#8f897e', { atap: false }); } D.limas(p, 2.5, 2.9, '#8d7f74', { b: 'seng', pelana: true, ujung: '#5e554c', lebih: .6 }); D.kotak(47.6, 13.9, 4.6, 4.4, -.3, 2.4, -.06, '#77706a', { atap: false }); }
  // lampu sorot kecil dan kerucut jalan di parkiran motor
  await K.jeda(); D.tabung(-14.2, 47.2, .05, -.2, 4.6, '#3a3c3e', { n: 6 }); D.kotak(-14.2, 47.2, .9, .3, 4.5, 4.8, 0, '#26282a', { bawah: true });
  await K.jeda(); for (let i = 0; i < 7; i++) D.tabung(-17 + i * 1.7, 48 + (i % 2) * .5, .17, 0, .62, '#c8431f', { n: 6, r1: .03 });
  return D.jadi();
}

// tepi parkiran motor dan rumah di balik tembok panel, dicocokkan dengan foto 371-378
async function tepiParkiran(T, K) {
  const D = K.daerah('tepiparkiran'), F = fasad(T, D, K);
  // bangunan krem panjang di gerbang: lisplang merah pudar, jendela kecil tinggi, dak gelap; emper seng karat di ujung timurnya, kanopi putih dan tandon biru di utara
  await K.jeda(); { const p = [[-12.4, 32], [-12.4, 40], [-36.6, 40.8], [-36.6, 33.4]]; D.gedung(p, 0, 4.2, '#d8d0b6', { atap: '#5a5652' }); D.bibir(D.geser(p, .25), 3.95, 4.55, .3, '#b0645a'); F.sisi(p).forEach(f => { f(0, f.L, 0, .5, '#a79f8a'); if (f.L > 12) { for (let i = 0; i < 6; i++) { const u = f.L * (i + .5) / 6; if (i % 3 === 1) F.pintu(f, u, { lebar: 1.1, tinggi: 2.2, bingkai: '#6d4a38', kaca: '#6b4434' }); else F.jendela(f, u - .75, u + .75, 1.9, 2.8, { bagi: 3, kusen: '#7d5a48' }); } } else F.jendela(f, f.L / 2 - .7, f.L / 2 + .7, 1.8, 2.8, { bagi: 2, kusen: '#7d5a48' }); });
    D.bidang('seng', [[-36.4, 3.3, 40.9], [-19, 3.3, 40.3], [-19, 2.6, 43], [-31, 2.6, 43.6]], [0, 1, .2], K.C('#8a5a42')); for (const x of [-30.4, -25, -19.4]) D.balok([x, 0, 42.9], [x, 2.65, 42.9], .1, '#6d5a4c'); D.kotak(-10.9, 36, 2.6, 5, 2.7, 2.8, 0, '#dfe0da', { bawah: true }); for (const z of [33.8, 38.2]) D.balok([-9.8, 0, z], [-9.8, 2.7, z], .08, '#cfd0ca'); D.tabung(-14.6, 34.4, .6, 4.2, 5.6, '#2f62a3', { n: 12 }); }
  // pos merah, pagar pipa jingga, pembatas air, dan kerucut
  await K.jeda(); posKaki(D, F, K, -4.6, 80.1, .17); const J = { h: 1, warna: F.JG, jarak: 2.6, baris: 2, t: .08 };
  F.pagarpipa([[4.4, 49.6], [2.9, 57], [1, 69.6], [-.1, 75.4]], J); F.pagarpipa([[-3.4, 84.2], [-6.4, 100]], J); F.pagarpipa([[-6.4, 100], [-15, 100.6], [-30, 101]], J);
  for (const [x, z, r] of [[-9.6, 80.4, .1], [-11.2, 80.6, 0], [-13, 80.9, .1], [-14.4, 84.6, -.1], [-9, 86.4, 1.3], [-20, 90, .4]]) { D.kotak(x, z, 1.25, .42, -.1, .5, r, F.JG); D.kotak(x, z, 1.1, .26, .5, .86, r, F.JG); } for (const [x, z] of [[.4, 66], [-1.6, 77.4], [-10.6, 94], [-7.6, 91]]) F.kerucut(x, z);
  { const a = [-8, 101.6], b = [-7.6, 103.2]; for (const q of [a, b]) D.balok([q[0], 0, q[1]], [q[0], 3.4, q[1]], .1, '#dfe0dc'); const f = F.depan(b, a); F.papan(f, 0, f.L, 2.6, 3.2, { teks: ['BANDUNG', 'TECHNO PARK'], latar: '#3c6b46', warna: '#eef0e8' }, { tebal: .06, mulai: 0 }); }
  // rumah di balik tembok: garis temboknya sama dengan buildings.js
  const G = [[12.9, 50.4], [12.55, 58], [12.5, 61.1], [11.28, 65.9], [8.92, 74.2], [6.11, 86.3], [3.4, 102.4]], W = z => { let i = 1; while (i < G.length - 1 && G[i][1] < z) i++; const [a, b] = [G[i - 1], G[i]], t = (z - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t + .1, z]; }, R = (a, b, o) => rumahTepi(D, F, K, W(a), W(b), o), lapuk = (f, n, v0, v1, w, s = 0) => { for (let i = 0; i < n; i++) { const u = undi(i, s, 1) * (f.L - 1.6), v = v0 + undi(i, s, 2) * (v1 - v0 - .6); f(u, u + .6 + 1.2 * undi(i, s, 3), v, v + .3 + .8 * undi(i, s, 4), w[i % w.length], { maju: .02 }); } };
  // tembok bata ringan yang belum jadi, besinya mencuat
  await K.jeda(); R(50.6, 57.4, { d: .25, h: 3, warna: '#b3aca0', atap: '#a39c90', isi: f => { if (!K.hp) for (let y = .4; y < 3; y += .42) f(0, f.L, y, y + .03, '#8d877c'); for (let i = 0; i < 4; i++) { const u = .3 + i * f.L / 4; for (const e of [0, .14]) D.balok(F.L3(f, u + e, -.1, 2.9), F.L3(f, u + e + .04, -.1, 3.7), .025, '#6d4a3a'); } } });
  // rumah bata dua lantai: ujungnya bata ringan, terpal biru, papan dan seng tua, lubang jendela
  await K.jeda(); R(58, 64.6, { d: 7, h: 6.6, warna: '#a8a39a', atap: '#6d6862', isi: f => { f(0, f.L, 0, 2.9, '#84594a', { b: F.BATA }); if (!K.hp) for (let y = 3.2; y < 6.5; y += .42) f(0, f.L, y, y + .025, '#87827a'); f(.2, 1.7, 5.7, 6.6, '#3f7fb5'); } });
  await K.jeda(); R(64.6, 75, { d: 7, h: 5.7, warna: '#845645', b: F.BATA, atap: '#5a534d', limas: 1, isi: f => { f(0, f.L * .62, 3, 5.6, '#5f4c40'); lapuk(f, 9, 3, 5.4, ['#7a6656', '#8b8377', '#4b3d35', '#9a9186'], 1); f(f.L * .1, f.L * .22, 3.7, 4.8, '#1d1b1a', { maju: .04 }); f(f.L * .34, f.L * .48, 3.7, 4.8, '#1d1b1a', { maju: .04 }); f.kotak(f.L * .7, f.L * .86, 3.6, 5, .08, '#7a6a5c'); f(f.L * .73, f.L * .83, 3.75, 4.85, '#1d1b1a', { maju: .1 }); f.kotak(-.2, f.L + .2, 5.6, 5.72, .9, '#5b524b', { b: 'seng' }); lapuk(f, 5, 1.6, 2.8, ['#a39c90', '#6d4438'], 2); } });
  await K.jeda(); R(75.4, 88.6, { d: 8.5, h: 3.5, warna: '#744a3c', b: F.BATA, atap: '#4a4441', limas: 1.5, isi: f => { for (const u of [f.L * .2, f.L * .52, f.L * .84]) f(u - .12, u + .12, 0, 3.4, '#8f887c'); f(f.L * .85, f.L * .95, 2.3, 2.8, '#1f1d1c', { maju: .04 }); } });
  // menara bata tiga lantai yang tertutup rambatan
  await K.jeda(); R(91.6, 101.6, { d: 8, h: 8.4, warna: '#5f5a44', atap: '#4f5a38', isi: f => f(0, f.L, 0, 8.4, '#3c4d2a', { b: 'rumput' }) });
  return F.pasang(await D.jadi());
}
// daun yang merambat di menara bata dan di sepanjang tembok; undiannya dari letaknya sendiri
async function rambatan(K, tanam) {
  const L = [], w = (i, s) => { const k = .24 + .16 * undi(i, s, 9); return [k * .95, k, k * .8]; }, x = z => 6.11 + (z - 86.3) * -.168; for (let i = 0; i < (K.hp ? 40 : 90); i++) { const e = i % 3 === 0, z = e ? 91.5 : 91.4 + 10.4 * undi(i, 21), y = 7.6 * undi(i, 22); L.push([x(z) + (e ? 8 * undi(i, 21) : .25), z, .8 + .4 * undi(i, 23), undi(i, 24) * 6.28, w(i, 1), y]); } for (let i = 0; i < 14; i++) L.push([x(92 + i * .7) + 1.5 + 5 * undi(i, 25), 92 + i * .7, .8, i, w(i, 2), 8.1]);
  const T = [[12.6, 52], [12.5, 60.4], [11.3, 65.4], [9.6, 71.4], [8.9, 74], [7.9, 78.4], [6.2, 85.4], [5.2, 91.2], [4.3, 96.4]]; T.forEach(([a, b], i) => { L.push([a - .1, b, .5 + .3 * undi(i, 26), i, w(i, 3), 1.2]); if (!K.hp) L.push([a - .25, b + .3, .4, i * 2, w(i, 4), 0]); });
  return tanam('semakrambatantimur', 'belukar', L);
}

// deret motor di foto satelit: [x awal, x akhir, z, isi 0..1]; motor menghadap sumbu z
const DERET = [[-18.5, -8.5, 43.6, .8], [-18.5, -8.5, 47, .7], [-29.5, -23, 51, .8], [-14, 2.4, 50.6, .8], [-30, 1.6, 54.4, .7], [-30, .8, 59.4, .75], [-30, .4, 61.8, .7], [-19, -.2, 65.6, .8], [-30, -21, 65.6, .6], [-30, -1.2, 69.6, .7], [-16, -2, 73.8, .75], [-46, -16.4, 84.4, .55], [-47, -10.4, 88.6, .6], [-46, -12, 92.6, .45]];
async function letakMotor(K) {
  const { R, rnd } = K, letak = deretMotor(K, DERET);
  await K.jeda(); for (let i = 0; i < 24; i++) if (rnd() < .8) letak.push([-39.2 + R(-.4, .4), 53 + i * 1.02, Math.PI / 2 + R(-.12, .12)]);
  await K.jeda(); return letak;
}

// lantai: beton parkiran motor bersudut bulat, jalur paving di sekelilingnya, tanah kerikil di selatan, dan depan tiga gedung
async function tanahTimur({ datar, kanstin, jeda }) {
  const lot = [[-6.4, 40.8], [6.1, 41.2], [5.4, 47.6], [3.6, 56.8], [1.5, 70.3], [.4, 76.6], [-26, 77.4], [-29.4, 75.9], [-31, 73], [-31, 49], [-24.6, 48.8], [-24.6, 41]];
  await jeda(); datar(4, 2, [[-49, 79], [-33, 80.5], [-33, 97.5], [-49, 97.5]], .0, { sd: 27 }); datar(6, 3, [[-33, 80.6], [-.6, 80.6], [-2.6, 83], [-5.9, 99.6], [-33, 100.4]], .02, { sd: 1.3 }); datar(0, 2, [[1, 73], [-.3, 81.4], [-30, 81.6], [-34.4, 79], [-36, 74.6], [-36, 48.4], [-30.6, 48.6], [-30.6, 73], [-26, 77]], .012, { sd: 9 });
  await jeda(); datar(6, 3, [[7.3, 41.2], [6.6, 47.6], [4.9, 56.8], [2.8, 70.3], [1.7, 76.6], [-.6, 80.6], [-6, 80.6], [-4, 60], [2, 41]], .006, { sd: 1.3 }); datar(6, 3, lot, .024, { sd: 1.3 }); kanstin([[-31.1, 49.2], [-31.1, 73], [-29.5, 76], [-26, 77.5], [-4.4, 77]], false, { jenis: 1, h: .12, w: .14, bl: 1.2, sisi: 1, sd: 21 });
  await jeda(); datar(7, 0, [[24.8, 13.2], [40, 9.8], [60, 5], [80, -.4], [104.6, -6.2], [106.6, -12], [93.4, -8.4], [84.4, -5.4], [73, -2.2], [60, 0], [44, 4]], .02, { e: () => [3, 3], sd: 1 });
}
