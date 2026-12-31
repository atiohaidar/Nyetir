// Uji warna mobil parkir: tiap mobil harus tetap memakai warna, debu, dan terangnya sendiri dari sudut kamera mana pun. Jalankan: node uji/parkir.mjs
// tampilan/jarak/ mengurutkan ulang daftar mobil menurut kamera; kalau datanya ikut tertukar, mobil putih mendadak hitam dan sebaliknya.
import fs from 'node:fs';
import * as T from '../lib/three.module.min.js';
import { cars, PARKED } from '../maps/telyu/benda/mobil.js';
import { jarak, rapatkan, MOBIL } from '../maps/telyu/tampilan/jarak/index.js';
import { baca } from '../maps/telyu/perkakas/jaring.js';
globalThis.fetch = async f => new Response(fs.readFileSync(new URL(f)));
let gagal = 0; const lapor = (n, ok, t) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', t); };
const bentuk = async () => { const s = new T.Group(); for (const m of (await baca(T, new URL('../maps/telyu/data/mobil/mobil-ringan.bin', import.meta.url).href)).mesh) { const q = new T.Mesh(m.g); q.name = m.nama; s.add(q); } return { scene: s }; };
const lepas = m => Object.entries(m.geometry.attributes).filter(([, a]) => a.isInstancedBufferAttribute), pusat = (A, i) => A[i * 16 + 12].toFixed(2) + ',' + A[i * 16 + 14].toFixed(2);
// terang panggang ditiru: satu angka yang berbeda untuk tiap mobil, seperti panggang/pakai.js
const terang = m => m.geometry.setAttribute('aPi', new T.InstancedBufferAttribute(Uint8Array.from({ length: m.instanceMatrix.count }, (_, i) => 40 + i * 9), 1, true));

async function coba(hp) {
  const akar = new T.Group(), G = cars(T, { gltf: await bentuk() }), benar = new Map(); akar.add(G); const asal = G.children.filter(m => /^mobil_(?!bayangan)/.test(m.name)); asal.forEach(terang);
  for (const m of asal) { const K = new Map(); for (let i = 0; i < m.count; i++) K.set(pusat(m.instanceMatrix.array, i), lepas(m).map(([nm, a]) => [nm, [...a.array.slice(i * a.itemSize, (i + 1) * a.itemSize)]])); benar.set(m.name, K); }
  const J = jarak(T, { akar, hp }), kam = new T.PerspectiveCamera(50, 16 / 9, .15, 3200), salah = new Set(); let lihat = 0, tukar = 0;
  const periksa = () => G.children.forEach(m => { const K = benar.get(m.name); if (!K || !m.visible) return; for (let q = 0; q < m.count; q++) { lihat++; const k = pusat(m.instanceMatrix.array, q), B = K.get(k); if (!B) { tukar++; salah.add(m.name + ' tak dikenal'); continue; } for (const [nm, v] of B) { const a = m.geometry.attributes[nm]; if (v.some((e, w) => Math.abs(a.array[q * a.itemSize + w] - e) > 1e-6)) { tukar++; salah.add(m.name + '.' + nm); break; } } } });
  // kamera keliling parkiran setinggi mobil dan dari atas, menoleh ke semua arah
  const keliling = () => { for (let i = 0; i < 1500; i++) { const a = i * 2.399, r = 4 + 58 * ((i * .618) % 1); kam.position.set(5 + Math.cos(a) * r, i % 5 ? 1.7 + i % 3 : 24, -22 + Math.sin(a) * r); kam.rotation.set(i % 5 ? -.06 : -.5, i * 1.13, 0, 'YXZ'); kam.updateMatrixWorld(); J.ikut(kam); periksa(); } };
  const hasil = nm => { lapor(nm + (hp ? ', HP' : ''), lihat > 5000 && !tukar, `${lihat} kali terlihat, ${tukar} kali datanya tertukar${salah.size ? ': ' + [...salah].slice(0, 6).join(' ') : ''}`); lihat = tukar = 0; salah.clear(); };
  J.ikut(kam); keliling(); hasil('bentuk ringan');
  // bentuk lengkap datang waktu kamera sudah menghadap ke mana saja (index.js susulkan)
  for (const [m, g] of G.userData.lengkapi(await bentuk())) { m.geometry = g; terang(m); J.ganti(m, [g, ...MOBIL.map(([, sel]) => rapatkan(T, g, sel))]); } keliling(); hasil('sesudah bentuk lengkap menyusul');
  // mobil terdorong: letaknya berubah, datanya tetap miliknya
  const M = new T.Matrix4(); for (const m of asal) { const K = benar.get(m.name), d = PARKED.filter(c => 'mobil_' + c.type === m.name.replace('_kaca', '')); d.forEach((c, i) => { M.makeRotationY(c.angle + .2).setPosition(c.x + .6, c.y || 0, c.z + .4); K.set(pusat(M.elements, 0), K.get(new T.Vector3(c.x, 0, c.z).toArray().filter((_, e) => e !== 1).map(v => v.toFixed(2)).join())); J.geser(m, i, M); }); } keliling(); hasil('sesudah terdorong');
}
await coba(false); await coba(true);
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
