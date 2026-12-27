// Motor (GSX-R150) dan pengendaranya: bentuk, bahan, rebah, setang, garpu, lengan ayun, roda, kaca spion, dan mata pengendara. Berkasnya ditulis alat/motor/berkas.mjs dari model 3D aslinya.
// Dipakai motor pemain (buatMotorPemain, bentuknya sama dengan buatMobilPemain di ertiga.js) dan motor lawan atau teman (buatArmada, dipanggil lawan.js). Keadaannya dibaca dari Mobil (gerak.js).
// Sumbu model: +X depan, +Y atas, +Z kanan, meter, asal di tanah tepat di bawah as roda belakang, jadi tidak ada geseran GANDAR seperti di mobil.
import * as T from 'three';
import { hematkah } from '../maps/tult/grafis/mutu.js';
import { buka } from './ertiga.js'; import { rupaMobil } from './rupa.js'; import { PALET_MOTOR } from './motor-warna.js'; import { putaranBelakang } from './rem-tangan.js';
import { bahanPelat, gambarPelat } from './pelat.js'; import { buatCermin, buatPemotret } from './spion.js';
const V = new URL(import.meta.url).search, L = 1.3, jepit = (v, a, b) => Math.min(b, Math.max(a, v));
// sumbu kemudi: titik di segitiga atas dan arahnya ke atas. as = letak as roda, AYUN = poros lengan ayun, BAN = jari-jari penampang ban, SETANG = belok terjauh (rad)
const KEMUDI = new T.Vector3(.98923, .84663, 0), ARAH = new T.Vector3(-.4305, .9026, 0).normalize(), AS = { D: [1.3, .288], B: [0, .307] }, AYUN = [.485, .352], BAN = .06, SETANG = .49;

