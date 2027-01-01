// Yang digambar khusus waktu balapan: mobil lawan, pembatas belang di mulut jalan, garis start, dan garis balap di aspal. Dimuat waktu balapan pertama dipilih.
// Lawannya Ertiga yang sama dengan mobil pemain, tapi ketiganya digambar sekali jalan (InstancedMesh), dengan tiga tingkat bentuk menurut jaraknya (mobil/lawan.bin, dibuat alat/lawan.mjs).
// Teman di main bareng yang memakai Avanza: mobil/lawan-avanza.bin, baru dimuat waktu ada yang memakainya. Bahannya sama untuk kedua mobil
import { sandarTanah, tinggiTanah } from './landai.js';
import { hematkah, MUTU } from '../maps/telyu/tampilan/grafis/mutu.js'; import { rapatkan } from '../maps/telyu/tampilan/jarak/index.js';
import * as T from 'three';
import { pembatasAir } from '../maps/telyu/tempat/basemen/pembatas-air.js';
import { buka, gambarPalet } from './ertiga.js';
import { rupaMobil } from './rupa.js'; import { rapikanJenis } from './kendaraan.js';
import { gambarPelat } from './pelat.js'; import { buatArmada } from './motor.js';
import { debu } from './ertiga-detail.js'; import { buatStrobo, tulisanPatroli, CAT_PATROLI, DOFF_PATROLI } from './strobo.js';
const V = new URL(import.meta.url).search;

