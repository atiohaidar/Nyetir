// Gambar benda ringan (js/benda.js). Bangku dan rambu menyatu dalam jaring besar milik map, jadi yang dipindah titik-titiknya sendiri di penyangga yang sama: tidak ada gambar tambahan.
// Titik mana milik benda mana dicari sekali tiap ada bagian map yang baru dimuat, sedikit demi sedikit supaya tidak tersendat. Pohon kecil dan perdu benda berulang: cukup matriksnya
const KOTAK = 4, pinggir = (k, y = 9) => k.jenis === 'tanaman' ? y > k.alas + .55 ? 2.3 : .2 : y > k.alas + .8 ? .55 : .14, /* papan rambu dan daun menjulur melewati tiangnya */  no = (x, z) => Math.floor(x / KOTAK) * 100000 + Math.floor(z / KOTAK);
export function* cariTitik(daftar, P, segitiga, ox, oz, jeda = 20000) { // daftar benda; P = atribut letak; segitiga = [indeks atau null, ...] semua jaring yang memakainya. Hasil: Map benda -> titik
  const A = P.array, K = new Map(), hasil = new Map(), milik = new Int32Array(P.count).fill(-1); let ada = false;
  daftar.forEach((k, n) => { const [a, b, c, d] = k.petak, TEPI = pinggir(k); for (let i = Math.floor((a - TEPI) / KOTAK); i <= Math.floor((c + TEPI) / KOTAK); i++) for (let j = Math.floor((b - TEPI) / KOTAK); j <= Math.floor((d + TEPI) / KOTAK); j++) { const q = i * 100000 + j; (K.get(q) || K.set(q, []).get(q)).push(n); } });
  for (let v = 0, o = 0; v < P.count; v++, o += 3) { if (v % jeda === jeda - 1) yield; const x = A[o] + ox, z = A[o + 2] + oz, y = A[o + 1], L = K.get(no(x, z)); if (!L || y > 4.5) continue; let pas = 9; for (const n of L) { const k = daftar[n], [a, b, c, d] = k.petak, TEPI = pinggir(k, y); if (x > a - TEPI && x < c + TEPI && z > b - TEPI && z < d + TEPI && y > k.alas - .45 && y < k.alas + k.tinggi + (TEPI > 1 ? 2.6 : .2)) { const j = Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d)); if (j < pas) { pas = j; milik[v] = n; ada = true; } } } }
  if (!ada) return hasil;
  // segitiga yang salah satu titiknya di luar benda = bagian benda lain (tanah, dinding), dan semua yang tersambung ke situ ikut dilepas
  const T = []; let hitung = 0; for (const I of segitiga) { const L = I?.array, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { if (++hitung % jeda === 0) yield; const a = L ? L[i] : i, b = L ? L[i + 1] : i + 1, c = L ? L[i + 2] : i + 2; if (a < P.count && b < P.count && c < P.count /* titik yang tidak ada membuat putaran di bawah tidak pernah selesai */ && (milik[a] >= 0 || milik[b] >= 0 || milik[c] >= 0)) T.push(a, b, c); } }
  for (let ubah = true; ubah;) { ubah = false; for (let i = 0; i < T.length; i += 3) { const a = milik[T[i]], b = milik[T[i + 1]], c = milik[T[i + 2]]; if (a === b && b === c) continue; const n = Math.min(a, b, c); /* di antara dua benda: ikut salah satunya, utuh */ milik[T[i]] = milik[T[i + 1]] = milik[T[i + 2]] = n; ubah = true; } }
  const dipakai = new Set(T); for (let v = 0; v < P.count; v++) if (milik[v] >= 0 && dipakai.has(v)) { const k = daftar[milik[v]]; (hasil.get(k) || hasil.set(k, []).get(k)).push(v); }
  return hasil;
}
export function gambarBenda(T, { K, map }) {
  const B = K.benda, akar = map.akar, dikenal = new WeakSet(), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), p = new T.Vector3(), sumbu = new T.Vector3(), W = new T.Matrix4(), v = new T.Vector3(), N3 = new T.Matrix3();
  let kerja = null, hitung = 0, ulang = [];
  const alas = k => k.alas ??= K.tinggi(k.x0, k.y0);
  const terpasang = o => { while (o && o !== akar) o = o.parent; return !!o; };
  function* telusuri() {
    for (const k of B.semua) { k.pohon = null; if (k.gambar) { k.gambar = k.gambar.filter(g => terpasang(g.m)); if (!k.gambar.length) k.gambar = null; } } for (const q of B.perdu) q.pohon = null; // bagian map yang sudah dibuang tidak boleh ikut tertahan di memori
    const G = new Map(), ox = akar.position.x, oz = akar.position.z; akar.updateMatrixWorld();
    const belum = new Set(); akar.getObjectByName('daerah')?.children.forEach(g => g.visible || g.traverse(m => belum.add(m))); // daerah yang masih dipasang: bentuknya bisa diganti di tengah pencarian (lereng-gambar.js). Dicari sesudah tampil
    akar.traverse(m => { if (!m.isMesh || belum.has(m) || m.isInstancedMesh || m.gabungan || /^(siluet|air|langit)/.test(m.name) || Math.abs(m.matrixWorld.elements[0] - 1) > 1e-6 || Math.abs(m.matrixWorld.elements[12] - ox) > 1e-3 || m.matrixWorld.elements[13]) return; const P = m.geometry.attributes.position; if (!P || dikenal.has(P) || P.isInterleavedBufferAttribute || !(P.array instanceof Float32Array)) return; (G.get(P) || G.set(P, { m: [], N: m.geometry.attributes.normal }).get(P)).m.push(m); });
    const L = B.semua.filter(k => k.hidup && k.jenis !== 'pohon'); L.forEach(alas); yield;
    for (const [P, g] of G) { const H = yield* cariTitik(L, P, g.m.map(m => m.geometry.index), ox, oz); dikenal.add(P); for (const [k, t] of H) { (k.gambar ||= []).push({ P, N: g.N, m: g.m[0], t, p0: Float32Array.from(t.flatMap(i => [P.getX(i), P.getY(i), P.getZ(i)])), n0: g.N && Float32Array.from(t.flatMap(i => [g.N.getX(i), g.N.getY(i), g.N.getZ(i)])) }); B.berubah.add(k); } yield; }
    // pohon dan perdu
    const dekat = new Map(); for (const k of [...B.semua.filter(k => k.hidup && k.jenis === 'pohon'), ...B.perdu]) { k.pohon = null; const q = no(k.x0, -k.y0); (dekat.get(q) || dekat.set(q, []).get(q)).push(k); }
    for (const e of map.berulang()) { if (!e.daun) continue; const A = e.dari[0], m = e.L[0].m, w = m.matrixWorld.elements; for (let i = 0; i < e.n; i++) { const x = A[i * 16 + 12] + w[12], z = A[i * 16 + 14] + w[14]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of dekat.get(no(x + a * KOTAK, z + b * KOTAK)) || []) if (Math.abs(k.x0 - x) < .06 && Math.abs(-k.y0 - z) < .06) { k.pohon = { m, i }; if (!k.asal) k.asal = Array.from(A.subarray(i * 16, i * 16 + 16)); } } yield; }
    for (const k of B.semua) if (k.pohon && k.jatuh) B.berubah.add(k);
  }
  // letak benda dibanding letak aslinya: geser, putar, lalu rebah di tepi alasnya
  function letak(k) {
    const h0 = alas(k), h = K.tinggi(k.x, k.y), s = k.jenis === 'benda' ? Math.abs(k.ax) * k.p + Math.abs(k.ay) * k.l : 0, c = Math.cos(k.t), n = Math.sin(k.t), ax = k.ax * c - k.ay * n, ay = k.ax * n + k.ay * c, q = k.rebah * Math.PI / 2 * (k.jenis === 'pohon' || k.jenis === 'tanaman' ? .86 : .98);
    M.makeTranslation(-k.x0, -h0, k.y0); W.makeRotationY(k.t - k.t0); M.premultiply(W); if (q || k.angguk || k.miring) { p.set(ax * s, 0, -ay * s); M.premultiply(W.makeTranslation(-p.x, 0, -p.z)); Q.setFromAxisAngle(sumbu.set(-ay, 0, -ax).normalize(), q); M.premultiply(W.makeRotationFromQuaternion(Q)); M.premultiply(W.makeTranslation(p.x, 0, p.z)); }
    return M.premultiply(W.makeTranslation(k.x, h, -k.y)); // di koordinat game
  }
  const O = new T.Matrix4(), akarM = new T.Matrix4(), balik = new T.Matrix4();
  function pindahkan(k) {
    letak(k); akarM.makeTranslation(akar.position.x, 0, akar.position.z); balik.makeTranslation(-akar.position.x, 0, -akar.position.z); O.copy(balik).multiply(M).multiply(akarM);
    if (k.pohon) { W.fromArray(k.asal).premultiply(O); map.geser(k.pohon.m, k.pohon.i, W); }
    if (!k.gambar) return; N3.setFromMatrix4(O);
    for (const g of k.gambar) { let a = -9, b = -9; const kirim = () => { for (const A of [g.P, g.N]) if (A && b >= a && a >= 0) A.addUpdateRange(a * A.itemSize, (b - a + 1) * A.itemSize); };
      g.t.forEach((i, n) => { v.fromArray(g.p0, n * 3).applyMatrix4(O).toArray(g.P.array, i * 3); if (g.n0) { v.fromArray(g.n0, n * 3).applyMatrix3(N3); g.N.setXYZ(i, v.x, v.y, v.z); } if (i > b + 60) { kirim(); a = i; } b = i; }); kirim(); g.P.needsUpdate = true; if (g.N) g.N.needsUpdate = true; }
  }
  const gepeng = q => { if (!q.pohon) return; W.fromArray(q.asal); S.set(1 + .12 * q.gepeng, 1 - .55 * q.gepeng, 1 + .12 * q.gepeng); W.scale(S); map.geser(q.pohon.m, q.pohon.i, W); };
  return {
    // dipanggil waktu layar muat masih menutup: semuanya sekaligus
    siap() { for (const _ of telusuri()); kerja = null; },
    langkah(x, y) { // tiap bingkai; true = ada yang bergerak, bayangannya perlu dihitung ulang
      if (++hitung % 12 === 0) { const n = akar.getObjectByName('daerah')?.children.map(g => g.visible && g.name + g.id).join(); if (n !== ulang) { ulang = n; kerja = telusuri(); } }
      if (kerja) { const t = performance.now(); while (performance.now() - t < .8) if (kerja.next().done) { kerja = null; break; } }
      B.rapikan(x, y); const ada = B.berubah.size > 0 || B.gepeng.size > 0; for (const k of B.berubah) pindahkan(k); B.berubah.clear(); for (const q of B.gepeng) gepeng(q); B.gepeng.clear(); return ada;
    },
  };
}
