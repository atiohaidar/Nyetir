// Bangunan kecil di tepi jalan yang terlihat di foto 360 (30 Desember 2026): pos jaga, paviliun toko, ATM, kanopi di atas jalan, papan nama.
// Tiap daerah memanggil pelengkap(D, K, nama) dan menggambar bagiannya sendiri. Letaknya ditaksir dari foto, ketelitiannya sekitar 3 m; ukuran dan warnanya taksiran.
// Koordinat denah: x utara, z timur, meter.
import { rinci } from './rinci.js'; import { JALAN } from './kampus.js'; import { geserGaris } from './simpang.js';
const KREM = '#ddd6c4', MERAH = '#a33a33', KACA = '#262d31', PUTIH = '#e4e4e0', PI = Math.PI;
// [x, z, lebar x, panjang z, putar, jenis, tulisan]
const BANGUNAN = {
  selatan: [[-303, 456, 2.6, 3, .7, 'pos'], [-575, 361, 8, 3, 0, 'teduh']],
  danau: [[-471.8, 346, 5, 12, 0, 'kaca', 'ATM CENTER'], [-479, 319, 6, 13, 0, 'toko']],
  aula: [[-169.5, 243.6, 2.5, 2.5, .6, 'pos'], [-309.6, 301.4, 10, 3, -.64, 'teduh']],
  tengah: [[-207.6, 208, 3, 2, 0, 'halte'], [-186.5, 9.6, 2.4, 2.4, 0, 'pos'], [-85.5, 9.4, 7.4, 4.6, 0, 'gardu'], [-95.6, 231, 6, 3, 0, 'teduh'], [-52, 30, 6, 4, 0, 'bak']],
};
// kanopi yang melintang di atas jalan: [dari, ke, lebar, tinggi, warna atap]
const LINTASAN = { aula: [[[-289.1, 316.8], [-282.7, 307.8], 6, 4.6], [[-215.6, 338.4], [-227, 326.4], 3, 4.1]], gku: [[[-276.7, 44.4], [-276.7, 60], 2.4, 4], [[-273, 178.6], [-273, 192.6], 2.4, 4]] };
// taman bertembok putih rendah di tengah parkiran gedung industri kreatif
export const TAMAN_FIK = [[-273.6, 344.2], [-299, 326.4], [-301.6, 321], [-297.4, 312.6], [-264.4, 335.8]];
// garis cat di jalan: [jalan, geser dari tengah, dari x, sampai x, putus-putus]
const CAT = { gku: [['putribarat', -1.2, -262, -205, 1], ['putritimur', 1.95, -258, -206, 0], ['putritimur', -1.95, -258, -206, 0]] };
const TAPAK = Object.values(BANGUNAN).flat().map(([x, z, w, d]) => [x, z, Math.max(w, d) / 2 + 2.2]);
// pohon tidak boleh tumbuh di dalam atau menempel pada bangunan kecil ini
export const diPelengkap = (x, z) => TAPAK.some(([a, b, r]) => Math.abs(x - a) < r && Math.abs(z - b) < r);

