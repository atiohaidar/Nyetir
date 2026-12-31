// Peta tabrakan untuk mobil, per 10 cm: 0 = jalan rata, 1 = kanstin atau naik rendah, 2 = tertutup (tembok, tiang, pohon), 3 = tidak ada lantai, 5 dan 6 = kendaraan parkir (lantai.mjs).
// Setelahnya: tinggi jalan per meter, tinggi tiap petak, lalu jenis permukaannya per 50 cm. Mobil parkir tidak ikut, karena kotaknya ada di map.mobilParkir. Jalankan: npm i --no-save @napi-rs/canvas && node alat/mobil.mjs telyu
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { AKAR } from './rumah.mjs'; import { jenisLantai, rapatkan, galiBasemen, kendaraan, diTubuh, lapisParkir } from './lantai.mjs';
const nama = process.argv[2] || 'telyu', S = .1, x0 = -100, z0 = -140, x1 = 110, z1 = 110, W = Math.round((x1 - x0) / S), H = Math.round((z1 - z0) / S);
const T = await import('three'), M = await import(pathToFileURL(path.join(AKAR, 'maps', nama, 'index.js')).href);
const map = await M.muat({ scene: new T.Scene(), renderer: { shadowMap: {} }, cahaya: false, rinci: true }); map.akar.remove(map.benda.mobil); map.akar.updateMatrixWorld(true);
const src = fs.readFileSync(new URL('./jalur.mjs', import.meta.url), 'utf8'), potongan = src.slice(src.indexOf('const potong ='), src.indexOf('// ---------- jalan kaki'));
const { segitiga, cacah } = new Function('T', 'M', 'map', 'langsung', potongan + ';return{segitiga,cacah}')(T, M, map);
const lantai = new Float32Array(W * H).fill(-9), halang = new Uint8Array(W * H), parkir = new Uint8Array(W * H);
const jenis = new Uint8Array(W * H);  // jenis permukaan tiap petak, lihat lantai.mjs
const semua = []; for (const [P, , o, I] of segitiga(true)) { if (Math.max(P[0][0], P[1][0], P[2][0]) < x0 || Math.min(P[0][0], P[1][0], P[2][0]) > x1 || Math.max(P[0][2], P[1][2], P[2][2]) < z0 || Math.min(P[0][2], P[1][2], P[2][2]) > z1) continue; P.jenis = jenisLantai(o, I); P.parkir = kendaraan(o); semua.push(P); }
// lantai: permukaan tertinggi di bawah 45 cm; sisanya sampai 1,8 m dianggap menghalangi
for (const P of semua) cacah(P, x0, z0, S, W, H, (i, j, a, b) => { const c = j * W + i; if (P.parkir) { if (diTubuh(a, b)) parkir[c] = 1; return; } if (b <= .45 && b > lantai[c]) { lantai[c] = b; jenis[c] = P.jenis; } if (b > .45 && a < 1.8) halang[c] = 1; });
const A = new Uint8Array(W * H); for (let c = 0; c < W * H; c++) A[c] = halang[c] ? 2 : lantai[c] < -.6 ? 3 : lantai[c] > .07 ? 1 : 0; galiBasemen(A, lantai, x0, z0, S, W);
// tinggi permukaan tiap petak dalam setengah sentimeter: ban memakainya untuk memanjat kanstin, tanah, dan turunan
const Y = new Int8Array(W * H); for (let c = 0; c < W * H; c++) Y[c] = A[c] === 3 || lantai[c] < -.6 ? -128 : Math.round(lantai[c] * 200);
// basemen TULT digali waktu peta dibaca (Tabrakan.gali di js/tabrak.js); angkanya di mobil.json = titik nol game di denah
// tinggi jalan per meter dalam sentimeter (nilai tengah petak yang rata), 127 = tidak ada jalan
const W1 = Math.round(W * S), H1 = Math.round(H * S), n1 = Math.round(1 / S), Y1 = new Int8Array(W1 * H1).fill(127);
for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) { const q = []; for (let b = 0; b < n1; b++) for (let a = 0; a < n1; a++) { const c = (j * n1 + b) * W + i * n1 + a; if (!A[c]) q.push(lantai[c]); } if (q.length) Y1[j * W1 + i] = Math.round(q.sort((a, b) => a - b)[q.length >> 1] * 100); }
const { G, luas } = rapatkan(A, jenis, W, H), isi = lapisParkir(A, parkir);
const z = zlib.deflateSync(Buffer.concat([isi, Buffer.from(Y1.buffer), Buffer.from(Y.buffer), G]), { level: 9 }); fs.writeFileSync(path.join(AKAR, 'maps', nama, 'data/jalur', 'mobil.bin'), z); fs.writeFileSync(path.join(AKAR, 'maps', nama, 'data/jalur', 'mobil.json'), JSON.stringify({ x: x0, z: z0, petak: S, lebar: W, tinggi: H, basemen: [11.85, 4.6] }));
const kan = {}; for (let c = 0; c < W * H; c++) if (A[c] === 1) { const k = Math.round(lantai[c] * 20) * 5; kan[k] = (kan[k] || 0) + 1; } console.log('petak naik menurut tinggi (cm):', kan);
console.log('luas rata, paving, rumput, tanah (m2):', luas); console.log(W, H, z.length, semua.length); process.exit(0);