export async function buatLawan({ scene, map, K, hp, mutu, pantulan, bahan: bahanPantul, banyak: N = 3 }) {
  const ringan = hematkah(mutu), jenisDari = q => q.m.spek.id;
  const TINGKAT = ringan ? [[1, 14], [2, 1e9]] : [[0, 22], [1, 60], [2, 1e9]];  // [bentuk, dipakai sampai sekian meter dari kamera]
  const akar = new T.Group(); akar.name = 'lawan'; akar.visible = false; scene.add(akar);
  // ---------- bahan. mobilke = warna cat (rgb), lalu nomor mobil ditambah setengah kalau sedang mengerem
  const [warna, sifat] = gambarPalet(), std = o => { const b = new T.MeshStandardMaterial({ metalness: 0, vertexColors: true, ...o }); b.defines.GF_MULUS = ''; /* butir permukaan menempel di dunia, bukan di benda yang berjalan */ return b; };
  const pelat = (() => { const c = document.createElement('canvas'), w = ringan ? 256 : 512, h = Math.round(w * 135 / 430), satu = document.createElement('canvas'); c.width = satu.width = w; satu.height = h; c.height = h * N; const g = c.getContext('2d'); const t = new T.CanvasTexture(c), kini = []; /* bot: BOT 1 sampai 3. Main bareng: pelat pilihan temannya */ t.tulis = a => { for (let i = 0; i < N; i++) { const teks = a[i]?.pelat || 'BOT ' + (i + 1), jenis = a[i] ? rupaMobil(jenisDari(a[i])).pelat : 'mobil', k = teks + jenis; if (k !== kini[i]) { kini[i] = k; g.drawImage(gambarPelat(satu, teks, jenis), 0, h * i); t.needsUpdate = true; } } }; t.tulis([]); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const B = { cat: std({ roughness: .17 }), plastik: std({ metalness: 1, roughness: 1, map: warna, metalnessMap: sifat, roughnessMap: sifat }), kaca: std({ roughness: .07, color: new T.Color(.006, .008, .008) }), lampu: std({ roughness: .06, color: new T.Color(.16, .002, .003), emissive: new T.Color(1, .012, .008), emissiveIntensity: 2.6 }), pelat: std({ roughness: .5, map: pelat, color: new T.Color().setScalar(.78) }) };
  const celah = '{ float celah = smoothstep( .0, .60, vColor.r ); reflectedLight.directSpecular *= celah; reflectedLight.indirectSpecular *= celah; }', sela = { cat: ['#include <color_fragment>', CAT_PATROLI], lampu: ['#include <emissivemap_fragment>', 'totalEmissiveRadiance *= step( .25, fract( vMobil.a ) );'], pelat: ['#include <map_fragment>', '']};
  // debu jalan yang sama dengan mobil pemain
  const KENA_DEBU = '#include <metalnessmap_fragment>\n\t{ float dD = debuJalan( vLetak ); diffuseColor.rgb = mix( diffuseColor.rgb, warnaDebu( vLetak ) * vColor.r, dD ); metalnessFactor *= 1. - dD; roughnessFactor = mix( roughnessFactor, .95, dD ); }';
  const tulisan = tulisanPatroli(), strobo = Array.from({ length: N }, () => buatStrobo()); akar.add(...strobo);
  for (const n in B) { B[n].name = 'lawan_' + n; B[n].onBeforeCompile = s => { if (n === 'cat') s.uniforms.petaPatroli = { value: tulisan }; s.vertexShader = 'attribute vec4 mobilke; varying vec4 vMobil; varying vec3 vLetak;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvMobil = mobilke; vLetak = position;' + (n === 'pelat' ? ` vMapUv.y = ( vMapUv.y + floor( mobilke.a ) ) / ${N}.0;` : '')); s.fragmentShader = (n === 'cat' ? 'uniform sampler2D petaPatroli; ' : '') + 'varying vec4 vMobil; varying vec3 vLetak;\n' + s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n\t' + celah + ({ pelat: ' reflectedLight.indirectSpecular *= .22;' /* seperti pelat pemain: cat tua berdebu */, cat: ' reflectedLight.indirectSpecular *= .62;' }[n] || '')); if (sela[n]?.[1]) s.fragmentShader = s.fragmentShader.replace(sela[n][0], sela[n][0] + '\n\t' + sela[n][1]); if (n === 'cat') s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\t' + DOFF_PATROLI); if (n === 'cat' || n === 'plastik') s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>' + debu(ringan)).replace('#include <metalnessmap_fragment>', n === 'cat' ? KENA_DEBU.replace('debuJalan( vLetak )', 'debuJalan( vLetak ) * ( vMobil.r > 1.5 ? .45 : 1. )') : KENA_DEBU); }; B[n].customProgramCacheKey = () => 'lawan_' + n; bahanPantul.add(B[n]); if (pantulan()) B[n].envMap = pantulan(); }

  // ---------- tiap tingkat: [bagian badan..., roda], tempat dan warnanya satu larik untuk semua bagian
  let kini = null; const DEKAT = ringan ? 12 : 26, putar = [0, 0, 0], jajaran = {}, dimuat = {}; let armada = null;  // jajaran = { ertiga, avanza }: bentuk, tempat, dan bayangan tiap jenis mobil
  const muatJenis = jenis => dimuat[jenis] ||= (async () => { if (jenis === 'motor') { armada = await buatArmada({ map, akar, mutu, bahanPantul, pantulan, N }); return; } const R = rupaMobil(jenis), F = await buka(`./mobil/${R.lawan}.bin` + V), G = {}; F.nama.forEach((n, i) => { G[n] = F.satu(i); });
  if (MUTU[mutu].enteng) for (const n of ['plastik1', 'roda1']) if (G[n]) G[n] = rapatkan(T, G[n], .03);
  const tingkat = TINGKAT.map(([no]) => {
    const tempat = new T.InstancedBufferAttribute(new Float32Array(N * 16), 16), roda = new T.InstancedBufferAttribute(new Float32Array(N * 64), 16), ke = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), keRoda = new T.InstancedBufferAttribute(new Float32Array(N * 16), 4), M = [];
    for (const a of [tempat, roda, ke, keRoda]) a.setUsage(T.DynamicDrawUsage); const pasang = (g, b, A, K) => { if (!g) return; g.setAttribute('mobilke', K); const m = new T.InstancedMesh(g, b, 0); m.instanceMatrix = A; m.frustumCulled = false; m.receiveShadow = true; m.visible = false; m.name = b.name; akar.add(m); M.push(m); };
    for (const n in B) pasang(G[n + no], B[n], tempat, ke); pasang(G['roda' + no], B.plastik, roda, keRoda); return { M, tempat, roda, ke, keRoda };
  });

  // bayangan: yang dekat ikut peta bayangan benda bergerak, dan semuanya punya gelap di kolongnya
  const badan = Array.from({ length: N }, () => { const o = new T.Group(), m = new T.Mesh(G.bayang, new T.MeshBasicMaterial()); m.position.x = R.GANDAR; m.layers.set(9); o.add(m); akar.add(o); const lantai = new T.Group(); const gelap = map.bayangan.sentuh(o); gelap.position.y = .02; lantai.add(gelap); /* kotaknya dihitung tanpa roda, jadi harus diturunkan ke aspal */ o.visible = lantai.visible = false; akar.add(lantai); return { o, lantai }; });
  jajaran[jenis] = { R, tingkat, badan }; if (kini) for (const b of badan) map.bayangan.bergerak(b.o, true); })().catch(e => { delete dimuat[jenis]; throw e; });
  const semuaBadan = () => Object.values(jajaran).flatMap(j => j.badan);

  // ---------- pembatas: dinding plastik berisi air yang sama dengan di map (maps/telyu/tempat/basemen/pembatas-air.js), selang-seling merah bata dan putih. Panahnya menunjuk ke arah lintasan
  const AIR = pembatasAir(T);

  // ---------- garis balap di aspal: panah tiap 3 m di garis tercepat. Hijau = gas terus, oker = siap-siap, bata = rem; waktu harus mengerem panahnya juga berubah jadi garis melintang, jadi tidak cuma lewat warna
  const lari = { value: new T.Vector4() }, tanda = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  tanda.onBeforeCompile = s => { s.uniforms.lari = lari; // lari = letak pemain (nomor titik), lajunya, banyak titik, jarak antar titik
    s.vertexShader = 'attribute vec2 titik; attribute vec3 ujung; uniform vec4 lari; varying vec2 vTanda;\n' + s.vertexShader.replace('#include <begin_vertex>', `float depan = mod( titik.x - lari.x, lari.z ) * lari.w, jauh = clamp( lari.y * 3.6, 34.0, 95.0 ), perlu = lari.y / max( titik.y, 1.0 );
	vTanda = vec2( perlu, smoothstep( 3.5, 8.0, depan ) * ( 1.0 - smoothstep( jauh * .55, jauh, depan ) ) ); vec3 transformed = position + ujung * ( 1.0 - .82 * smoothstep( .98, 1.10, perlu ) );`).replace('#include <project_vertex>', '#include <project_vertex>\n\tif ( vTanda.y <= .002 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );');
    s.fragmentShader = 'varying vec2 vTanda;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor = vec4( mix( mix( vec3( .27, .55, .42 ), vec3( .93, .58, .07 ), smoothstep( .90, .97, vTanda.x ) ), vec3( .80, .15, .07 ), smoothstep( 1.02, 1.10, vTanda.x ) ), .86 * vTanda.y );'); };
  function gambarGaris(J) { const p = [], u = [], q = [], x = [], v = J.laju(.60, 5.6, 60), langkah = 3 / J.d, n = Math.floor(J.n / langkah); for (let i = 0; i < n; i++) { const f = i * J.n / n, [X, Y] = J.titik(f, J.di(J.garis, f)), [A, C] = J.titik(f + .4, J.di(J.garis, f + .4)), t = Math.atan2(C - Y, A - X), c = Math.cos(t), s = Math.sin(t), z = J.di(J.z, f) + .035, alas = tinggiTanah(X, Y), o = p.length / 3;
      for (const [a, w, m] of [[-.32, .74, -.42], [.32, .74, -.42], [.32, 0, .42], [.32, -.74, -.42], [-.32, -.74, -.42], [-.32, 0, .42]]) { const x = X + a * c - w * s, y = Y + a * s + w * c; p.push(x, z + tinggiTanah(x, y) - alas, -y); u.push(m * c, 0, -m * s); q.push(f, J.di(v, f)); } x.push(o, o + 1, o + 2, o, o + 2, o + 5, o + 5, o + 2, o + 3, o + 5, o + 3, o + 4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('ujung', new T.Float32BufferAttribute(u, 3)); g.setAttribute('titik', new T.Float32BufferAttribute(q, 2)); g.setIndex(x); const m = new T.Mesh(g, tanda); m.frustumCulled = false; m.renderOrder = 4; m.name = 'garisbalap'; return m; }
  // garis start: tiga baris kotak hitam putih selebar jalan, dicat di aspal
  const catJalan = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  function garisStart(J) { const alas = tinggiTanah(...J.titik(0, J.di(J.garis, 0))), p = [], c = [], n = [], x = [], a = -J.di(J.kanan, 0), b = J.di(J.kiri, 0), m = Math.round((b - a) / .5), l = (b - a) / m; for (let r = 0; r < 3; r++) for (let i = 0; i < m; i++) { const o = p.length / 3, w = (r + i) % 2 ? .035 : .74; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const [X, Y] = J.titik((r + u - 1.5) * .5 / J.d, a + (i + v) * l); p.push(X, J.di(J.z, 0) + .022 + tinggiTanah(X, Y) - alas, -Y); c.push(w, w, w * .97); n.push(0, 1, 0); } x.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(x); const q = new T.Mesh(g, catJalan); q.receiveShadow = true; q.renderOrder = 1; q.name = 'garisstart'; return q; }

  let jalanan = null, lepas = null; const gagal = {}; const O = new T.Object3D(), Q = new T.Object3D(), I = new T.Matrix4(), P = new T.Matrix4(), R = new T.Matrix4(), S = new T.Vector3(), maju = new T.Vector3();
  const taruh = (k, i) => { const [naik, samping] = sandarTanah(k.x, k.y, k.t); O.position.set(k.x, k.z ?? 0, -k.y); O.rotation.set((k.miring || 0) + samping, k.t, (k.angguk || 0) + naik, 'YXZ'); O.updateMatrix(); const m = jalanan.dinding[i & 1]; m.setMatrixAt(i >> 1, O.matrix); m.instanceMatrix.needsUpdate = true; };
  // L = balapan yang dimainkan, atau null: semuanya disembunyikan
  function pasang(L) {
    if (jalanan) { lepas(); akar.remove(jalanan); jalanan.traverse(o => { o.isMesh && !AIR.bentuk.includes(o.geometry) && o.geometry.dispose(); o.isInstancedMesh && o.dispose(); }); jalanan = null; } kini = L; akar.visible = !!L; putar.fill(0); for (const b of semuaBadan()) { map.bayangan.bergerak(b.o, !!L); b.o.visible = b.lantai.visible = false; } armada?.nyala(!!L); if (!L) return; pelat.tulis(L.lawan); if (!L.lintasan) return;  // jalan bebas bareng: cuma mobilnya
    jalanan = new T.Group(); const J = L.lintasan, n = L.pembatas.length, tegak = new T.Group(); jalanan.dinding = [0, 1].map(q => { const m = new T.InstancedMesh(AIR.bentuk[q], AIR.bahan, n + 1 - q >> 1); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'pembatasbalap'; tegak.add(m); return m; });
    jalanan.garis = gambarGaris(J); jalanan.add(tegak, garisStart(J), jalanan.garis); akar.add(jalanan); L.pembatas.forEach(taruh); lepas = map.bayangan.tambah(tegak);
  }
  // tiap gambar, sesudah fisika: a = letak di antara dua langkah fisika, kam = kamera
  function langkah(L, a, dt, kam, pemain, tinggi = 400) {
    strobo.forEach((s, i) => { if (!L.lawan[i]?.strobo || L.lawan[i].tampil === false) s.langkah(false); });
    for (const j of Object.values(jajaran)) { j.n = TINGKAT.map(() => 0); j.badan.forEach((b, i) => { if (!L.lawan[i] || L.lawan[i].tampil === false || jajaran[jenisDari(L.lawan[i])] !== j) b.o.visible = b.lantai.visible = false; }); } L.lawan.forEach((q, i) => { if (q.tampil === false || jenisDari(q) !== 'motor') armada?.sembunyi(i); }); kam.getWorldDirection(maju); if (L.lintasan) lari.value.set(L.aku.f, Math.max(0, pemain.v), L.lintasan.n, L.lintasan.d);
    L.lawan.forEach((q, i) => {
      if (q.tampil === false) return; const jenis = jenisDari(q); if (!(jajaran[jenis] || jenis === 'motor' && armada) && !gagal[jenis]) muatJenis(jenis).catch(e => { gagal[jenis] = true; console.warn('bentuk mobil teman gagal dimuat, digambar sebagai Ertiga:', e); });
      const { R: { GANDAR, POROS, JEJAK }, tingkat, badan, n } = jajaran[jenis] || jajaran.ertiga, { UKURAN: U, BADAN } = q.m.spek;  // selagi dimuat digambar sebagai Ertiga
      const { m, lalu: u, kini: v } = q; if (m.z == null) m.pegas(0, K); const x = u.x + (v.x - u.x) * a, y = u.y + (v.y - u.y) * a, t = u.t + (v.t - u.t) * a, z = m.ban, dasar = (z[0] + z[1] + z[2] + z[3]) / 4, b = badan[i];
      S.set(x + 1.4 * Math.cos(t), dasar, -y - 1.4 * Math.sin(t)); const d = S.distanceTo(kam.position), belakang = S.sub(kam.position).dot(maju) < -4; if (jenis === 'motor' && armada) return armada.gambar(i, q, { x, y, t, dasar }, d, belakang, dt); const no = belakang ? TINGKAT.length - 1 : TINGKAT.findIndex(([, j]) => d < j), k = tingkat[no], j = n[no]++;
      O.position.set(x, dasar, -y); O.rotation.set(0, t, 0); O.updateMatrix(); Q.position.set(0, m.z - BADAN.b * m.angguk - dasar, 0); Q.rotation.set(m.miring, 0, m.angguk); Q.updateMatrix(); I.multiplyMatrices(O.matrix, Q.matrix).multiply(P.makeTranslation(GANDAR, 0, 0)); I.toArray(k.tempat.array, j * 16); if (q.strobo) strobo[i].langkah(true, I, O.matrix, dt, tinggi, jajaran[jenis] ? jenis : 'ertiga');
      const rem = m.tRem > 0 || m.rem > 1; k.ke.setXYZW(j, ...q.cat, i + (rem ? .5 : 0)); putar[i] = (putar[i] - m.v * dt / U.rodaR) % (2 * Math.PI); const [kiri, kanan] = m.sudutRoda();
      for (let w = 0; w < 4; w++) { P.makeTranslation(POROS[w >> 1] + GANDAR, U.rodaR + z[w] - dasar, (w & 1 ? 1 : -1) * JEJAK[w >> 1]); I.multiplyMatrices(O.matrix, P).multiply(R.makeRotationY(w === 0 ? kiri : w === 1 ? kanan : 0)).multiply(R.makeRotationZ(putar[i])); if (!(w & 1)) I.multiply(R.makeRotationY(Math.PI)); I.toArray(k.roda.array, (j * 4 + w) * 16); k.keRoda.setXYZW(j * 4 + w, 1, 1, 1, i); }
      b.o.position.copy(O.position); b.o.rotation.copy(O.rotation); { const [naik, samping] = sandarTanah(x + GANDAR * Math.cos(t), y + GANDAR * Math.sin(t), t); b.lantai.position.set(x, dasar - naik * U.L / 2, -y); b.lantai.rotation.set(samping, t, naik, 'YXZ'); } b.lantai.visible = d < 260; b.o.visible = d < DEKAT;
    });
    for (const { tingkat, n } of Object.values(jajaran)) tingkat.forEach((k, no) => { const c = n[no]; for (const m of k.M) { m.visible = c > 0; m.count = m === k.M.at(-1) ? c * 4 : c; } if (c) for (const b of [k.tempat, k.roda, k.ke, k.keRoda]) b.needsUpdate = true; });
  }
  await muatJenis('ertiga');
  // jenis mobil yang sudah pasti ada di permainan ini dimuat di balik layar muat
  const siapkan = async L => { for (const j of new Set((L?.lawan || []).map(q => rapikanJenis(q.jenisMobil)))) if (!jajaran[j] && !(j === 'motor' && armada)) await muatJenis(j).catch(e => console.warn('bentuk mobil teman:', e)); };
  return { akar, siapkan, pasang, langkah, pelat: a => pelat.tulis(a), geser: taruh, bantu: v => { if (jalanan) jalanan.garis.visible = v; } };
}
