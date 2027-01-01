// Kampus tengah: lapangan bola, dua gedung beratap rumput (Bandung Techno Park), gedung bundar bertugu dengan taman bertangga,
// kebun, kandang rusa, dan kolam. Letak dari foto satelit, bentuk dan warna dari rekaman drone.
// Yang masih perkiraan: letak tiap pohon, isi muka gedung yang tertutup pohon, dan tinggi tepat tugu.
import { pelengkap } from './pelengkap.js'; 
import { GEDUNG } from './asrama.js';
import { JALAN } from './kampus.js';
import { jalanDaerah, luarJalan, diJalan, geserGaris } from './simpang.js';
import { fasad, undi } from './fasad.js'; import { posKaki, rumahTepi } from './timur.js';
const NOMOR = [12, 10, 11, 9, 3, 8, 2, 5, 7, 1, 4, 6], PI = Math.PI;
const BTP1 = [[-77.6, 96.2], [-49.4, 96], [-49.4, 136.2], [-77.6, 136.4]], BTP2 = [[-77.6, 145.3], [-49.4, 145.3], [-49.4, 165.8], [-77.6, 165.8]];
// gedung bundar: bulat telur; t = 0 ke utara, seperempat putaran ke timur
const PB = [-102.2, 179.5], bulat = (a, b, m, c = PB) => t => { const x = a * Math.cos(t), z = b * Math.sin(t), k = Math.cos(m), s = Math.sin(m); return [c[0] + x * k - z * s, c[1] + x * s + z * k]; };
const LUAR = bulat(12.3, 13.6, .3), DALAM = bulat(5.2, 8, .3, [-106.6, 180.5]), LANTAI = 5.4;
const KOLAM = [[-191.5, 146], [-170, 144], [-163.4, 153.4], [-154, 160.4], [-138.8, 167], [-139.6, 174], [-154, 171.5], [-154, 184], [-150.2, 208.5], [-158, 213], [-170, 214], [-174, 224], [-191.5, 224]];
const KANAL = [[-193.6, 47], [-180.6, 47], [-181.5, 62], [-184, 72], [-184.6, 90], [-181, 99], [-184, 101.4], [-193.6, 101]];
const PEMATANG = [[[-191.5, 146], [-170, 144], [-163.4, 153.4], [-154, 160.4], [-138.8, 167], [-139.6, 174]], [[-163.8, 154], [-169.4, 180], [-172, 199], [-174, 206]], [[-191.5, 177.6], [-169.4, 178.8]], [[-191.5, 198.4], [-172.4, 200.2]], [[-169, 184], [-154, 183.4]], [[-154, 171.5], [-154, 184], [-150.2, 208.5]]];
const lingkar = (c, r, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * PI / 180; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; });
const PT = [-106, 183.5]; // pusat bukit gedung bundar; sudut 90 = timur
// tangga lebar dari parkiran ke pelataran gedung bundar (foto 400-406): arahnya 125 derajat, puncaknya 18,9 m dan kakinya 29,4 m dari PT
const TG = 125, TGr = TG * PI / 180, TGa = [18.9, 29.4], TGw = 10, keTangga = (m, e) => [PT[0] + Math.cos(TGr) * m - Math.sin(TGr) * e, PT[1] + Math.sin(TGr) * m + Math.cos(TGr) * e];

export async function bangun({ T, K, lantai, tanam, hp, jeda }) {
  const G = await lantai(tanah); await jeda();
  G.add(K.air([KOLAM], -.02, '#26352a'), K.air([KANAL], -.02, '#1f3038')); G.add(...(await techno(K)).children); await jeda(); G.add(...(await benda(T, K)).children); await jeda();
  G.add(...(await bundar(K)).children); await jeda(); G.add(...(await kebun(K)).children); await jeda();
  G.add(K.tulisan('BANDUNG TECHNO PARK', { w: 14.5, h: 1.25, ...hurufBundar(), warna: '#f1f1ec', jari: 13.4 }));
  GEDUNG.forEach(([x, z, r], i) => { const X = x + Math.sin(r) * 24.12, Z = z + Math.cos(r) * 24.12; G.add(K.tulisan(String(NOMOR[i]), { w: 2, h: 1.9, x: X, y: 14, z: Z, arah: r, warna: '#e8e4e2' })); });
  G.add(...(await pohon(K, tanam, hp))); return G;
}
const hurufBundar = () => { const p = LUAR(PI * .62), a = Math.atan2(p[0] - PB[0], p[1] - PB[1]); return { x: p[0] + Math.sin(a) * .55, y: LANTAI + 4.72, z: p[1] + Math.cos(a) * .55, arah: a }; };

