// Mengganti pengendaranya saja (hoodie, celana, sarung tangan, sepatu) di berkas motor yang sudah ada, tanpa rancangan 3D motornya. Helm dan motornya tidak berubah.
// Jalankan: python3 alat/motor/pengendara.py orang.json && MESHOPT=/tempat/meshopt_simplifier.js node alat/motor/jaket.mjs orang.json, lalu node alat/versi.mjs
import fs from 'node:fs'; import { baca, tulis } from '../berkas-mobil.mjs'; import { ORANG, sinari, lebur, seder, jadi, kulit } from './umum.mjs';
const orang = JSON.parse(fs.readFileSync(process.argv[2])).filter(q => q.nama === 'orang'), WARNA = new URL('../../js/motor-warna.js', import.meta.url), { PALET_MOTOR: PALET } = await import(WARNA), LAMA = baca('motor-lengkap.bin');
// nomor warna lama dipakai lagi menurut kelompoknya: yang dipakai badan.orang diganti, sisanya punya motor
const o = LAMA.find(m => m.nama === 'badan.orang'), punya = new Set(Array.from({ length: o.U.length / 2 }, (_, i) => o.U[i * 2] * 128 | 0)); for (const m of LAMA) if (m !== o && m.U && !/pelat/.test(m.nama)) for (let i = 0; i < m.U.length; i += 2) punya.delete(m.U[i] * 128 | 0);
const kosong = [...punya], nomor = n => { const [w, k, l] = ORANG[n], c = [...w, Math.round(k * 255), Math.round(l * 255)], ada = PALET.findIndex(p => p.join() === c.join()); if (ada >= 0) return ada; const i = kosong.length ? kosong.shift() : PALET.length; PALET[i] = c; return i; };
const nama = [...new Set(orang.flatMap(q => [...new Set(q.W)]))]; for (const n of nama) { const i = PALET.findIndex(p => p.join() === [...ORANG[n][0], Math.round(ORANG[n][1] * 255), Math.round(ORANG[n][2] * 255)].join()), k = kosong.indexOf(i); if (k >= 0) kosong.splice(k, 1); }
const no = Object.fromEntries(nama.map(n => [n, nomor(n)])); if (PALET.length > 128) throw new Error('warna terlalu banyak'); console.log(no);
const g = { nama: 'badan.orang', P: [], N: [], U: [], I: [] }; for (const q of orang) { const peta = new Map(); for (let t = 0; t < q.W.length; t++) { const c = no[q.W[t]]; for (let e = 0; e < 3; e++) { const v = q.I[t * 3 + e], k = v * 128 + c; if (!peta.has(k)) { peta.set(k, g.P.length / 3); g.P.push(...q.P.slice(v * 3, v * 3 + 3)); g.N.push(...q.N.slice(v * 3, v * 3 + 3)); g.U.push((c + .5) / 128, q.B[v]); } g.I.push(peta.get(k)); } } }
// gelap celahnya dihitung bersama motornya. Roda, setang, dan garpu di berkasnya relatif ke porosnya sendiri cuma untuk roda, jadi roda tidak ikut
const D = LAMA.filter(m => !/^(bayang|roda)|pelat$/.test(m.nama) && m !== o).map(m => ({ ...m, P: [...m.P], N: [...m.N] })); sinari([...D, g]); lebur(g); console.log('orang', g.I.length / 3, 'segitiga');
const kulitBaru = { nama: 'bayang.badan', ...kulit(/./, [...D, g]) };
for (const [berkas, tingkat] of [['motor-ringan.bin', { '': [.0016, .012, [3, .008]] }], ['motor-lengkap.bin', { '': [.0004, .005] }], ['lawan-motor.bin', { '|0': [.005, .02, [5, .035]], '|1': [.02, .012, [14, .11]] }]])
  tulis(baca(berkas).map(m => m.nama === 'bayang.badan' ? kulitBaru : m.nama.startsWith('badan.orang') ? jadi(g, m.nama, seder(g, ...tingkat[m.nama.slice(11)])) : m), berkas);
fs.writeFileSync(WARNA, fs.readFileSync(WARNA, 'utf8').replace(/PALET_MOTOR = .*;/, `PALET_MOTOR = ${JSON.stringify(PALET)};`));
