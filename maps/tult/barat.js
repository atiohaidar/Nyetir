// Jalan barat kampus: dari ujung jalan asrama putri ke gerbang barat, jalan utama barat, parkiran utara di depan gedung auditorium, sampai jalan raya.
// Letak dan lebar jalannya dari foto 360 di atap mobil (30 Desember 2026) dan OpenStreetMap (© kontributor OpenStreetMap, ODbL). Letak tiap pohon, meja, dan mobil perkiraan.
// Koordinat denah: x utara, z timur, meter.
import { rinci } from './rinci.js';
import { JALAN } from './kampus.js';
import { jalanDaerah, luarJalan, diJalan, geserGaris } from './simpang.js';
const PI = Math.PI, kot = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const ALAS = [[-654, 50], [-499, 50], [-499, 161], [-599, 161], [-599, 400], [-639, 400.5], [-654, 402]];

// parkiran utara: dua lengan mengapit pulau, bertemu di ujung
const PARKIR = [[-627, 200.6], [-621, 197], [-610, 195.4], [-598, 194.2], [-596, 192.6], [-547, 192.6], [-543.5, 197], [-542.4, 206], [-544, 213], [-548.5, 222.6], [-611, 223], [-621, 218.4], [-627, 214.4]], PULAU = [[-618, 207.4], [-606, 206], [-553, 206], [-551.4, 207.6], [-553, 209.2], [-606, 209.2]];
// promenade di sebelah jalan satu jalur
const PROMENADE = [[-641.7, 218], [-640.3, 250], [-638.3, 295], [-637, 335]], AUDITORIUM = [[-622, 158], [-576, 157], [-576, 186.5], [-622, 187]];
const TELUK = [[-608, 74.6], [-545, 72.2], [-545, 79.4], [-608, 81.8]]; // petak parkir di timur jalan asrama

export async function bangun({ K, lantai, tanam, jeda, mobil: mobilParkir }) {
  const g = await lantai(tanah); await jeda(); g.add(...(await bangunan(K)).children); await jeda(); g.add(...(await pohon(K, tanam))); if (mobilParkir) g.add(await mobilParkir(mobil(K))); return g;
}

async function tanah({ datar, garis, kanstin, smooth, jeda }) {
  datar(5, 6, ALAS, -.012, { sd: 16 }); await jeda(); jalanDaerah('barat', { datar, garis, kanstin, smooth });
  await jeda(); datar(0, 3, PARKIR, .017); for (const q of luarJalan(PARKIR, smooth, { tutup: true })) kanstin(q, false, { sd: 44 }); datar(5, 2, PULAU, .05, { sd: 16 }); kanstin(PULAU, true, { sd: 45 }); datar(0, 3, TELUK, .014);
  await jeda(); garis(8, 2, PROMENADE, 3.8, .05, { sd: 3 }); for (const e of [-1.9, 1.9]) kanstin(geserGaris(PROMENADE, e), false, { sd: 46 }); garis(7, 3, [[-611, 226.4], [-552, 226]], 2.4, .04, { sd: 1 }); garis(8, 2, [[-596, 190.6], [-549, 190.6]], 2.4, .04, { sd: 3 });
  datar(7, 3, [[-624, 156], [-574, 155], [-574, 190], [-624, 190]], .012, { e: () => [3, 3], sd: 1 }); garis(0, 3, [[-637, 146], [-627, 146.3]], 4.4, .0195); garis(0, 3, [[-637, 187.5], [-624, 187.5]], 4, .0195); garis(8, 2, geserGaris(JALAN.baratselatan[0].slice(3, 9), 5.4), 1.8, .05, { sd: 3 }); garis(8, 2, geserGaris(JALAN.baratutara[0].slice(4, 9), -5.2), 1.8, .05, { sd: 3 });
  await jeda(); // tanah bekas kebun di sela jalan dan rumput
  for (const [x, z, a, b] of [[-614, 130, 9, 24], [-562, 112, 30, 17]]) datar(4, 5, Array.from({ length: 22 }, (_, i) => { const t = i / 11 * Math.PI, k = 1 + .13 * Math.sin(t * 3 + x); return [x + Math.cos(t) * a * k, z + Math.sin(t) * b * k]; }), .006, { sd: 9 });
}