async function tanah({ datar, garis, kanstin, smooth, jeda }) {
  const S = smooth(JALAN.selatan[0], false), w = JALAN.selatan[1];
  // alas rumput seluruh daerah, dipotong di sekitar air
  await jeda(); datar(5, 6, [[-197, 21.9], [-143, 21.9], [-143, 140], [-168, 140], [-170, 143.4], [-191.6, 145.4], [-191.6, 101], [-181, 101.4], [-181, 99], [-184.6, 90], [-184, 72], [-181.5, 62], [-180.6, 47], [-191.6, 47], [-197, 46]], 0, { sd: 5 });
  await jeda(); datar(5, 6, [[-197, 46], [-193.6, 47], [-193.6, 101], [-191.6, 145.4], [-191.6, 224.4], [-197, 232]], 0, { sd: 5 });
  await jeda(); datar(5, 6, [[-143, 82], [-47, 82], [-47, 96], [-33, 98], [-6.4, 99.6], [3, 102], [9, 128], [-1, 131], [-8, 163], [-12.5, 194], [-14.5, 209], [-19, 221], [-32.5, 235.5], [-55.5, 247], [-79, 257.5], [-92, 274], [-103, 292], [-122, 290], [-128, 262], [-150, 240], [-197, 232], [-191.6, 224.4], [-174, 224.4], [-170, 214.4], [-158, 213.4], [-150, 209], [-153.6, 184], [-153.6, 172], [-139.4, 174.6], [-138.4, 166.8], [-154, 160], [-163, 153], [-169.8, 143.4], [-168, 140], [-143, 140]], 0, { sd: 5 });
  await jeda(); datar(5, 6, [[-168, 101], [-137, 82.6], [-137, 100], [-134, 126], [-104, 128], [-104, 136], [-122, 146], [-137, 160], [-156, 152], [-166, 141], [-190, 141], [-190, 104]], .012, { sd: 4 });
  datar(5, 6, [[-48, 81], [0, 81], [0, 104], [-48, 104]], -.07, { sd: 5 }); // celah di sela parkiran motor dan jalan
  // alas di sela daerah ini, GKU, dan Convention Hall, supaya tidak ada parit kosong di antaranya
  datar(5, 6, [[-207, 20.9], [-196, 20.9], [-196, 229], [-150, 238], [-122, 256], [-128, 264], [-207, 240]], -.01, { sd: 5 });
  // alas tipis di tepi kolam dan kanal serta di sela lapangan, tempat potongan rumput di atas tidak bertemu
  for (const g of [[[-138.2, 166.6], [-139, 174.8], [-153.4, 172.4], [-153.4, 184], [-149.6, 209], [-158, 213.7], [-169.6, 214.7], [-173.6, 224.6], [-192, 224.6]], [[-192.6, 101], [-192.6, 146]], [[-192, 101.9], [-180.4, 101.9]], [[-145, 81.8], [-46, 81.8]], [[-48, 78], [-31, 78]], [[1.6, 71], [-.2, 83]]]) garis(5, 6, g, g[0][1] === 78 ? 11 : g[0][1] === 71 ? 2.8 : 1.1, -.01, { sd: 5 });
  datar(5, 6, [[-15, 101], [-9.6, 101], [-9.6, 116], [-15, 116]], -.01, { sd: 5 });
  // lapangan bola
  await jeda(); datar(5, 6, [[-143, 33], [-48, 33], [-48, 81.6], [-143, 81.6]], .03, { sd: 3 });
  // jalan
  await jeda(); jalanDaerah('tengah', { datar, garis, kanstin, smooth }); const tepi = d => S.map((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });
  await jeda(); for (const g of luarJalan(tepi(-w / 2 - 1.35), smooth, { sela: 1, kecuali: ['selatan'] })) garis(8, 3, g, 2.4, .11, { sd: 1 });
  await jeda(); garis(8, 3, geserGaris(S, -(w / 2 + 1.45)).filter(p => p[0] < -68 && p[0] > -93), 2.6, .108, { sd: 1 });
  // tepi barat jalan keluar TULT (aspalnya di ground.js), bersambung ke kanstin jalan selatan
  await jeda(); kanstin(smooth([[-4.12, 100.2], [-3.45, 97], [-2.5, 92.5], [-1.3, 86.5], [-.3, 81.2], [.35, 77.6], [1.15, 73.8], [2.3, 68.5]], false), false, { sisi: 1, sd: 33 });
  // trotoar ubin abu di sisi kolam, menempel di kanstin (foto 418-435); trotoar lebar dan pelataran di timur jalan asrama (foto 299-312)
  await jeda(); for (const g of luarJalan(geserGaris(JALAN.kolam[0].filter(p => p[1] > 25 && p[1] < 229), -(JALAN.kolam[1] / 2 + 1.5)), smooth, { sela: .6, kecuali: ['kolam'] })) garis(8, 3, g, 2.5, .12, { sd: 1 });
  await jeda(); datar(8, 3, [[-190, 20.86], [-47, 20.86], [-47, 26.2], [-88, 31.6], [-93, 25.5], [-190, 25.5]], .13, { sd: 1 }); datar(5, 6, [[-196, 25.4], [-93, 25.4], [-88, 31.5], [-47, 26.1], [-47, 34], [-196, 34]], .035, { sd: 5 });
  // tanah hutan yang teduh di tikungan dan di sekitar parkiran Techno Park, lalu paving gelapnya sampai kaki tangga
  await jeda(); datar(4, 6, [[-14.5, 152], [-17.5, 172], [-22, 195], [-25, 208], [-29, 218], [-40, 226], [-60, 235.4], [-80, 244], [-79, 232], [-74, 222], [-76, 206], [-78, 172], [-36, 170], [-30, 152]], .014, { sd: 46 }); datar(4, 6, [[-134, 206], [-136, 176], [-148, 200], [-150, 212], [-172, 226], [-184, 230], [-160, 247], [-150, 238], [-137, 220]], .013, { sd: 46 }); datar(4, 6, [[-121, 231], [-131, 229], [-136, 236], [-141, 250], [-150, 258], [-140, 268], [-118, 280], [-106, 278], [-98, 262], [-96, 252]], .012, { sd: 46 }); datar(4, 6, [[-137, 208], [-150, 212], [-172, 226], [-186, 231], [-165, 243], [-154, 247], [-146, 238], [-139, 228], [-134, 221]], .0145, { sd: 47 });
  await jeda(); datar(0, 3, [keTangga(29.2, 11), keTangga(29.2, -11), [-114, 213.8], [-99, 213.4], [-90, 222], [-81, 231], [-81, 238], [-88, 247], [-93, 249], [-120, 229], [-130, 228], [-136, 218], [-137, 208]], .016, { sd: 1 });
  datar(0, 3, Array.from({ length: 16 }, (_, i) => [-126 + 6.4 * Math.cos(i * PI / 8), 221 + 5 * Math.sin(i * PI / 8)]), .029, { sd: 1 });
  garis(0, 3, [[-134.6, 232], [-125, 239.5], [-113, 249]], 5.2, .0175, { sd: 1 }); datar(2, 3, [[-139.6, 237.4], [-130, 244.6], [-140.4, 257.6], [-149.4, 250.6]], .018, { sd: 4 }); // lajur kedua dan parkiran grass-block (foto 407-409)
  await jeda(); { const L = Array.from({ length: 17 }, (_, i) => { const e = -13 + 26 * i / 16; return keTangga(32 - 3 * (e / 13) ** 2, e); }).filter(p => !diJalan(...p, .15)); datar(8, 3, [keTangga(29.2, -11), ...L, keTangga(29.2, 11)], .13, { sd: 1 }); kanstin(smooth(L, false), false, { sisi: 1, sd: 9 }); }
  await jeda(); { const q = (x, z, w, d, r) => { const c = Math.cos(r), s = Math.sin(r); return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [x + (a * c - b * s) / 2, z + (a * s + b * c) / 2]); }, t = (a, b, w = .1, k = 11) => garis(k, 0, [a, b], w, .036, { sd: 1 }), P = [[31.6, -9.8], [31.6, -5.4], [34.6, -5.4], [34.6, -9.8]].map(a => keTangga(...a)); P.forEach((a, i) => t(a, P[(i + 1) % 4])); // kotak DROP OFF
    const O = q(-106, 236.2, 13, 7.6, .63), M = q(-106, 236.2, 6.4, 7.6, .63); O.forEach((a, i) => t(a, O[(i + 1) % 4], .08)); t(M[0], M[3], .08, 12); t(M[1], M[2], .08, 12); }
  // halaman gedung beratap rumput: pelat keliling, jalan masuk dari jalan selatan, dan taman bergaris di selatannya
  await jeda(); datar(7, 3, [[-80, 93.6], [-50, 93.6], [-50, 169], [-80, 169]], .03, { e: () => [3, 3], sd: 1 }); garis(5, 6, [[-29.6, 143], [-14.4, 143]], .5, .02, { sd: 5 });
  await jeda(); for (let i = 0; i < 11; i++) garis(7, 2, [[-83, 125.4 + i * 3.6], [-92 - i % 3 * 2.4, 123.4 + i * 3.6]], .75, .05, { sd: 1 });
  // pelataran di puncak bukit gedung bundar
  await jeda(); datar(9, 1, lingkar(PT, 21.4, TG + 28, TG + 332, 60), LANTAI, { a: .3, o: PT });
}

