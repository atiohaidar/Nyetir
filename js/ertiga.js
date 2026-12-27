// Mobil pemain (Ertiga dan Avanza): bentuk, bahan, roda, setir, lampu, mata sopir, dan kaca spion. Yang beda tiap mobil ada di rupa.js. Berkasnya ditulis alat/ertiga.mjs dan alat/avanza/berkas.mjs.
// Sumbu model: +X depan, +Y atas, +Z kanan (sisi sopir). Bentuk ringan dipasang dulu; di komputer bentuk lengkap menyusul, satu bagian tiap gambar.
import * as T from 'three';
import { hematkah, MUTU } from '../maps/tult/grafis/mutu.js';
import { mekarkan } from '../maps/tult/jaring.js';
import { rapatkan } from '../maps/tult/jarak.js';
import { spekMobil } from './kendaraan.js';
import { rupaMobil } from './rupa.js';
import { putaranBelakang } from './rem-tangan.js';
import { buatCermin, buatPemotret, buatBingkai } from './spion.js';
import { pasangDetail } from './ertiga-detail.js';
import { bahanPelat } from './pelat.js';
const V = new URL(import.meta.url).search; // nomor versi ikut ke berkas model

// ---------- berkas: lihat alat/ertiga.mjs
export async function buka(alamat) {
  const r = await fetch(alamat); if (!r.ok) throw new Error('berkas mobil tidak ditemukan: ' + alamat); const B = await mekarkan(r), n = new DataView(B.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n))); let o = 4 + n;
  const selisih = n => { const A = new Int16Array(n); let p = 0; for (let i = 0; i < n; i++) { const z = B[o + i] | B[o + n + i] << 8; A[i] = p = p + (z >>> 1 ^ -(z & 1)); } o += n * 2; return A; };
  return { nama: H.mesh.map(m => m[0]), satu(i) { // dipanggil berurutan
    const [, n, m, arah, warna, uv] = H.mesh[i], g = new T.BufferGeometry(), P = new Float32Array(n * 3), k = 1 / H.skala; for (let c = 0; c < 3; c++) { const A = selisih(n); for (let v = 0; v < n; v++) P[v * 3 + c] = A[v] * k; } g.setAttribute('position', new T.BufferAttribute(P, 3));
    if (arah) { const X = selisih(n), Y = selisih(n), N = new Int16Array(n * 4); for (let v = 0; v < n; v++) { let x = X[v] / 2047, y = Y[v] / 2047; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const s = 32767 / Math.hypot(x, y, z); N[v * 4] = x * s; N[v * 4 + 1] = y * s; N[v * 4 + 2] = z * s; } g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); }
    if (warna) { const A = selisih(n), C = new Uint8Array(n * 4).fill(255); for (let v = 0; v < n; v++) C[v * 4] = C[v * 4 + 1] = C[v * 4 + 2] = A[v]; g.setAttribute('color', new T.BufferAttribute(C, 4, true)); }
    if (uv) { const X = selisih(n), Y = selisih(n), W = new Float32Array(n * 2); for (let v = 0; v < n; v++) { W[v * 2] = X[v] / 4096; W[v * 2 + 1] = Y[v] / 4096; } g.setAttribute('uv', new T.BufferAttribute(W, 2)); }
    const I = new (n > 65535 ? Uint32Array : Uint16Array)(m); let h = 0; for (let v = 0; v < m; v++) { const q = B[o + v] | B[o + m + v] << 8 | B[o + m * 2 + v] << 16; I[v] = h - q; if (!q) h++; } o += m * 3; g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; } };
}

// ---------- bahan menurut namanya. Bahan kecil yang tidak tembus pandang memakai satu palet: [warna sRGB, kasar, logam]
const PALET = [[[149, 150, 151], 133, 191], [[19, 19, 20], 50, 0], [[39, 39, 40], 148, 0], [[56, 56, 55], 219, 0], [[30, 30, 31], 128, 0], [[139, 142, 145], 41, 255], [[208, 209, 212], 87, 255], [[173, 173, 175], 102, 255], [[200, 201, 202], 97, 255], [[17, 17, 18], 56, 0],
  [[243, 244, 245], 26, 255], [[231, 232, 234], 20, 89], [[34, 34, 35], 102, 0], [[41, 41, 42], 224, 0], [[20, 20, 21], 255, 0], [[198, 186, 168], 158, 0], [[48, 48, 50], 184, 0], [[133, 122, 113], 148, 0], [[66, 68, 76], 122, 0],
  [[103, 104, 107], 128, 0], [[84, 85, 88], 122, 0], [[177, 169, 154], 153, 0], [[176, 172, 165], 237, 0], [[128, 119, 107], 117, 0], [[110, 108, 106], 107, 0], [[206, 202, 192], 204, 0], [[214, 214, 212], 140, 0], [[66, 67, 71], 122, 0], [[36, 36, 38], 148, 0], [[176, 40, 30], 115, 0], [[32, 32, 34], 82, 0], [[98, 89, 79], 140, 0], [[50, 50, 51], 242, 0], [[92, 158, 218], 153, 0], [[248, 248, 248], 153, 0], [[196, 199, 203], 69, 89],
  [[13, 27, 92], 26, 0], [[36, 150, 84], 115, 0], [[88, 80, 72], 242, 0], [[74, 70, 66], 230, 0], [[88, 9, 18], 115, 215], [[66, 10, 20], 20, 0], [[126, 128, 130], 87, 76], [[126, 128, 133], 66, 255], [[52, 56, 62], 66, 255], [[160, 162, 165], 77, 255],
  [[196, 207, 222], 36, 255], [[158, 162, 168], 56, 235], [[86, 92, 100], 28, 255]];
