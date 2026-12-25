// Bentuk truk: memuat model, menyiapkan simpul yang bergerak, lampu, dan tiga selang antara kepala dan ekor.
// Sumbu: x maju, y atas, z kanan. Titik nol kepala di tengah gandar belakang, titik nol ekor di pasak, dua-duanya di tanah.
import * as T from 'three';
import { bahanPelat } from './pelat.js';
export const PASAK = .55, RODA = .526;
const SELANG = [[-.16, .32, 0xb0281c, 9], [0, 0, 0x202224, 0], [.16, -.32, 0xd0a01c, 9]]; // z di kepala, z di ekor (dari depan hidung ekor), warna, jumlah ulir

// ---------- cahaya di bahannya
// Warna titik di model menyimpan cat dikali gelap sela, 8 bit linear. Tiga hal yang salah dibetulkan di sini, sekali waktu dimuat:
//   1. tiang dan rel peti cuma punya titik di ujungnya, tepat di dalam sambungan, jadi seluruh batangnya ikut segelap sambungan itu
//   2. cat gelap tinggal 1-2 langkah dari 255, jadi rangka birunya kehilangan warna. Dihitung lagi dari warna catnya dalam 16 bit
//   3. warna merah bata kusam hanya untuk petinya; rangka, seng, plat, dan karet lumpur tetap warnanya sendiri
// Alfa warna (tidak dipakai bahan yang padat) menyimpan seberapa banyak cahaya langit yang sampai ke titik itu: di dalam kabin cuma lewat jendela.
const MERAH = [.262, .044, .021], KUSAM = [.70, 1.18, 1.20], BIRU = [.030, .054, .088];
function warnaiEkor(g) {
  const C = g.attributes.color, U = g.attributes.uv, P = g.attributes.position, n = C.count, W = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) { let r = C.getX(i), h = C.getY(i), b = C.getZ(i); const u = U.getX(i) * 4, v = U.getY(i) * 4, dinding = v < .79 && !(v > .424 && u > .83 - 1e-3), z = Math.abs(P.getZ(i) * g.userData.skala[2] + g.userData.geser[2]), y = P.getY(i) * g.userData.skala[1] + g.userData.geser[1], merah = v >= .79 && r > 2.5 * h && r > .035, biru = v >= .79 && v < .885 && b < .075 && b >= r * 1.4;
    // dinding gelombang berhenti beberapa milimeter sebelum tiang dan relnya, jadi langit di seberang tampak sebagai garis putus-putus. Tepinya dimasukkan 2 cm ke dalam rangka
    if (dinding && z > 1.04) { const S = g.userData.skala, O = g.userData.geser, x = P.getX(i) * S[0] + O[0], geser = .02; if (v < .424) { if (x > -.56) P.setX(i, (x + geser - O[0]) / S[0]); else if (x < -6.28) P.setX(i, (x - geser - O[0]) / S[0]); if (y < 1.66) P.setY(i, (y - geser - O[1]) / S[1]); else if (y > 4.01) P.setY(i, (y + geser - O[1]) / S[1]); } else if (x > -.5) P.setZ(i, (Math.sign(P.getZ(i)) * (z + geser) - O[2]) / S[2]); }
    if (merah) { let k = Math.min(1, r / .3); if (z > 1.1 || y > 3.9) k = .42 + .58 * Math.sqrt(k); r = MERAH[0] * k; h = MERAH[1] * k; b = MERAH[2] * k; }
    if (biru) { let k = Math.min(1, b / .061); if (z > .9) k = .25 + .75 * Math.sqrt(k); r = BIRU[0] * k; h = BIRU[1] * k; b = BIRU[2] * k; }
    if (dinding || merah) { r *= KUSAM[0]; h *= KUSAM[1]; b *= KUSAM[2]; } // paling besar 1,34, jadi semuanya dibagi 1,34 dan dikalikan lagi di bahannya
    W[i * 4] = r / 1.34 * 65535; W[i * 4 + 1] = h / 1.34 * 65535; W[i * 4 + 2] = b / 1.34 * 65535; W[i * 4 + 3] = 65535; }
  g.setAttribute('color', new T.BufferAttribute(W, 4, true));
}
// di dalam kabin: atap paling gelap, dinding dan jok setengah, atas dasbor paling banyak dapat langit.
// Pelapisnya kelabu tua berdebu, bukan putih: dari luar ruangnya harus lebih gelap dari kacanya
function gelapkanKabin(g, badan) {
  const C = g.attributes.color, P = g.attributes.position, N = g.attributes.normal, { skala: s, geser: o } = g.userData;
  for (let i = 0; i < C.count; i++) { const x = P.getX(i) * s[0] + o[0], y = P.getY(i) * s[1] + o[1], z = Math.abs(P.getZ(i) * s[2] + o[2]); if (x < 2.77 || y < 1.13 || y > 2.76 || z > 1.19 || x > 4.86 - Math.max(0, y - 1.6) * .33) continue;
    if (badan && (3.8 - x) * N.getX(i) + -Math.sign(P.getZ(i) * s[2] + o[2]) * z * N.getZ(i) + (2 - y) * N.getY(i) < .25) continue; // cat luar
    const ny = N.getY(i), depan = Math.min(1, Math.max(0, (x - 3.3) / 1.3)); C.setW(i, ny > .5 ? .34 + .62 * depan * depan : ny < -.5 ? .24 + .24 * depan : .34 + .62 * depan); C.setXYZ(i, C.getX(i) * .56, C.getY(i) * .56, C.getZ(i) * .56); }
}
// lensa lampu: letak tiap titik terhadap tengah lensanya sendiri, untuk membaca gambar bulatan terang di sekitar bohlam
function pusatkan(g) {
  const P = g.attributes.position, I = g.index.array, n = P.count, p = new Int32Array(n).map((_, i) => i), cari = i => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; }, S = new Map(), K = new Map(), W = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const k = P.getX(i).toFixed(4) + P.getY(i).toFixed(4) + P.getZ(i).toFixed(4); if (S.has(k)) p[cari(i)] = cari(S.get(k)); else S.set(k, i); } for (let i = 0; i < I.length; i += 3) { p[cari(I[i])] = cari(I[i + 1]); p[cari(I[i + 1])] = cari(I[i + 2]); }
  for (let i = 0; i < n; i++) { const k = cari(i), y = P.getY(i), z = P.getZ(i), b = K.get(k) || K.set(k, [y, y, z, z]).get(k); b[0] = Math.min(b[0], y); b[1] = Math.max(b[1], y); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); }
  for (let i = 0; i < n; i++) { const b = K.get(cari(i)); W[i * 2] = (P.getZ(i) - b[2]) / (b[3] - b[2] || 1); W[i * 2 + 1] = (P.getY(i) - b[0]) / (b[1] - b[0] || 1); } g.setAttribute('uv1', new T.BufferAttribute(W, 2));
}
// Langit yang sampai ke titik itu (alfa warna) dan debu: di plastik dan cat tua, debu mematikan kilap di sudut miring. Tanpa ini tepi kisi dan nat memutih
const KILAP = `#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= vColor.a; { float gM = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ); reflectedLight.indirectSpecular *= vColor.a * ( 1.0 - .72 * gM * gM * ( 1.0 - metalnessFactor ) ); }
	#ifdef USE_CLEARCOAT
	clearcoatSpecularIndirect *= vColor.a;
	#endif`;
