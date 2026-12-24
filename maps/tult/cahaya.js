// Matahari, langit, udara, dan lengkung nada untuk map TULT: sore tropis yang cerah, matahari 33 derajat di barat daya.
// Arah dunia: -Z barat, +Z timur, +X utara, -X selatan, Y ke atas.
// Langit: "Sunflowers (Pure Sky)" oleh Sergej Majboroda dan Jarod Guest, Poly Haven, CC0 (https://polyhaven.com/a/sunflowers_puresky),
// disiapkan alat/langit/langit.py. Warna dan kuat matahari, langit, dan udara diukur dari foto yang sama, jadi semuanya satu satuan (radians linear).
//   const L = await cahaya(T, { scene, renderer, mutu });      // sebelum modul lain digambar pertama kali
//   L.bayangan.tambah(grup) ...                                // lihat bayangan.js
//   L.ikut(camera, dt);                                        // tiap bingkai: pajanan seperti kamera asli
//   L.bayangBenda(benda);                                      // gelap sentuh di bawah benda bergerak (1 draw)
import { bayangan } from './bayangan.js';

const RAD = Math.PI / 180, TINGGI = 33 * RAD, DATAR = [-.5, -.866];
// dipakai juga oleh modul lain (arah menuju matahari; warna = terang tegak lurus; langit = terang mendatar dari langit)
export const MATAHARI = {
  arah: [DATAR[0] * Math.cos(TINGGI), Math.sin(TINGGI), DATAR[1] * Math.cos(TINGGI)],
  warna: [5.3, 4.4, 3.2], langit: [1.07, 1.19, 1.22], tanah: [.225, .188, .134], tinggi: TINGGI, datar: DATAR,
  udara: { jauh: [.355, .415, .435], dekat: [.98, .90, .70], rapat: .00042, lapis: 160 },
};
const vek = a => `vec3( ${a.map(v => v.toFixed(5)).join(', ')} )`;
// warna udara menurut arah pandang (GLSL), sama untuk kabut dan kaki langit
const UDARA = `
vec3 warnaUdara( vec3 a ) { float d = max( dot( a, ${vek(MATAHARI.arah)} ), 0.0 ), b = dot( normalize( a.xz + vec2( 1e-4 ) ), vec2( ${DATAR.map(v => v.toFixed(5))} ) ) * .5 + .5;
	return mix( ${vek(MATAHARI.udara.jauh)}, ${vek(MATAHARI.udara.dekat)}, .62 * pow( b, 5.0 ) + .38 * d * d * d * d ); }`;

// ---------- udara: dihitung di cahaya linear sebelum lengkung nada (bawaan three.js mencampur sesudahnya, jadi keabu-abuan)
function udara(T) {
  const S = T.ShaderChunk; if (S.__tult) return; S.__tult = true;
  S.fog_pars_vertex = S.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying vec3 vFogArah;');
  S.fog_vertex = S.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n\tvFogArah = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;');
  S.fog_pars_fragment = S.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying vec3 vFogArah;' + UDARA);
  S.fog_fragment = '';
  S.tonemapping_fragment = `#ifdef USE_FOG
	{ float uD = length( vFogArah ), uY = vFogArah.y / ${MATAHARI.udara.lapis.toFixed(1)}, uT = abs( uY ) < .001 ? 1.0 : ( 1.0 - exp( - max( uY, -4.0 ) ) ) / uY;
	gl_FragColor.rgb = mix( gl_FragColor.rgb, warnaUdara( vFogArah / max( uD, .001 ) ), ( 1.0 - exp( - uD * fogDensity * clamp( uT, 0.0, 2.0 ) ) ) * .97 ); }
#endif
` + S.tonemapping_fragment;
}