// Bandung Techno Park: lantai atas berbilah mendatar menggantung di atas lantai bawah berkaca, atap rumput kering
async function techno(K) {
  const D = K.daerah('techno'), { R, C } = K, AB = '#aeb2b2', H = 8.2;
  await K.jeda(); for (const [p, n] of [[BTP1, 9], [BTP2, 5]]) { await K.jeda();
    const dalam = D.geser(p, -1.7); D.dinding(dalam, 0, 3.3, '#8e8f8c'); D.plat(p, 3.3, '#7c7d7a', { turun: true }); D.dinding(D.geser(p, -.25), 3.3, 7.1, '#5d6164', { kaki: 1 });
    for (const i of [0, 2, 3]) { const f = D.mukaKe(p, i), L = f.L, m = Math.round(L / 4.4); f.kotak(0, L, 3.3, 4.2, .02, AB, { b: 'bilah', mulai: -.3 }); f.kotak(0, L, 6.7, H, .1, '#b9bcbb', { mulai: -.3 });
      for (let k = 0; k < m; k++) { const a = L * k / m, b = L * (k + 1) / m; f(a + .3, b - .3, 4.2, 6.7, '#232b30', { b: 'kaca', maju: -.2 }); for (let j = 0; j < 5; j++) if ((k * 3 + j * 2) % 7 !== 1) f.kotak(a + (j % 2 ? .1 : (b - a) * .3), b - (j % 2 ? (b - a) * .25 : .1), 4.35 + j * .47, 4.63 + j * .47, .14, j % 3 ? '#d3d6d5' : '#bfc3c3', { mulai: -.1 }); f.kotak(a - .06, a + .06, 4.2, 6.7, .12, AB, { mulai: -.2 }); }
      const g = D.mukaKe(dalam, i), q = Math.round(g.L / 3.6); for (let k = 0; k < q; k++) { const a = g.L * (k + .1) / q, b = g.L * (k + .9) / q; g(a, b, k % 3 ? .9 : .05, 2.7, '#20262a', { b: 'kaca' }); g(a, b, 1.75, 1.8, '#c9cac8', { maju: .06 }); }
      for (let k = 0; k <= m; k += 2) { const [x, z] = f.titik(Math.min(L - .4, Math.max(.4, L * k / m)), -.45); D.tabung(x, z, .17, -.2, 3.3, '#8a3a34', { n: 8, tutup: false }); } }
    // rumput: petak bergelombang dengan warna yang berubah-ubah
    const [a, , c] = p, x0 = a[0] + .5, x1 = c[0] - .5, z0 = Math.min(a[1], p[1][1]) + .5, z1 = c[1] - .5, nx = 7, nz = n + 2, t = (i, j) => i && j && i < nx && j < nz ? .35 + .28 * Math.sin(i * 2.1 + j * 1.3) : .1, W = (i, j) => { const k = .5 + .5 * Math.sin(i * 1.7 + Math.cos(j * .9 + p[0][1]) * 2.2), q = C('#6f7d42'), e = C('#7d7a48'), h = C('#5f7a38'); return q.map((v, m) => (v * (1 - k) + (j % 3 ? e : h)[m] * k)); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => [x0 + (x1 - x0) * u / nx, H - .35 + t(u, v) + 1.3 * Math.sin(PI * Math.min(1, u / nx * .95)), z0 + (z1 - z0) * v / nz]); D.bidang('atapkebun', P, [0, 1, 0], W(i, j), { uv: P.map(q => [q[0] / 9, q[2] / 9]) }); }
    D.bibir(D.geser(p, -.02), H - .4, H, .3, '#c4c6c4');
    // sisi utara (foto 373-382): lereng rumput dari tanah, lis beton bertepi merah dengan talang gelap, lereng lagi sampai atap; ujungnya tembok beton miring
    const za = p[0][1] + .4, zb = p[2][1] - .4, nl = Math.round((zb - za) / 3.4), lereng = (xa, ya, xb, yb, k0) => { for (let i = 0; i < 3; i++) for (let j = 0; j < nl; j++) { const Y = (u, v) => ya + (yb - ya) * u / 3 + (u % 3 ? .22 * (undi(u, v, za) - .5) : 0), P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => [xa + (xb - xa) * u / 3, Y(u, v), za + (zb - za) * v / nl]), w = C('#5d8034', k0 * (.86 + .3 * undi(i, j, zb))); D.bidang('atapkebun', P, [.5, 1, 0], w, { uv: P.map(q => [q[0] / 9, q[2] / 9]) }); } };
    lereng(-30.6, -.1, -40.8, 4.4, 1); lereng(-42.2, 5.7, -50.2, H + .15, 1.08); const l = D.muka([-40.8, za], [-40.8, zb], 0, 1); D.dinding([[-40.8, za], [-40.8, zb]], 4.2, 4.75, '#d2d3cd', { tutup: false, sisi: 1 }); D.plat([[-40.7, za], [-40.7, zb], [-42.3, zb], [-42.3, za]], 4.75, '#4a4a45'); const [s0, s1] = l.titik(0)[1] < l.titik(l.L)[1] ? [0, l.L] : [l.L, 0], mk = D.muka([-42.2, za], [-42.2, zb], 0, 1); if (mk.N[0] > 0) { mk(0, mk.L, 4.75, 5.35, '#2c2d2b'); mk.kotak(0, mk.L, 5.3, 5.75, .5, '#d6d6d0'); } D.kotak(-40.75, (za + zb) / 2, .34, zb - za, 4.7, 4.92, 0, '#b8402e');
    for (const [z, e] of [[za, -1], [zb, 1]]) { const t0 = z + e * .55, U = [[-49.4, 9.2], [-41, 5.7], [-29.6, .7]], N = [0, 0, e]; for (let i = 0; i < 2; i++) { const [a, ha] = U[i], [b, hb] = U[i + 1]; for (const [zz, m] of [[t0, N], [z, N.map(v => -v)]]) D.bidang('tembok', [[a, -.3, zz], [b, -.3, zz], [b, hb, zz], [a, ha, zz]], m, C('#c9c8c0'), { gelap: [.78, .78, 1, 1] }); D.bidang('tembok', [[a, ha, z], [b, hb, z], [b, hb, t0], [a, ha, t0]], [0, 1, 0], C('#dcdbd4')); } D.dinding(D.sudut(-29.6, z + e * .27, .1, .55), -.3, .7, '#c9c8c0'); }
    const pintu = D.muka([-46.6, za - .57], [-44.8, za - .57], 0, 1), arahPintu = pintu.N[2] < 0 ? pintu : D.muka([-46.6, za - .57], [-44.8, za - .57], 0, -1); arahPintu(0, 1.8, 0, 2.3, '#33363a');
    // kotak putih kembar dengan tandon di atas rumput
    for (const k of n > 6 ? [.22, .5, .78] : [.35, .7]) { const z = p[0][1] + (p[2][1] - p[0][1]) * k; D.kotak(-52.6, z, 3.4, 4.2, H, H + 2.3, 0, '#d8d8d2'); D.kotak(-52.6, z, 3.9, 4.7, H + 2.3, H + 2.45, 0, '#bcbcb6', { bawah: true }); for (const e of [-1, 1]) D.tabung(-53, z + e * .95, .62, H + 2.4, H + 3.9, '#d5d3c8', { n: 10 }); }
  }
  // gudang seng pucat, selokan batu, dan patok kawat di tepi jalan (foto 378-383)
  await K.jeda(); D.kotak(-26.5, 130, 3, 6.5, 0, 2.5, 0, '#c3c8c6', { b: 'seng' }); D.kotak(-26.5, 130, 3.3, 6.8, 2.5, 2.62, 0, '#9ea4a3'); for (const e of [-1, 1]) D.kotak(-22.2, 143 + e * .75, 15, .4, -.2, .22, 0, '#8d8a80'); D.plat([[-29.7, 142.4], [-14.7, 142.4], [-14.7, 143.6], [-29.7, 143.6]], .035, '#3b3d36');
  { let q = null; for (let z = 110; z < 149; z += 3.2) { const x = -1.7 - (z - 100) * .2 - 4.6; if (Math.abs(z - 143) < 1.4) { q = null; continue; } D.kotak(x, z, .12, .12, -.1, .85, 0, '#26282a'); if (q) for (const y of [.4, .75]) D.balok([q[0], y, q[1]], [x, y, z], .02, '#5b5e5c'); q = [x, z]; } }
  return D.jadi();
}