async function bangunan(K) {
  const D = K.daerah('barat'), A = rinci(D, K); A.sepanjang(...JALAN.barat, { jarak: 30, mulai: 14 }); for (const n of ['baratutara', 'baratselatan', 'asramabarat']) A.sepanjang(...JALAN[n], { jarak: 34, mulai: 12, hindar: (x, z) => K.dalam(TELUK, x, z) || z > 195 });
  // gerbang ke jalan raya: dua tiang bata, pos jaga, palang terbuka
  const S = JALAN.barat[0], [a, b] = [S.at(-5), S.at(-4)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], r = Math.atan2(u[1], u[0]), P = (s, e) => [a[0] + u[0] * s + n[0] * e, a[1] + u[1] * s + n[1] * e];
  await K.jeda(); for (const e of [-4.7, 4.7]) { D.kotak(...P(L * .5, e), .8, .8, 0, 2.7, r, '#a8553f'); D.kotak(...P(L * .5, e), 1, 1, 2.7, 2.86, r, '#d9d8d2'); }
  { const [x, z] = P(L * .5 - 3.4, 6.2); D.kotak(x, z, 2.6, 2.2, 0, 2.5, r, '#dcdad2'); D.kotak(x, z, 3.4, 3, 2.5, 2.72, r, '#a8363c', { bawah: true }); for (let i = 0; i < 4; i++) { const f = D.mukaKe(D.sudut(x, z, 2.6, 2.2, r), i); f(.35, f.L - .35, 1, 2.1, '#262d31', { b: 'kaca' }); } }
  { const [x, z] = P(L * .5 - 1.4, 4.4), [X, Z] = P(L * .5 - 1.4, 3.5); D.kotak(x, z, .3, .3, 0, 1.05, r, '#c23b36'); D.balok([x, 1, z], [X, 4.9, Z], .09, '#e3e3df'); for (const t of [.25, .55, .85]) D.balok([x + (X - x) * t, 1 + 3.9 * t, z + (Z - z) * t], [x + (X - x) * (t + .13), 1 + 3.9 * (t + .13), z + (Z - z) * (t + .13)], .1, '#c23b36'); }
  // pos satpam di mulut parkiran, gerbang keluar barat beratap lengkung
  await K.jeda(); D.kotak(-622.6, 207.4, 3, 3, 0, 2.8, 0, '#ded6c2'); D.kotak(-622.6, 207.4, 3.05, 3.05, 0, .7, 0, '#a33a33'); D.limas(D.sudut(-622.6, 207.4, 3, 3), 2.8, 1.2, '#7a4a38', { lebih: .8 }); for (let i = 0; i < 4; i++) { const f = D.mukaKe(D.sudut(-622.6, 207.4, 3, 3), i); f(.3, 2.7, 1, 2.2, '#262d31', { b: 'kaca' }); }
  for (const [x, z] of [[-634, 60.4], [-622, 57.4]]) D.tabung(x, z, .13, 0, 4.2, '#e4e4e0', { n: 7 }); D.kotak(-628, 59, 14, 5, 4.2, 4.5, .24, '#4a4d4f', { bawah: true });
  // gedung auditorium: dua lantai putih, kolom dan lis merah, atap genteng
  await K.jeda(); { const p = AUDITORIUM, H = 7.6; D.dinding(p, 0, H, '#e6e4dc'); for (let i = 0; i < 4; i++) { const f = D.mukaKe(p, i), n = Math.round(f.L / 5); for (const y of [.9, 4.7]) D.deret(f, n, 3, y, 1.9, { kaca: '#262b2d', kusen: '#d8d2c4', bagi: 3 }); f.kotak(0, f.L, 3.6, 4, .5, '#a33a33'); for (let k = 0; k <= n; k++) { const u = Math.min(f.L - .2, Math.max(.2, k * f.L / n)); f.kotak(u - .2, u + .2, 0, H, .35, '#a33a33'); } } D.limas(p, H, 6, '#7a4a38', { lebih: 1.6 }); D.kotak(-600, 190, 7, 6.4, 3.3, 3.6, 0, '#dcdad2', { bawah: true }); for (const e of [-3, 3]) D.tabung(-600 + e, 192.4, .14, 0, 3.3, '#e4e4e0', { n: 7 }); }
  // jalur pejalan beratap di kedua sisi parkiran
  await K.jeda(); for (const [z, a, b] of [[226.2, -610, -552], [190.6, -595, -550]]) { D.limas([[a, z - 1.3], [b, z - 1.3], [b, z + 1.3], [a, z + 1.3]], 2.7, .5, '#a3a7a7', { b: 'seng', lebih: .2 }); for (let x = a + .6; x <= b; x += 4.6) for (const e of [-1.1, 1.1]) D.tabung(x, z + e, .06, 0, 2.7, '#e2e3e0', { n: 6, tutup: false }); }
  // kanopi putih, meja, dan bangku di promenade
  await K.jeda(); const jalan = JALAN.barattimur[0]; for (let z = 224; z < 334; z += 7.4) { const x = -641.6 + (z - 218) * .0402, p = [[x - 1.7, 3.1, z - 3], [x + 1.7, 3.1, z - 3], [x + 1.7, 3.1, z + 3], [x - 1.7, 3.1, z + 3]], c = [x, 4.3, z]; for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4]; D.bidang('tenda', [a, b, c], [(a[0] + b[0]) / 2 - x, 2, (a[2] + b[2]) / 2 - z], K.C('#ecece7')); } D.tabung(x - 1.75, z, .07, 0, 3.6, '#e6e7e4', { n: 6 }); D.balok([x - 1.75, 3.6, z], c, .08, '#e6e7e4'); if (!K.hp) A.meja(x + .2, z, PI / 2); }
  // atap parkir melengkung, kantin, dan bangunan kecil di sepanjang jalan asrama
  await K.jeda(); for (const x of [-565, -553]) { const z = 76.6, n = 6, q = i => [x - 4.5 + 9 * i / n, 2.7 + .9 * Math.sin(PI * i / n)]; for (let i = 0; i < n; i++) { const [a, y] = q(i), [b, v] = q(i + 1); D.bidang('seng', [[a, y, z - 2.7], [b, v, z - 2.7], [b, v, z + 2.7], [a, y, z + 2.7]], [y - v, 9 / n, 0], K.C('#dfe0dc')); } for (const e of [-4.4, 4.4]) for (const u of [-2.5, 2.5]) D.tabung(x + e, z + u, .07, 0, 2.7, '#c9cbca', { n: 6, tutup: false }); }
  await K.jeda(); for (const [x, z, w, d, h, c, a] of [[-592, 61, 14, 6, 3.2, '#ddd6c4', '#8e2f36'], [-560.5, 60.6, 11, 5.4, 3, '#d79aa2', '#8d8f8e'], [-543, 60, 21, 6.4, 3.1, '#d9d3c4', '#4a4d4f'], [-617, 62.4, 4, 3.4, 2.8, '#ded6c2', '#7a4a38']]) { D.kotak(x, z, w, d, 0, h, 0, c); D.kotak(x, z, w + 1, d + 1.2, h, h + .4, 0, a, { bawah: true }); const f = D.mukaKe(kot(x - w / 2, z - d / 2, x + w / 2, z + d / 2), 2); D.deret(f, Math.max(1, Math.round(w / 3.4)), 1.9, .9, 1.4, { kaca: '#262d31', kusen: '#a33a33' }); }
  D.pagar([[-650, 61.5], [-642, 58.6], [-638, 56.6]], 2.5, '#a9a69c', '#94918a');
  return D.jadi();
}

