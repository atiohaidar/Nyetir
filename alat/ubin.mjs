// Peta tabrakan seluruh kampus untuk jalan bebas, melengkapi mobil.bin yang cuma memuat sekitar TULT.
// Hasil di maps/telyu/data/jalur/mobil/: satu berkas per ubin 40 m (diambil waktu mobil mendekat) dan daftar.json.
// Isi ubin: jenis petak 10 cm (sama dengan mobil.bin), tinggi jalan per meter, tinggi permukaan petak yang naik,
// lalu jenis permukaannya per 50 cm (lantai.mjs).
// daftar.json juga memuat garis pembatas: di mana saja lantainya habis dan mobil bisa sampai ke situ. Tiap garis digambar
// dan dibuat padat oleh js/pembatas.js, jadi tidak ada batas yang tidak kelihatan. Jalankan sesudah map berubah:
//   npm i --no-save @napi-rs/canvas && node alat/ubin.mjs
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { AKAR } from './rumah.mjs'; import { jenisLantai, rapatkan, galiBasemen, kendaraan, diTubuh, lapisParkir } from './lantai.mjs';
const S = .1, U = 40, x0 = -940, z0 = -260, NX = 28, NZ = 24, W = Math.round(NX * U / S), H = Math.round(NZ * U / S), N = Math.round(U / S), map0 = path.join(AKAR, 'maps/telyu'), keluar = path.join(map0, 'data/jalur/mobil');
const T = await import('three'), dari = f => import(pathToFileURL(path.join(map0, f)).href), M = await dari('index.js'), { JARINGAN, JALAN } = await dari('tempat/kampus.js'), { SUKAPURA } = await dari('tempat/lingkar.js'), { jarakGaris } = await dari('perkakas/simpang.js');
const awas = console.warn; console.warn = () => {}; const map = await M.muat({ scene: new T.Scene(), renderer: { shadowMap: {} }, cahaya: false, rinci: true }); console.warn = awas; map.akar.remove(map.benda.mobil); map.akar.updateMatrixWorld(true);
const src = fs.readFileSync(new URL('./jalur.mjs', import.meta.url), 'utf8'), { segitiga, cacah } = new Function('T', 'M', 'map', src.slice(src.indexOf('const potong ='), src.indexOf('// ---------- jalan kaki')) + ';return{segitiga,cacah}')(T, M, map);

// ---------- jenis tiap petak. Permukaan tertinggi di bawah 45 cm = lantai, sisanya sampai 1,8 m = halangan
const lantai = new Float32Array(W * H).fill(-9), halang = new Uint8Array(W * H), air = new Float32Array(W * H).fill(-9), muka = new Uint8Array(W * H), parkir = new Uint8Array(W * H);  // muka = jenis permukaan tiap petak
for (const [P, jenis, o, I] of segitiga(true)) { if (Math.min(P[0][1], P[1][1], P[2][1]) > 1.8) continue; const rasa = jenisLantai(o, I), motor = kendaraan(o), basah = jenis.benam && Math.max(P[0][1], P[1][1], P[2][1]) < .3;
  cacah(P, x0, z0, S, W, H, (i, j, a, b) => { const c = j * W + i; if (motor) { if (diTubuh(a, b)) parkir[c] = 1; return; } if (basah) { if (b > air[c]) air[c] = b; return; } if (b <= .45 && b > lantai[c]) { lantai[c] = b; muka[c] = rasa; } if (b > .45 && a < 1.8) halang[c] = 1; }); }
const A = new Uint8Array(W * H); for (let c = 0; c < W * H; c++) A[c] = halang[c] ? 2 : air[c] > -9 && lantai[c] < air[c] + .012 ? 4 : lantai[c] < -.6 ? 3 : lantai[c] > .07 ? 1 : 0; galiBasemen(A, lantai, x0, z0, S, W);
// celah sempit di antara dua alas bukan jurang: diisi setinggi sekitarnya
{ const lihat = new Uint8Array(W * H), q = new Int32Array(W * H); for (let s = 0; s < W * H; s++) { if (A[s] !== 3 || lihat[s]) continue; let n = 0, a = 0; q[n++] = s; lihat[s] = 1; while (a < n) { const c = q[a++], i = c % W; for (const e of [i ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W]) if (e >= 0 && e < W * H && A[e] === 3 && !lihat[e]) { lihat[e] = 1; q[n++] = e; } } if (n < 400) for (let k = 0; k < n; k++) { A[q[k]] = 0; lantai[q[k]] = 0; } } }
const { G, luas } = rapatkan(A, muka, W, H), isi = lapisParkir(A, parkir); // sesudah ini A menganggap kendaraan parkir sebagai tembok