// gedung bundar: cincin beratap panel putih miring keluar, kaca di bawahnya, tugu lonjong dari tengah
async function bundar(K) {
  const D = K.daerah('bundar'), { C, R } = K, n = 48, y0 = LANTAI, P3 = (f, t, y, k = 0) => { const p = f(t), a = Math.atan2(p[1] - PB[1], p[0] - PB[0]); return [p[0] + Math.cos(a) * k, y, p[1] + Math.sin(a) * k]; }, ub = i => i / n * 2 * PI, tepi = t => y0 + 5.5 + .2 * Math.cos(t);
  await K.jeda(); for (let i = 0; i < n; i++) { await K.jeda(); const a = ub(i), b = ub(i + 1), m = (a + b) / 2, N = [Math.cos(m + .3), 0, Math.sin(m + .3)], k = R(.93, 1.05);
    D.bidang('kaca', [P3(LUAR, a, y0, -1.5), P3(LUAR, b, y0, -1.5), P3(LUAR, b, y0 + 3.9, -1.5), P3(LUAR, a, y0 + 3.9, -1.5)], N, C('#1d2326')); if (i % 2 === 0) { const q = P3(LUAR, a, 0, -.7); D.tabung(q[0], q[2], .12, y0 - .1, y0 + 3.9, '#c6c8c8', { n: 6, tutup: false }); const w = P3(LUAR, a, 0, -1.45); D.kotak(w[0], w[2], .12, .12, y0, y0 + 3.9, a, '#d2d3d2', { atap: false }); }
    D.bidang('tembok', [P3(LUAR, a, y0 + 3.9, -2), P3(LUAR, b, y0 + 3.9, -2), P3(LUAR, b, y0 + 3.9, 0), P3(LUAR, a, y0 + 3.9, 0)], [0, -1, 0], C('#8f918f'));
    const A = P3(LUAR, a, y0 + 3.9, 0), B = P3(LUAR, b, y0 + 3.9, 0), E = P3(LUAR, b, tepi(b), .5), F = P3(LUAR, a, tepi(a), .5); D.bidang('bilah', [A, B, E, F], N, C('#565c60', k), { uv: [[i, 0], [i + 1, 0], [i + 1, 1.7], [i, 1.7]] });
    // atap dari tepi luar ke bukaan tengah, berpanel
    for (let j = 0; j < 4; j++) { const f = (t, u) => { const p = P3(LUAR, t, 0, .5), q = P3(DALAM, t, 0, 0); return [p[0] + (q[0] - p[0]) * u, tepi(t) - .9 * u, p[2] + (q[2] - p[2]) * u]; }; D.bidang('granit', [f(a, j / 4), f(b, j / 4), f(b, (j + 1) / 4), f(a, (j + 1) / 4)], [0, 1, 0], C('#e9ebe9', R(.94, 1.03)), { uv: [[i / 2, j / 2], [(i + 1) / 2, j / 2], [(i + 1) / 2, (j + 1) / 2], [i / 2, (j + 1) / 2]] }); }
    const q = (t, y) => { const p = DALAM(t); return [p[0], y, p[1]]; }; D.bidang('kaca', [q(a, y0), q(b, y0), q(b, tepi(b) - .9), q(a, tepi(a) - .9)], [-N[0], 0, -N[2]], C('#2a3236')); }
  // tugu: penampang lonjong, mengecil ke atas; sirip setengah tinggi di sisi utara
  await K.jeda(); const tugu = (c, a, b, y1, k, m) => { const s = 20, e = (t, y) => { const f = 1 - (1 - k) * (y - y0) / (y1 - y0); return [c[0] + Math.cos(t) * a * f, y, c[1] + Math.sin(t) * b * f]; }, lap = Math.round((y1 - y0) / 1.9); for (let j = 0; j < lap; j++) { const u = y0 + (y1 - y0) * j / lap, v = y0 + (y1 - y0) * (j + 1) / lap, w = R(.94, 1.03); for (let i = 0; i < s; i++) { const A = i / s * 2 * PI, B = (i + 1) / s * 2 * PI, N = [Math.cos((A + B) / 2) / a, 0, Math.sin((A + B) / 2) / b], l = Math.hypot(N[0], N[2]); D.bidang('tembok', [e(A, u), e(B, u), e(B, v - .07), e(A, v - .07)], N.map(q => q / l), C('#dde0e0', w)); D.bidang('tembok', [e(A, v - .07), e(B, v - .07), e(B, v), e(A, v)], N.map(q => q / l), C('#7f8585')); } } D.plat(Array.from({ length: s }, (_, i) => { const p = e(i / s * 2 * PI, y1); return [p[0], p[2]]; }), y1, '#9da1a1'); };
  await K.jeda(); tugu([-106.8, 181.9], 1.75, 3.1, y0 + 31, .52); tugu([-105.6, 184.5], 1.5, 2.3, y0 + 13.5, .8); D.tabung(-106.8, 181.9, .05, y0 + 31, y0 + 34.5, '#8a8d8e', { n: 5 });
  // tepi pelataran, dinding penahan, dan lereng rumput
  await K.jeda(); const ring = (r0, y, r1, yy, a, b, bh, w) => { const A = lingkar(PT, r0, a, b, 30), B = lingkar(PT, r1, a, b, 30); for (let i = 0; i < 30; i++) D.bidang(bh, [[A[i][0], y, A[i][1]], [A[i + 1][0], y, A[i + 1][1]], [B[i + 1][0], yy, B[i + 1][1]], [B[i][0], yy, B[i][1]]], [B[i][0] - A[i][0], 6, B[i][1] - A[i][1]], C(w)); };
  await K.jeda(); for (const [r0, y, r1, yy, w] of [[21.4, LANTAI, 24.6, 3.9, '#64833a'], [24.6, 3.9, 28, 1.9, '#5a7a34'], [28, 1.9, 31.8, -.08, '#54702f']]) { ring(r0, y, r1, yy, TG + 28, TG + 295, 'rumput', w); const k = r => 21.4 + (r - 21.4) * .48; ring(k(r0), y, k(r1), yy, TG - 65, TG - 28, 'rumput', w); } // di belakang naungan sepeda lerengnya lebih curam
  { const q = (r, y) => { const p = lingkar(PT, r, TG - 65, TG - 65, 1)[0]; return [p[0], y, p[1]]; }, a = (TG - 65) * PI / 180; for (const e of [-1, 1]) D.bidang('tembok', [q(21.4, LANTAI + .3), q(32, .3), q(32, -.3), q(21.4, -.3)], [-Math.sin(a) * e, 0, Math.cos(a) * e], C('#cfcec7')); }
  await K.jeda(); const bibir = (r, a, b, h, w, wr) => { const A = lingkar(PT, r, a, b, 26), B = lingkar(PT, r + w, a, b, 26); for (let i = 0; i < 26; i++) { const y1 = LANTAI + h, q = (p, y) => [p[0], y, p[1]], o = [A[i][0] - PT[0], 0, A[i][1] - PT[1]]; D.bidang('tembok', [q(A[i], y1), q(A[i + 1], y1), q(B[i + 1], y1), q(B[i], y1)], [0, 1, 0], C(wr)); D.bidang('tembok', [q(A[i], LANTAI), q(A[i + 1], LANTAI), q(A[i + 1], y1), q(A[i], y1)], o.map(v => -v), C(wr, .86)); D.bidang('tembok', [q(B[i], LANTAI - .4), q(B[i + 1], LANTAI - .4), q(B[i + 1], y1), q(B[i], y1)], o, C(wr, .8)); } };
  await K.jeda(); bibir(20.8, TG + 28, TG + 95, .45, .7, '#d9d9d3', [.36, .055, .03]); bibir(20.8, TG - 95, TG - 28, .45, .7, '#d9d9d3', [.36, .055, .03]);
  // tangga beton lebar: anak tangganya rata dari pipi ke pipi, pipinya tembok putih miring bertepi merah
  { const n = K.hp ? 12 : 24, [m0, m1] = TGa, U = [Math.cos(TGr), 0, Math.sin(TGr)], q = (m, e, y) => { const p = keTangga(m, e); return [p[0], y, p[1]]; }; for (let i = 0; i < n; i++) { const a = m0 + (m1 - m0) * i / n, b = m0 + (m1 - m0) * (i + 1) / n, y = LANTAI * (1 - i / n), z = LANTAI * (1 - (i + 1) / n), k = .94 + .1 * undi(i, 3); D.bidang('tembok', [q(a, -TGw, y), q(a, TGw, y), q(a, TGw, z), q(a, -TGw, z)], U, C('#5c5a54', k)); D.bidang('tembok', [q(a, -TGw, z), q(a, TGw, z), q(b, TGw, z), q(b, -TGw, z)], [0, 1, 0], C('#a9a79e', k)); }
    await K.jeda(); for (const e of [-1, 1]) { const S = [-Math.sin(TGr) * e, 0, Math.cos(TGr) * e], a = e * TGw, b = e * (TGw + .9), t = [[m0 - .6, LANTAI + .95], [m0 + 1, LANTAI + .95], [m1 + .6, .95]]; for (let i = 0; i < 2; i++) { const [m, h] = t[i], [o, g] = t[i + 1]; for (const [d, N] of [[a, S.map(v => -v)], [b, S]]) D.bidang('tembok', [q(m, d, -.2), q(o, d, -.2), q(o, d, g), q(m, d, h)], N, C('#dfdfda')); D.bidang('tembok', [q(m, a - e * .08, h), q(o, a - e * .08, g), q(o, b + e * .08, g), q(m, b + e * .08, h)], [0, 1, 0], C([.36, .055, .03])); } D.bidang('tembok', [q(m1 + .6, a, -.2), q(m1 + .6, b, -.2), q(m1 + .6, b, .95), q(m1 + .6, a, .95)], U, C('#dfdfda'));
      // rumput mengisi sela pipi tangga dan lereng bukit
      const l = lingkar(PT, e > 0 ? 31.8 : 26.4, TG + e * 28, TG + e * 28, 1)[0], o = lingkar(PT, 21.4, TG + e * 28, TG + e * 28, 1)[0]; D.bidang('rumput', [[o[0], LANTAI, o[1]], q(m0, b, LANTAI), q(m1 + .4, b, .1), [l[0], -.08, l[1]]], [0, 1, 0], C('#5a7a34')); } }
  // pot tanaman besar dan papan merah kecil di pelataran
  await K.jeda(); for (const a of [180, 198, 216, 236]) { await K.jeda(); const p = lingkar(PT, 17.6, a, a, 1)[0]; D.tabung(...p, .75, LANTAI, LANTAI + .7, '#8b8d8a', { n: 12, r1: 1 }); } { const p = keTangga(17.6, -7); D.kotak(...p, .12, 2.6, LANTAI + .3, LANTAI + 1.5, TGr, '#b3282c'); }
  return D.jadi();
}