// ---------- lengkung nada: AgX (Troy Sobotka) dengan sedikit kontras dan kejenuhan, supaya terang melandai seperti film dan hijau tidak neon
function nada(T, r) {
  const S = T.ShaderChunk; S.tonemapping_pars_fragment = S.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
	const mat3 K1 = mat3( 0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956 ), K2 = mat3( 1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187 );
	const mat3 A = mat3( 0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859 );
	const mat3 B = mat3( 1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405 );
	vec3 x = A * ( K1 * ( color * toneMappingExposure ) ); x = clamp( ( log2( max( x, 1e-10 ) ) + 12.47393 ) / 16.5, 0.0, 1.0 );
	vec3 x2 = x * x, x4 = x2 * x2; x = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232;
	x = pow( max( x, 0.0 ), vec3( 1.34 ) ); float l = dot( x, vec3( .2126, .7152, .0722 ) ); x = l + ( x - l ) * 1.28; x *= vec3( 1.012, 1.0, .985 );
	return clamp( K2 * pow( max( B * x, 0.0 ), vec3( 2.2 ) ), 0.0, 1.0 ); }`);
  r.toneMapping = T.CustomToneMapping; r.toneMappingExposure = 1;
}

const bongkar = async a => new Uint8Array(await new Response((await fetch(a)).body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());

export async function cahaya(T, { scene, renderer: r, hp = false, mutu = hp ? 'ringan' : 'sedang' } = {}) {
  r.shadowMap.enabled = false; nada(T, r); udara(T);
  const B = bayangan(T, { renderer: r, mutu, arah: MATAHARI.arah }), alamat = f => new URL('./langit/' + f, import.meta.url).href;
  scene.fog = new T.FogExp2(0xffffff, MATAHARI.udara.rapat);
  // ---------- langit yang terlihat: gambar kecil dulu, yang tajam menyusul sesudah layar pertama
  const muatLangit = async f => { const t = await new T.TextureLoader().loadAsync(alamat(f)); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; return t; };
  const [gbr, bin] = await Promise.all([muatLangit('langit-2k.webp'), bongkar(alamat('langit.bin'))]);
  const bl = new T.ShaderMaterial({ depthWrite: false, depthFunc: T.LessEqualDepth, side: T.DoubleSide, uniforms: { t: { value: gbr } },
    vertexShader: 'varying vec3 a; void main(){ a = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; }',
    fragmentShader: `uniform sampler2D t; varying vec3 a; ${UDARA}
	void main(){ vec3 d = normalize( a ); float e = asin( clamp( d.y, -1.0, 1.0 ) ); vec3 y = texture2D( t, vec2( atan( d.z, d.x ) * .15915494 + .5, clamp( ( e * 57.29578 + 4.0 ) / 94.0, .001, .999 ) ) ).rgb; vec3 c = y / ( 1.0 - y * .985 );
	float s = acos( clamp( dot( d, ${vek(MATAHARI.arah)} ), -1.0, 1.0 ) ) * 57.29578; c += ${vek(MATAHARI.warna.map(v => v * .26))} * exp( - s / 3.2 ); // sebaran di lensa dan udara
	c = mix( warnaUdara( d ), c, smoothstep( -.004, .085, d.y ) );
	c = mix( c, vec3( .20, .175, .14 ), smoothstep( .0, -.05, d.y ) ); // di bawah kaki langit = tanah, supaya celah kecil di lantai map tidak menyala putih
	gl_FragColor = vec4( c, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	}` });
  const kubah = new T.Mesh(new T.BoxGeometry(2, 2, 2), bl); kubah.name = 'langit'; kubah.frustumCulled = false; kubah.renderOrder = 900; kubah.castShadow = false; kubah.raycast = () => {}; kubah.userData.tanpaGelap = true; scene.add(kubah);
  let tajam = mutu === 'ringan'; const susulkan = async () => { if (tajam) return; tajam = true; try { const t = await muatLangit('langit-6k.webp'); bl.uniforms.t.value = t; gbr.dispose(); } catch { /* tetap memakai yang kecil */ } };
  // ---------- cahaya langit untuk semua bahan: belahan atas dari foto (tanpa cakram matahari), bawah = pantulan lantai
  const W = 256, H = 128, d = new Uint16Array(W * H * 4), hf = T.DataUtils.toHalfFloat;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = (j * W + i) * 4, at = j >= H / 2, p = ((at ? H - 1 - j : 0) * W + i) * 4; for (let c = 0; c < 3; c++) { let v; if (at) v = bin[p + c] / 255 * 2 ** (bin[p + 3] - 128); else { const k = Math.min(1, (H / 2 - j) / 7), u = bin[((H / 2 - 1) * W + i) * 4 + c] / 255 * 2 ** (bin[((H / 2 - 1) * W + i) * 4 + 3] - 128); v = u * .55 * (1 - k) + MATAHARI.tanah[c] * k; } d[q + c] = hf(v); } d[q + 3] = hf(1); }
  const dt = new T.DataTexture(d, W, H, T.RGBAFormat, T.HalfFloatType); dt.mapping = T.EquirectangularReflectionMapping; dt.minFilter = dt.magFilter = T.LinearFilter; dt.wrapS = T.RepeatWrapping; dt.needsUpdate = true;
  const pm = new T.PMREMGenerator(r), env = pm.fromEquirectangular(dt).texture; pm.dispose(); scene.environment = env; scene.environmentIntensity = 1.25; // pantulan antar benda (tembok dan lantai yang kena matahari) tidak dihitung sendiri
  const sun = new T.DirectionalLight(new T.Color().setRGB(...MATAHARI.warna), 1); sun.position.set(...MATAHARI.arah).multiplyScalar(100); scene.add(sun, sun.target);

  // ---------- bahan yang ditala untuk hari mendung disesuaikan; dipanggil untuk tiap grup baru
  let kaca = null;
  function pantulKaca(lama) { // panorama kaca menara: langit dari foto, bawahnya lingkungan yang sudah ada
    const w = mutu === 'ringan' ? 512 : 1024, rt = new T.WebGLRenderTarget(w, w / 2, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping }), S = new T.Scene(), k = new T.Camera();
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { t: { value: bl.uniforms.t.value }, b: { value: lama } }, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
      fragmentShader: `uniform sampler2D t, b; varying vec2 v; void main(){ float e = ( v.y - .5 ) * 180.0; vec3 y = texture2D( t, vec2( v.x, clamp( ( e + 4.0 ) / 94.0, .001, .999 ) ) ).rgb; vec3 a = min( y / ( 1.0 - y * .985 ), vec3( 9.0 ) ); gl_FragColor = vec4( mix( texture2D( b, v ).rgb * vec3( 1.02, .90, .72 ), a, smoothstep( -.4, .8, e ) ), 1.0 ); }` }));
    m.frustumCulled = false; S.add(m); const l = r.getRenderTarget(); r.setRenderTarget(rt); r.render(S, k); r.setRenderTarget(l); m.geometry.dispose(); m.material.dispose(); rt.texture.mapping = T.EquirectangularReflectionMapping; return rt.texture; }
  function sesuaikan(g) { g.traverse(m => { if (!m.isMesh) return; for (const b of [].concat(m.material)) { if (b.userData.sore) continue; b.userData.sore = true; if (b.userData.pantul && b.envMap) { kaca ||= pantulKaca(b.envMap); b.envMap = kaca; b.envMapIntensity = 1; b.needsUpdate = true; } if (m.name === 'cakrawala') b.color.setRGB(.42, .40, .34); } if (m.material.isMeshStandardMaterial) m.receiveShadow = true; }); }

  // ---------- pajanan: turun sedikit ke arah matahari, naik sedikit di tempat teduh, berubah pelan seperti mata
  const vd = new T.Vector3(); let pj = 1, awal = true;
  function ikut(cam, dt = 0, kuat = 1, terang = 1, teduh = 0) {
    cam.getWorldDirection(vd); const h = Math.max(1e-4, Math.hypot(vd.x, vd.z)), k = Math.max(0, (vd.x * DATAR[0] + vd.z * DATAR[1]) / h), silau = k * k * Math.min(1, Math.max(0, 1 + vd.y * 1.6));
    const tuju = 1.95 * (1 - .20 * silau * kuat) * (1 + .30 * teduh) * (1 + .15 * (1 - Math.min(1, terang))); pj = awal || !dt ? tuju : pj + (tuju - pj) * (1 - Math.exp(-dt * 1.8)); awal = false; r.toneMappingExposure = pj; return pj;
  }
  // gelap sentuh di bawah benda bergerak: hanya celah yang tidak terlihat langit, bukan pengganti bayangan matahari
  function bayangBenda(obj, { gelap = .80, tinggi = .018 } = {}) {
    obj.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert(), b = new T.Box3(), q = new T.Box3(), mm = new T.Matrix4();
    obj.traverse(m => { if (!m.isMesh || !m.visible) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); b.union(q.copy(m.geometry.boundingBox).applyMatrix4(mm.multiplyMatrices(inv, m.matrixWorld))); });
    const u = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), L = .6, g = new T.PlaneGeometry(u.x + 2 * L, u.z + 2 * L).rotateX(-Math.PI / 2), panjangX = u.x > u.z;
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false, uniforms: { s: { value: new T.Vector2(u.x / 2, u.z / 2) }, k: { value: gelap } },
      vertexShader: 'varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `uniform vec2 s; uniform float k; varying vec2 v;
	float kotakS( vec2 p, vec2 h, float r ){ vec2 q = abs( p ) - h + r; return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - r; }
	void main(){ float d = kotakS( v, s * ${panjangX ? 'vec2( .97, .90 )' : 'vec2( .90, .97 )'}, .35 ); float a = 1.0 - smoothstep( -.55, .06, d ), b = 1.0 - smoothstep( -.2, .5, d );
	gl_FragColor = vec4( 0.004, 0.004, 0.005, k * max( a, b * .22 ) ); }` }));
    m.position.set(c.x, b.min.y + tinggi, c.z); m.renderOrder = 2; m.name = 'bayangsentuh'; m.castShadow = m.receiveShadow = false; m.raycast = () => {}; obj.add(m); return m;
  }
  return { sun, matahari: MATAHARI, arahMatahari: { x: MATAHARI.arah[0], y: MATAHARI.arah[1], z: MATAHARI.arah[2] }, bayangan: B, sesuaikan, susulkan, ikut, bayangBenda, langit: kubah, env, jauh: 3200 };
}
