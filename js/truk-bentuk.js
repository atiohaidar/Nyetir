// Bentuk truk: memuat model, menyiapkan simpul yang bergerak, lampu, dan tiga selang antara kepala dan ekor.
// Sumbu: x maju, y atas, z kanan. Titik nol kepala di tengah gandar belakang, titik nol ekor di pasak, dua-duanya di tanah.
import * as T from 'three';
export const PASAK = .55, RODA = .526;
const SELANG = [[-.16, .32, 0xb0281c, 9], [0, 0, 0x202224, 0], [.16, -.32, 0xd0a01c, 9]]; // z di kepala, z di ekor (dari depan hidung ekor), warna, jumlah ulir

export function siapkanTruk(gltf, { hp = false } = {}) {
  const akar = gltf.scene, S = n => akar.getObjectByName(n), bahan = {};
  akar.traverse(o => { if (o.isMesh) bahan[o.material.name] = o.material; });
  if (bahan.kaca) bahan.kaca.forceSinglePass = true;
  const kepala = S('kepala'), ekor = S('trailer'), kabin = S('kabin'), setir = S('setir');
  const rd = ['kiri', 'kanan'].map(s => S('roda_depan_' + s)), rb = ['kiri', 'kanan'].map(s => S('roda_belakang_' + s)), re = [1, 2].map(i => S('roda_ekor_' + i));
  for (const r of rd) r.rotation.order = 'YXZ'; // belok dulu, baru berputar
  // selang: titik dihitung di koordinat kepala, jadi ikut bergerak saat truk menekuk
  const n = hp ? 48 : 84, k = hp ? 4 : 5, V = new Float32Array(3 * (n + 1) * k * 3), N = new Float32Array(V.length), W = new Float32Array(V.length), I = [];
  SELANG.forEach(([, , c], s) => { const w = new T.Color(c); for (let i = 0; i <= n; i++) for (let j = 0; j < k; j++) { const q = (s * (n + 1) + i) * k + j; W.set([w.r, w.g, w.b], q * 3); if (i < n) { const a = (s * (n + 1) + i) * k, b = (j + 1) % k; I.push(a + j, a + b, a + k + b, a + j, a + k + b, a + k + j); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(V, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(W, 3)); g.setIndex(I);
  const selang = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .45 })); selang.name = 'selang'; selang.frustumCulled = false; kepala.add(selang);
  const a = new T.Vector3(), b = new T.Vector3(), p = new T.Vector3(), l = new T.Vector3(), t = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), ATAS = new T.Vector3(0, 1, 0); let dulu = null;
  function gambarSelang(tekuk) { if (dulu !== null && Math.abs(tekuk - dulu) < .002) return; dulu = tekuk; const c = Math.cos(tekuk), d = Math.sin(tekuk);
    SELANG.forEach(([zk, ze, , ulir], s) => { a.set(2.52, 1.68, zk); const x = .79, z = -ze; b.set(PASAK + x * c + z * d, 1.40, -x * d + z * c); const jauh = a.distanceTo(b), lor = Math.max(.05, .30 - .12 * (jauh - 1.2)); t.copy(b).sub(a).normalize(); u.crossVectors(ATAS, t).normalize(); v.crossVectors(t, u);
      for (let i = 0; i <= n; i++) { const f = i / n, e = Math.min(1, Math.min(f, 1 - f) * 7), r = ulir ? .036 * e : 0, h = f * ulir * 2 * Math.PI; p.copy(a).lerp(b, f); p.y -= lor * 4 * f * (1 - f); p.addScaledVector(u, r * Math.cos(h)).addScaledVector(v, r * Math.sin(h));
        // arah selang di titik ini
        const w = ulir * 2 * Math.PI; l.copy(b).sub(a); l.y -= lor * 4 * (1 - 2 * f); l.addScaledVector(u, -r * w * Math.sin(h)).addScaledVector(v, r * w * Math.cos(h)).normalize(); const m = Math.abs(l.y) > .95 ? u : ATAS, ax = l.z * m.y - l.y * m.z, ay = l.x * m.z - l.z * m.x, az = l.y * m.x - l.x * m.y, q = 1 / Math.hypot(ax, ay, az), Ax = -ax * q, Ay = -ay * q, Az = -az * q, Bx = l.y * Az - l.z * Ay, By = l.z * Ax - l.x * Az, Bz = l.x * Ay - l.y * Ax, tebal = ulir ? .0085 : .013;
        for (let j = 0; j < k; j++) { const o = j / k * 2 * Math.PI, C = Math.cos(o), D = Math.sin(o), y = ((s * (n + 1) + i) * k + j) * 3, X = Ax * C + Bx * D, Y = Ay * C + By * D, Z = Az * C + Bz * D; V[y] = p.x + X * tebal; V[y + 1] = p.y + Y * tebal; V[y + 2] = p.z + Z * tebal; N[y] = X; N[y + 1] = Y; N[y + 2] = Z; } } });
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; }
  gambarSelang(0);
  return { akar, kepala, ekor, kabin, setir, bahan, selang, rodaDepan: rd, rodaBelakang: rb, rodaEkor: re, spion: { kiri: S('kaca_spion_kiri'), kanan: S('kaca_spion_kanan') }, mata: S('mata_sopir'),
    // tekuk: sudut ekor terhadap kepala (rad, + = ekor berputar ke kiri dilihat dari atas); ekor tetap anak akar, letaknya diatur di sini
    tekuk(q) { ekor.position.set(kepala.position.x + PASAK * Math.cos(kepala.rotation.y), kepala.position.y, kepala.position.z - PASAK * Math.sin(kepala.rotation.y)); ekor.rotation.y = kepala.rotation.y + q; gambarSelang(q); },
    // belok: [kiri, kanan] rad; putar: sudut gelinding (rad) roda depan, belakang kiri, belakang kanan, ekor; setirRad: putaran setir, + = ke kiri
    roda({ belok = [0, 0], depan = 0, belakang = [0, 0], ekor = 0, setirRad = 0 }) { rd.forEach((r, i) => r.rotation.set(0, belok[i], -depan)); rb.forEach((r, i) => { r.rotation.z = -belakang[i]; }); for (const r of re) r.rotation.z = -ekor; setir.rotation.z = setirRad; },
    // lampu: depan, rem 0..2 (1 = senja, 2 = rem), kiri, kanan, mundur
    lampu({ depan = 0, rem = 0, kiri = 0, kanan = 0, mundur = 0 }) { const E = (n, v) => { if (bahan[n]) bahan[n].emissiveIntensity = v; }; E('lampu_depan', depan * 6); E('lampu_rem', rem === 2 ? 2.4 : rem ? .6 : 0); E('lampu_sein_kiri', kiri * 2.2); E('lampu_sein_kanan', kanan * 2.2); E('lampu_mundur', mundur * 2.5); } };
}