// benda yang terlihat dari jalan di foto 299-435: kanopi motor dan pelataran di timur jalan asrama, naungan sepeda dan gedung seng di
// parkiran Techno Park, gardu listrik, teratai, serta tembok dan rumah kampung di utara jalan selatan (z > 100; sisanya di timur.js)
async function benda(T, K) {
  const D = K.daerah('bendatengah'), F = fasad(T, D, K), { hp, C } = K;
  // kanopi motor menerus, tiang merah tua di belakang (foto 299-308), lalu undakan lebar dan pelataran berbangku
  await K.jeda(); F.kanopimotor([-94, 25], [-150, 25]); F.kanopimotor([-153.6, 25], [-186.5, 25]);
  for (let i = 0; i < 4; i++) D.kotak(-90.4, 25.6 + i * 1.7, 5, 1.7, -.1, .16 + i * .15, 0, ['#77766f', '#827f78'][i % 2]); D.kotak(-93.05, 27.4, .35, 6.8, -.1, .85, 0, '#96938a'); D.kotak(-87.75, 27.4, .35, 6.8, -.1, .85, 0, '#96938a');
  { const f = F.depan([-94.2, 21.4], [-93, 21.4]); D.tabung(-93.6, 21.5, .04, 0, 2.6, '#8f9394', { n: 6 }); F.papan(f, 0, 1.2, 1.9, 2.3, { teks: ['KELUAR'], latar: '#2f7a4a', warna: '#eef2ec' }, { tebal: .04, mulai: 0 }); }
  await K.jeda(); for (const x of [-82, -74, -66, -59]) { D.kotak(x, 26.6, 1.8, .45, .42, .5, 0, '#3f6fa3', { bawah: true }); for (const e of [-.7, .7]) D.kotak(x + e, 26.6, .1, .4, 0, .42, 0, '#33363a'); }
  for (const [x, z] of [[-130, 24.2], [-113, 24.2], [-87, 24.4], [-70.4, 25.4], [-160, 24.2]]) ['#2f62a3', '#b5372b', '#c9a02f'].forEach((w, i) => F.tong(x + i * .62, z, w));
  for (const x of [-176, -141, -100]) F.rambu(x, 21.3, PI, 'larangparkir');
  // bak pengolahan limbah berpagar pipa krem
  await K.jeda(); F.pagarpipa([[-57.6, 26.7], [-46.4, 26.7], [-46.4, 33.4], [-57.6, 33.4], [-57.6, 26.7]], { h: 1.05, warna: '#cfc6a6', jarak: 1.9, baris: 3 }); { const f = F.depan([-57.6, 26.6], [-56, 26.6]); F.papan(f, 0, 1.6, 1.1, 1.75, { teks: ['IPAL'], latar: '#e6e4da', warna: '#33506e' }, { tebal: .04, mulai: 0 }); }
  // pos jaga di sisi asrama: berkaki, panel oranye, jendela lebar, atap seng
  posKaki(D, F, K, -186.5, 9.6, PI / 2, { s: 2.5, kaki: .35, panel: '#b0492c', kusen: '#dedcd2' });
  // pagar kawat galvanis di rumput tepi asrama, terputus di mulut gangnya (foto 299-308)
  await K.jeda(); for (const [a, b] of [[-184.4, -162.4], [-157.6, -128.4], [-123.6, -94.6]]) F.pagarkawat([[a, 12.7], [b, 12.7]], 1.75, { jarak: 2.5, warna: '#b9bdbb', kawat: '#b3b8b6', palang: [.08, 1] });
  // gudang listrik di seberang pelataran: pintu gelap di kedua ujungnya
  await K.jeda(); { const p = D.sudut(-85.5, 9.4, 7.4, 4.6, 0); F.sisi(p).forEach(f => { if (f.L < 6) { f(f.L / 2 - .95, f.L / 2 + .95, .1, 2.25, '#3b3d3f', { maju: .05 }); f(f.L / 2 - .02, f.L / 2 + .02, .1, 2.25, '#8b8e8f', { maju: .06 }); } }); }
  // naungan sepeda beratap merah dan gedung berpanel di bawah pohon parkiran Techno Park (foto 398-405)
  await K.jeda(); F.kanopimotor([-113.4, 214.9], [-100, 214.3], { dalam: 2.9, h: 2.4, naik: .35, jarak: 3.3, tiang: '#a8382e', atap: '#6b4a44', pagar: false }); D.kotak(-106.7, 214.3, 13.2, .14, 0, 2.35, -.045, '#d9dad6'); { const f = F.depan([-100.2, 214.5], [-113.2, 215.1]), m = f.N[2] > 0 ? f : F.depan([-113.2, 215.1], [-100.2, 214.5]); for (let y = .3; y < 2.3; y += .34) m(0, m.L, y, y + .04, '#a3a6a4', { maju: .02 }); F.papan(m, m.L * .55, m.L * .9, 1.2, 2, { teks: ['TECHNO PARK'], latar: '#b5372b', warna: '#f1efe8' }, { tebal: .04, mulai: .02 }); }
  { const p = [[-79.4, 229.6], [-90.6, 221], [-86, 215], [-74.6, 223.8]]; D.dinding(p, 0, 3.1, '#d3d4d0'); for (const f of F.sisi(p)) { F.panel(f, .1, f.L - .1, .2, 3, { w: 1.3, h: 1.4, warna: '#d3d5d3' }); if (f.L > 9) { F.pintu(f, f.L * .3, { lebar: 1.6 }); F.jajar(f, 3, 1.5, 1, 2.2, { a: f.L * .45, bagi: 2 }); } } D.limas(p, 3.1, .9, '#8d9192', { b: 'seng', lebih: .5 }); D.kotak(-93.4, 219.6, 1.8, 1.8, 0, 2.3, .6, '#d9d7ce'); D.limas(D.sudut(-93.4, 219.6, 1.8, 1.8, .6), 2.3, .7, '#a8382e', { lebih: .35 }); }
  D.plat([[31.6, -9.8], [31.6, -5.4], [34.6, -5.4], [34.6, -9.8]].map(a => keTangga(...a)), .033, '#a8873f', { b: 'hias' });
  // batu peringatan cokelat dan pot di kaki tangga, bola lampu di hutan
  await K.jeda(); { const p = keTangga(30.6, 6.2); D.kotak(...p, .5, 1.5, 0, 1.35, TGr, '#7a4a38'); D.kotak(...p, 1, 2.2, 0, .3, TGr, '#5d5a54'); for (const e of [-8.4, -5.8, 8.6]) F.potpalem(...keTangga(30.4, e)); const t = keTangga(30.4, 11.4), f = F.depan(...(q => [q, [q[0] + .8, q[1] + .55]])(t)); F.papan(f, 0, .95, .1, 2.5, { teks: ['P'], latar: '#b5372b', warna: '#f1efe8' }, { tebal: .18, mulai: 0 }); }
  for (const [x, z] of [[-131.4, 214.6], [-135.6, 220], [-97.4, 216.2], [-79.2, 239], [-134, 243], [-122, 250.6]]) if (!diJalan(x, z, .3)) F.bola(x, z, 2.5);
  // gardu tiang berpasangan di tepi kolam dan di tikungan (foto 423, 392)
  await K.jeda(); for (const [x, z, r] of [[-195.4, 187.4, PI / 2], [-68.6, 250.4, 2.7]]) { const c = Math.cos(r), s = Math.sin(r); for (const e of [-1.15, 1.15]) D.tabung(x + c * e, z + s * e, .17, -.2, 10.5, '#a29d93', { n: 8, r1: .11 }); for (const y of [9.9, 8.7, 4.6]) D.balok([x - c * 1.7, y, z - s * 1.7], [x + c * 1.7, y, z + s * 1.7], .14, '#6f7072'); D.kotak(x, z, 1.15, .85, 4.7, 6.1, r, '#7d8587', { bawah: true }); D.kotak(x - c * 1.15 , z - s * 1.15, .55, .45, 1.5, 2.6, r, '#8d9294', { bawah: true }); }
  // daun teratai di ujung barat kanal (foto 432-435)
  await K.jeda(); for (let i = 0; i < (hp ? 70 : 480); i++) { const x = -193 + 12 * undi(i, 1), z = 47.4 + 21 * undi(i, 2) ** 1.3, r = (hp ? .5 : .26) + .3 * undi(i, 3); if (!K.dalam(KANAL, x, z) || !K.dalam(KANAL, x + .5, z)) continue; D.plat(Array.from({ length: 6 }, (_, k) => [x + Math.cos(k * 1.047) * r, z + Math.sin(k * 1.047) * r]), .012 + .01 * undi(i, 4), ['#4f7a3c', '#5f8a46', '#3f6a35', '#76923f'][i % 4]); }
  // lampu jalan pipa tipis berleher miring, di sisi tembok jalan selatan dan di trotoar kolam (foto 374-392, 418-435)
  await K.jeda(); for (const [g, d, a, b] of [[JALAN.selatan[0], -4.6, 104, 246], [JALAN.kolam[0], -(JALAN.kolam[1] / 2 + .55), 52, 222]]) { let sisa = 6; const G = geserGaris(g, d); for (let i = 1; i < G.length; i++) { const [p, q] = [G[i - 1], G[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; for (; sisa < l; sisa += 24) { const x = p[0] + (q[0] - p[0]) * sisa / l, z = p[1] + (q[1] - p[1]) * sisa / l; if (z < a || z > b || diJalan(x, z, .3)) continue; D.tabung(x, z, .055, 0, 5.4, '#a3a7a5', { n: 6, tutup: false }); D.balok([x, 5.4, z], [x - n[0] * .8, 6.4, z - n[1] * .8], .06, '#a3a7a5'); D.balok([x - n[0] * .7, 6.35, z - n[1] * .7], [x - n[0] * 1.3, 6.7, z - n[1] * 1.3], .2, '#3a3c3e', { h: .07 }); } sisa -= l; } }
  // papan larangan di tepi hutan dan patok kuning di jalan setapak
  await K.jeda(); { const x = -21.4, z = 170; D.balok([x, 0, z], [x, 1.9, z], .07, '#c9c9c4'); F.papan(F.depan([x - .3, z - .6], [x - .1, z + .6]), 0, 1.2, 1.2, 1.9, { teks: ['DILARANG', 'MEMANCING'], latar: '#e6e4da', warna: '#a8322c' }, { tebal: .04, mulai: 0 }); }
  for (const [x, z] of [[-48.6, 230], [-50.2, 230.8], [-51.8, 231.6]]) if (!diJalan(x, z, .3)) D.tabung(x, z, .09, 0, .9, '#c9a02f', { n: 7 });
  await kampung(D, F, K); const G = await D.jadi(); return F.pasang(G);
}

// tembok panel dan rumah di baliknya, urut dari z 103 sampai tikungan (foto 379-396)
async function kampung(D, F, K) {
  const S = JALAN.selatan[0], garis = geserGaris(S, -5.5), W = z => { let i = 1; while (i < garis.length - 1 && garis[i][1] < z) i++; const [a, b] = [garis[i - 1], garis[i]], t = (z - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, z]; }, R = (z0, z1, o) => rumahTepi(D, F, K, W(z0), W(z1), o);
  // tembok lamanya berhenti di z 165 (buildings.js); ini sambungannya sampai lewat tikungan
  await K.jeda(); { const p = [[-10, 165], ...garis.filter(q => q[1] > 172 && q[1] < 262)]; D.pagar(p, 2.05, '#a9a59b', '#b9b5aa', { jarak: 2.4, t: .16 }); if (!K.hp) for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * .075, (b[0] - a[0]) / l * .075]; for (const y of [.42, .83, 1.24, 1.65]) D.balok([a[0] + n[0], y, a[1] + n[1]], [b[0] + n[0], y, b[1] + n[1]], .02, '#77736a'); D.balok([a[0] + n[0] * 2, 1.32, a[1] + n[1] * 2], [b[0] + n[0] * 2, 1.32, b[1] + n[1] * 2], .035, '#dcdbd6'); } }
  // rumah berlis putih, lalu gudang bata tertutup rambatan
  await K.jeda(); R(103.6, 111.4, { d: 7, h: 4.4, warna: '#d6d2c8', atap: '#7d7a74', isi: f => { f(0, f.L, 0, 3.2, '#8f8778'); F.jajar(f, 2, 1.2, 2.5, 3.5, { bagi: 2 }); } });
  // tembok plester cokelat tinggi dan rumah hitam tiga lantai berpipa putih (foto 380)
  await K.jeda(); R(118.4, 128, { d: 9, h: 8.6, warna: '#8b7962', atap: '#6b655c', isi: f => { for (const [u, v] of [[4.1, 2.6], [4.7, 2.6], [4.1, 3], [4.7, 3]]) f(u, u + .42, v, v + .28, '#d3cfc4'); f(f.L - 2.6, f.L - .2, 7.7, 8.6, '#d0ccc2'); for (let i = 0; i < 9; i++) { const u = undi(i, 5) * f.L * .9; f(u, u + .5 + undi(i, 6), 2 + undi(i, 7) * 3, 8.4, '#7d6c57', { maju: .02 }); } } });
  await K.jeda(); R(128, 137.2, { d: 9, h: 8.4, warna: '#2b2d30', atap: '#4a4a48', isi: f => { for (const u of [.12, f.L - .15]) f.kotak(u - .07, u + .07, .3, 8.4, .12, '#dcdcd8'); f(0, f.L, 8.05, 8.4, '#8f8d88'); f.kotak(1, 2.3, 4.9, 6.2, .05, '#4d4f50'); f(1.1, 2.2, 5, 6.1, '#101214', { maju: .06 }); for (const [u, a, b] of [[3.9, 5, 7.2], [3.9, 1.6, 3.4], [7.2, 5.2, 7.2]]) { f(u, u + .75, a, b, '#5a6264'); if (!K.hp) for (let y = a; y < b - .05; y += .37) for (const e of [0, .37]) f(u + e + .03, u + e + .34, y + .03, y + .34, '#93a0a2', { b: 'kaca', maju: .05 }); } } });
  // deret rumah genteng rendah, tembok bata berambatan, dan bengkel bata dua lantai berbalkon (foto 382-385)
  await K.jeda(); R(138.4, 143.6, { d: 8, h: 2.9, warna: '#a59c8c', atap: '#7a4a38', limas: 1.7, pelana: 0 }); R(144.4, 150, { d: 8, h: 3.1, warna: '#8b8578', atap: '#6d4436', limas: 1.8, pelana: 0 });
  await K.jeda(); R(151, 167, { d: .3, h: 3.5, warna: '#86604e', b: F.BATA, atap: '#5e4a40' });
  await K.jeda(); R(168, 176.4, { mundur: 2.6, d: 8, h: 6, warna: '#8a5c49', b: F.BATA, atap: '#54504c', isi: f => { f(0, f.L, 3, 5.7, '#3b352f'); F.jajar(f, 4, 1.5, 3.9, 5.3, { bagi: 2, kusen: '#8f8d86' }); f.kotak(0, f.L, 2.75, 3, 1.2, '#6d6a64'); for (const y of [3.4, 3.8]) D.balok(F.L3(f, 0, 1.15, y), F.L3(f, f.L, 1.15, y), .05, '#4b4642'); f.kotak(-.4, f.L + .3, 5.85, 5.97, 1.7, '#4f5152', { b: 'seng' }); F.jajar(f, 3, .8, 2.2, 2.7, { bagi: 1, kusen: '#c9c5ba' }); } });
  R(176.4, 182.4, { mundur: 1.4, d: 8, h: 7.2, warna: '#93806a', atap: '#6b655c', isi: f => f(0, f.L, 0, 3.4, '#7d5646', { b: F.BATA }) });
  // bata tua tiga lantai berjendela putih (foto 385-386)
  await K.jeda(); R(183.6, 191.4, { d: 9, h: 6.6, warna: '#94796a', b: F.BATA, atap: '#5d5a55', isi: f => { f(0, f.L, 0, 6.2, '#8f7a68'); for (let i = 0; i < 9; i++) { const u = undi(i, 31) * (f.L - 1.4), v = undi(i, 32) * 5; f(u, u + .5 + undi(i, 33), v, v + .5 + undi(i, 34), '#85604f', { b: F.BATA, maju: .04 }); } F.jajar(f, 3, .55, 3.6, 4.9, { bagi: 1, kusen: '#cfc8b8' }); f(0, f.L, 3, 3.15, '#a39a8c', { maju: .045 }); } });
  // rumah cat biru kelabu berpipa putih (foto 386)
  await K.jeda(); R(191.4, 202, { d: 15, h: 9, warna: '#8996a4', atap: '#7d7c78', isi: f => { for (const u of [.2, 6.2, 7.6, 10.2]) if (u < f.L - .2) f.kotak(u - .06, u + .06, .2, 8.8, .12, '#dcdcd8'); for (const [u, v] of [[2.2, 4.6], [4.1, 4.6], [8, 4.8], [2.8, 7]]) { f(u - .1, u + 1.5, v - .1, v + 1.5, '#b9bec2'); f(u, u + 1.4, v, v + 1.4, '#23282c', { b: 'kaca', maju: .05 }); for (const y of [.45, .9]) f(u, u + 1.4, v + y, v + y + .06, '#c9ccce', { maju: .06 }); } for (let i = 0; i < 9; i++) f(2.2 + i * .34 + (i > 5 ? 3 : 0), 2.4 + i * .34 + (i > 5 ? 3 : 0), 3.1, 3.3, '#3b444c'); f(0, f.L, 0, 1, '#7b8691'); } });
  // gedung putih kusam tiga lantai, lantai atasnya terbuka (foto 386-388)
  await K.jeda(); R(202.4, 219, { d: 14, h: 10.4, warna: '#d3d1c9', atap: '#8d8a83', isi: f => { const n = 6, w = f.L / n; f(0, f.L, 7, 9.9, '#33342f'); f.kotak(0, f.L, 6.7, 7, .5, '#c9c7bf'); f.kotak(-.2, f.L + .2, 9.9, 10.4, .8, '#c4c2ba'); f.kotak(0, f.L, 7, 7.9, .14, '#bfbdb5'); for (let i = 0; i <= n; i++) f.kotak(Math.max(0, i * w - .2), Math.min(f.L, i * w + .2), .2, 9.9, .32, '#dcdad3');
    for (let i = 0; i < n; i++) { const a = i * w + .8, b = (i + 1) * w - .8; if (i % 3 !== 2) F.jendela(f, a, b, 4.3, 5.5, { bagi: 5, kusen: '#8fa3ad', kaca: '#4f6b78', tirai: 0 }); f(a, b, 2.6, 3.3, '#8b877c'); if (!K.hp) for (let u = a; u < b - .2; u += .34) f(u + .05, u + .27, 2.68, 3.2, '#4d4b45', { maju: .045 }); } for (let i = 0; i < 26; i++) { const u = undi(i, 11) * (f.L - 2), v = undi(i, 12) * 6; f(u, u + .5 + 1.4 * undi(i, 13), v, v + .3 + 1.5 * undi(i, 14), ['#a9a69c', '#bcb9b0', '#8f8b80'][i % 3], { maju: .018 }); } } });
  // sesudah tikungan: tembok blok, rumah genteng, lalu dua rumah modern putih dan oranye (foto 390-395)
  const luar = geserGaris(S, -10.5), pada = x => { let i = 1; while (i < luar.length - 1 && luar[i][0] > x) i++; const [a, b] = [luar[i - 1], luar[i]], t = (x - a[0]) / (b[0] - a[0]); return [x, a[1] + (b[1] - a[1]) * t]; }, Q = (x0, x1, o) => rumahTepi(D, F, K, pada(x0), pada(x1), o);
  await K.jeda(); Q(-33, -43, { d: 8, h: 3.2, warna: '#b9b2a4', atap: '#8a4f3a', limas: 2 }); Q(-45, -55, { d: 9, h: 3.2, warna: '#c9c4b8', atap: '#7a4536', limas: 2.1 });
  await K.jeda(); Q(-58, -68.6, { d: 11, h: 6.8, warna: '#dfe0dd', atap: '#a7a6a1', isi: f => { f(f.L * .5, f.L * .66, 0, 7, '#8d9296'); f.kotak(f.L * .66, f.L, 0, 7.3, .7, '#e6e6e2'); f(f.L * .55, f.L * .6, 3.4, 6.2, '#262c30', { b: 'kaca', maju: .05 }); F.jendela(f, 1.4, 3, 4, 5.6, { bagi: 2, kusen: '#e9e9e5' }); f(0, f.L, 3.1, 3.2, '#a9aaa6'); } });
  await K.jeda(); Q(-69.6, -80, { d: 11, h: 6.4, warna: '#e1ddd3', atap: '#7a4a3a', limas: 1.6, isi: f => { for (const u of [.2, f.L * .42]) f.kotak(u, u + 1.9, 0, 6.9, .6, '#c77a48'); F.jendela(f, 2.6, 4, 4, 5.6, { bagi: 2 }); f.kotak(f.L * .62, f.L, 3.2, 3.45, 1.2, '#8a5a42'); F.jendela(f, f.L * .68, f.L - .5, 3.9, 5.7, { bagi: 3 }); f.kotak(f.L * .6, f.L + .2, 6, 6.2, 1.3, '#5a4a42'); } });
  await K.jeda(); Q(-82, -90, { d: 9, h: 3.1, warna: '#b3a893', atap: '#5f4034', limas: 2.2 }); F.menara(-52, 283, { h: 34 });
}