// bagian dalam cat, hitam kilap, plastik, karet, karet kaca, krom gelap, velg, cakram, perak, tepi kaca, | reflektor, bohlam, bingkai plat, kolong, gelap, krem, kabin gelap, jok tengah, jok tepi,
// | dasbor, dasbor gelap, krem kabin, kain atap, setir, sisipan pintu, jahitan, tanda putih, jok tepi, bingkai hitam, merah, tombol, sarung tuas, karpet, biru
// | lambang biru, tutup pentil hijau, tapak ban berdebu, bahu ban, pemantul merah tua, tepi lampu belakang, sirip abu lampu depan
// | Avanza: reflektor lampu depan kebiruan, prisma lampu belakang, kaca spion dilihat dari luar
const LAMPU = { lamp_low: [1, .93, .80, 6], lamp_turn: [1, .33, .008, 1.6], lamp_fog: [1, .95, .85, 4], lamp_tail: [1, .014, .010, .6], lamp_brake: [1, .014, .010, 3.4], lamp_reverse: [1, .98, .94, 7], lamp_stop3: [1, .006, .004, 1.3] };
// serat plastik kabin: sel kecil acak yang bersambung di tepinya, 1 petak = 6 cm
function serat() {
  const n = 128, k = 26, H = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const x = (i % n) / n * k, y = (i / n | 0) / n * k; let a = 9, b = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = Math.floor(x) + u, Y = Math.floor(y) + v, j = (Y + k) % k * k + (X + k) % k, q = Math.hypot(X + H(j) - x, Y + H(j + 999) - y); if (q < a) { b = a; a = q; } else if (q < b) b = q; } d.fill(255 * Math.min(1, (b - a) * 2.2), i * 4, i * 4 + 3); d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.channel = 1; t.needsUpdate = true; return t;
}
// letak serat dari arah permukaan (dilihat dari tiga sumbu); perak, tombol, dan jok tetap halus
const HALUS = new Set([1, 8, 10, 17, 18, 22, 25, 26, 27, 29, 30, 32, 33, 34, 35]);
function beriSerat(g) {
  const { position: P, normal: N, uv: U } = g.attributes, I = g.index.array, W = new Float32Array(P.count * 2), sumbu = new Int8Array(P.count).fill(-1);
  for (let i = 0; i < P.count; i++) { if (HALUS.has(U.getX(i) * 64 | 0)) continue; const a = Math.abs(N.getX(i)), b = Math.abs(N.getY(i)), c = Math.abs(N.getZ(i)), k = b >= a && b >= c ? 1 : a >= c ? 0 : 2; sumbu[i] = k; W[i * 2] = P.getComponent(i, k === 2 ? 0 : 2) / .06; W[i * 2 + 1] = P.getComponent(i, k === 1 ? 0 : 1) / .06; }
  // segitiga yang titiknya memakai sumbu berbeda: titik ketiganya disalin supaya seratnya tidak tertarik panjang
  const tambah = []; let n = P.count; for (let i = 0; i < I.length; i += 3) { const k = [sumbu[I[i]], sumbu[I[i + 1]], sumbu[I[i + 2]]]; if (k[0] === k[1] && k[1] === k[2]) continue; const m = k[1] === k[2] ? k[1] : k[0]; for (let c = 0; c < 3; c++) if (k[c] !== m) { tambah.push([I[i + c], m]); I[i + c] = n++; } }
  if (n > 65535 && I instanceof Uint16Array) throw new Error('kabin terlalu besar'); for (const nama of Object.keys(g.attributes)) { const a = g.attributes[nama], s = a.itemSize, A = new a.array.constructor(n * s); A.set(a.array); tambah.forEach(([v], i) => A.set(a.array.subarray(v * s, v * s + s), (P.count + i) * s)); g.setAttribute(nama, new T.BufferAttribute(A, s, a.normalized)); }
  const Q = g.attributes.position, V = new Float32Array(n * 2); V.set(W); tambah.forEach(([v, k], i) => { const o = P.count + i; V[o * 2] = Q.getComponent(o, k === 2 ? 0 : 2) / .06; V[o * 2 + 1] = Q.getComponent(o, k === 1 ? 0 : 1) / .06; }); g.setAttribute('uv1', new T.BufferAttribute(V, 2)); return g;
}
// gambar panel: jarum putaran dan laju, suhu dan bensin, layar tengah, layar radio. Digambar di sini, bukan dari foto
function gambarPanel(aniso) {
  const k = document.createElement('canvas'); k.width = k.height = 512; const c = k.getContext('2d'); c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, 512, 512); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'butt';
  const skala = (x, y, r, n, tiap, tulis, merah, a0 = 225, a1 = -45) => { for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, u = Math.cos(a), v = -Math.sin(a), besar = i % tiap === 0; c.strokeStyle = i >= merah ? '#e0402c' : '#e8eaec'; c.lineWidth = r * (besar ? .024 : .012); c.beginPath(); c.moveTo(x + u * r * .94, y + v * r * .94); c.lineTo(x + u * r * (besar ? .80 : .87), y + v * r * (besar ? .80 : .87)); c.stroke(); if (besar && tulis(i) !== '') { c.fillStyle = '#f0f2f4'; c.font = `600 ${r * .17}px Arial, sans-serif`; c.fillText(tulis(i), x + u * r * .64, y + v * r * .64); } } };
  for (const x of [128, 384]) { const g = c.createRadialGradient(x, 128, 20, x, 128, 128); g.addColorStop(0, '#24272b'); g.addColorStop(.55, '#101114'); g.addColorStop(1, '#08090a'); c.fillStyle = g; c.beginPath(); c.arc(x, 128, 127, 0, 7); c.fill(); }
  skala(128, 128, 126, 40, 5, i => i / 5, 32); skala(384, 128, 126, 40, 4, i => i * 5, 99); c.fillStyle = '#aeb3b8'; c.font = '13px Arial, sans-serif'; c.fillText('x1000/min', 128, 86); c.fillText('km/h', 384, 86);
  [[64, 'C', 'H'], [192, 'E', 'F']].forEach(([x, a, b]) => { skala(x, 320, 60, 4, 2, i => i ? i === 4 ? b : '' : a, 9, 200, -20); c.strokeStyle = '#e0402c'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 320); c.lineTo(x + (x < 100 ? -20 : 22), 320 - 32); c.stroke(); c.fillStyle = '#17181a'; c.beginPath(); c.arc(x, 320, 8, 0, 7); c.fill(); });
  c.fillStyle = '#0d1013'; c.fillRect(256, 256, 256, 184); c.fillStyle = '#dfe6ea'; c.font = '600 46px Arial, sans-serif'; c.fillText('24.5', 384, 312); c.font = '20px Arial, sans-serif'; c.fillText('km/L', 470, 330); c.font = '30px Arial, sans-serif'; c.fillText('ODO  48210', 384, 388); c.fillStyle = '#5d6469'; c.fillRect(276, 350, 216, 2);
  c.fillStyle = '#0c0e10'; c.fillRect(0, 384, 256, 103); c.fillStyle = '#6f7c80'; c.font = '26px Arial, sans-serif'; c.fillText('FM 98.4', 128, 428); c.font = '15px Arial, sans-serif'; c.fillText('10:24', 220, 404);
  const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = aniso; return t;
}
// [warna, kasar dan logam]: dipakai juga mobil lawan (lawan.js)
export function gambarPalet() { const palet = f => { const t = new T.DataTexture(new Uint8Array(PALET.flatMap(p => [...f(p), 255]).concat(Array(4 * (64 - PALET.length)).fill(0))), 64, 1); t.magFilter = t.minFilter = T.NearestFilter; t.needsUpdate = true; return t; }, warna = palet(p => p[0]), sifat = palet(p => [0, p[1], p[2]]); warna.colorSpace = T.SRGBColorSpace; return [warna, sifat]; }
function buatBahan(aniso, R) {
  const [warna, sifat] = gambarPalet();
  const B = {}, std = (n, w, logam, kasar, o = {}) => { B[n] = new T.MeshStandardMaterial({ metalness: logam, roughness: kasar, vertexColors: true, ...o }); B[n].color.setRGB(...w); }, kilap = (n, w, al, kasar, f0) => { B[n] = new T.MeshPhysicalMaterial({ metalness: 0, roughness: kasar, transparent: true, opacity: al }); B[n].color.setRGB(...w); B[n].specularColor.setRGB(f0, f0, f0); };
  { const { warna: w, ...o } = R.cat; B.paint = new T.MeshPhysicalMaterial({ ...o, vertexColors: true }); B.paint.color.setRGB(...w); }
  std('trim', [1, 1, 1], 1, 1, { map: warna, metalnessMap: sifat, roughnessMap: sifat }); std('kabin', [1, 1, 1], 1, 1, { map: warna, metalnessMap: sifat, roughnessMap: sifat, ...(aniso > 4 && { bumpMap: serat(), bumpScale: .08 }) });
  { const t = gambarPanel(aniso); std('panel', [1, 1, 1], 0, .5, { map: t, emissiveMap: t }); B.panel.emissive.setRGB(1, 1, 1); B.panel.emissiveIntensity = .22; }
  std('chrome', [.83, .84, .85], 1, .055); B.plate = bahanPelat(T, { jenis: R.pelat, halus: aniso > 4, aniso, vertexColors: true });
  kilap('glass_clear', [.010, .014, .013], .80, .18, 7); kilap('glass_tint', [.006, .008, .008], .93, .05, 1.4); kilap('lens_clear', [.15, .157, .16], .17, .02, 7); kilap('lens_red', [.08, .001, .0015], .86, .04, 1);
  std('lamp_low', [.86, .87, .88], .2, .12); std('lamp_turn', [.75, .21, .015], 0, .22); std('lamp_fog', [.15, .14, .112], .1, .36); std('lamp_tail', [.20, .002, .004], .85, .30); std('lamp_brake', [.20, .002, .004], .85, .18); std('lamp_reverse', [.50, .51, .52], .2, .16); std('lamp_stop3', [.55, .005, .009], .8, .18);
  B.lens_red.emissive.setRGB(1, .010, .006); B.lens_red.emissiveIntensity = 0; B.reflektor = B.lens_red.clone(); B.reflektor.color.setRGB(.12, .001, .002);  // lensa merah: lampu di atas, mata kucing bumper di bawah
  { const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const q = Math.hypot((i % n + .5) / n * 2 - 1, ((i / n | 0) + .5) / n * 2 - 1); d.fill(255 * Math.max(0, Math.exp(-3.2 * q * q) - .04) / .96, i * 4, i * 4 + 4); } const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; B.lamp_brake.emissiveMap = B.lamp_reverse.emissiveMap = t; }
  // di dalam kabin langit dan tanah cuma masuk lewat jendela: cahayanya dibaurkan, dan pantulannya mati di sudut yang gelap
  const tetes = aniso > 4 ? 24 : 8; for (const n of ['kabin', 'panel']) { B[n].onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', () => T.ShaderChunk.lights_pars_begin.replace(/float a=6\.2832\*fract\([^;]*?,s=1\.;/, 'float a=.7,s=1.;').replace(/,0\.\d+,\.42\);/, ',.17,.18);').replace(/float lb=[\d.]+;/, 'float lb=.17;').replace(/i<(8|12);i\+\+\)\{vec2 u=clamp\(q\.xy\+byPutar\(i,[\d.]+,a\+1\.3/, 'i<20;i++){vec2 u=clamp(q.xy+byPutar(i,20.,a+1.3').replace(/s=t\*0\.(125000|083333);/, 's=t*.05;').replace(/i<[46];i\+\+\)e\+=texture\(byG,vec3\(p\.xy\+byPutar\(i,[46]\.,a\)\*\.00\d+/, `i<${tetes};i++)e+=texture(byG,vec3(p.xy+byPutar(i,${tetes}.,a)*.028`).replace(/e\*0\.(166667|250000)/, `(.2+e*${(.8 / tetes).toFixed(5)})`).replace('BATAS_BAYANG 0.', 'BATAS_BAYANG -.6')) // dari dekat butiran tepi bayangan kelihatan, jadi polanya tetap; tepinya lebar dan lembut. Bayangan badan mobil sendiri kasar, jadi dibaurkan 15 cm supaya tidak bergaris
	.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
	#ifdef USE_ENVMAP
	vec3 baur = getIBLIrradiance( inverseTransformDirection( vec3( 0.0, 0.0, 1.0 ), viewMatrix ) ) * .62 + getIBLIrradiance( vec3( 0.0, 1.0, 0.0 ) ) * .34; baur = mix( vec3( dot( baur, vec3( .25, .6, .15 ) ) ), baur, .15 ); iblIrradiance = mix( vec3( dot( iblIrradiance, vec3( .25, .6, .15 ) ) ), iblIrradiance, .30 );
	iblIrradiance = mix( baur, iblIrradiance, .42 ) * mix( .60, 1.62, smoothstep( -.9, .9, inverseTransformDirection( normal, viewMatrix ).y ) ); /* kaca depan menerangi yang menghadap ke atas; plafon jauh lebih gelap */ radiance = mix( vec3( dot( radiance, vec3( .25, .6, .15 ) ) ), radiance, .5 ) * vColor.r * ( .62 + .30 * metalnessFactor );
	#endif`); }; B[n].customProgramCacheKey = () => 'kabin'; }
  // kaca gelap: matahari tetap satu kilap kecil yang tajam, tapi pohon dan langitnya lembut. Gambar pantulannya diambil dari satu titik, jadi kalau dibuat tajam daun jadi goresan yang meloncat
  B.glass_tint.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `material.roughness = max( material.roughness, ${R.kacaKasar || '.17'} );\n#include <lights_fragment_maps>`); }; B.glass_tint.customProgramCacheKey = () => 'gelap' + (R.kacaKasar || '');
  // lampu mundur: seluruh ruang mika bening di belakang menyala putih hangat, paling terang di bohlamnya. Bohlamnya sendiri cuma 4 cm, dari kamera belakang di HP tinggal satu titik
  B.lens_clear.userData.mundur = { value: 0 }; B.lens_clear.onBeforeCompile = s => { s.uniforms.mundur = B.lens_clear.userData.mundur; s.vertexShader = 'varying vec3 vLensa;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLensa = position;');
    s.fragmentShader = 'varying vec3 vLensa; uniform float mundur;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n\tif ( mundur > 0.0 && vLensa.x < 0.0 ) { vec2 q = vec2( abs( vLensa.z ) - ${R.mundur.pusat} ), e = ( q - vec2( ${R.mundur.geser} ) ) / vec2( ${R.mundur.besar} ); float isi = mundur * ( 1.0 - smoothstep( .45, 1.10, dot( e, e ) ) ); totalEmissiveRadiance += vec3( 1.0, .92, .78 ) * isi * ( 1.5 - .6 * dot( e, e ) + 4.0 * exp( - dot( q, q ) / .0009 ) ); diffuseColor.a = mix( diffuseColor.a, .90, isi ); }`); }; B.lens_clear.customProgramCacheKey = () => 'mundur' + R.berkas;
  // celah yang gelap tidak memantulkan langit: di cat lewat lapisan beningnya, di plastik dan karet lewat kilapnya
  B.trim.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n\t{ float celah = smoothstep( .0, .60, vColor.r ); reflectedLight.directSpecular *= celah; reflectedLight.indirectSpecular *= celah; }'); }; B.trim.customProgramCacheKey = () => 'celah';
  // serpih metalik di cat berukuran 0,8 mm, cuma terlihat dari dekat sekali; di mutu ringan tidak ada
  B.paint.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n\tmaterial.clearcoat *= smoothstep( .10, .80, vColor.r );'); if (aniso <= 4) return;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBadan;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvBadan = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBadan;').replace('#include <color_fragment>', '#include <color_fragment>\n\t{ vec3 u = vBadan * 1250.0; float dekat = 1.0 - smoothstep( .5, 1.4, max( length( dFdx( u ) ), length( dFdy( u ) ) ) ); if ( dekat > 0.0 ) { u = fract( floor( u ) * .1031 ); u += dot( u, u.yzx + 33.33 ); diffuseColor.rgb *= 1.0 + ( fract( ( u.x + u.y ) * u.z ) - .5 ) * .36 * dekat; } }'); }; B.paint.customProgramCacheKey = () => 'cat';
  for (const [n, { warna: w, f0, ...o }] of Object.entries(R.bahan || {})) { Object.assign(B[n], o); if (w) B[n].color.setRGB(...w); if (f0) B[n].specularColor.setScalar(f0); }
  pasangDetail(B, aniso, R);
  for (const n in B) B[n].name = n; for (const n in LAMPU) { B[n].emissive.setRGB(...LAMPU[n].slice(0, 3)); B[n].emissiveIntensity = 0; } return B;
}

