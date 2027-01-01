// Lintasan balapan bersih: semua yang tergambar diperiksa, termasuk yang tidak punya tabrakan, dan jalan yang tergambar harus pas dengan jalan yang dilindas.
// 1. Tidak ada benda setinggi badan mobil di dalam jalur.  2. Tidak ada jalan yang bolong atau beda tinggi dengan fisikanya.  3. Tidak ada undakan mendadak.
// Map untuk alat selalu datar (muat dengan rinci), jadi tinggi jalannya dibandingkan tanpa lereng; lerengnya sendiri diperiksa uji/lereng.mjs. Undakan dihitung dari tinggi yang sebenarnya
// Tiang basemen tidak dihitung di sini: punya tabrakan sendiri dan diperiksa uji/basemen.mjs. Jalankan: node uji/lintasan.mjs
import fs from 'node:fs'; import zlib from 'node:zlib'; import '../alat/rumah.mjs'; import { PILIHAN } from '../alat/petak.mjs'; import { Lintasan } from '../js/bot.js'; import { SIRKUIT } from '../js/sirkuit.js'; import { Tabrakan } from '../js/tabrak.js'; import { luaskan } from '../js/peta-luas.js';
const T = await import('three'), { muat } = await import('../maps/telyu/index.js'), p = f => new URL('../maps/telyu/data/jalur/' + f, import.meta.url), buka = f => new Uint8Array(zlib.inflateSync(fs.readFileSync(p(f))));
const K = new Tabrakan(JSON.parse(fs.readFileSync(p('mobil.json'))), buka('mobil.bin')); luaskan(K, JSON.parse(fs.readFileSync(p('mobil/daftar.json'))), async n => buka(`mobil/${n}.bin`)); await K.luas.siap(-270, 220, 900); K.tanpaParkir(true); K.gali([11.85, 4.6]);
const map = await muat({ scene: new T.Scene(), renderer: { shadowMap: {} }, cahaya: false, rinci: true, ...PILIHAN }), J = new Lintasan(SIRKUIT[0]); map.akar.updateMatrixWorld(true);
let gagal = 0; const lapor = (n, ok, t) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', t); };
const ATAP = 1.75, MASUK = .8, DAUN = 1.1, BEDA = .07; // m: tinggi mobil dengan rel atapnya, batas menjorok dari tepi jalur (DAUN = ranting dan daun, yang tidak punya tabrakan), dan beda tinggi jalan

// kotak 25 cm yang termasuk jalur: [titik lintasan, tinggi jalan, geser dari tengah, jarak ke tepi]. Bisa dua lapis: basemen di bawah jalan
const s = .25, C = new Map(), kunci = (x, y) => Math.floor((x + 1000) / s) * 8192 + Math.floor((y + 1000) / s), undakan = [];
for (let f = 0; f < J.n; f += .08) { const kiri = Math.min(J.di(J.kiri, f), 5), kanan = Math.min(J.di(J.kanan, f), 5);
  for (let w = .35 - kanan; w <= kiri - .35; w += .2) { const [x, y] = J.titik(f, w), k = kunci(x, y), z = K.tinggi(x, y), datar = z - K.lereng(x, y); let L = C.get(k); if (!L) C.set(k, L = []); if (!L.some(q => Math.abs(q[0] - f) < 60)) L.push([f, datar, w, Math.min(kiri - w, w + kanan)]);
    if (w > .6 - kanan && w < kiri - .6 && !(Math.abs(K.tinggi(x + .15, y) - z) < .13 && Math.abs(K.tinggi(x, y + .15) - z) < .13)) undakan.push(Math.round(f)); } }
const kasar = new Set(); for (const k of C.keys()) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) kasar.add(((Math.floor(k / 8192) >> 4) + a) * 1024 + (k % 8192 >> 4) + b);
const dekat = (x, y, r) => { const n = Math.ceil(r / 4), i = Math.floor((x + 1000) / s) >> 4, j = Math.floor((y + 1000) / s) >> 4; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (kasar.has((i + a) * 1024 + j + b)) return true; return false; };
const urut = [...C].map(([k, L]) => [(Math.floor(k / 8192) + .5) * s - 1000, (k % 8192 + .5) * s - 1000, k, L]).sort((a, b) => a[0] - b[0]);

