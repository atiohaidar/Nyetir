// Daun pohon dan semak: daun(g) menyederhanakan bentuknya dan memberi daftar tingkat, pasangDaun(bahan) memasang shadernya.
import { acak, bagi, susunIndeks, sisi } from './rapat.js';

// pohon dan semak memakai satu bentuk tetap dari jauh sampai dekat (TETAP bagian kartunya, yang tersisa membesar), jadi tidak berubah atau
// tiba-tiba lebih lebat waktu didekati
const TETAP = { irit: 0.2, lain: 0.32, semakIrit: 0.3, semak: 0.5, kecilIrit: 0.45, kecil: 0.7 }, // semak dan pohon kecil (ketapang, menjari): kartunya memang sudah sedikit
  BATANG_JAUH = 60; // m; dari sini batang dan cabangnya bersisi lebih sedikit, daunnya sama

export function daunJarak(bekal) {
  const { T, irit } = bekal;
  // ---------- daun
  const bahanDaun = new Set(),
    daun = (g, semak = false) => {
      const P = g.attributes.position,
        A = g.attributes.aux,
        I = g.index,
        nv = P.count,
        induk = Int32Array.from({ length: nv }, (_, i) => i),
        cari = i => {
          while (induk[i] !== i) i = induk[i] = induk[induk[i]];
          return i;
        };
      for (let i = 0; i < I.count; i += 3) {
        const a = cari(I.getX(i));
        induk[cari(I.getX(i + 1))] = a;
        induk[cari(I.getX(i + 2))] = a;
      }
      const K = new Map();
      for (let i = 0; i < nv; i++) {
        const r = cari(i);
        let k = K.get(r);
        if (!k) K.set(r, (k = { n: 0, daun: A.getX(i) > 0.5, a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9] }));
        k.n++;
        const p = [P.getX(i), P.getY(i), P.getZ(i)];
        for (let e = 0; e < 3; e++) {
          k.a[e] = Math.min(k.a[e], p[e]);
          k.b[e] = Math.max(k.b[e], p[e]);
        }
      }
      let no = 0;
      const lambat = [...K.values()].filter(k => k.daun && k.n <= 8).length < 340 ? 2 : 0;
      for (const k of K.values()) {
        const L = Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1], k.b[2] - k.a[2]);
        k.r = k.daun ? (k.n <= 8 ? acak(no) * 0.994 : 1) : L < 1.5 && k.a[1] > 0.5 ? 0.25 + acak(no) * 0.744 : 1;
        no++;
      }
      const q = new Float32Array(nv * 4);
      for (let i = 0; i < nv; i++) {
        const k = K.get(cari(i));
        for (let e = 0; e < 3; e++) q[i * 4 + e] = (k.a[e] + k.b[e]) / 2;
        q[i * 4 + 3] = k.r < 1 ? k.r + lambat : 1;
      }
      g.setAttribute('gugus', new T.BufferAttribute(q, 4));
      return bertingkat(g, cari, q, lambat, semak);
    };
  // kartu daunnya diurutkan menurut hilangnya, dan batang dan cabang (jaring melingkar buatan benda/tanaman/, r titik tiap
  // lingkar) memakai titik yang lebih sedikit menurut
  // lebarnya di layar. Titiknya tetap yang lama, jadi letak dan warnanya tidak berubah; cabang yang lebih tipis dari sepertiga titik layar dilewati
  const bertingkat = (g, cari, q, lambat, semak) => {
    const P = g.attributes.position,
      C = new Map(),
      kartu = [];
    let I = g.index;
    for (let i = 0; i < I.count; i += 3) {
      const a = I.getX(i);
      if (q[a * 4 + 3] !== 1) {
        kartu.push([q[a * 4 + 3] - lambat, i]);
        continue;
      }
      const r = cari(a);
      (C.get(r) || C.set(r, []).get(r)).push(i);
    }
    kartu.sort((a, b) => a[0] - b[0]); // dari dekat: batang utuh dulu, lalu kartunya menurut urutan hilangnya
    const kecil = kartu.length > 200; // segitiga; yang kurang dari ini (palem) dipakai semua
    const bagian = lambat && semak ? (irit ? TETAP.semakIrit : TETAP.semak) : lambat ? (!kecil ? 1 : irit ? TETAP.kecilIrit : TETAP.kecil) : irit ? TETAP.irit : TETAP.lain,
      dipakai = kartu.filter(([r]) => r < bagian);
    const besar = Math.pow(bagian, -0.36);
    for (let i = 0; i < P.count; i++) {
      if (q[i * 4 + 3] === 1) continue;
      P.setXYZ(i, ...[0, 1, 2].map(e => q[i * 4 + e] + (P.getComponent(i, e) - q[i * 4 + e]) * besar));
      q[i * 4 + 3] = -besar; // negatif = sudah tetap, isinya pembesaran kartunya
    }
    P.needsUpdate = true;
    const ix = [];
    for (const L of C.values()) for (const i of L) ix.push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
    for (const [, i] of dipakai) ix.push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
    const asli = g.index.clone();
    g.setIndex(susunIndeks(T, ix, P.count));
    g.setDrawRange(0, ix.length);
    I = asli;
    const titik = irit ? 627 : 1500; // satu meter di jarak satu meter: HP 844 x 390 dengan 1,5 titik per piksel, atau layar laptop 1080 titik
    const jaring = (L, d) => {
      const a = I.getX(L[0]),
        s = I.getX(L[0] + 1) - a,
        n = L.length / 2 / (s - 1) + 1,
        o = [];
      let tertata = s > 3 && Number.isInteger(n) && n > 1;
      if (tertata)
        for (let k = 0; k < L.length && tertata; k += 2) {
          const j = a + ((k / 2 / (s - 1)) | 0) * s + ((k / 2) % (s - 1));
          tertata = I.getX(L[k]) === j && I.getX(L[k] + 1) === j + s && I.getX(L[k] + 2) === j + 1;
        }
      if (!tertata) return L.flatMap(i => [I.getX(i), I.getX(i + 1), I.getX(i + 2)]);
      let tebal = 0,
        panjang = 0;
      for (let j = 0; j < n; j++) {
        tebal = Math.max(tebal, sisi(P, a + j * s, a + j * s + ((s - 1) >> 1)));
        if (j) panjang += sisi(P, a + j * s, a + j * s - s);
      }
      const px = (tebal * titik) / d;
      if (px < (d > 90 ? 0.85 : 0.34)) return o;
      const m = Math.min(s - 1, px > 90 ? 99 : px > 30 ? 9 : px > 9 ? 6 : px > 4.5 ? 5 : px > 2.2 ? 4 : 3),
        t = Math.min(
          n - 1,
          Math.max(1, Math.round(tebal > panjang * 0.3 ? Math.sqrt(px) * 0.75 : (panjang * titik) / d / 34)),
        ),
        U = (j, k) => a + Math.round((j / t) * (n - 1)) * s + Math.round((k / m) * (s - 1));
      for (let j = 0; j < t; j++)
        for (let k = 0; k < m; k++)
          o.push(U(j, k), U(j + 1, k), U(j, k + 1), U(j, k + 1), U(j + 1, k), U(j + 1, k + 1));
      return o;
    };
    const jauh = [];
    for (const [, i] of dipakai) jauh.push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
    for (const L of C.values()) for (const v of jaring(L, BATANG_JAUH)) jauh.push(v);
    return [{ mulai: BATANG_JAUH, g: bagi(T, g, susunIndeks(T, jauh, P.count)) }];
  };
  const pasangDaun = b => {
    if (bahanDaun.has(b)) return;
    bahanDaun.add(b);
    const l = b.onBeforeCompile,
      k0 = b.customProgramCacheKey.bind(b),
      kunci = k0() + '|jarak';
    b.onBeforeCompile = (s, r) => {
      l.call(b, s, r);
      s.vertexShader =
        'attribute vec4 gugus;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `#ifdef USE_INSTANCING
            if(gugus.w<0.)gSkala=-gugus.w;
#endif
#include <project_vertex>`,
        );
    };
    b.customProgramCacheKey = () => kunci;
    b.needsUpdate = true;
  };

  return { pasangDaun, daun };
}