// mata kucing di bumper tidak ikut menyala waktu mengerem, jadi segitiganya dipisah dari lensa lampu belakang
function pisah(g) { const I = g.index.array, P = g.attributes.position, A = [], C = []; for (let i = 0; i < I.length; i += 3) (P.getY(I[i]) > .7 ? A : C).push(I[i], I[i + 1], I[i + 2]); I.set(A); I.set(C, A.length); g.addGroup(0, A.length, 0); if (C.length) g.addGroup(A.length, C.length, 1); return g; }

// kaca asli melengkung rata. Arah permukaan dari bentuknya bergelombang 1-7 derajat dan pantulan pohon jadi goresan, jadi tiap lembar kaca dicocokkan ke satu lengkung (polinom derajat 3)
// nomor = hanya bagian dengan warna PALET itu (bingkai hitam kacanya): cuma muka luarnya, dan cukup derajat 2 karena tengahnya bolong
function haluskan(g, nomor) {
  const { position: P, normal: N, uv: W } = g.attributes, ikut = i => nomor === undefined || (W.getX(i) * 64 | 0) === nomor, I = g.index.array, n = P.count, induk = Array.from({ length: n }, (_, i) => i), akar = i => { while (induk[i] !== i) i = induk[i] = induk[induk[i]]; return i; }, sama = new Map(), lembar = new Map(), w = new T.Vector3(), v = new T.Vector3();
  for (let i = 0; i < n; i++) { if (!ikut(i)) continue; const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 5e3)).join(); if (sama.has(k)) induk[akar(i)] = akar(sama.get(k)); else sama.set(k, i); }
  for (let i = 0; i < I.length; i += 3) { if (!ikut(I[i])) continue; induk[akar(I[i])] = akar(I[i + 1]); induk[akar(I[i + 1])] = akar(I[i + 2]); } for (let i = 0; i < n; i++) { if (!ikut(i)) continue; const k = akar(i); (lembar.get(k) || lembar.set(k, []).get(k)).push(i); }
  for (let L of lembar.values()) { if (nomor) L = L.filter(i => { w.fromBufferAttribute(P, i); w.x -= T.MathUtils.clamp(w.x, -1.2, .4); w.y -= 1; return w.normalize().dot(v.fromBufferAttribute(N, i)) > .5; }); if (L.length < 24) continue;
    const s = [0, 1, 2].map(c => { const a = L.map(i => P.getComponent(i, c)), lo = Math.min(...a), hi = Math.max(...a); return { c, m: (lo + hi) / 2, r: (hi - lo) / 2 }; }).sort((a, b) => b.r - a.r).slice(0, 2), M = Array.from({ length: 10 }, () => new Float64Array(13));
    const suku = L.map(i => { const [u, v] = s.map(q => (P.getComponent(i, q.c) - q.m) / q.r); return [1, u, v, u * u, u * v, v * v, u * u * u, u * u * v, u * v * v, v * v * v]; });
    L.forEach((i, j) => { const f = [...suku[j], N.getX(i), N.getY(i), N.getZ(i)]; for (let a = 0; a < 10; a++) for (let b = 0; b < 13; b++) M[a][b] += f[a] * f[b]; });
    for (let a = 0; a < 10; a++) { M[a][a] += (nomor && a > 5 ? 1e6 : 1e-6) * L.length; let p = a; for (let b = a + 1; b < 10; b++) if (Math.abs(M[b][a]) > Math.abs(M[p][a])) p = b; [M[a], M[p]] = [M[p], M[a]]; for (let b = 0; b < 10; b++) if (b !== a) { const k = M[b][a] / M[a][a]; for (let c = a; c < 13; c++) M[b][c] -= k * M[a][c]; } }
    L.forEach((i, j) => { w.fromArray([10, 11, 12].map(c => suku[j].reduce((t, f, a) => t + f * M[a][c] / M[a][a], 0))).normalize(); N.setXYZ(i, w.x, w.y, w.z); }); }
  return g;
}