export async function pelengkap(D, K, daerah) {
  const A = rinci(D, K);
  for (const [x, z, w, d, r, jenis, teks] of BANGUNAN[daerah] || []) { await K.jeda(); const p = D.sudut(x, z, w, d, r), sisi = f => { for (let i = 0; i < 4; i++) f(D.mukaKe(p, i), i); };
    if (jenis === 'pos') { D.kotak(x, z, w + .8, d + .8, 0, .16, r, '#b1ada2'); D.kotak(x, z, w, d, .16, 2.7, r, KREM); sisi(f => { f.kotak(0, f.L, .16, .8, .03, MERAH); f(.25, f.L - .25, 1.1, 2.2, KACA, { b: 'kaca', maju: .03 }); f.kotak(f.L / 2 - .04, f.L / 2 + .04, 1.1, 2.2, .06, PUTIH); }); D.kotak(x, z, w + 1, d + 1, 2.7, 3, r, MERAH, { bawah: true }); }
    if (jenis === 'kaca' || jenis === 'toko') { const H = 3.2, k = jenis === 'kaca'; D.kotak(x, z, w, d, 0, H, r, KREM); sisi(f => { const n = Math.max(2, Math.round(f.L / 2.2)), l = f.L / n; for (let i = 0; i < n; i++) f(i * l + .12, (i + 1) * l - .12, k ? .2 : i % 2 ? .9 : .1, 2.6, k || i % 2 ? KACA : '#3f5f4a', { b: k || i % 2 ? 'kaca' : 'tembok', maju: .03 }); for (const u of [.12, f.L - .12]) f.kotak(u - .12, u + .12, 0, H, .1, MERAH); if (!k) f.kotak(.2, f.L - .2, 2.62, 2.8, .9, '#c9574c'); }); D.kotak(x, z, w + 1.2, d + 1.2, H, H + (k ? .9 : .4), r, k ? '#b8432f' : '#8f9290', { bawah: true }); if (teks) A.nama(D.mukaKe(D.sudut(x, z, w + 1.2, d + 1.2, r), 3), teks, { y: H + .45, h: .55 }); A.ac(D.mukaKe(p, 1), 2.3, 1); }
    if (jenis === 'bak') { D.dinding(p, 0, 1.1, '#a9a69b'); D.plat(p, .8, '#4a4f45'); for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4]; for (const y of [1.45, 1.8]) D.balok([a[0], y, a[1]], [b[0], y, b[1]], .05, KREM); D.tabung(...a, .04, 1.1, 1.85, KREM, { n: 5 }); } }
    if (jenis === 'gardu') { D.kotak(x, z, w, d, 0, 3, r, '#e6e5df'); sisi(f => { for (let u = 1; u < f.L - 1; u += 2.2) f(u, u + 1.2, 1.9, 2.5, '#6d7173', { b: 'bilah', maju: .03 }); }); D.kotak(x, z, w + .8, d + .8, 3, 3.35, r, MERAH, { bawah: true }); }
    if (jenis === 'halte' || jenis === 'teduh') { const t = jenis === 'halte' ? 2.4 : 2.7; D.kotak(x, z, w, d, 0, .12, r, '#b1ada2'); for (const q of D.geser(p, -.15)) D.tabung(...q, .06, .1, t, jenis === 'halte' ? '#3a3b3d' : MERAH, { n: 6, tutup: false }); D.limas(p, t, .35, '#6f7477', { b: 'seng', lebih: .3 }); if (jenis === 'halte') D.kotak(x, z + .5, w - .6, .42, .42, .5, r, '#8a4a3a', { bawah: true }); }
  }
  for (const [nama, g, x0, x1, putus] of CAT[daerah] || []) { await K.jeda(); const arah = JALAN[nama][0].at(-1)[0] > JALAN[nama][0][0][0] ? 1 : -1, S = geserGaris(JALAN[nama][0], g * arah), titik = []; // geser positif = ke timur
    for (let i = 1; i < S.length; i++) { const [a, b] = [S[i - 1], S[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (let k = 0; k < n; k++) titik.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    for (let i = 1; i < titik.length; i++) { const [a, b] = [titik[i - 1], titik[i]]; if (Math.min(a[0], b[0]) < x0 || Math.max(a[0], b[0]) > x1 || putus && i % 4 > 1) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = -(b[1] - a[1]) / l * .06, v = (b[0] - a[0]) / l * .06; D.bidang('tembok', [[a[0] - u, .036, a[1] - v], [b[0] - u, .036, b[1] - v], [b[0] + u, .036, b[1] + v], [a[0] + u, .036, a[1] + v]], [0, 1, 0], K.C('#d8d7d0')); } }
  if (daerah === 'aula') { D.bibir(TAMAN_FIK, 0, .5, .22, PUTIH); }
  for (const [a, b, w, t] of LINTASAN[daerah] || []) { await K.jeda(); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]), u = [Math.cos(r), Math.sin(r)], n = [-u[1], u[0]]; D.kotak((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, w, t, t + .2, r, '#c3c5c3', { b: 'seng', bawah: true }); for (const [c, s] of [[a, 1], [b, -1]]) for (const e of [-1, 1]) D.tabung(c[0] + u[0] * s * .4 + n[0] * e * (w / 2 - .2), c[1] + u[1] * s * .4 + n[1] * e * (w / 2 - .2), .1, 0, t, '#37424f', { n: 7, tutup: false }); for (const e of [-1, 1]) { const o = e * (w / 2 - .2); D.balok([a[0] + n[0] * o, t - .1, a[1] + n[1] * o], [b[0] + n[0] * o, t - .1, b[1] + n[1] * o], .14, '#37424f'); } }
  // totem dan huruf BANDUNG TECHNO PARK di mulut jalannya, papan reklame di selatan boulevard
  if (daerah === 'aula') { D.kotak(-147, 256.4, .5, 1.1, 0, 2.8, .6, '#7d8284'); D.kotak(-147, 256.4, .54, 1.14, 1.9, 2.5, .6, MERAH); D.kotak(-131.8, 266.6, 12.4, .8, 0, .5, .57, '#c98f35'); }
  if (daerah === 'aula') { for (const e of [-1.5, 1.5]) D.tabung(-163.5 + e * .55, 245.6 + e * .84, .06, 0, 3, MERAH, { n: 6 }); D.kotak(-163.5, 245.6, 3.2, .12, 1.1, 2.9, .99, MERAH, { bawah: true }); D.kotak(-163.5, 245.6, 2.9, .16, 1.25, 2.75, .99, '#dfe1de', { bawah: true }); } // papan informasi
  if (daerah === 'selatan') { for (const x of [-498, -490]) D.tabung(x, 436, .14, 0, 7, PUTIH, { n: 7 }); D.kotak(-494, 436, 9.6, .25, 3.2, 7, 0, '#c7ccd0', { bawah: true }); D.kotak(-494, 436, 9.2, .3, 3.4, 6.8, 0, '#a5373b', { bawah: true }); }
}