// pagar kawat, pondok, gawang, pematang kolam
async function kebun(K) {
  const D = K.daerah('kebun'), { R } = K, AB = '#6f7476';
  await K.jeda(); const kawat = (p, h = 2) => { for (let i = 0; i < p.length - 1; i++) { const [a, b] = p[i], [c, d] = p[i + 1], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 2.6)); for (let k = 0; k <= n; k++) D.tabung(a + (c - a) * k / n, b + (d - b) * k / n, .035, -.1, h + R(-.06, .06), AB, { n: 4, tutup: false }); for (const y of [.35, h * .6, h - .1]) D.balok([a, y, b], [c, y, d], .02, AB); } };
  await K.jeda(); kawat([[-143, 34], [-143, 82], [-92, 82]]); kawat([[-129.5, 82], [-131, 114]], 1.6); kawat([[-122, 89], [-93, 92]], 1.6); kawat([[-92, 82], [-95.5, 128], [-126, 127]], 1.6);
  // gawang besar menghadap sumbu lapangan, dan gawang kecil di tengah
  await K.jeda(); const gawang = (x, z, arah, w, h) => { const c = '#dfe0dd'; for (const e of [-w / 2, w / 2]) { D.tabung(x, z + e, .06, 0, h, c, { n: 6 }); D.balok([x, h, z + e], [x + arah * 1.5, .1, z + e], .05, c); } D.balok([x, h, z - w / 2], [x, h, z + w / 2], .11, c); };
  await K.jeda(); gawang(-137, 57, -1, 7.3, 2.44); gawang(-56, 57, 1, 7.3, 2.44); gawang(-101, 66, 1, 3.4, 1.9);
  // pondok: [x, z, lebar, panjang, tinggi, puncak, warna, bahan, putar]
  await K.jeda(); for (const [x, z, w, d, h, t, c, b, r] of [[-125, 87, 4.4, 6.4, 2.6, .5, '#e3e4e2', 'seng', 0], [-126.4, 96, 6, 7.4, 2.7, 2, '#b5673f', 'genteng', 0], [-118.8, 115, 3.6, 4.4, 2, 1, '#a88672', 'genteng', 0], [-106.4, 141.6, 5.4, 9.4, 2.7, 1.7, '#7d3a34', 'genteng', -.4], [-137.8, 157.6, 5, 5, 2.6, 2.2, '#b5673f', 'genteng', .5], [-151, 188, 5.6, 5, 2.8, 1.4, '#b9bab6', 'seng', 0], [-43, 53, 9.6, 5, 2.7, .7, '#8a4a40', 'seng', 0]]) { await K.jeda(); const p = D.sudut(x, z, w, d, r); D.limas(p, h, t, c, { b, lebih: .5 }); for (const q of D.geser(p, -.15)) D.kotak(...q, .16, .16, -.3, h, r, '#8f7a62', { atap: false }); if (h > 2.5 && b === 'genteng') D.dinding(D.geser(p, -.2), 0, .9, '#a99c8a', { lewat: [0] }); }
  // pematang kolam dari karung dan beton pucat
  await K.jeda(); for (const p of PEMATANG) for (let i = 0; i < p.length - 1; i++) { await K.jeda(); const [a, b] = p[i], [c, d] = p[i + 1], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 2.2)), r = Math.atan2(d - b, c - a); for (let k = 0; k < n; k++) { const t = (k + .5) / n; const lb = R(1, 1.35), tg = R(.16, .3), pt = r + R(-.05, .05), X = a + (c - a) * t, Z = b + (d - b) * t; if (K.hp) { D.kotak(X, Z, L / n + .06, lb, -.5, tg, pt, ['#b9b5a9', '#a8a294', '#c6c3b8'][k % 3]); continue; }
    // pasangan batu kali: alas semen dan batu yang besar, tinggi, dan warnanya berbeda-beda
    D.kotak(X, Z, L / n + .5, 1.16, -.5, .17, r, '#9a968b'); for (let m = 0; m < 12; m++) { const h = j => { const v = Math.sin((k + 1) * 12.9 + m * 78.2 + i * 37.7 + j * 9.1 + a) * 43758.5; return v - Math.floor(v); }, u = ((m % 4) + .5 + ((m / 4 | 0) % 2 ? .25 : -.1)) / 4 * L / n - L / n / 2 + (h(1) - .5) * .1, v = ((m / 4 | 0) - 1) * .36 + (h(2) - .5) * .06, cs = Math.cos(r), sn = Math.sin(r), y = .2 + .05 * h(4), w = ['#89847a', '#96908a', '#7a766e', '#8c8376', '#9c988e'][Math.floor(h(5) * 5)], B = Array.from({ length: 7 }, (_, j) => { const g = j / 7 * 2 * PI + (h(j + 20) - .5) * .5, q = .8 + .32 * h(j + 30), p = u + Math.cos(g) * .33 * q, o = v + Math.sin(g) * .185 * q; return [X + p * cs - o * sn, Z + p * sn + o * cs]; });
      D.dinding(B, .08, y, w); D.plat(B, y, w); } } }
  // tempat minum air biru di pinggir lapangan (terlihat di rekaman 18 Agustus)
  await K.jeda(); for (const z of [47, 66.6]) D.kotak(-49.6, z, 2.4, 1.2, 0, 1, .1, '#3d8fc0');
  await pelengkap(D, K, 'tengah'); return D.jadi();
}

