// Sidik bentuk peta, supaya alat/ambil-peta.mjs tahu apakah peta tabrakan perlu dihitung ulang, dan bebannya. Mencetak satu baris JSON:
//   node alat/sidik-peta.mjs laptop|hp
// padat = sidik semua yang bisa ditabrak atau dilindas, termasuk jenis permukaannya. jalan = garis jalan, parkir, dan denah basemen. lereng = tanjakan.
// segitiga, bita = isi seluruh peta kalau semua daerah terbuka. unduhan = berkas yang dibaca (kode dihitung sesudah gzip), tanpa langit.
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { registerHooks } from 'node:module'; import { fileURLToPath } from 'node:url';
import { AKAR } from './rumah.mjs'; import { bangun, padat } from './petak.mjs'; import { jenisLantai, kendaraan } from './lantai.mjs';

const hp = process.argv[2] === 'hp', PETA = path.join(AKAR, 'maps/telyu'), terbaca = new Set(), catat = u => { u = String(u.url || u); if (u.startsWith('file:')) { const f = fileURLToPath(u.split('?')[0]); if (f.startsWith(PETA + path.sep)) terbaca.add(f); } };
registerHooks({ load(u, c, n) { catat(u); return n(u, c); } });
{ const G = globalThis, ambil = G.fetch, S = Object.getOwnPropertyDescriptor(G.Image.prototype, 'src'); G.fetch = (u, o) => { catat(u); return ambil(u, o); }; Object.defineProperty(G.Image.prototype, 'src', { set(u) { catat(u); S.set.call(this, u); } }); }

const { T, M, map } = await bangun({ hp, mobil: true }), sidik = (...isi) => { const h = crypto.createHash('sha1'); for (const q of isi) h.update(ArrayBuffer.isView(q) ? new Uint8Array(q.buffer, q.byteOffset, q.byteLength) : typeof q === 'string' ? q : JSON.stringify(q)); return h.digest('hex').slice(0, 16); };
let segitiga = 0, bita = 0; const sudah = new Set(), isi = [], hitung = a => { if (a && !sudah.has(a)) { sudah.add(a); bita += a.array.byteLength; } };
map.akar.traverse(o => {
  if (!o.isMesh) return; const g = o.geometry, A = g.attributes, p = A.position, ix = g.index, n = (ix ? ix.count : p.count) / 3, k = o.isInstancedMesh ? o.count : 1; segitiga += n * k; for (const a of [...Object.values(A), ix, o.instanceMatrix, o.instanceColor]) hitung(a);
  const jenis = padat(M, o); if (!jenis || o.parent?.name === 'mobil') return; const lantai = new Uint8Array(n);
  for (let t = 0; t < n; t++) { const I = [0, 1, 2].map(e => ix ? ix.getX(t * 3 + e) : t * 3 + e); lantai[t] = jenis.saring && !jenis.saring(g, I) ? 255 : jenisLantai(o, I); }
  isi.push(sidik(o.name, { ...jenis, saring: 0 }, kendaraan(o) ? 'parkir' : '', !!A.aux, o.matrixWorld.elements, p.array, ix?.array || '', o.isInstancedMesh ? o.instanceMatrix.array.subarray(0, k * 16) : '', lantai));
});
const dari = f => import(new URL('../maps/telyu/' + f, import.meta.url)), { JARINGAN, JALAN } = await dari('tempat/kampus.js'), { SUKAPURA } = await dari('tempat/lingkar.js'), { PARKED } = await dari('benda/mobil.js'), B = await dari('tempat/basemen/denah.js'), { tinggiLereng } = await dari('perkakas/lereng.js');
const denah = []; for (let x = B.KOTAK[0]; x <= B.KOTAK[2]; x += .2) for (let z = B.KOTAK[1]; z <= B.KOTAK[3]; z += .2) denah.push(B.bawah(x, z, true) ?? 'x');
const lereng = new Float64Array(280 * 240); for (let j = 0; j < 240; j++) for (let i = 0; i < 280; i++) lereng[j * 280 + i] = tinggiLereng(-940 + i * 4, -260 + j * 4);
const besar = f => { const b = fs.readFileSync(f); return /\.(js|json)$/.test(f) ? zlib.gzipSync(b).length : b.length; };
process.stdout.write(JSON.stringify({ padat: sidik(isi.sort()), jalan: sidik([JARINGAN, JALAN, SUKAPURA, PARKED, B.KOTAK, B.MASUK, B.KELUAR], denah), lereng: sidik(lereng), segitiga: Math.round(segitiga), bita, unduhan: [...terbaca].reduce((s, f) => s + besar(f), 0) }) + '\n', () => process.exit(0));
