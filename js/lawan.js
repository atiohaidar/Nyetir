// Yang digambar khusus waktu balapan: mobil lawan, pembatas belang di mulut jalan, garis start, dan garis balap di aspal. Dimuat waktu balapan pertama dipilih.
// Lawannya Ertiga yang sama dengan mobil pemain, tapi ketiganya digambar sekali jalan (InstancedMesh), dengan tiga tingkat bentuk menurut jaraknya (mobil/lawan.bin, dibuat alat/lawan.mjs).
import * as T from 'three';
import { UKURAN as U, BADAN } from './gerak.js';
import { buka, gambarPalet, GANDAR, POROS, JEJAK } from './ertiga.js';
import { gambarPelat } from './pelat.js';
const V = new URL(import.meta.url).search, N = 3;

export async function buatLawan({ scene, map, K, hp, mutu, pantulan, bahan: bahanPantul }) {
  const ringan = mutu === 'ringan', F = await buka('./mobil/lawan.bin' + V), G = {}; F.nama.forEach((n, i) => { G[n] = F.satu(i); });
  const TINGKAT = ringan ? [[1, 14], [2, 1e9]] : [[0, 22], [1, 60], [2, 1e9]];  // [bentuk, dipakai sampai sekian meter dari kamera]
  const akar = new T.Group(); akar.name = 'lawan'; akar.visible = false; scene.add(akar);
  // ---------- bahan. mobilke = warna cat (rgb), lalu nomor mobil ditambah setengah kalau sedang mengerem
  const [warna, sifat] = gambarPalet(), std = o => { const b = new T.MeshStandardMaterial({ metalness: 0, vertexColors: true, ...o }); b.defines.GF_MULUS = ''; /* butir permukaan menempel di dunia, bukan di benda yang berjalan */ return b; };
  const pelat = (() => { const c = document.createElement('canvas'), w = ringan ? 256 : 512, h = Math.round(w * 135 / 430), satu = document.createElement('canvas'); c.width = satu.width = w; satu.height = h; c.height = h * N; const g = c.getContext('2d'); for (let i = 0; i < N; i++) g.drawImage(gambarPelat(satu, 'BOT ' + (i + 1)), 0, h * i); const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const B = { cat: std({ roughness: .17 }), plastik: std({ metalness: 1, roughness: 1, map: warna, metalnessMap: sifat, roughnessMap: sifat }), kaca: std({ roughness: .07, color: new T.Color(.006, .008, .008) }), lampu: std({ roughness: .06, color: new T.Color(.16, .002, .003), emissive: new T.Color(1, .012, .008), emissiveIntensity: 2.6 }), pelat: std({ roughness: .5, map: pelat, color: new T.Color().setScalar(.78) }) };
  const celah = '{ float celah = smoothstep( .0, .60, vColor.r ); reflectedLight.directSpecular *= celah; reflectedLight.indirectSpecular *= celah; }', sela = { cat: ['#include <color_fragment>', 'diffuseColor.rgb *= vMobil.rgb;'], lampu: ['#include <emissivemap_fragment>', 'totalEmissiveRadiance *= step( .25, fract( vMobil.a ) );'], pelat: ['#include <map_fragment>', '']};
  for (const n in B) { B[n].name = 'lawan_' + n; B[n].onBeforeCompile = s => { s.vertexShader = 'attribute vec4 mobilke; varying vec4 vMobil;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvMobil = mobilke;' + (n === 'pelat' ? ` vMapUv.y = ( vMapUv.y + floor( mobilke.a ) ) / ${N}.0;` : '')); s.fragmentShader = 'varying vec4 vMobil;\n' + s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n\t' + celah + ({ pelat: ' reflectedLight.indirectSpecular *= .22;' /* seperti pelat pemain: cat tua berdebu */, cat: ' reflectedLight.indirectSpecular *= .62;' }[n] || '')); if (sela[n]?.[1]) s.fragmentShader = s.fragmentShader.replace(sela[n][0], sela[n][0] + '\n\t' + sela[n][1]); }; B[n].customProgramCacheKey = () => 'lawan_' + n; bahanPantul.add(B[n]); if (pantulan()) B[n].envMap = pantulan(); }

  // ---------- tiap tingkat: [bagian badan..., roda], tempat dan warnanya satu larik untuk semua bagian
  const tingkat = TINGKAT.map(([no]) => {
    const tempat = new T.InstancedBufferAttribute(new Float32Array(N * 16), 16), roda = new T.InstancedBufferAttribute(new Float32Array(N * 64), 16), ke = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), keRoda = new T.InstancedBufferAttribute(new Float32Array(N * 16), 4), M = [];
    for (const a of [tempat, roda, ke, keRoda]) a.setUsage(T.DynamicDrawUsage); const pasang = (g, b, A, K) => { if (!g) return; g.setAttribute('mobilke', K); const m = new T.InstancedMesh(g, b, 0); m.instanceMatrix = A; m.frustumCulled = false; m.receiveShadow = true; m.visible = false; m.name = b.name; akar.add(m); M.push(m); };
    for (const n in B) pasang(G[n + no], B[n], tempat, ke); pasang(G['roda' + no], B.plastik, roda, keRoda); return { M, tempat, roda, ke, keRoda };
  });

  // ---------- bayangan: yang dekat ikut peta bayangan benda bergerak, dan semuanya punya gelap di kolongnya
  const DEKAT = ringan ? 12 : 26, badan = Array.from({ length: N }, () => { const o = new T.Group(), m = new T.Mesh(G.bayang, new T.MeshBasicMaterial()); m.position.x = GANDAR; m.layers.set(9); o.add(m); akar.add(o); const lantai = new T.Group(); lantai.add(map.bayangan.sentuh(o)); akar.add(lantai); return { o, lantai, putar: 0 }; });

  // ---------- pembatas: dinding plastik berisi air, selang-seling merah bata dan putih. Panahnya menunjuk ke arah lintasan
  const belang = (dasar, tanda) => { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d'); g.fillStyle = dasar; g.fillRect(0, 0, 512, 192); g.fillStyle = tanda; for (let i = 0; i < 4; i++) { const x = 52 + i * 112; g.beginPath(); g.moveTo(x, 34); g.lineTo(x + 34, 34); g.lineTo(x + 74, 80); g.lineTo(x + 34, 126); g.lineTo(x, 126); g.lineTo(x + 40, 80); g.fill(); } const q = g.createLinearGradient(0, 110, 0, 192); q.addColorStop(0, 'rgba(66,58,44,0)'); q.addColorStop(1, 'rgba(66,58,44,.42)'); g.fillStyle = q; g.fillRect(0, 0, 512, 192); for (let i = 0; i < 90; i++) { const a = i * 97 % 512, b = i * 53 % 192; g.fillStyle = i % 2 ? 'rgba(40,36,30,.10)' : 'rgba(255,255,255,.08)'; g.fillRect(a, b, 6 + i % 26, 1.5); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshStandardMaterial({ map: t, roughness: .55 }); };
  const PEMBATAS = [belang('#9c3f31', '#ece9e0'), belang('#dedbd1', '#9c3f31')], dinding = (() => { // penampang [z, y] ditarik sepanjang sumbu x, kedua ujungnya ditutup
    const S = [[.25, 0], [.25, .16], [.15, .38], [.11, .82], [.07, .86], [-.07, .86], [-.11, .82], [-.15, .38], [-.25, .16], [-.25, 0]], l = 1.07, p = [], u = [], x = []; for (let i = 0; i < S.length - 1; i++) { const [a, b] = [S[i], S[i + 1]], o = p.length / 3; p.push(-l, a[1], a[0], l, a[1], a[0], l, b[1], b[0], -l, b[1], b[0]); u.push(0, a[1] / .86, 1, a[1] / .86, 1, b[1] / .86, 0, b[1] / .86); x.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    for (const s of [1, -1]) { const o = p.length / 3; for (const [z, y] of S) { p.push(l * s, y, z); u.push(.02, y / .86); } for (let i = 1; i < S.length - 1; i++) x.push(o, ...(s > 0 ? [o + i + 1, o + i] : [o + i, o + i + 1])); }
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(x); g = g.toNonIndexed(); g.computeVertexNormals(); return g; })();

  // ---------- garis balap di aspal: panah tiap 3 m di garis tercepat. Hijau = gas terus, oker = siap-siap, bata = rem; waktu harus mengerem panahnya juga berubah jadi garis melintang, jadi tidak cuma lewat warna
  const lari = { value: new T.Vector4() }, tanda = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  tanda.onBeforeCompile = s => { s.uniforms.lari = lari; // lari = letak pemain (nomor titik), lajunya, banyak titik, jarak antar titik
    s.vertexShader = 'attribute vec2 titik; attribute vec3 ujung; uniform vec4 lari; varying vec2 vTanda;\n' + s.vertexShader.replace('#include <begin_vertex>', `float depan = mod( titik.x - lari.x, lari.z ) * lari.w, jauh = clamp( lari.y * 3.6, 34.0, 95.0 ), perlu = lari.y / max( titik.y, 1.0 );
	vTanda = vec2( perlu, smoothstep( 3.5, 8.0, depan ) * ( 1.0 - smoothstep( jauh * .55, jauh, depan ) ) ); vec3 transformed = position + ujung * ( 1.0 - .82 * smoothstep( .98, 1.10, perlu ) );`).replace('#include <project_vertex>', '#include <project_vertex>\n\tif ( vTanda.y <= .002 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );');
    s.fragmentShader = 'varying vec2 vTanda;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor = vec4( mix( mix( vec3( .27, .55, .42 ), vec3( .93, .58, .07 ), smoothstep( .90, .97, vTanda.x ) ), vec3( .80, .15, .07 ), smoothstep( 1.02, 1.10, vTanda.x ) ), .86 * vTanda.y );'); };
  function gambarGaris(J) { const p = [], u = [], q = [], x = [], v = J.laju(.60, 5.6, 60), langkah = 3 / J.d, n = Math.floor(J.n / langkah); for (let i = 0; i < n; i++) { const f = i * J.n / n, [X, Y] = J.titik(f, J.di(J.garis, f)), [A, C] = J.titik(f + .4, J.di(J.garis, f + .4)), t = Math.atan2(C - Y, A - X), c = Math.cos(t), s = Math.sin(t), z = J.di(J.z, f) + .035, o = p.length / 3;
      for (const [a, w, m] of [[-.32, .74, -.42], [.32, .74, -.42], [.32, 0, .42], [.32, -.74, -.42], [-.32, -.74, -.42], [-.32, 0, .42]]) { p.push(X + a * c - w * s, z, -(Y + a * s + w * c)); u.push(m * c, 0, -m * s); q.push(f, J.di(v, f)); } x.push(o, o + 1, o + 2, o, o + 2, o + 5, o + 5, o + 2, o + 3, o + 5, o + 3, o + 4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('ujung', new T.Float32BufferAttribute(u, 3)); g.setAttribute('titik', new T.Float32BufferAttribute(q, 2)); g.setIndex(x); const m = new T.Mesh(g, tanda); m.frustumCulled = false; m.renderOrder = 4; m.name = 'garisbalap'; return m; }
  // garis start: tiga baris kotak hitam putih selebar jalan, dicat di aspal
  const catJalan = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  function garisStart(J) { const p = [], c = [], n = [], x = [], a = -J.di(J.kanan, 0), b = J.di(J.kiri, 0), m = Math.round((b - a) / .5), l = (b - a) / m; for (let r = 0; r < 3; r++) for (let i = 0; i < m; i++) { const o = p.length / 3, w = (r + i) % 2 ? .035 : .74; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const [X, Y] = J.titik((r + u - 1.5) * .5 / J.d, a + (i + v) * l); p.push(X, J.di(J.z, 0) + .022, -Y); c.push(w, w, w * .97); n.push(0, 1, 0); } x.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(x); const q = new T.Mesh(g, catJalan); q.receiveShadow = true; q.renderOrder = 1; q.name = 'garisstart'; return q; }

  let jalanan = null, lepas = null, kini = null; const O = new T.Object3D(), Q = new T.Object3D(), I = new T.Matrix4(), P = new T.Matrix4(), R = new T.Matrix4(), S = new T.Vector3(), maju = new T.Vector3();
  const taruh = (k, i) => { O.position.set(k.x, k.z ?? 0, -k.y); O.rotation.set(k.miring || 0, k.t, k.angguk || 0); O.updateMatrix(); const m = jalanan.dinding[i & 1]; m.setMatrixAt(i >> 1, O.matrix); m.instanceMatrix.needsUpdate = true; };
  // L = balapan yang dimainkan, atau null: semuanya disembunyikan
  function pasang(L) {
    if (jalanan) { lepas(); akar.remove(jalanan); jalanan.traverse(o => { o.isMesh && o.geometry !== dinding && o.geometry.dispose(); o.isInstancedMesh && o.dispose(); }); jalanan = null; } kini = L; akar.visible = !!L; for (const b of badan) map.bayangan.bergerak(b.o, !!L); if (!L) return;
    jalanan = new T.Group(); const J = L.lintasan, n = L.pembatas.length, tegak = new T.Group(); jalanan.dinding = [0, 1].map(q => { const m = new T.InstancedMesh(dinding, PEMBATAS[q], n + 1 - q >> 1); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'pembatasbalap'; tegak.add(m); return m; });
    jalanan.garis = gambarGaris(J); jalanan.add(tegak, garisStart(J), jalanan.garis); akar.add(jalanan); L.pembatas.forEach(taruh); lepas = map.bayangan.tambah(tegak); for (const b of badan) b.putar = 0;
  }
  // tiap gambar, sesudah fisika: a = letak di antara dua langkah fisika, kam = kamera
  function langkah(L, a, dt, kam, pemain) {
    const n = TINGKAT.map(() => 0); kam.getWorldDirection(maju); lari.value.set(L.aku.f, Math.max(0, pemain.v), L.lintasan.n, L.lintasan.d);
    L.lawan.forEach((q, i) => {
      const { m, lalu: u, kini: v } = q; if (m.z == null) m.pegas(0, K); const x = u.x + (v.x - u.x) * a, y = u.y + (v.y - u.y) * a, t = u.t + (v.t - u.t) * a, z = m.ban, dasar = (z[0] + z[1] + z[2] + z[3]) / 4, b = badan[i];
      S.set(x + 1.4 * Math.cos(t), dasar, -y - 1.4 * Math.sin(t)); const d = S.distanceTo(kam.position), belakang = S.sub(kam.position).dot(maju) < -4, no = belakang ? TINGKAT.length - 1 : TINGKAT.findIndex(([, j]) => d < j), k = tingkat[no], j = n[no]++;
      O.position.set(x, dasar, -y); O.rotation.set(0, t, 0); O.updateMatrix(); Q.position.set(0, m.z - BADAN.b * m.angguk - dasar, 0); Q.rotation.set(m.miring, 0, m.angguk); Q.updateMatrix(); I.multiplyMatrices(O.matrix, Q.matrix).multiply(P.makeTranslation(GANDAR, 0, 0)); I.toArray(k.tempat.array, j * 16);
      const rem = m.tRem > 0 || m.rem > 1; k.ke.setXYZW(j, ...q.cat, i + (rem ? .5 : 0)); b.putar = (b.putar - m.v * dt / U.rodaR) % (2 * Math.PI); const [kiri, kanan] = m.sudutRoda();
      for (let w = 0; w < 4; w++) { P.makeTranslation(POROS[w >> 1] + GANDAR, U.rodaR + z[w] - dasar, (w & 1 ? 1 : -1) * JEJAK[w >> 1]); I.multiplyMatrices(O.matrix, P).multiply(R.makeRotationY(w === 0 ? kiri : w === 1 ? kanan : 0)).multiply(R.makeRotationZ(b.putar)); if (!(w & 1)) I.multiply(R.makeRotationY(Math.PI)); I.toArray(k.roda.array, (j * 4 + w) * 16); k.keRoda.setXYZW(j * 4 + w, 1, 1, 1, i); }
      b.o.position.copy(O.position); b.o.rotation.copy(O.rotation); b.lantai.position.copy(O.position); b.lantai.rotation.copy(O.rotation); b.lantai.visible = d < 260; b.o.visible = d < DEKAT;
    });
    tingkat.forEach((k, no) => { const c = n[no]; for (const m of k.M) { m.visible = c > 0; m.count = m === k.M.at(-1) ? c * 4 : c; } if (c) for (const b of [k.tempat, k.roda, k.ke, k.keRoda]) b.needsUpdate = true; });
  }
  return { akar, pasang, langkah, geser: taruh, bantu: v => { if (jalanan) jalanan.garis.visible = v; } };
}
