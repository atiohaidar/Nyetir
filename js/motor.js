// Motor (GSX-R150) dan pengendaranya: bentuk, bahan, rebah, setang, garpu, lengan ayun, roda, kaca spion, dan mata pengendara. Berkasnya ditulis alat/motor/berkas.mjs dari model 3D aslinya.
// Dipakai motor pemain (buatMotorPemain, bentuknya sama dengan buatMobilPemain di ertiga.js) dan motor lawan atau teman (buatArmada, dipanggil lawan.js). Keadaannya dibaca dari Mobil (gerak.js).
// Sumbu model: +X depan, +Y atas, +Z kanan, meter, asal di tanah tepat di bawah as roda belakang, jadi tidak ada geseran GANDAR seperti di mobil.
import { sandarTanah, tinggiTanah } from './landai.js';
import * as T from 'three';
import { hematkah } from '../maps/telyu/tampilan/grafis/mutu.js';
import { buka } from './ertiga.js'; import { rupaMobil } from './rupa.js'; import { PALET_MOTOR } from './motor-warna.js'; import { putaranBelakang } from './rem-tangan.js';
import { sikap, DIAM } from './teknik.js'; import { bahanPelat, gambarPelat } from './pelat.js'; import { buatCermin, buatPemotret } from './spion.js';
const V = new URL(import.meta.url).search, L = 1.3, jepit = (v, a, b) => Math.min(b, Math.max(a, v));
// sumbu kemudi: titik di segitiga atas dan arahnya ke atas. as = letak as roda, AYUN = poros lengan ayun, BAN = jari-jari penampang ban, SETANG = belok terjauh (rad)
const KEMUDI = new T.Vector3(.98923, .84663, 0), ARAH = new T.Vector3(-.4305, .9026, 0).normalize(), AS = { D: [1.3, .288], B: [0, .307] }, AYUN = [.485, .352], BAN = .06, SETANG = .49;

// ---------- badan dan kaki pengendara. Sendinya di letak yang dipakai alat/motor/pengendara.py. Tulang: 0 badan, 1-3 paha, betis, dan kaki kanan, 4-6 yang kiri. Bobot tiap titik dihitung shader dari letaknya, jadi berkas bentuknya tidak perlu diubah
const SENDI = { panggul: [.31, .905, .085], lutut: [.655, .765, .215], kaki: [.325, .385, .185] }, vek = (a, s = 1) => new T.Vector3(a[0], a[1], a[2] * s), glsl = v => `vec3( ${v.map(q => q.toFixed(4)).join(', ')} )`;
const TULANG = `uniform mat4 tulang[ 7 ]; mat4 tulangOrang( vec3 p, float lengan ) {
  if ( lengan > .01 || p.y > 1.02 || p.x > .8 ) return tulang[ 0 ]; vec3 q = vec3( p.xy, abs( p.z ) ), a = ${glsl(SENDI.panggul)}, b = ${glsl(SENDI.lutut)}, c = ${glsl(SENDI.kaki)}, ab = b - a, bc = c - b;
  float t = dot( q - a, ab ) / dot( ab, ab ), u = dot( q - b, bc ) / dot( bc, bc ); vec3 tegak = q - a - ab * t;
  float paha = smoothstep( -.05, .4, t ) * ( 1. - smoothstep( .1, .17, tegak.y ) ), betis = smoothstep( -.12, .16, u ) * smoothstep( .45, .75, t + step( .3, u ) ), kaki = smoothstep( .8, .97, u ); if ( q.y < .62 ) paha = betis = 1.;
  mat4 P = p.z > 0. ? tulang[ 1 ] : tulang[ 4 ], B = p.z > 0. ? tulang[ 2 ] : tulang[ 5 ], K = p.z > 0. ? tulang[ 3 ] : tulang[ 6 ]; mat4 bawah = B * ( 1. - kaki ) + K * kaki; return tulang[ 0 ] * ( 1. - paha ) + ( P * ( 1. - betis ) + bawah * betis ) * paha; }`;
