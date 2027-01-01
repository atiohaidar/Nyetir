// Membangun peta untuk alat hitung tabrakan, dan memotong segitiganya ke petak. Dipakai mobil.mjs, ubin.mjs, benda.mjs, hp.mjs, dan sidik-peta.mjs.
//   const { T, M, map, segitiga, cacah } = await bangun({ hp: false });   // map datar (tanpa lereng), semua bentuk lengkap, tanpa mobil parkir
//   for (const [P, jenis, o, I] of segitiga()) cacah(P, x0, z0, ukuran, lebar, tinggi, (i, j, yBawah, yAtas) => {});
import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { AKAR } from './rumah.mjs';

// pilihan muat() yang menentukan letak dan bentuk benda. js/dunia.js memakai yang sama, jadi yang ditabrak sama dengan yang digambar
export const PILIHAN = { permainan: true, kendaraan: true, rincian: { gedung: 'selalu' } };
// Selebihnya menurut jelajah.js, kecuali dua hal yang di mobil rasanya lain: rumput liar di tepi aspal (3 sampai 26 cm) dilindas ban,
// dan pohon hias cuma padat di batangnya. Ranting sampai RANTING cuma terasa menahan (benda.mjs). Yang lebih jauh dilewati begitu saja: hanya laptop yang menggambarnya, sedangkan HP memakai peta yang sama
const BATANG = .15, RANTING = .55, dalam = (g, I, r) => { const p = g.attributes.position; return I.every(i => Math.hypot(p.getX(i), p.getZ(i)) < r); }; // m, di ukuran bentuk dasarnya (setinggi 4,8 m)
export const padat = (M, o) => { if (o.name === 'gulma') return null; const j = M.padat(o); return j?.saring && o.isInstancedMesh && /^pohon/.test(o.name) ? { ...j, saring: (g, I) => j.saring(g, I) && dalam(g, I, BATANG) } : j; };

// yang empuk: perdu, batang yang lebih tipis dari 5 cm, dan ranting pohon hias. Mobil lewat begitu saja, cuma tertahan sedikit (js/benda.js)
const tipis = P => { const e = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1], P[a][2] - P[b][2])), h = (e[0] + e[1] + e[2]) / 2; return 2 * Math.sqrt(Math.max(0, h * (h - e[0]) * (h - e[1]) * (h - e[2]))) / Math.max(...e) < .05; };
export const empuk = (P, o, ranting = false) => !!o.geometry.attributes.aux && (/^perdu/.test(o.name) || (/^pohon/.test(o.name) ? !!ranting : tipis(P)));

// potongan segi banyak P di satu sisi garis P[k] = v
const potong = (P, k, v, sisi) => {
  const o = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], da = (a[k] - v) * sisi, db = (b[k] - v) * sisi;
    if (da >= 0) o.push(a);
    if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
  }
  return o;
};
// f(kolom, baris, yBawah, yAtas) untuk tiap petak yang terkena segitiga P
export function cacah(P, X0, Z0, s, W, H, f) {
  const x0 = Math.min(P[0][0], P[1][0], P[2][0]), x1 = Math.max(P[0][0], P[1][0], P[2][0]), z0 = Math.min(P[0][2], P[1][2], P[2][2]), z1 = Math.max(P[0][2], P[1][2], P[2][2]);
  const i0 = Math.max(0, Math.floor((x0 - X0) / s)), i1 = Math.min(W - 1, Math.floor((x1 - X0) / s)), j0 = Math.max(0, Math.floor((z0 - Z0) / s)), j1 = Math.min(H - 1, Math.floor((z1 - Z0) / s));
  for (let j = j0; j <= j1; j++) {
    let B = P; if (j1 > j0) B = potong(potong(P, 2, Z0 + j * s, 1), 2, Z0 + (j + 1) * s, -1); if (!B.length) continue;
    for (let i = i0; i <= i1; i++) {
      let C = B; if (i1 > i0) C = potong(potong(B, 0, X0 + i * s, 1), 0, X0 + (i + 1) * s, -1); if (!C.length) continue;
      let a = 1e9, b = -1e9; for (const v of C) { if (v[1] < a) a = v[1]; if (v[1] > b) b = v[1]; } f(i, j, a, b);
    }
  }
}

export async function bangun({ hp = false, mobil = false } = {}) {
  const T = await import('three'), M = await import(pathToFileURL(path.join(AKAR, 'maps/telyu/index.js')).href), awas = console.warn; console.warn = () => {};
  const map = await M.muat({ scene: new T.Scene(), renderer: { shadowMap: {} }, cahaya: false, rinci: true, hp, ...PILIHAN }); console.warn = awas;
  if (!mobil) map.akar.remove(map.benda.mobil); /* kotaknya dihitung dari PARKED */ map.akar.updateMatrixWorld(true);
  // semua segitiga padat: [tiga titik di dunia, jenis dari jelajah.js, meshnya, tiga indeksnya]
  // ranting = true: ranting pohon hias ikut, dengan isi kelima true (dipakai benda.mjs untuk rasa tertahan)
  function* segitiga(ranting = false) {
    const m = new T.Matrix4(), q = new T.Matrix4(), v = new T.Vector3(), daftar = []; map.akar.traverse(o => { if (o.isMesh) daftar.push(o); });
    for (const o of daftar) {
      const keras = padat(M, o); if (!keras) continue; const jenis = ranting ? M.padat(o) : keras; const g = o.geometry, p = g.attributes.position, ix = g.index, n = (ix ? ix.count : p.count) / 3;
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
        m.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, q); m.multiply(q); }
        for (let t = 0; t < n; t++) {
          const I = [0, 1, 2].map(e => ix ? ix.getX(t * 3 + e) : t * 3 + e); if (jenis.saring && !jenis.saring(g, I)) continue; const tipis = ranting && keras !== jenis && !!keras.saring && !keras.saring(g, I); if (tipis && !dalam(g, I, RANTING)) continue;
          const P = I.map(i => { v.fromBufferAttribute(p, i).applyMatrix4(m); return [v.x, v.y, v.z]; });
          if (jenis.maks !== undefined && Math.min(P[0][1], P[1][1], P[2][1]) > jenis.maks) continue; yield [P, jenis, o, I, tipis];
        }
      }
    }
  }
  return { T, M, map, segitiga, cacah };
}