// kaca spion di mutu ringan sebelum gambar cerminnya jadi: memantulkan gambar sekitar yang diam. Arah permukaannya diputar supaya yang terlihat dari mata sopir jalan dan langit di belakang, bukan paving di sampingnya
function arahkanSpion(g, [, [y0, z0], kena], M, tengah) {
  const { position: P, normal: N, uv: W } = g.attributes, p = new T.Vector3(), a = new T.Vector3(), mata = new T.Vector3(...M); let ada = 0;
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const z = Math.abs(p.z), k = Math.sign(p.z);
    if (!kena(p, z, W ? W.getX(i) * 64 | 0 : -1, N.getX(i))) continue; if (tengah) a.set(-1, -.03 + (p.y - y0) * 6, (p.z - z0) * 3); else a.set(-1, -.05 + (p.y - y0) * 5, k * (.15 + (z - z0) * 3));
    a.normalize().sub(p.sub(mata).normalize()).normalize(); N.setXYZ(i, a.x, a.y, a.z); ada++; }
  if (!ada) console.warn('kaca spion tidak ditemukan'); return g;
}

// empat baut perak di tiap pelat (warna PALET 8) menembus garis tepinya; bingkai jepit tidak memakai baut, jadi segitiganya dikempiskan
function tanpaBaut(g) { const I = g.index.array, P = g.attributes.position, W = g.attributes.uv; for (let i = 0; i < I.length; i += 3) { const v = I[i], x = P.getX(v), y = P.getY(v), z = Math.abs(P.getZ(v)); if ((W.getX(v) * 64 | 0) === 8 && z > .09 && z < .115 && (x > 2.11 && y > .47 && y < .61 || x < -2.09 && y > .78 && y < .92)) I[i + 1] = I[i + 2] = v; } return g; }