const PANJANG = [vek(SENDI.panggul).distanceTo(vek(SENDI.lutut)), vek(SENDI.lutut).distanceTo(vek(SENDI.kaki))], SUMBU = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)];
const kerangka = (arah, datar) => { const x = arah.clone().normalize(), z = datar.clone().addScaledVector(x, -datar.dot(x)).normalize(); return new T.Matrix4().makeBasis(x, z.clone().cross(x), z); }, putarDi = (M, dari, ke) => new T.Matrix4().makeTranslation(ke.x, ke.y, ke.z).multiply(M).multiply(new T.Matrix4().makeTranslation(-dari.x, -dari.y, -dari.z));
// o = sikap dari teknik.js, tulang = tujuh matriks yang diisi, helm = letak kepala
function pasangTulang(o, tulang, helm) {
  const Q = new T.Quaternion(), putar = (s, a) => new T.Matrix4().makeRotationFromQuaternion(Q.setFromAxisAngle(SUMBU[s], a)), duduk = new T.Vector3(.31, .86, 0), M0 = putarDi(putar(0, -o.miring).multiply(putar(2, -o.tunduk)), duduk, duduk.clone().add(new T.Vector3(0, 0, -o.geser))); tulang[0].copy(M0);
  const leher = new T.Vector3(.70, 1.34, 0); helm.copy(M0).multiply(putarDi(putar(1, o.tengok).multiply(putar(0, .7 * o.miring)).multiply(putar(2, o.tunduk)), leher, leher));  // kepala tetap tegak dan melihat ke arah tujuannya
  for (const [i, s, buka, turun, ujung] of [[1, 1, o.bukaKanan, o.turunKanan, o.ujungKanan], [4, -1, o.bukaKiri, o.turunKiri, o.ujungKiri]]) {
    const A0 = vek(SENDI.panggul, s), B0 = vek(SENDI.lutut, s), C0 = vek(SENDI.kaki, s), A = A0.clone().applyMatrix4(M0), C = C0.clone().lerp(new T.Vector3(.37, .1, s * .30), turun); C.z += s * .06 * Math.sin(Math.PI * jepit(turun, 0, 1));
    const n = C.clone().sub(A), d = Math.min(n.length(), (PANJANG[0] + PANJANG[1]) * .995); n.normalize(); C.copy(A).addScaledVector(n, d); const x = (PANJANG[0] ** 2 - PANJANG[1] ** 2 + d * d) / 2 / d, t = Math.sqrt(Math.max(0, PANJANG[0] ** 2 - x * x));
    const depan = B0.clone().sub(A0); depan.addScaledVector(n, -depan.dot(n)).normalize().applyAxisAngle(n, -s * buka); const B = A.clone().addScaledVector(n, x).addScaledVector(depan, t);  // lutut dipasang di lingkaran antara panggul dan mata kaki
    const datar0 = B0.clone().sub(A0).cross(C0.clone().sub(B0)), datar = B.clone().sub(A).cross(C.clone().sub(B)), ruas = (a, b, a1, b1) => kerangka(b1.clone().sub(a1), datar).multiply(kerangka(b.clone().sub(a), datar0).transpose());
    tulang[i].copy(putarDi(ruas(A0, B0, A, B), A0, A)); tulang[i + 1].copy(putarDi(ruas(B0, C0, B, C), B0, B)); tulang[i + 2].copy(putarDi(putar(1, -s * .45 * Math.max(0, buka)).multiply(putar(2, -ujung)), C0, C));
  }
}