const benda = new Map(), dasar = new Map(), v = [0, 1, 2].map(() => new T.Vector3()), M = new T.Matrix4(), W = new T.Matrix4(), pusat = new T.Vector3();
const kena = (nama, k, L, h, i, daun) => { if (Math.abs(h) < .6) { const l = dasar.get(k * 8 + i); if (l === undefined || Math.abs(h) < Math.abs(l)) dasar.set(k * 8 + i, h); }
  if (h > .2 && h < ATAP && L[i][3] > (daun ? DAUN : MASUK) && !/^basemen/.test(nama)) { const q = nama + ' di titik ' + Math.round(L[i][0] / 6) * 6, e = benda.get(q); if (!e || L[i][3] > e[0]) benda.set(q, [L[i][3], h]); } };
map.akar.traverse(m => { if (!m.isMesh || /^siluet|^(skuter|mobil_.*)$/.test(m.name)) return; for (let o = m; o; o = o.parent) if (/^(mobil|siluet.*)$/.test(o.name)) return; // yang diparkir tidak digambar waktu balapan
  const g = m.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, nama = m.name || m.parent.name, daun = !!g.attributes.aux; if (!g.boundingSphere) g.computeBoundingSphere();
  for (let q = 0; q < (m.isInstancedMesh ? m.count : 1); q++) { W.copy(m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(q, M); W.multiply(M); } const r = g.boundingSphere.radius * W.getMaxScaleOnAxis(); pusat.copy(g.boundingSphere.center).applyMatrix4(W); if (!(r > 0) || m.isInstancedMesh && !(r < 200 && dekat(pusat.x, -pusat.z, r))) continue;
    for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(W); const [A, B, D] = v, d = Math.max(A.distanceTo(B), B.distanceTo(D), D.distanceTo(A)); if (Math.min(A.y, B.y, D.y) > 3 || Math.max(A.y, B.y, D.y) < -3.2 || !m.isInstancedMesh && !dekat(A.x, -A.z, d)) continue;
      // segitiga besar (tanah, jalan, tembok): dihitung persis di tiap kotak. Sisanya ditaburi titik tiap 20 cm, supaya yang tegak ikut kena
      const det = (B.z - D.z) * (A.x - D.x) + (D.x - B.x) * (A.z - D.z), x0 = Math.min(A.x, B.x, D.x), x1 = Math.max(A.x, B.x, D.x);
      if (d > 24 && Math.abs(det) > 1e-6) { let lo = 0, hi = urut.length; while (lo < hi) { const c = lo + hi >> 1; if (urut[c][0] < x0) lo = c + 1; else hi = c; } for (; lo < urut.length && urut[lo][0] <= x1; lo++) { const [x, Y, k, L] = urut[lo], z = -Y, a = ((B.z - D.z) * (x - D.x) + (D.x - B.x) * (z - D.z)) / det, b = ((D.z - A.z) * (x - D.x) + (A.x - D.x) * (z - D.z)) / det; if (a > -.001 && b > -.001 && a + b < 1.001) L.forEach((e, i) => kena(nama, k, L, a * A.y + b * B.y + (1 - a - b) * D.y - e[1], i, daun)); } }
      const N = Math.min(160, Math.max(1, Math.ceil(d / .2))); for (let a = 0; a <= N; a++) for (let b = 0; b <= N - a; b++) { const u = a / N, w = b / N, t = 1 - u - w, k = kunci(A.x * t + B.x * u + D.x * w, -(A.z * t + B.z * u + D.z * w)), L = C.get(k); if (L) L.forEach((e, i) => kena(nama, k, L, A.y * t + B.y * u + D.y * w - e[1], i, daun)); } } } });

lapor('jalur bersih dari benda', !benda.size, `${(J.n * J.d / 1000).toFixed(1)} km, ${C.size} kotak ${[...benda].slice(0, 12).map(([k, [d, h]]) => `${k}: ${d.toFixed(1)} m dari tepi, tinggi ${h.toFixed(1)}`).join('; ')}`);
const salah = new Map(); for (const [k, L] of C) L.forEach((e, i) => { if (e[3] < .6) return; const h = dasar.get(k * 8 + i); if (h === undefined || Math.abs(h) > BEDA) { const f = Math.round(e[0] / 6) * 6; salah.set(f, (salah.get(f) || 0) + 1); } });
lapor('jalan tergambar pas dengan yang dilindas', !salah.size, `beda paling banyak ${Math.round(BEDA * 100)} cm${salah.size ? ', salah di titik ' + [...salah].slice(0, 12).map(([f, n]) => `${f} (${n} kotak)`).join(', ') : ''}`);
lapor('tidak ada undakan mendadak', !undakan.length, `paling banyak 13 cm per 15 cm ${[...new Set(undakan)].slice(0, 12).join(' ')}`);
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