// sein Avanza: di lampu depan ada lembar amber, di spion dan lampu belakang bohlamnya bening. Bahannya satu, jadi warna matinya lewat warna titik
function warnaiSein(g) { const C = g.attributes.color, P = g.attributes.position; for (let i = 0; i < C.count; i++) { const a = C.getX(i), w = P.getX(i) > 1.2 ? [.86, .20, .055] : [.62, .63, .65]; C.setXYZ(i, w[0] * a, w[1] * a, w[2] * a); } return g; }

// kaca, bingkai, dan pelat Avanza sudah rata dari pembuatnya
const siapkan = (nama, g, R) => { if (R.haluskan) { if (nama === 'glass_clear' || nama === 'glass_tint') return haluskan(g); if (nama === 'trim') return haluskan(tanpaBaut(g), 9); } if (nama === 'lamp_turn' && R.seinBening) return warnaiSein(g); if (nama === 'lens_red') return pisah(g); if (nama === 'kabin' || nama === 'steering_wheel') return beriSerat(g); const b = R.bohlam[nama]; if (b) { const P = g.attributes.position, W = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { W[i * 2] = .5 + (Math.abs(P.getZ(i)) - b[1]) / b[2] / 2; W[i * 2 + 1] = .5 + (P.getY(i) - b[0]) / b[2] / 2; } g.setAttribute('uv', new T.BufferAttribute(W, 2)); } return g; };