// ---------- bahan. Satu palet untuk semua plastik, logam, karet, dan kain (js/motor-warna.js); bayangan sudut (AO) ada di warna tiap titik
const palet = () => { const n = 128, W = new Uint8Array(n * 4).fill(255), S = new Uint8Array(n * 4).fill(255); PALET_MOTOR.forEach(([r, g, b, k, l], i) => { W.set([r, g, b], i * 4); S.set([255, k, l], i * 4); }); return [W, S].map((d, i) => { const t = new T.DataTexture(d, n, 1); if (!i) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }); };
let PALET = null, SABLON = null;
// sablon dada hoodie, dari foto jaket aslinya. Selama belum terunduh (atau gagal) jaketnya polos
const sablon = () => { const t = new T.Texture(); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const g = new Image(); t.userData.siap = new Promise(f => { g.onload = () => { t.image = g; t.needsUpdate = true; f(); }; g.onerror = f; }); g.src = './aset/mobil/sablon.webp' + V; return t; };
function buatBahan() {
  PALET ||= palet(); SABLON ||= sablon(); const [warna, sifat] = PALET, std = (name, o) => Object.assign(new T.MeshStandardMaterial({ metalness: 0, vertexColors: true, ...o }), { name }), isi = { map: warna, metalnessMap: sifat, roughnessMap: sifat, metalness: 1, roughness: 1 };
  const B = { plastik: std('motor', isi), cat: std('paint', { color: new T.Color(.0045, .005, .006), roughness: .2 }), merah: std('motor_rem', { color: new T.Color(.2, .004, .005), roughness: .12, emissive: new T.Color(1, .014, .01), emissiveIntensity: .35 }), led: std('motor_led', { color: new T.Color(.9, .92, .95), roughness: .15, emissive: new T.Color(1, .97, .92), emissiveIntensity: 1.5 }),
    kaca: std('motor_kaca', { color: new T.Color(.01, .011, .013), roughness: .05, transparent: true, opacity: .55, side: T.DoubleSide, vertexColors: false }), mika: std('motor_mika', { color: new T.Color(.2, .22, .25), roughness: .05, transparent: true, opacity: .22, vertexColors: false }), spion: std('motor_spion', { color: new T.Color(.62, .66, .7), metalness: 1, roughness: .04, vertexColors: false }), orang: std('motor_orang', isi), helm: std('motor_helm', isi) };
  // lengan jaket ikut setang: uv.y = seberapa ikut (0 di bahu, 1 di tangan), diputar mengelilingi sumbu kemudi
  const putar = B.orang.userData.setang = { value: 0 }, tulang = B.orang.userData.tulang = { value: Array.from({ length: 7 }, () => new T.Matrix4()) }; B.orang.onBeforeCompile = s => { s.uniforms.setang = putar; s.uniforms.tulang = tulang; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform float setang; vec3 ikutSetang( vec3 p, float a ) { const vec3 k = vec3( ${ARAH.x.toFixed(6)}, ${ARAH.y.toFixed(6)}, 0. ); return p * cos( a ) + cross( k, p ) * sin( a ) + k * dot( k, p ) * ( 1. - cos( a ) ); }
${TULANG}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tmat4 tulangku = tulangOrang( position, uv.y ); objectNormal = normalize( mix( mat3( tulangku ) * objectNormal, ikutSetang( objectNormal, setang * uv.y ), uv.y ) );').replace('#include <begin_vertex>', `vec3 poros = vec3( ${KEMUDI.x.toFixed(6)}, ${KEMUDI.y.toFixed(6)}, 0. ), transformed = mix( ( tulangku * vec4( position, 1. ) ).xyz, poros + ikutSetang( position - poros, setang * uv.y ), uv.y );`); }; B.orang.customProgramCacheKey = () => 'orangmotor';
  // sablon dan jahitan hoodie, dan garis merah putih di helm, dilukis dari letaknya, jadi tepinya halus. leher = yang lebih tinggi dari ini tidak digambar waktu dilihat dari matanya sendiri
  const leher = B.orang.userData.leher = { value: 9 }, lukis = (b, isi) => { const lama = b.onBeforeCompile; b.onBeforeCompile = s => { lama.call(b, s); s.uniforms.leher = leher; s.uniforms.sablon = { value: SABLON }; s.vertexShader = 'varying vec3 vOrang; varying vec3 vArah; varying float vIkut;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvOrang = position; vArah = normal; vIkut = uv.y;'); s.fragmentShader = 'varying vec3 vOrang; varying vec3 vArah; varying float vIkut; uniform sampler2D sablon; uniform float leher; float pitaOrang( float x, float a, float b ) { float f = fwidth( x ); return smoothstep( a - f, a + f, x ) * ( 1. - smoothstep( b - f, b + f, x ) ); }\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\t{ if ( vOrang.y > leher ) discard; vec3 q = vec3( vOrang.xy, abs( vOrang.z ) ); float merah = 0., putih = 0.; ' + isi + ' diffuseColor.rgb = mix( mix( diffuseColor.rgb, vec3( .39, .008, .012 ), merah ), vec3( .55 ), putih ); }'); }; };
  // hoodie: s = sepanjang badan dari pinggang, t = sepanjang lengan atas. Celana, sarung tangan, dan sepatu warnanya bukan biru, jadi dilewati
  lukis(B.orang, `if ( diffuseColor.b > diffuseColor.r * 2.6 ) {
    float s = dot( vOrang.xy - vec2( .31, .905 ), vec2( .646, .763 ) ), kabur = .5 + .25 * sin( vOrang.x * 21. + 2. * sin( vOrang.y * 17. ) ) + .25 * sin( vOrang.z * 19. + vOrang.y * 23. ); diffuseColor.rgb *= .88 + .24 * kabur;
    vec3 b = vec3( .09, -.26, .17 ); float t = dot( q - vec3( .645, 1.275, .175 ), b ) / dot( b, b ), jahit = 0., kelim = vOrang.y - .838 - .26 * ( vOrang.x - .20 ), ujung = dot( q - vec3( .735, 1.015, .345 ), vec3( .7752, -.5648, -.2695 ) );
    if ( vIkut < .2 && q.z > .13 && distance( q, vec3( .645, 1.275, .175 ) + b * clamp( t, 0., 1. ) ) < .115 ) jahit = pitaOrang( t, .150, .162 );
    jahit = max( jahit, pitaOrang( kelim, .020, .0225 ) * step( vIkut, .01 ) ); if ( vIkut > .5 ) jahit = max( jahit, pitaOrang( ujung, .2105, .213 ) ); diffuseColor.rgb *= 1. - .45 * jahit;
    vec2 k = vec2( .5 - vOrang.z / .32, ( s - .315 ) / .185 ); vec4 gambar = texture2D( sablon, k ); float dada = dot( normalize( vArah ).xy, vec2( .763, -.646 ) ); if ( vIkut < .3 && dot( vOrang.xy - vec2( .31, .905 ), vec2( .763, -.646 ) ) > .03 && k.x > 0. && k.x < 1. && k.y > 0. && k.y < 1. ) diffuseColor.rgb = mix( diffuseColor.rgb, gambar.rgb, gambar.a * smoothstep( .0, .2, dada ) * .95 ); }`);
  lukis(B.helm, 'q.xy -= vec2( .80, 1.465 ); float a = q.y - .30 * q.x; merah = max( pitaOrang( a, .062, .088 ), pitaOrang( q.y, -.085, -.062 ) * step( q.x, .02 ) ); putih = pitaOrang( a, .096, .103 ); if ( abs( q.y - .005 + q.x * .10 ) < .05 && q.x > .035 ) { diffuseColor.rgb = vec3( .002, .003, .005 ); merah = putih = 0.; }'); B.helm.customProgramCacheKey = () => 'helmmotor';
  return B;
}