async function pohon(K, tanam, hp) {
  const { R, tebar, keGaris, dalam } = K, S = JALAN.selatan[0], jalan = (x, z) => keGaris(S, x, z) < 6.4 || Math.abs(x + 200) < 4.6 || diJalan(x, z, 1.8), kaki = [keTangga(8, 13), keTangga(35.4, 15), keTangga(35.4, -15), keTangga(8, -13)], seng = (x, z) => x > -116 && x < -98 && z > 211 && z < 222 || dalam([[-78, 233], [-94, 221], [-86, 212], [-71.6, 223]], x, z), lapanganbtp = [[-133, 206], [-118, 216.5], [-98, 222], [-88, 228], [-84, 238], [-90, 247], [-120, 226], [-131, 224]];
  const taman = (x, z) => Math.hypot(x - PT[0], z - PT[1]) < 32 || dalam(kaki, x, z) || dalam(lapanganbtp, x, z) || seng(x, z), gedung = (x, z) => x > -82 && x < -27 && z > 91 && z < 170, air = (x, z) => dalam(KOLAM, x, z) || dalam(KANAL, x, z) || PEMATANG.some(p => keGaris(p, x, z) < 2), lot2 = (x, z) => dalam([[-139.6, 237.4], [-130, 244.6], [-140.4, 257.6], [-149.4, 250.6]], x, z) || keGaris([[-134.6, 232], [-125, 239.5], [-113, 249]], x, z) < 3.4, no = (x, z) => lot2(x, z) || jalan(x, z) || taman(x, z) || gedung(x, z) || air(x, z);
  await K.jeda(); const hijau = (a = .3, b = .52) => { const k = R(a, b); return [k * R(.84, 1.06), k, k * R(.74, .94)]; }, W = (L, a, b, c, d) => L.map(([x, z]) => [x, z, R(a, b), R(0, 6.28), hijau(c, d), 0]), aman = (L, s = 1.4) => L.filter(p => !diJalan(p[0], p[1], s));
  // hutan rapat dan gelap di timur dan selatan bukit, sampai tikungan (foto 382-416)
  await K.jeda(); const rimba = [[[-140, 176], [-148, 214], [-160, 236], [-196, 234], [-190, 226], [-172, 226], [-150, 212], [-132, 240], [-128, 262], [-120, 288], [-108, 262], [-94, 240], [-60, 228], [-38, 216], [-24, 196], [-16, 172], [-34, 170], [-82, 172], [-86, 160], [-96, 166], [-126, 162]]], btp = [[[-137, 208], [-150, 212], [-172, 226], [-186, 231], [-165, 243], [-154, 247], [-146, 238], [-139, 228], [-134, 221]], [[-121, 231], [-131, 229], [-136, 236], [-141, 250], [-150, 258], [-140, 268], [-118, 280], [-106, 278], [-98, 262], [-96, 252]]], besar = [...rimba.flatMap(p => tebar(p, 6.6, no)), ...btp.flatMap(p => tebar(p, 6, no))], bawah = [...rimba, ...btp].flatMap(p => tebar(p, 6.8, no));
  // tepi jalan selatan: satu dua pohon renggang sampai z 148, lalu tepi hutan
  await K.jeda(); const tepi = [[-16.8, 131.6], [-20.6, 124], [-23.4, 111], [-19.4, 139]], tepihutan = tebar([[-15.6, 150], [-19.6, 178], [-25, 206], [-32, 206], [-30, 150]], 5.2, no), utara = tebar([[-80, 83.5], [-49, 83.5], [-49, 92], [-80, 92]], 4.6), pagar = [...tebar([[-97, 109], [-81, 109], [-81, 122], [-99, 126]], 7, no), ...tebar([[-150, 118], [-104, 130], [-122, 148], [-138, 158], [-154, 156], [-158, 146], [-150, 138]], 8.4, no).filter(() => R(0, 1) < .55)];
  // satu deret pohon bertajuk lebar di tepi belakang trotoar kolam (foto 418-435), dan deret lama di seberangnya
  await K.jeda(); const D2 = geserGaris(JALAN.kolam[0], -(JALAN.kolam[1] / 2 + 2.3)), titik = z => { let i = 1; while (i < D2.length - 1 && D2[i][1] < z) i++; const [a, b] = [D2[i - 1], D2[i]], t = (z - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, z]; }, jalur = [], seberang = []; for (let z = 50; z < 222; z += 6.6) if (Math.abs(z - 187.4) > 3) jalur.push(titik(z + R(-.8, .8))); for (let z = 28; z < 230; z += 6.2) if (R(0, 1) < .85) { const p = [-205.4 + R(-.3, .3), z + R(-1.4, 1.4)]; if (!diJalan(...p, .5)) seberang.push(p); }
  // di balik kanopi motor: semak dan pohon muda rapat; di pelatarannya pohon besar dan pinus (foto 299-312)
  await K.jeda(); const belakang = [], semak = []; for (let x = -192; x < -96; x += 4.6) if (R(0, 1) < .88) belakang.push([x + R(-1.2, 1.2), 29.6 + R(-1.6, 2.4)]); for (let x = -192; x < -95; x += 3) semak.push([x + R(-.8, .8), 27.6 + R(-.6, 1.4)]);
  const teduh = [[-85, 28.6], [-79.4, 24.6], [-76, 30.4], [-69.6, 28.4], [-65, 24.4], [-60.6, 30.6], [-44.6, 24.4], [-41, 28.6]], pinus = [[-96, 31], [-90.4, 35], [-82.4, 30.6], [-72.4, 24.4], [-67.4, 31.4], [-56, 24.6], [-51.6, 24.4], [-150, 32], [-112, 33.4]];
  await K.jeda(); const bibit = []; for (let x = -190; x < -134; x += 6.8) for (let z = 50; z < 140; z += 6.6) { const X = x + R(-.7, .7), Z = z + R(-.7, .7); if (!air(X, Z) && X > -178 + (Z > 101 ? -20 : 0) && !(X > -143 && Z < 84) && Math.hypot(X + 146, Z - 95) > 7 && Math.hypot(X + 126, Z - 92) > 8 && R(0, 1) < (Z > 98 ? .2 : .7)) bibit.push([X, Z]); }
  // gulma tinggi di antara trotoar dan kolam, gelagah di tepi kanal
  await K.jeda(); const gelagah = [[-182.4, 56], [-181, 60], [-183.4, 66], [-185, 73], [-186, 82], [-185.4, 92], [-190.6, 71], [-189.8, 100], [-183, 50.6]];
  // pohon di trotoar jalan selatan dan rambatan di tembok kampung (foto 376-392)
  await K.jeda(); const G2 = geserGaris(S, -3.9), trotoar = []; for (let i = 1; i < G2.length; i++) { const [a, b] = [G2[i - 1], G2[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (a[1] > 176 && a[1] < 256) for (let k = 0; k < Math.max(1, Math.round(l / 8.4)); k++) { const t = (k + .5) / Math.max(1, Math.round(l / 8.4)); trotoar.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  const H2 = geserGaris(S, -6.1), rambat = []; for (let i = 1; i < H2.length; i++) { const [a, b] = [H2[i - 1], H2[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 3); if (a[1] < 270) for (let k = 0; k < n; k++) if (R(0, 1) < .5) { const t = k / n; rambat.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, R(.45, .8), R(0, 6.28), hijau(.24, .4), R(.9, 1.5)]); } }
  // tepi hutan yang menjorok sampai dekat kanstin (foto 385-392)
  const G3 = geserGaris(S, 5.2), pinggir = []; for (let i = 1; i < G3.length; i++) { const [a, b] = [G3[i - 1], G3[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.8); if (a[1] > 150 && a[1] < 262) for (let k = 0; k < n; k++) { const t = k / n, p = [a[0] + (b[0] - a[0]) * t - R(0, 1.8), a[1] + (b[1] - a[1]) * t - (a[1] > 215 ? R(0, 1.8) : 0)]; if (R(0, 1) < .85 && !diJalan(...p, 1.1) && Math.hypot(p[0] + 50, p[1] - 231) > 2.4) pinggir.push(p); } }
  const gulma = []; for (let z = 46; z < 224; z += hp ? 3.4 : 1.35) { const [x] = titik(z), p = [x + 1.5 + R(0, 2.4), z + R(-.8, .8)]; if (!dalam(KANAL, ...p) || R(0, 1) < .3) gulma.push(p); } 
  // semak tinggi dan pisang di antara rumah z 104-118: tampak dari jalan di atas tembok
  const kebunkampung = [[4.6, 114], [3.6, 116.4], [6, 112.8]];
  await K.jeda(); return [
    await tanam('peneduhrimbatengah', 'peneduhtinggi', W([...besar.filter((_, i) => i % 5 < 3), ...tepihutan], .8, 1.2, .15, .25)), await tanam('peneduhtengah', 'peneduhjauh', [...W(besar.filter((_, i) => i % 5 > 2), .85, 1.3, .16, .28), ...W(pagar, .6, .95, .22, .38), ...W([[-146, 95], [-140, 129], [-129, 100]], .8, 1, .24, .34), ...W([[-13.4, 112.6]], 1.05, 1.1, .16, .18)]),
    await tanam('peneduhpelatarantengah', 'peneduhtinggi', [...W(aman(teduh), .62, .84, .18, .28), ...W(aman(trotoar, .8), .5, .7, .2, .32).slice(0, 0) /* trotoar di depan BTP kosong; undiannya tetap diambil supaya tanaman lain tidak bergeser */]), await tanam('cemaratengah', 'cemara', W(aman(pinus), 1, 1.35, .22, .3)),
    await tanam('peneduhketapangtengah', 'ketapang1', jalur.map(([x, z]) => [x, z, R(.92, 1.15), R(0, 6.28), hijau(.62, .85), 0])),
    await tanam('pohontengah', 'pohonhalaman', [...W(seberang, .9, 1.35, .34, .52), ...W(belakang, .95, 1.4, .24, .38), ...W(utara, 1, 1.35, .26, .36), ...W(tepi, .9, 1.3, .3, .42), ...W(bibit, .32, .52, .4, .6), ...W(kebunkampung, .9, 1.2, .3, .42), ...W([[-196, 23.6], [-193.6, 24.6], [-191.4, 23.4]].filter(p => !diJalan(...p, .6)), .42, .55, .6, .8),
      ...W([[-14.3, 74.2], [-18.6, 75.4], [-25, 75.6], [-31, 76.6], [-20.9, 79], [-31.4, 230.5], [-43.9, 236.4], [-38.3, 239.4], [-46, 250], [-58.7, 248.6]].filter(p => p[1] < 100 && !diJalan(...p, 2.8)), .75, 1.25, .34, .5), ...W([[-33.4, 81], [-35.4, 90]], .3, .46, .4, .58)]),
    await tanam('perdubelukartengah', 'belukar', [...W(bawah, .7, 1.25, .16, .28), ...W(pinggir, .75, 1.35, .18, .32), ...W(semak, .7, 1.1, .2, .32), ...W(gelagah, 1, 1.5, .4, .58)]), await tanam('semakrambattengah', 'belukar', rambat), await tanam('semakgulmatengah', 'semakrendah', W(gulma, 1.1, 2.2, .55, .85)),
    await tanam('perdutengah', 'perdu', [140, 158, 176, 196].map(a => { const p = lingkar(PT, 17.6, a + 40, a + 40, 1)[0]; return [...p, 1.1, 0, [.5, .56, .4], LANTAI + .6]; })),
  ];
}