// Kaca: pantulannya tidak ikut ditembuspandangkan. Bawaannya kilap dikali alfa kaca (.17), jadi kaca depan tidak pernah memantulkan langit.
// Makin miring makin menutup (Fresnel dua permukaan). Dilihat dari dalam kabin pantulannya hampir tidak ada, karena yang dipantulkan ruang gelap.
const KACA = `float gLuar = gl_FrontFacing ? 1.0 : .10, gF = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ); gF *= gF * gF * gF * gF; gF = ( .08 + .92 * gF ) * gLuar;
	float gA = 1.0 - ( 1.0 - diffuseColor.a * mix( .5, 1.0, gLuar ) ) * ( 1.0 - gF ); outgoingLight = ( totalDiffuse * diffuseColor.a * mix( .12, .40, gLuar ) + min( totalSpecular * 2.0, vec3( 5.0 ) ) * gLuar ) / gA; diffuseColor.a = gA;
	#include <opaque_fragment>`;
// sela daun dan tiang jendela jauh dari dasbor, jadi tepi terangnya di dalam kabin lebar dan lembut. Tanpa ini tiap lembar daun jadi petak bersudut
const TEDUH = () => T.ShaderChunk.shadowmap_pars_fragment.replace('e, lebar = 1.0;', 'e, lebar = 1.0 + 3.0 * step( vColor.a, .99 );');
function rapikan(akar, bahan, hp) {
  akar.traverse(o => { if (!o.isMesh) return; const n = o.material.name, g = o.geometry; g.userData.skala = o.scale.toArray(); g.userData.geser = o.position.toArray();
    if (n === 'trailer') warnaiEkor(g); else if ((n === 'truk' || n === 'cat') && o.parent.name === 'kabin') gelapkanKabin(g, n === 'cat'); else if (o.parent.name === 'setir') for (let i = 0, C = g.attributes.color; i < C.count; i++) C.setW(i, .5); else if (n === 'lampu_rem' || n === 'lampu_mundur') pusatkan(g); });
  const sisip = (b, ...a) => { const k = a.pop(); b.onBeforeCompile = s => { for (const [x, y] of a) s.fragmentShader = s.fragmentShader.replace(x, y); }; b.customProgramCacheKey = () => k; }; if (bahan.kaca) bahan.kaca.roughness = .09; // pantulan pohon di kaca lengkung yang berdebu, bukan cermin
  for (const b of Object.values(bahan)) { if (b === bahan.kaca) sisip(b, ['#include <opaque_fragment>', KACA], 'trukkaca'); else sisip(b, ['#include <aomap_fragment>', KILAP], ['#include <shadowmap_pars_fragment>', TEDUH], 'truk'); for (const t of hp ? [bahan.trailer?.map] : [b.map, b.normalMap, b.roughnessMap]) if (t) t.anisotropy = hp ? 2 : 8; }
  if (bahan.trailer) { bahan.trailer.color.setScalar(1.34); bahan.trailer.roughness = 1.25; } // cat berkapur: kilapnya lebar dan lemah
  bahan.cat?.color.setRGB(.78, .79, .80); bahan.lampu_mundur?.color.setRGB(.15, .155, .15); // mika bening di atas ruang gelap: kelabu waktu mati, supaya yang menyala kelihatan bedanya
  const m = 32, d = new Uint8Array(m * m * 4); for (let i = 0; i < m * m; i++) { const x = (i % m + .5) / m * 2 - 1, y = ((i / m | 0) + .5) / m * 2 - 1; d.fill(255 * (.24 + .76 * Math.exp(-3.4 * (x * x + y * y))), i * 4, i * 4 + 4); } const t = new T.DataTexture(d, m, m); t.magFilter = t.minFilter = T.LinearFilter; t.channel = 1; t.needsUpdate = true; for (const n of ['lampu_rem', 'lampu_mundur']) if (bahan[n]) bahan[n].emissiveMap = t;
}