// ---------- rangka satu motor: badan (rebah), setang, garpu bawah, lengan ayun, dan dua roda. ambil(nama) = bentuk bagian itu, tingkat = akhiran nama tiap tingkat bentuk
function rangka(bentuk, B, tingkat = ['']) {
  const bodi = new T.Group(), grup = (induk, x, y) => { const p = new T.Group(), q = new T.Group(); p.position.set(x, y, 0); q.position.set(-x, -y, 0); p.add(q); induk.add(p); return [p, q]; };
  const [setang, isiSetang] = grup(bodi, KEMUDI.x, KEMUDI.y), garpu = new T.Group(); setang.add(garpu); const isiGarpu = new T.Group(); isiGarpu.position.copy(isiSetang.position); garpu.add(isiGarpu); const [lengan, isiLengan] = grup(bodi, ...AYUN);
  const roda = ['D', 'B'].map(n => { const g = new T.Group(); g.position.set(...AS[n], 0); (n === 'D' ? isiGarpu : isiLengan).add(g); return g; }), induk = { badan: bodi, stang: isiSetang, bawah: isiGarpu, lengan: isiLengan, rodaD: roda[0], rodaB: roda[1] }, bagian = tingkat.map(() => []), orang = [], helm = new T.Matrix4(), gelap = new T.MeshBasicMaterial();
  for (const [nama, g] of Object.entries(bentuk)) { const [awal, akhir = ''] = nama.split('|'), [kelompok, bahan] = awal.split('.');
    if (kelompok === 'bayang') { const m = new T.Mesh(g, gelap); m.name = nama; m.layers.set(9); m.castShadow = false; induk[bahan].add(m); continue; }  // hanya untuk peta bayangan
    const m = new T.Mesh(g, B[bahan]), no = tingkat.indexOf(akhir ? '|' + akhir : ''); m.name = nama; m.receiveShadow = !B[bahan].transparent; m.castShadow = false; m.userData.tanpaBayangan = true; if (B[bahan].transparent) m.renderOrder = 3; induk[kelompok].add(m); bagian[Math.max(0, no)].push(m); if (bahan === 'helm') orang.push(m); }
  const q = { bodi, roda, bagian, helm: orang, putar: [0, 0], raut: null, sikap: { ...DIAM }, jam: 0, jarak: 0,
    // sikapnya beralih halus, sekitar seperempat detik. langsung = tanpa peralihan (foto dan uji)
    duduk(m, maju, langsung) { const kini = performance.now(), k = langsung ? 1 : 1 - Math.exp(-Math.max(0, Math.min(.1, (kini - q.jam) / 1000)) * 9); q.jam = kini; q.jarak += maju; const o = sikap(m, q.jarak); let beda = 0; for (const n in DIAM) { const d = (o[n] - q.sikap[n]) * k; q.sikap[n] += d; beda += Math.abs(d); } if (beda < 1e-5 && q.siap) return; q.siap = true; pasangTulang(q.sikap, B.orang.userData.tulang.value, helm); for (const h of orang) { h.matrixAutoUpdate = false; h.matrix.copy(helm); h.matrixWorldNeedsUpdate = true; } },
    // rebah ke dalam tikungan. Yang menyentuh tanah pinggir bannya yang bundar, dan waktu tergeletak: pijakan kaki lalu ujung setangnya
    rebahkan(m) { const j = m.jungkit || 0, r = m.spek.UKURAN.rodaR; bodi.rotation.z += j; bodi.position.y += r * (1 - Math.cos(j)); bodi.position.x = r * Math.sin(j); /* wheelie: berputar di poros roda belakang */ const a = Math.abs(m.rebah), s = Math.sin(a), c = Math.cos(a); bodi.rotation.x -= m.rebah; bodi.position.y += Math.max(BAN * (1 - c), .32 * s - .34 * c, .37 * s - .84 * c); },
    // m = keadaan motor, dasar = tinggi tanah di tempatnya, maju = jarak yang ditempuh sejak gambar terakhir (m)
    pose(m, dasar, maju, gosok = 0) {
      const U = m.spek.UKURAN, z = m.ban, b = m.z - m.spek.BADAN.b * m.angguk - dasar, depan = (z[0] + z[1]) / 2 - dasar, belakang = (z[2] + z[3]) / 2 - dasar; bodi.position.y = b; bodi.rotation.set(m.miring, 0, m.angguk); q.rebahkan(m);
      const d = jepit(m.delta, -SETANG, SETANG); setang.quaternion.setFromAxisAngle(ARAH, d); B.orang.userData.setang.value = d; q.duduk(m, maju, m.langsung);
      const s = jepit(depan - b - L * m.angguk, -.09, .07) / ARAH.y; garpu.position.set(ARAH.x * s, ARAH.y * s, 0); lengan.rotation.z = -jepit(belakang - b, -.09, .07) / AYUN[0];
      q.putar[0] = (q.putar[0] - maju / Math.cos(d) / AS.D[1]) % (2 * Math.PI); q.putar[1] = (q.putar[1] - (maju * Math.min(1, putaranBelakang(m)) + gosok) / U.rodaR) % (2 * Math.PI); roda[0].rotation.z = q.putar[0]; roda[1].rotation.z = q.putar[1];
      B.merah.emissiveIntensity = m.tRem > 0 || m.gigi !== 'P' && m.rem > 1 || m.tuas > .1 ? 4 : .35;
    } }; return q;
}
const semua = F => Object.fromEntries(F.nama.map((n, i) => [n, F.satu(i)]));