// ---------- sampai mana mobil bisa pergi: petak 20 cm, badan dianggap bundar 90 cm
const w = W >> 1, h = H >> 1, B = new Uint8Array(w * h), L = new Float32Array(w * h), s = S * 2;
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = j * 2 * W + i * 2, v = [A[c], A[c + 1], A[c + W], A[c + W + 1]]; B[j * w + i] = v.includes(2) ? 2 : v.includes(4) ? 4 : v.includes(3) ? 3 : 0; L[j * w + i] = Math.max(lantai[c], lantai[c + 1], lantai[c + W], lantai[c + W + 1]); }
// jarak (petak) ke lantai yang habis, dan jenisnya: 3 = tanah, 4 = air
const J = new Float32Array(w * h).fill(1e6), O = new Uint8Array(w * h); for (let c = 0; c < w * h; c++) if (B[c] > 2) { J[c] = 0; O[c] = B[c]; }
const lebih = (c, e, d) => { if (J[e] + d < J[c]) { J[c] = J[e] + d; O[c] = O[e]; } }, R2 = Math.SQRT2;
for (let j = 1; j < h; j++) for (let i = 1; i < w - 1; i++) { const c = j * w + i; lebih(c, c - 1, 1); lebih(c, c - w, 1); lebih(c, c - w - 1, R2); lebih(c, c - w + 1, R2); }
for (let j = h - 2; j >= 0; j--) for (let i = w - 2; i > 0; i--) { const c = j * w + i; lebih(c, c + 1, 1); lebih(c, c + w, 1); lebih(c, c + w + 1, R2); lebih(c, c + w - 1, R2); }
const cakram = r => { const o = [], n = Math.ceil(r / s); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= (r / s) ** 2) o.push(j * w + i); return o; };
const sesak = new Uint8Array(w * h), Q = cakram(.7); for (let j = 8; j < h - 8; j++) for (let i = 8; i < w - 8; i++) { const c = j * w + i; if (B[c]) for (const e of Q) sesak[c + e] = 1; }
const capai = new Uint8Array(w * h), antre = [Math.round(-z0 / s) * w + Math.round(-x0 / s)]; capai[antre[0]] = 1;
while (antre.length) { const c = antre.pop(); for (const d of [1, -1, w, -w]) { const e = c + d; if (capai[e] || sesak[e] || Math.abs(L[e] - L[c]) > .3) continue; capai[e] = 1; antre.push(e); } }

// ---------- garis pembatas: garis tinggi (marching squares) sejauh TEPI dari lantai yang habis, hanya di dekat tempat yang tercapai
const TEPI = 1.3, dekat = new Uint8Array(w * h), Q2 = cakram(3 + TEPI * s); for (let c = 0; c < w * h; c++) if (capai[c] && J[c] < 14) for (const e of Q2) dekat[c + e] = 1;
const ruas = new Map(), kunci = p => Math.round(p[0] * 100) + '_' + Math.round(p[1] * 100), tambah = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { const k = kunci(p); if (!ruas.has(k)) ruas.set(k, { p, q: [] }); ruas.get(k).q.push(kunci(q)); } };
for (let j = 1; j < h - 2; j++) for (let i = 1; i < w - 2; i++) { const c = j * w + i; if (!dekat[c]) continue; const v = [J[c], J[c + 1], J[c + w + 1], J[c + w]].map(d => d - TEPI), P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], X = []; for (let k = 0; k < 4; k++) { const a = v[k], b = v[(k + 1) % 4]; if (a > 0 !== b > 0) { const t = a / (a - b), p = P[k], q = P[(k + 1) % 4]; X.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } for (let k = 0; k + 1 < X.length; k += 2) if (kunci(X[k]) !== kunci(X[k + 1])) tambah(X[k], X[k + 1]); }
const rantai = []; { const pakai = new Set(), jalan = k0 => { const o = [ruas.get(k0).p]; let k = k0; for (;;) { const t = ruas.get(k).q.find(e => !pakai.has(k + '|' + e)); if (!t) break; pakai.add(k + '|' + t); pakai.add(t + '|' + k); o.push(ruas.get(t).p); k = t; } return o; };
  for (const [k, r] of ruas) if (r.q.length === 1 && !pakai.has(k + '|' + r.q[0])) rantai.push(jalan(k)); for (const [k, r] of ruas) if (r.q.some(e => !pakai.has(k + '|' + e))) rantai.push(jalan(k)); }