// ---------- bahan. Satu palet untuk semua plastik, logam, karet, dan kain (js/motor-warna.js); bayangan sudut (AO) ada di warna tiap titik
const palet = () => { const n = 128, W = new Uint8Array(n * 4).fill(255), S = new Uint8Array(n * 4).fill(255); PALET_MOTOR.forEach(([r, g, b, k, l], i) => { W.set([r, g, b], i * 4); S.set([255, k, l], i * 4); }); return [W, S].map((d, i) => { const t = new T.DataTexture(d, n, 1); if (!i) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }); };
let PALET = null;
function buatBahan() {
  PALET ||= palet(); const [warna, sifat] = PALET, std = (name, o) => Object.assign(new T.MeshStandardMaterial({ metalness: 0, vertexColors: true, ...o }), { name }), isi = { map: warna, metalnessMap: sifat, roughnessMap: sifat, metalness: 1, roughness: 1 };
  const B = { plastik: std('motor', isi), cat: std('paint', { color: new T.Color(.0045, .005, .006), roughness: .2 }), merah: std('motor_rem', { color: new T.Color(.2, .004, .005), roughness: .12, emissive: new T.Color(1, .014, .01), emissiveIntensity: .35 }), led: std('motor_led', { color: new T.Color(.9, .92, .95), roughness: .15, emissive: new T.Color(1, .97, .92), emissiveIntensity: 1.5 }),
    kaca: std('motor_kaca', { color: new T.Color(.01, .011, .013), roughness: .05, transparent: true, opacity: .55, side: T.DoubleSide, vertexColors: false }), mika: std('motor_mika', { color: new T.Color(.2, .22, .25), roughness: .05, transparent: true, opacity: .22, vertexColors: false }), spion: std('motor_spion', { color: new T.Color(.62, .66, .7), metalness: 1, roughness: .04, vertexColors: false }), orang: std('motor_orang', isi), helm: std('motor_helm', isi) };
  // lengan jaket ikut setang: uv.y = seberapa ikut (0 di bahu, 1 di tangan), diputar mengelilingi sumbu kemudi
  const putar = B.orang.userData.setang = { value: 0 }; B.orang.onBeforeCompile = s => { s.uniforms.setang = putar; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform float setang; vec3 ikutSetang( vec3 p, float a ) { const vec3 k = vec3( ${ARAH.x.toFixed(6)}, ${ARAH.y.toFixed(6)}, 0. ); return p * cos( a ) + cross( k, p ) * sin( a ) + k * dot( k, p ) * ( 1. - cos( a ) ); }`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tobjectNormal = ikutSetang( objectNormal, setang * uv.y );').replace('#include <begin_vertex>', `vec3 poros = vec3( ${KEMUDI.x.toFixed(6)}, ${KEMUDI.y.toFixed(6)}, 0. ), transformed = poros + ikutSetang( position - poros, setang * uv.y );`); }; B.orang.customProgramCacheKey = () => 'orangmotor';
  // garis merah dan putih di jaket dan helm dilukis dari letaknya, jadi tepinya halus. leher = yang lebih tinggi dari ini tidak digambar waktu dilihat dari matanya sendiri
  const leher = B.orang.userData.leher = { value: 9 }, lukis = (b, isi) => { const lama = b.onBeforeCompile; b.onBeforeCompile = s => { lama.call(b, s); s.uniforms.leher = leher; s.vertexShader = 'varying vec3 vOrang;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvOrang = position;'); s.fragmentShader = 'varying vec3 vOrang; uniform float leher; float pitaOrang( float x, float a, float b ) { float f = fwidth( x ); return smoothstep( a - f, a + f, x ) * ( 1. - smoothstep( b - f, b + f, x ) ); }\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\t{ if ( vOrang.y > leher ) discard; vec3 q = vec3( vOrang.xy, abs( vOrang.z ) ); float merah = 0., putih = 0.; ' + isi + ' diffuseColor.rgb = mix( mix( diffuseColor.rgb, vec3( .39, .008, .012 ), merah ), vec3( .55 ), putih ); }'); }; };
  lukis(B.orang, 'if ( q.y > .9 ) { vec3 b = vec3( .09, -.26, .17 ); float t = dot( q - vec3( .645, 1.275, .175 ), b ) / dot( b, b ), d = ( q.x - .36 ) * .62 + ( q.y - .98 ) * .78; if ( distance( q, vec3( .645, 1.275, .175 ) + b * clamp( t, 0., 1. ) ) < .078 && q.z > .16 ) { merah = pitaOrang( t, .30, .52 ); putih = pitaOrang( t, .56, .61 ); } else if ( q.y > 1.04 ) { merah = pitaOrang( d, .235, .285 ); putih = pitaOrang( d, .298, .31 ); } }');
  lukis(B.helm, 'q.xy -= vec2( .80, 1.465 ); float a = q.y - .30 * q.x; merah = max( pitaOrang( a, .062, .088 ), pitaOrang( q.y, -.085, -.062 ) * step( q.x, .02 ) ); putih = pitaOrang( a, .096, .103 ); if ( abs( q.y - .005 + q.x * .10 ) < .05 && q.x > .035 ) { diffuseColor.rgb = vec3( .002, .003, .005 ); merah = putih = 0.; }'); B.helm.customProgramCacheKey = () => 'helmmotor';
  return B;
}

// ---------- rangka satu motor: badan (rebah), setang, garpu bawah, lengan ayun, dan dua roda. ambil(nama) = bentuk bagian itu, tingkat = akhiran nama tiap tingkat bentuk
function rangka(bentuk, B, tingkat = ['']) {
  const bodi = new T.Group(), grup = (induk, x, y) => { const p = new T.Group(), q = new T.Group(); p.position.set(x, y, 0); q.position.set(-x, -y, 0); p.add(q); induk.add(p); return [p, q]; };
  const [setang, isiSetang] = grup(bodi, KEMUDI.x, KEMUDI.y), garpu = new T.Group(); setang.add(garpu); const isiGarpu = new T.Group(); isiGarpu.position.copy(isiSetang.position); garpu.add(isiGarpu); const [lengan, isiLengan] = grup(bodi, ...AYUN);
  const roda = ['D', 'B'].map(n => { const g = new T.Group(); g.position.set(...AS[n], 0); (n === 'D' ? isiGarpu : isiLengan).add(g); return g; }), induk = { badan: bodi, stang: isiSetang, bawah: isiGarpu, lengan: isiLengan, rodaD: roda[0], rodaB: roda[1] }, bagian = tingkat.map(() => []), orang = [], gelap = new T.MeshBasicMaterial();
  for (const [nama, g] of Object.entries(bentuk)) { const [awal, akhir = ''] = nama.split('|'), [kelompok, bahan] = awal.split('.');
    if (kelompok === 'bayang') { const m = new T.Mesh(g, gelap); m.name = nama; m.layers.set(9); m.castShadow = false; induk[bahan].add(m); continue; }  // hanya untuk peta bayangan
    const m = new T.Mesh(g, B[bahan]), no = tingkat.indexOf(akhir ? '|' + akhir : ''); m.name = nama; m.receiveShadow = !B[bahan].transparent; m.castShadow = false; m.userData.tanpaBayangan = true; if (B[bahan].transparent) m.renderOrder = 3; induk[kelompok].add(m); bagian[Math.max(0, no)].push(m); if (bahan === 'helm') orang.push(m); }
  const q = { bodi, roda, bagian, helm: orang, putar: [0, 0], raut: null,
    // rebah ke dalam tikungan. Yang menyentuh tanah pinggir bannya yang bundar, dan waktu tergeletak: pijakan kaki lalu ujung setangnya
    rebahkan(m) { const j = m.jungkit || 0, r = m.spek.UKURAN.rodaR; bodi.rotation.z += j; bodi.position.y += r * (1 - Math.cos(j)); bodi.position.x = r * Math.sin(j); /* wheelie: berputar di poros roda belakang */ const a = Math.abs(m.rebah), s = Math.sin(a), c = Math.cos(a); bodi.rotation.x -= m.rebah; bodi.position.y += Math.max(BAN * (1 - c), .32 * s - .34 * c, .37 * s - .84 * c); },
    // m = keadaan motor, dasar = tinggi tanah di tempatnya, maju = jarak yang ditempuh sejak gambar terakhir (m)
    pose(m, dasar, maju, gosok = 0) {
      const U = m.spek.UKURAN, z = m.ban, b = m.z - m.spek.BADAN.b * m.angguk - dasar, depan = (z[0] + z[1]) / 2 - dasar, belakang = (z[2] + z[3]) / 2 - dasar; bodi.position.y = b; bodi.rotation.set(m.miring, 0, m.angguk); q.rebahkan(m);
      const d = jepit(m.delta, -SETANG, SETANG); setang.quaternion.setFromAxisAngle(ARAH, d); B.orang.userData.setang.value = d;
      const s = jepit(depan - b - L * m.angguk, -.09, .07) / ARAH.y; garpu.position.set(ARAH.x * s, ARAH.y * s, 0); lengan.rotation.z = -jepit(belakang - b, -.09, .07) / AYUN[0];
      q.putar[0] = (q.putar[0] - maju / Math.cos(d) / AS.D[1]) % (2 * Math.PI); q.putar[1] = (q.putar[1] - (maju * Math.min(1, putaranBelakang(m)) + gosok) / U.rodaR) % (2 * Math.PI); roda[0].rotation.z = q.putar[0]; roda[1].rotation.z = q.putar[1];
      B.merah.emissiveIntensity = m.tRem > 0 || m.gigi !== 'P' && m.rem > 1 || m.tuas > .1 ? 4 : .35;
    } }; return q;
}
const semua = F => Object.fromEntries(F.nama.map((n, i) => [n, F.satu(i)]));

// ---------- motor pemain
export async function buatMotorPemain({ jenis = 'motor', renderer: r, scene, map, mutu }) {
  const R = rupaMobil(jenis), hemat = hematkah(mutu), F = await buka(`./mobil/${R.berkas}-${hemat ? 'ringan' : 'lengkap'}.bin` + V), B = buatBahan(); B.pelat = bahanPelat(T, { jenis: R.pelat, halus: !hemat, aniso: 4, vertexColors: true }); B.pelat.name = 'motor_pelat';
  const X = rangka(semua(F), B), { bodi } = X, mobil = new T.Group(); mobil.name = jenis; mobil.add(bodi); mobil.userData.siap = Promise.resolve();
  const roda = [0, 1, 2, 3].map(() => ({ p: new T.Object3D() }));  // dunia.js menaruh empat roda mobil; di motor letaknya dihitung rangka()
  let xTadi = null, zTadi = 0, gosokTadi = 0, akhir = null;
  function langkah(m) {
    akhir = m; const t = mobil.rotation.y, { x, z } = mobil.position, d = xTadi == null ? 0 : (x - xTadi) * Math.cos(t) - (z - zTadi) * Math.sin(t), g = m.gosokB - gosokTadi; xTadi = x; zTadi = z; gosokTadi = m.gosokB; X.pose(m, mobil.position.y, Math.abs(d) < 2 ? d : 0, Math.abs(g) < 2 ? g : 0);
  }
  // mata pengendara: sedikit di atas tangki, menunduk melihat jalan, setang, dan kaca angin. Dipanggil sesudah dunia.js memasang letak badan yang tenang, jadi rebahnya ditambahkan di sini
  const v = new T.Vector3();
  function mata(tuju, lihat, geser) {
    if (akhir) X.rebahkan(akhir); bodi.updateWorldMatrix(true, false); tuju.set(...R.MATA).applyMatrix4(bodi.matrixWorld);
    const a = geser.a, b = R.TUNDUK - geser.b + .6 * (akhir?.jungkit || 0); v.set(Math.cos(a), 0, -Math.sin(a)).transformDirection(mobil.matrixWorld).multiplyScalar(Math.cos(b)); lihat.set(tuju.x + v.x * 10, tuju.y + Math.sin(b) * 10, tuju.z + v.z * 10);
  }
  // ---------- dua kaca spion sungguhan, cuma waktu dilihat dari mata pengendara
  const cermin = [], potret = buatPemotret({ renderer: r, scene, map }), kaca = X.bagian[0].filter(m => m.material === B.spion); let no = 0, jam = 0, giliran = 0;
  function pasangCermin() {
    for (const m of kaca) for (const s of [1, -1]) { const P = m.geometry.attributes.position, I = m.geometry.index.array, J = []; for (let i = 0; i < I.length; i += 3) if (P.getZ(I[i]) * s > 0) J.push(I[i], I[i + 1], I[i + 2]); if (!J.length) continue;
      const pakai = new Set(J); let y0 = 9, y1 = -9, z0 = 9, z1 = -9, x = 0; for (const i of pakai) { x += P.getX(i) / pakai.size; y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); }
      const g = new T.BufferGeometry(), W = new Float32Array(P.count * 2); for (const i of pakai) { W[i * 2] = 1 - (P.getZ(i) - z0) / (z1 - z0); W[i * 2 + 1] = (P.getY(i) - y0) / (y1 - y0); } g.setAttribute('position', P); g.setAttribute('uv', new T.BufferAttribute(W, 2)); g.setIndex(J); g.boundingSphere = new T.Sphere(new T.Vector3(x, (y0 + y1) / 2, (z0 + z1) / 2), .1);
      const k = new T.PerspectiveCamera(24, (z1 - z0) / (y1 - y0) * 1.1, .12, 200), c = Object.assign(buatCermin(map, k, 4), { m: new T.Mesh(g) }); k.position.set(x, 1.02, s * .42); k.lookAt(x - 1, .97, s * .5); c.m.position.x = -.002; c.m.visible = false; c.m.name = 'spion'; m.parent.add(k, c.m); cermin.push(c); }
    sesuaikan();
  }
  const sesuaikan = () => { const u = map.cahaya.pasca && !map.cahaya.ringkas ? 1 : .6; for (const c of cermin) { c.siap(320 * u, 200 * u); c.m.material = c.kaca; } return u < 1; };
  function spion(ada, kam, dt = 0) {
    ada &&= mobil.visible; for (const h of X.helm) h.visible = !ada; B.orang.userData.leher.value = ada ? 1.2 : 9; if (ada && !cermin.length) pasangCermin(); if (!ada) { if (no) { no = 0; for (const c of cermin) c.m.visible = c.jadi = false; } return; }
    const ringan = sesuaikan(); for (const c of cermin) c.m.visible = c.jadi; jam += dt; if (++no < 3 || jam < (ringan ? .1 : .05)) return; jam = 0; const c = cermin[giliran = (giliran + 1) % cermin.length]; if (c) potret(c, [mobil], ringan ? 4 : 2);
  }
  const panaskan = () => { if (!cermin.length) pasangCermin(); };
  scene.add(mobil); return { jenis, R, mobil, bodi, roda, bahan: new Set(Object.values(B)), langkah, lampu() {}, mata, spion, bingkai() {}, panaskan, sentuh: { gelap: .42 } };
}

// ---------- motor lawan dan teman: paling banyak N, masing-masing rangka sendiri dengan warna cat, pelat, dan rebahnya. Bentuknya dibagi bersama, dua tingkat menurut jaraknya
export async function buatArmada({ map, akar, mutu, bahanPantul, pantulan, N }) {
  const hemat = hematkah(mutu), F = semua(await buka(`./mobil/${rupaMobil('motor').lawan}.bin` + V)), JAUH = hemat ? 7 : 16, para = [];
  function satu() {
    const B = buatBahan(), k = document.createElement('canvas'); k.width = hemat ? 256 : 512; k.height = k.width * 135 / 345 | 0; const t = new T.CanvasTexture(k); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; B.pelat = new T.MeshStandardMaterial({ map: t, roughness: .5, color: new T.Color().setScalar(.78), vertexColors: true });
    for (const n in B) { B[n].name = 'lawan_motor_' + n; if (B[n].defines) B[n].defines.GF_MULUS = ''; bahanPantul.add(B[n]); if (pantulan()) B[n].envMap = pantulan(); }
    const X = rangka(F, B, ['|0', '|1']), o = new T.Group(), lantai = new T.Group(); o.add(X.bodi); lantai.add(map.bayangan.sentuh(o, { gelap: .42 })); o.visible = lantai.visible = false; akar.add(o, lantai); return { X, B, o, lantai, k, t, teks: null, nyala: false };
  }
  return {
    nyala(ya) { for (const q of para) if (q) { /* nomor yang bukan motor kosong */ map.bayangan.bergerak(q.o, ya); q.nyala = ya; q.o.visible = q.lantai.visible = false; } },
    sembunyi(i) { const q = para[i]; if (q) q.o.visible = q.lantai.visible = false; },
    // q = lawan (balap.js) nomor i; letaknya sudah dihaluskan, d = jarak ke kamera, belakang = di luar pandangan
    gambar(i, q, { x, y, t, dasar }, d, belakang, dt) {
      if (i >= N) return; const p = para[i] ||= satu(), { m } = q; if (!p.nyala) { p.nyala = true; map.bayangan.bergerak(p.o, true); } p.o.visible = !belakang && d < 420; p.lantai.visible = p.o.visible && d < 200; p.o.position.set(x, dasar, -y); p.o.rotation.set(0, t, 0); p.lantai.position.copy(p.o.position); p.lantai.rotation.copy(p.o.rotation);
      const teks = q.pelat || 'BOT ' + (i + 1); if (teks !== p.teks) { p.teks = teks; gambarPelat(p.k, teks, 'motor'); p.t.needsUpdate = true; } p.B.cat.color.setRGB(...q.cat); const no = d < JAUH ? 0 : 1; p.X.bagian.forEach((L, j) => { for (const m of L) m.visible = j === no; }); p.X.pose(m, dasar, m.v * dt);
    },
  };
}