async function pohon(K, tanam) {
  const { R, tebarAlon: tebar, dalam, keGaris } = K, dekat = (p, x, z, d) => dalam(p, x, z) || keGaris([...p, p[0]], x, z) < d, isi = (x, z) => dekat(PARKIR, x, z, 1.4) || dekat(AUDITORIUM, x, z, 3) || dekat(TELUK, x, z, 1.5) || keGaris(PROMENADE, x, z) < 3 || z < 66 && x > -634 || z > 188 && z < 229 && x > -613, no = (x, z) => diJalan(x, z, 2.2) || isi(x, z) || x > -613 && z > 240, S = JALAN.barat[0], hijau = (a, b) => { const k = R(a, b); return [k * R(.92, 1.2), k, k * R(.72, .95)]; }, W = (L, a, b, c, d) => L.map(([x, z]) => [x, z, R(a, b), R(0, 6.28), hijau(c, d), 0]);
  // palem dan peneduh berderet di tepi tiap jalan
  await K.jeda(); const baris = []; for (const [n, sisi, jarak] of [['barat', [-5.4, 5.4], 10.5], ['baratutara', [-3.6], 8], ['baratselatan', [3.7], 8], ['barattimur', [-3.2], 9], ['asramabarat', [-6, 6], 11]]) for (const e of sisi) { const g = geserGaris(JALAN[n][0], e); let sisa = 6; for (let i = 0; i < g.length - 1; i++) { const [a, b] = [g[i], g[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; sisa < L; sisa += jarak) { const p = [a[0] + (b[0] - a[0]) * sisa / L + R(-.2, .2), a[1] + (b[1] - a[1]) * sisa / L + R(-.6, .6)]; if (R(0, 1) < .86 && !diJalan(...p, .8) && !isi(...p) && p[1] < 425) baris.push(p); } sisa -= L; } }
  for (let z = 92; z < 196; z += 8.5) { const t = (z - 90) / 110, x = -644.4 + t * 5.6; if (Math.abs(z - 133) > 4 && !diJalan(x, z, .7)) baris.push([x, z]); } for (let x = -602; x < -555; x += 7.6) baris.push([x, 207.6]);
  const rimba = [...await tebar([[-653, 84], [-643, 84], [-643, 396], [-653, 396]], 7.5, no), ...await tebar([[-626, 86], [-508, 84], [-508, 156], [-602, 158], [-606, 236], [-624, 236]], 11, no), ...await tebar([[-624, 300], [-604, 300], [-604, 340], [-622, 340]], 9, no)];
  await K.jeda(); return [tanam('peneduhbarat', 'peneduhjauh', W(rimba, .8, 1.35, .22, .4)), tanam('pohonbarat', 'pohonhalaman', W(baris, .9, 1.3, .34, .52))];
}

// mobil di petak tegak lurus kedua lengan parkiran dan di timur jalan asrama
function mobil(K) {
  const { R } = K, L = [], JENIS = [['mpv', 'putih'], ['suv', 'hitam'], ['mpv', 'perak'], ['hatch', 'putih'], ['sedan', 'abu'], ['hatch', 'marun'], ['mpv', 'perakmuda'], ['suv', 'putih']], taruh = (x, z, r) => { const [type, warna] = JENIS[L.length * 5 % 8]; L.push({ x, z, y: 0, angle: Math.atan2(Math.cos(r), Math.sin(r)), length: 4.3, width: 1.72, type, warna, debu: R(.15, .7) }); };
  for (const [z, x0, n] of [[195.4, -593, 18], [220.2, -607, 22]]) for (let i = 0; i < n; i++) if (R(0, 1) < .36) taruh(x0 + i * 2.5, z, PI / 2 + (R(0, 1) < .5 ? PI : 0) + R(-.04, .04));
  for (let i = 0; i < 22; i++) if (R(0, 1) < .3) taruh(-605 + i * 2.6, 78.4 - i * .1, PI / 2 + R(-.05, .05)); return L;
}