const sederhana = (g, e) => { if (g.length < 3) return g; const [a, b] = [g[0], g.at(-1)], tutup = Math.hypot(a[0] - b[0], a[1] - b[1]) < .01; let m = 0, k = 0; for (let i = 1; i < g.length - 1; i++) { const d = tutup ? Math.hypot(g[i][0] - a[0], g[i][1] - a[1]) : jarakGaris([a, b], ...g[i]); if (d > m) { m = d; k = i; } } return m <= e ? [a, b] : [...sederhana(g.slice(0, k + 1), e).slice(0, -1), ...sederhana(g.slice(k), e)]; };
const NOL = [11.85, 4.6], jalan = [...JARINGAN.map(r => [r.titik || JALAN[r.nama][0], r.lebar || JALAN[r.nama][1]]), [SUKAPURA, 7]], diAspal = (x, z) => jalan.some(([g, l]) => jarakGaris(g, x + NOL[0], z + NOL[1]) < l / 2 - .3), pembatas = [];
for (const g of rantai) { let P = g.map(([i, j]) => [x0 + (i + .5) * s + S / 2, z0 + (j + .5) * s + S / 2]); const jenis = P.map((p, i) => { const c = Math.round(g[i][1]) * w + Math.round(g[i][0]); return diAspal(...p) ? 'beton' : O[c] === 4 ? 'rel' : 'pagar'; });
  // ujung garis diteruskan sedikit supaya tidak ada celah ke tembok di sebelahnya
  for (let i = 0; i < P.length;) { let j = i; while (j + 1 < P.length && jenis[j + 1] === jenis[i]) j++; const r = P.slice(Math.max(0, i - 1), Math.min(P.length, j + 2)), pj = r.reduce((t, p, k) => k ? t + Math.hypot(p[0] - r[k - 1][0], p[1] - r[k - 1][1]) : 0, 0); if (pj > .3 || P.length < 4) pembatas.push({ jenis: jenis[i], titik: sederhana(r, jenis[i] === 'beton' ? .3 : .16).map(p => p.map(v => +v.toFixed(2))) }); i = j + 1; } }

// sisi mana yang jalan di tiap penutup jalan: titik 4 m ke arah lantai yang masih ada
const ujung = pembatas.filter(p => p.jenis === 'beton').map(({ titik }) => { const a = titik[0], b = titik.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], isi = e => [1, 2, 3, 4].filter(d => { const x = m[0] + n[0] * d * e, z = m[1] + n[1] * d * e, i = Math.floor((x - x0) / S), j = Math.floor((z - z0) / S); return i >= 0 && j >= 0 && i < W && j < H && A[j * W + i] < 2; }).length, e = isi(1) >= isi(-1) ? 1 : -1; return [m[0] + n[0] * 4 * e, m[1] + n[1] * 4 * e].map(v => +v.toFixed(1)); });

// ---------- tulis
const N2 = U * 2;
fs.rmSync(keluar, { recursive: true, force: true }); fs.mkdirSync(keluar, { recursive: true }); const ada = []; let besar = 0;
for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) { const K = new Uint8Array(N * N), Y = new Int8Array(N * N), Y1 = new Int8Array(U * U).fill(127); let lapang = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = (b * N + j) * W + a * N + i, k = j * N + i; K[k] = isi[c] === 4 ? 3 : isi[c]; if (K[k] < 2) lapang++; if (K[k] === 1 || K[k] === 6) Y[k] = Math.round(lantai[c] * 200); } if (!lapang) continue;
  for (let j = 0; j < U; j++) for (let i = 0; i < U; i++) { const q = []; for (let v = 0; v < 10; v += 3) for (let u = 0; u < 10; u += 3) { const k = (j * 10 + v) * N + i * 10 + u; if (!K[k]) q.push(lantai[(b * N + j * 10 + v) * W + a * N + i * 10 + u]); } if (q.length) Y1[j * U + i] = Math.round(q.sort((p, r) => p - r)[q.length >> 1] * 100); }
  const E = new Uint8Array(N2 * N2); for (let j = 0; j < N2; j++) E.set(G.subarray((b * N2 + j) * NX * N2 + a * N2, (b * N2 + j) * NX * N2 + (a + 1) * N2), j * N2);
  const z = zlib.deflateSync(Buffer.concat([K, Buffer.from(Y1.buffer), Buffer.from(Y.buffer), E]), { level: 9 }); fs.writeFileSync(path.join(keluar, `${a}_${b}.bin`), z); ada.push([a, b]); besar += z.length; }
fs.writeFileSync(path.join(keluar, 'daftar.json'), JSON.stringify({ x: x0, z: z0, ubin: U, petak: S, ada: ada.map(p => p.join('_')), pembatas, ujung }));
const pj = {}; for (const { jenis, titik } of pembatas) pj[jenis] = (pj[jenis] || 0) + titik.reduce((t, p, k) => k ? t + Math.hypot(p[0] - titik[k - 1][0], p[1] - titik[k - 1][1]) : 0, 0);
console.log('luas rata, paving, rumput, tanah (m2):', luas); console.log('ubin', ada.length, 'KB', besar >> 10, 'tercapai m2', Math.round(capai.reduce((t, v) => t + v, 0) * s * s), 'pembatas', pembatas.length, pj); process.exit(0);
