// Map versi HP lebih ringan: motor parkir, bangku, pot, dan sebagian pohonnya lebih sedikit atau di tempat lain. Yang bisa ditabrak harus sama dengan yang digambar,
// jadi alat ini membangun map dua kali (laptop dan HP), lalu menulis bedanya di ekor mobil.bin dan tiap ubin: 0 = sama dengan laptop, selain itu 1 + jenis petaknya di HP. Isi lamanya tidak berubah.
// Dibaca pakaiHP() di js/tabrak.js. Jalankan paling akhir, sesudah alat/mobil.mjs dan alat/ubin.mjs: node alat/hp.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import { spawn } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const S = .1, U = 40, x0 = -940, z0 = -260, NX = 28, NZ = 24, W = Math.round(NX * U / S), H = Math.round(NZ * U / S), N = Math.round(U / S), sini = fileURLToPath(import.meta.url);

if (process.argv[2] === 'bangun') { // anaknya: satu versi map, jenis dan tinggi tiap petak. Aturannya sama dengan ubin.mjs
  const [hp, keluar] = [process.argv[3] === 'hp', process.argv[4]], { AKAR } = await import('./rumah.mjs'), { galiBasemen, kendaraan, diTubuh, lapisParkir } = await import('./lantai.mjs'), T = await import('three'), M = await import(pathToFileURL(path.join(AKAR, 'maps/telyu/index.js')).href);
  console.warn = () => {}; const map = await M.muat({ scene: new T.Scene(), renderer: { shadowMap: {} }, cahaya: false, rinci: true, hp }); map.akar.remove(map.benda.mobil); map.akar.updateMatrixWorld(true);
  const src = fs.readFileSync(new URL('./jalur.mjs', import.meta.url), 'utf8'), { segitiga, cacah } = new Function('T', 'M', 'map', src.slice(src.indexOf('const potong ='), src.indexOf('// ---------- jalan kaki')) + ';return{segitiga,cacah}')(T, M, map);
  const lantai = new Float32Array(W * H).fill(-9), halang = new Uint8Array(W * H), air = new Float32Array(W * H).fill(-9), parkir = new Uint8Array(W * H);
  for (const [P, jenis, o] of segitiga(true)) { if (Math.min(P[0][1], P[1][1], P[2][1]) > 1.8) continue; const motor = kendaraan(o), basah = jenis.benam && Math.max(P[0][1], P[1][1], P[2][1]) < .3; cacah(P, x0, z0, S, W, H, (i, j, a, b) => { const c = j * W + i; if (motor) { if (diTubuh(a, b)) parkir[c] = 1; return; } if (basah) { if (b > air[c]) air[c] = b; return; } if (b <= .45 && b > lantai[c]) lantai[c] = b; if (b > .45 && a < 1.8) halang[c] = 1; }); }
  const A = new Uint8Array(W * H), Y = new Int8Array(W * H); for (let c = 0; c < W * H; c++) A[c] = halang[c] ? 2 : air[c] > -9 && lantai[c] < air[c] + .012 || lantai[c] < -.6 ? 3 : lantai[c] > .07 ? 1 : 0; galiBasemen(A, lantai, x0, z0, S, W);
  for (let c = 0; c < W * H; c++) Y[c] = Math.round(Math.max(-.6, lantai[c]) * 200); fs.writeFileSync(keluar, Buffer.concat([lapisParkir(A, parkir), Buffer.from(Y.buffer)])); process.exit(0);
}

const AKAR = path.resolve(path.dirname(sini), '..'), J = path.join(AKAR, 'maps/telyu/data/jalur'), sementara = fs.mkdtempSync(path.join(os.tmpdir(), 'nyetir-hp-'));
const [L, P] = await Promise.all(['laptop', 'hp'].map(async n => { const f = path.join(sementara, n); await new Promise((ya, tidak) => spawn(process.execPath, [sini, 'bangun', n, f], { stdio: 'inherit' }).on('exit', k => k ? tidak(new Error('map ' + n + ' gagal dibangun')) : ya())); return fs.readFileSync(f); }));
fs.rmSync(sementara, { recursive: true }); const n = W * H, tinggi = new Int8Array(P.buffer, P.byteOffset + n, n); let hilang = 0, baru = 0, basi = 0;
// ranting pohon kecil yang bisa roboh (modelnya beda di HP) jangan tertinggal sebagai petak padat: mobil jadi seperti menabrak tembok
for (const [jenis, x, z] of JSON.parse(fs.readFileSync(path.join(J, 'mobil/benda.json'))).benda) if (jenis === 'pohon') for (let j = Math.floor((z - z0 - .7) / S); j <= (z - z0 + .7) / S; j++) for (let i = Math.floor((x - x0 - .7) / S); i <= (x - x0 + .7) / S; i++) { const c = j * W + i; if (i >= 0 && j >= 0 && i < W && j < H && P[c] === 2 && L[c] !== 2) P[c] = L[c]; }
// q = isi berkas yang sudah dimekarkan, w x h = petaknya, (i0, j0) = letak pojoknya, panjang = ukuran tanpa ekor, tY = mulai tinggi petaknya
const macam = v => v === 2 ? 'tembok' : v > 4 ? 'parkir' : 'lapang';
const tulis = (berkas, w, h, i0, j0, panjang, tY) => {
  const q = zlib.inflateSync(fs.readFileSync(berkas)), isi = Buffer.concat([q.subarray(0, panjang), Buffer.alloc(w * h)]); if (q.length < panjang) throw new Error('ukuran ' + berkas + ' tidak cocok');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = (j0 + j) * W + i0 + i, k = j * w + i, a = L[c], b = P[c]; if (macam(isi[k]) !== macam(a)) basi++; if (macam(a) === macam(b) || isi[k] === b) continue; isi[panjang + k] = 1 + b; macam(b) === 'lapang' ? hilang++ : baru++; if (b === 1 || b === 6) isi[tY + k] = tinggi[c]; }
  const z = zlib.deflateSync(isi, { level: 9 }), beda = z.length - fs.statSync(berkas).size; fs.writeFileSync(berkas, z); return beda; };
const I = JSON.parse(fs.readFileSync(path.join(J, 'mobil.json'))), W1 = Math.round(I.lebar * S), H1 = Math.round(I.tinggi * S), m = I.lebar * I.tinggi; let besar = tulis(path.join(J, 'mobil.bin'), I.lebar, I.tinggi, Math.round((I.x - x0) / S), Math.round((I.z - z0) / S), m * 2 + W1 * H1 * 5, m + W1 * H1);
for (const u of JSON.parse(fs.readFileSync(path.join(J, 'mobil/daftar.json'))).ada) { const [a, b] = u.split('_').map(Number); besar += tulis(path.join(J, 'mobil', u + '.bin'), N, N, a * N, b * N, N * N * 2 + U * U * 5, N * N + U * U); }
console.log(`petak padat di laptop yang tidak ada di HP: ${hilang}, sebaliknya: ${baru}. Tambahan ${(besar / 1024).toFixed(0)} KB`); if (basi) console.log(`PERINGATAN: ${basi} petak data laptopnya sudah tidak sama dengan map. Jalankan alat/mobil.mjs dan alat/ubin.mjs dulu`);