// ---------- motor pemain
export async function buatMotorPemain({ jenis = 'motor', renderer: r, scene, map, mutu }) {
  const R = rupaMobil(jenis), hemat = hematkah(mutu), F = await buka(`./mobil/${R.berkas}-${hemat ? 'ringan' : 'lengkap'}.bin` + V), B = buatBahan(); B.pelat = bahanPelat(T, { jenis: R.pelat, halus: !hemat, aniso: 4, vertexColors: true }); B.pelat.name = 'motor_pelat';
  const X = rangka(semua(F), B), { bodi } = X, mobil = new T.Group(); mobil.name = jenis; mobil.add(bodi); mobil.userData.siap = SABLON.userData.siap;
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
      if (i >= N) return; const p = para[i] ||= satu(), { m } = q; if (!p.nyala) { p.nyala = true; map.bayangan.bergerak(p.o, true); } p.o.visible = !belakang && d < 420; p.lantai.visible = p.o.visible && d < 200; p.o.position.set(x, dasar, -y); p.o.rotation.set(0, t, 0); { const [naik, samping] = sandarTanah(x, y, t); p.lantai.position.set(x, dasar - (m.angkat[0] + m.angkat[2]) / 2 - naik * L / 2, -y); p.lantai.rotation.set(samping, t, naik, 'YXZ'); }
      const teks = q.pelat || 'BOT ' + (i + 1); if (teks !== p.teks) { p.teks = teks; gambarPelat(p.k, teks, 'motor'); p.t.needsUpdate = true; } p.B.cat.color.setRGB(...q.cat); const no = d < JAUH ? 0 : 1; p.X.bagian.forEach((L, j) => { for (const m of L) m.visible = j === no; }); p.X.pose(m, dasar, m.v * dt);
    },
  };
}