export async function buatMobilPemain({ jenis = 'ertiga', renderer: r, scene, map, mutu }) {
  const R = rupaMobil(jenis), U = spekMobil(jenis).UKURAN, { GANDAR, POROS, JEJAK, MATA, SETIR } = R, [F, B] = await Promise.all([buka(`./mobil/${R.berkas}-ringan.bin` + V), buatBahan(hematkah(mutu) ? 4 : 8, R)]);
  const mobil = new T.Group(), bodi = new T.Group(), setir = new T.Group(), roda = [], isi = new Map(); mobil.add(bodi); mobil.name = R.berkas;
  const taruh = (nama, induk, g) => { const m = new T.Mesh(siapkan(nama, g, R), nama === 'lens_red' ? [B.lens_red, B.reflektor] : B[nama] || (nama === 'steering_wheel' ? B.kabin : B.trim)); m.name = nama; m.receiveShadow = true; m.userData.tanpaBayangan = nama !== 'wheel'; induk.add(m); (isi.get(nama) || isi.set(nama, []).get(nama)).push(m); return m; };
  // roda: p = sumbu belok dan pegas (rem ikut di sini), q = putaran. Urutannya sama dengan RODA di gerak.js
  for (const i of [0, 1, 2, 3]) { const p = new T.Group(), q = new T.Group(), b = i >> 1; p.position.set(POROS[b] + GANDAR, U.rodaR, (i & 1 ? 1 : -1) * JEJAK[b]); p.add(q); mobil.add(p); roda.push({ p, q, x: 0, z: 0, putar: 0 }); }
  { const a = new T.Vector3(...R.sumbuSetir, 0), k = new T.Group(); k.position.set(SETIR[0] + GANDAR, SETIR[1], SETIR[2]); k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(a.y, -a.x, 0), a)); k.add(setir); bodi.add(k); }
  let gandar = null; const RUAS = { knuckle_F_L: 0, knuckle_F: 1, knuckle_R_L: 2, knuckle_R: 3 };
  F.nama.forEach((nama, i) => { const g = F.satu(i);
    if (nama === 'wheel') roda.forEach(({ q }, j) => { const m = taruh(nama, q, g); if (!(j & 1)) m.rotation.y = Math.PI; });
    else if (nama in RUAS) taruh(nama, roda[RUAS[nama]].p, g); else if (nama === 'steering_wheel') taruh(nama, setir, g);
    else if (nama === 'bayang') { const m = new T.Mesh(g, new T.MeshBasicMaterial()); m.name = nama; m.position.x = GANDAR; m.layers.set(9); bodi.add(m); } // cuma untuk peta bayangan, tidak ada kamera yang melihat lapis 9
    else if (nama === 'gandar') { gandar = new T.Group(); mobil.add(gandar); taruh(nama, gandar, g).position.x = GANDAR; } // gandar belakang kaku: naik turun dan miring bersama kedua rodanya, tidak ikut badan
    else { if (hematkah(mutu)) for (const k in R.kaca) if (R.kaca[k][0] === nama) arahkanSpion(g, R.kaca[k], MATA, k === 'tengah'); taruh(nama, bodi, g).position.x = GANDAR; } });
  // kaca menutup isi kabin, lensa menutup lampunya
  for (const n of ['glass_clear', 'glass_tint', 'lens_clear', 'lens_red']) isi.get(n)[0].renderOrder = 6;

  // mutu ringan, dilihat dari luar: isi kabin di balik kaca gelap memakai bentuk yang dirapatkan, dan yang tertutup bodi tidak digambar. Dari kursi sopir semuanya lengkap
  const luar = []; if (MUTU[mutu].enteng) for (const [nama, sel] of [['paint', .012], ['trim', .03], ['wheel', .03], ['chrome', .02]]) { const D = isi.get(nama), dekat = D[0].geometry, jauh = rapatkan(T, dekat, sel); luar.push(ya => { for (const m of D) m.geometry = ya ? jauh : dekat; }); }
  if (hematkah(mutu)) { { const [m] = isi.get('kabin'), dekat = m.geometry, jauh = rapatkan(T, dekat, .05); luar.push(ya => { m.geometry = ya ? jauh : dekat; }); } for (const nama of ['panel', 'steering_wheel', ...Object.keys(RUAS)]) for (const m of isi.get(nama) || []) luar.push(ya => { m.visible = !ya; }); } let diLuar = false;

  // gelap sentuh di bawah keempat ban: 1 gambar
  const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = Math.abs((i % n + .5) / n * 2 - 1), y = Math.abs(((i / n | 0) + .5) / n * 2 - 1), q = Math.hypot(Math.max(0, x - .22), Math.max(0, y - .34)) / .66; d[i * 4 + 3] = 235 * Math.max(0, 1 - q) ** 2.2; }
  const tx = new T.DataTexture(d, n, n); tx.magFilter = tx.minFilter = T.LinearFilter; tx.needsUpdate = true; const tapak = new T.InstancedMesh(new T.PlaneGeometry(.72, .46).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), 4); tapak.name = 'tapak'; tapak.renderOrder = 3; tapak.frustumCulled = false; mobil.add(tapak); const M = new T.Matrix4();
  // jarum putaran mesin dan laju di panel depan sopir: nol di 225 derajat, penuh di -45
  const jarum = R.jarum.letak.map(([x, y, z]) => { const [a, b] = R.jarum.atas, k = new T.Group(), g = new T.BoxGeometry(R.jarum.ukuran[0], .0022, .0006).translate(R.jarum.ukuran[1], 0, 0); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); k.position.set(x + GANDAR, y, z); k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(a, b, 0), new T.Vector3(-b, a, 0))); const j = new T.Mesh(g, B.lamp_tail); j.userData.tanpaBayangan = true; k.add(j); k.visible = false; bodi.add(k); return { k, j }; }); let mesin = 800;

  // ---------- bentuk lengkap menyusul: bahannya sama, jadi yang diganti cuma titik-titiknya
  const jeda = () => new Promise(f => { const t = setTimeout(f, 200); requestAnimationFrame(() => { clearTimeout(t); f(); }); }); let siap; mobil.userData.siap = new Promise(f => { siap = f; }); let menyusul = hematkah(mutu); if (menyusul) siap();
  async function lengkapi() { try { const G = await buka(`./mobil/${R.berkas}-lengkap.bin` + V); for (let i = 0; i < G.nama.length; i++) { const g = G.satu(i); await jeda(); const daftar = isi.get(G.nama[i]), lama = daftar[0].geometry; siapkan(G.nama[i], g, R); daftar.forEach(m => { m.geometry = g; }); if (G.nama[i] !== 'wheel') lama.dispose(); } } catch (e) { console.warn('bentuk lengkap mobil gagal dimuat, memakai yang ringan:', e); } siap(); }

  const lampu = (n, ya) => { B[n].emissiveIntensity = ya ? LAMPU[n][3] : 0; };
  // tiap gambar: setir, lampu rem, dan lampu mundur menurut keadaan mobil. lamp_low, lamp_tail, lamp_turn, dan lamp_fog siap dipakai lewat lampu()
  let gosokTadi = null, gosokBTadi = null;
  function langkah(m) {
    mundur = m.gigi === 'R';
    if (!menyusul) { menyusul = true; setTimeout(lengkapi, 300); }
    setir.rotation.z = m.s * 2 * Math.PI; const rem = m.tRem > 0 || m.gigi !== 'P' && m.rem > 1; lampu('lamp_brake', rem); lampu('lamp_stop3', rem); B.lens_red.emissiveIntensity = rem ? .38 : 0; lampu('lamp_reverse', mundur); B.lens_clear.userData.mundur.value = +mundur;
    // tiap roda berputar menurut jaraknya sendiri: waktu belok penuh roda depan luar menempuh jauh lebih panjang dari roda belakang dalam
    const t = mobil.rotation.y, c = Math.cos(t), s = Math.sin(t), gosok = m.gosok - (gosokTadi ?? m.gosok); gosokTadi = m.gosok; const belakang = m.spek?.ATUR.penggerak === 'belakang', gosokB = m.gosokB - (gosokBTadi ?? m.gosokB); gosokBTadi = m.gosokB; // roda yang diputar mesin melebihi jarak tempuhnya waktu selip: depan di Ertiga, belakang di Avanza
    for (const [i, w] of roda.entries()) { const { x, z } = w.p.position, X = mobil.position.x + x * c + z * s, Z = mobil.position.z - x * s + z * c, a = t + w.p.rotation.y, d = (X - w.x) * Math.cos(a) - (Z - w.z) * Math.sin(a); if (Math.abs(d) < 2) w.putar = (w.putar - (i < 2 ? d + gosok : belakang ? d * Math.min(1, putaranBelakang(m)) + gosokB : d * putaranBelakang(m)) / U.rodaR) % (2 * Math.PI); w.x = X; w.z = Z; w.q.rotation.z = w.putar; }
    roda.forEach(({ p }, i) => tapak.setMatrixAt(i, M.makeTranslation(p.position.x, p.position.y - U.rodaR + .014, p.position.z))); tapak.instanceMatrix.needsUpdate = true;
    if (gandar) { const a = roda[3].p.position.y, b = roda[2].p.position.y, q = -Math.asin(Math.max(-.3, Math.min(.3, (a - b) / 2 / JEJAK[1]))); gandar.position.set(0, (a + b) / 2 - U.rodaR, -U.rodaR * Math.sin(q)); gandar.rotation.x = q; }
    const u = Math.abs(m.v) * 3.6; mesin += ((m.rpm ?? 800) - mesin) * .3; [mesin / 8000, u / 200].forEach((f, i) => { jarum[i].j.rotation.z = (225 - 270 * Math.min(1, f)) * Math.PI / 180; });
  }

  // ---------- mata sopir (setir kanan): duduk di badan mobil, tapi kaki langit tetap datar
  const v = new T.Vector3(); let mundur = false;
  function mata(tuju, lihat, geser) {
    bodi.updateWorldMatrix(true, false); tuju.set(MATA[0] + GANDAR, MATA[1], MATA[2]).applyMatrix4(bodi.matrixWorld);
    const a = geser.a, b = -.270 - geser.b; v.set(Math.cos(a), 0, -Math.sin(a)).transformDirection(mobil.matrixWorld).multiplyScalar(Math.cos(b)); lihat.set(tuju.x + v.x * 10, tuju.y + Math.sin(b) * 10, tuju.z + v.z * 10);
  }
  // ---------- kaca spion: hidup di semua mutu, cuma di pandangan sopir. 0 = kanan, 1 = tengah, 2 = kiri. Mundur: spion kiri dan kanan juga tampil di bingkai .spion di layar, karena dari kursi sopir kacanya kecil, tertutup setir, atau di luar pandangan
  const cermin = [], potret = buatPemotret({ renderer: r, scene, map }), tuan = new T.Vector3(); let bingkai = null, no = 0, sela = 0, jam = 0;
  function pasangCermin() {
    const satu = (P, w, h, letak, arah, fov) => { const x = P.map(p => p[2]), y = P.map(p => p[1]), x0 = Math.min(...x), y0 = Math.min(...y), dx = Math.max(...x) - x0, dy = Math.max(...y) - y0, g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(P.flatMap(p => [1 - (p[2] - x0) / dx, (p[1] - y0) / dy]), 2)); g.setIndex(T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[2], p[1])), []).flat()); g.computeBoundingSphere();
      const k = new T.PerspectiveCamera(fov, dx / dy, .12, 1200), c = Object.assign(buatCermin(map, k, 4), { w, h, umur: 0, dari: new T.Matrix4() }), q = c.q = new T.Mesh(g); q.name = 'spion'; q.position.x = GANDAR; q.visible = false; bodi.add(q); k.position.set(letak[0] + GANDAR, letak[1], letak[2]); k.lookAt(k.position.x + arah[0], k.position.y + arah[1], k.position.z + arah[2]); bodi.add(k); cermin.push(c); };
    const { pintu: P, letak: [x, y, z], tengah, letakTengah } = R.cermin();
    satu(P, 288, 240, [x, y, z], [-1, -.09, .15], 26); satu(tengah, 448, 128, letakTengah, [-1, -.055, 0], 10); satu(P.map(([x, y, z]) => [x, y, -z]), 288, 240, [x, y, -z], [-1, -.09, -.15], 26); sesuaikan();
    bingkai = buatBingkai(r, [cermin[2], cermin[0]], { nisbah: cermin[0].k.aspect, kabin: true });
  }
  // mutu yang dipakai sekarang, bukan waktu dimuat: turun ke Ringan di tengah jalan langsung meringankan cerminnya
  const sesuaikan = () => { const u = map.cahaya.pasca && !map.cahaya.ringkas ? 1 : .625; for (const c of cermin) { c.siap(c.w * u, c.h * u); c.q.material = c.kaca; const far = u < 1 ? 75 : 260; if (c.k.far !== far) { c.k.far = far; c.k.updateProjectionMatrix(); } } return u < 1; };
  // program bahan untuk gambar cermin disusun waktu layar muat masih menutup, supaya pindah ke pandangan sopir dan mundur pertama tidak tersendat
  function panaskan() { if (!cermin.length) pasangCermin(); const lama = r.getRenderTarget(); r.setRenderTarget(cermin[0].rt); r.compile(mobil, cermin[0].k, scene); r.setRenderTarget(lama); bingkai.panaskan(); if (!map.cahaya.pasca) for (const s of [1, -1]) sisi(s); }
  // cermin yang memang kelihatan, dan yang gambarnya sudah berubah: mobil diam cukup sekali sedetik
  const tampak = (c, kam) => { tuan.copy(c.q.geometry.boundingSphere.center).applyMatrix4(c.q.matrixWorld).applyMatrix4(kam.matrixWorldInverse); if (tuan.z > -.1) return false; tuan.applyMatrix4(kam.projectionMatrix); return Math.abs(tuan.x) < 1.12 && Math.abs(tuan.y) < 1.15; };
  const usang = c => !c.jadi || jam - c.umur > 1.5 || c.dari.elements.some((e, i) => Math.abs(e - mobil.matrixWorld.elements[i]) > .008);
  function spion(ada, kam, dt = 0) {
    ada &&= mobil.visible; for (const { k } of jarum) k.visible = ada; if (diLuar === ada) { diLuar = !ada; for (const f of luar) f(diLuar); }
    if (ada && !cermin.length) pasangCermin(); if (!cermin.length) return;
    if (!ada) { if (no) { no = 0; bingkai.tampil(false); for (const c of cermin) c.q.visible = c.jadi = false; } return; }
    const ringan = sesuaikan(); bingkai.tampil(mundur && cermin[0].jadi && cermin[2].jadi); if (mundur) bingkai.tata(); if (!mundur) cermin[2].jadi &&= tampak(cermin[2], kam); for (const c of cermin) c.q.visible = c.jadi;
    // satu cermin tiap beberapa gambar, bergantian menurut lamanya menunggu; mundur lebih sering, dan spion pintu didahulukan. Dua gambar pertama dilewati: peta bayangannya belum jadi
    jam += dt; sela += dt; if (++no < 3 || no % 2 || sela < (ringan ? mundur ? .06 : .12 : mundur ? .05 : .075)) return; let i = -1, lama = 0; cermin.forEach((c, j) => { if (!(mundur && j !== 1 || tampak(c, kam)) || !usang(c)) return; const t = c.jadi ? (jam - c.umur) * (mundur && j !== 1 ? 2 : 1) : 1e3 - j; if (t > lama) { lama = t; i = j; } }); if (i < 0) return;
    const c = cermin[i]; sela = 0; c.umur = jam; c.dari.copy(mobil.matrixWorld); const samping = i !== 1 && ringan ? sisi(1 - i) : []; for (const q of samping) q.visible = true; potret(c, [...cermin.map(c => c.q), ...(i === 1 ? [mobil] : ringan ? jeroan : [])], ringan ? 4 : 2); for (const q of samping) q.visible = false;
  }
  // mutu ringan: dari spion pintu cuma sisi badan di sebelahnya yang kelihatan, jadi yang digambar potongan bentuk sisi itu saja (s = 1 kanan, -1 kiri), bukan seluruh mobil
  const potongan = {}, sisi = s => potongan[s] ||= ['paint', 'trim', 'glass_tint'].map(n => { const m = isi.get(n)[0], { position: P, normal: N } = m.geometry.attributes, I = m.geometry.index.array, J = [], g = new T.BufferGeometry(); for (let i = 0; i < I.length; i += 3) { const V = [I[i], I[i + 1], I[i + 2]]; if (V.every(v => P.getZ(v) * s > .5 && P.getX(v) < .5) && V.reduce((a, v) => a + N.getZ(v) * s, 0) > .3) J.push(...V); }
    for (const k in m.geometry.attributes) g.setAttribute(k, m.geometry.attributes[k]); g.setIndex(J); g.computeBoundingSphere(); const q = new T.Mesh(g, m.material); q.name = 'sisi_' + n; q.position.x = GANDAR; q.receiveShadow = true; q.userData.tanpaBayangan = true; q.visible = false; bodi.add(q); return q; });
  const jeroan = [...[...isi.values()].flat(), tapak, ...jarum.map(j => j.k)];
  scene.add(mobil); return { jenis, R, mobil, bodi, roda, bahan: new Set(Object.values(B)), langkah, lampu, mata, spion, bingkai: () => bingkai?.gambar(), panaskan };
}