// pelat: tulisan lamanya tertanam di atlas model (petak ini, dalam bagian gambar), jadi keempat titiknya dipindah ke bidang sendiri yang gambarnya dari js/pelat.js
const PETAK = { truk: [0, .8648, .25, .9351], trailer: [.834, .5044, 1, .5503] };
function pasangPelat(akar, bahan, halus) {
  const daftar = []; akar.traverse(o => { if (o.isMesh && PETAK[o.material.name]) daftar.push(o); }); let ada = 0;
  for (const o of daftar) { const [u0, v0, u1, v1] = PETAK[o.material.name], { uv: U, position: P, normal: N } = o.geometry.attributes, I = o.geometry.index, titik = [], e = .002; for (let i = 0; i < U.count; i++) { const u = U.getX(i) * 4, v = U.getY(i) * 4; if (u > u0 - e && u < u1 + e && v > v0 - e && v < v1 + e) titik.push(i); }
    if (titik.length !== 4) continue; const no = new Map(titik.map((t, i) => [t, i])), segi = [], g = new T.BufferGeometry(); for (let i = 0; i < I.count; i += 3) { const s = [0, 1, 2].map(j => I.getX(i + j)); if (s.every(t => no.has(t))) { segi.push(...s.map(t => no.get(t))); I.setX(i + 1, s[0]); I.setX(i + 2, s[0]); } } // segitiga lamanya dikempiskan
    const isi = (A, n, f) => g.setAttribute(n, new T.Float32BufferAttribute(titik.flatMap(f), A)); isi(3, 'position', t => [0, 1, 2].map(c => P.getComponent(t, c))); isi(3, 'normal', t => [0, 1, 2].map(c => N.getComponent(t, c))); isi(2, 'uv', t => [Math.round((U.getX(t) * 4 - u0) / (u1 - u0)), Math.round((U.getY(t) * 4 - v0) / (v1 - v0))]); g.setIndex(segi);
    ada++; if (!halus && o.parent.name === 'kepala') continue; // tertutup peti, tidak perlu digambar di mutu ringan
    bahan.pelat ||= bahanPelat(T, { jenis: 'truk', halus, aniso: halus ? 8 : 4, name: 'pelat' }); const m = new T.Mesh(g, bahan.pelat); m.name = 'pelat'; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); o.parent.add(m); }
  if (ada !== 3) console.warn('pelat truk yang ditemukan cuma', ada);
}

export function siapkanTruk(gltf, { hp = false, halus = !hp } = {}) {
  const akar = gltf.scene, S = n => akar.getObjectByName(n), bahan = {};
  akar.traverse(o => { if (o.isMesh) bahan[o.material.name] = o.material; });
  if (bahan.kaca) bahan.kaca.forceSinglePass = true;
  rapikan(akar, bahan, hp); pasangPelat(akar, bahan, halus);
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
    lampu({ depan = 0, rem = 0, kiri = 0, kanan = 0, mundur = 0 }) { const E = (n, v) => { if (bahan[n]) bahan[n].emissiveIntensity = v; }; E('lampu_depan', depan * 6); E('lampu_rem', rem === 2 ? 1.7 : rem ? .5 : 0); E('lampu_sein_kiri', kiri * 2.2); E('lampu_sein_kanan', kanan * 2.2); E('lampu_mundur', mundur * 4); } };
}
