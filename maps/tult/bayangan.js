// Bayangan matahari. Satu matahari, tiga peta kedalaman dengan pembandingan di perangkat keras:
//   dekat   kotak tajam di sekitar mobil; digambar ulang hanya kalau mobil sudah jauh dari tengahnya atau ada benda diam yang berubah
//   luas    seluruh kompleks; digambar ulang waktu ada daerah yang dimuat
//   gerak   hanya benda bergerak (mobil pemain), tiap bingkai, beberapa sentimeter per titik
// Lampu di adegan tidak memakai castShadow. Nilai bayangan dipasang ke semua bahan standar lewat potongan shader three.js,
// jadi bahan baru (MeshStandard/MeshPhysical) tidak perlu melakukan apa pun; bahan Lambert dan Phong tidak ikut. Tepi bayangan melebar menurut jarak ke benda yang menghalangi.
//   const B = bayangan(T, { renderer, mutu, arah });     // sebelum bahan pertama digambar
//   const lepas = B.tambah(grup);                        // benda diam: semua mesh dengan castShadow
//   B.bergerak(objek);                                   // mobil pemain atau kendaraan lain; B.bergerak(objek, false) untuk melepas
//   B.geser(mesh, i, matriks); B.kotor();                // satu buah benda berulang pindah; benda diam lain berubah (B.goyang() kalau berubah tiap bingkai)
//   B.ikut(x, y, z);                                     // tiap bingkai: titik yang diikuti, koordinat dunia
export const MUTU_BAYANGAN = {
  tinggi: { dekat: 4096, luas: 2048, gerak: 1024, cari: 7, tapis: 12 },
  sedang: { dekat: 3072, luas: 1536, gerak: 1024, cari: 5, tapis: 8 },
  ringan: { dekat: 2048, luas: 1024, gerak: 512, cari: 0, tapis: 4 },
};
const KOTAK_DEKAT = 104, KOTAK_LUAS = 640, GESER = 26, DALAM = 420, DALAM_LUAS = 1300, PUSAT_LUAS = [-20, 0, 60];

export function bayangan(T, { renderer: r, mutu = 'sedang', arah }) {
  const Q = MUTU_BAYANGAN[mutu], D = new T.Vector3(...arah).normalize(), kanan = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), D).normalize(), atas = new T.Vector3().crossVectors(D, kanan), petaTinggi = Math.max(Q.dekat, Q.luas), petaLebar = Q.dekat + Q.luas;
  const buatPeta = (w, h, mentah) => { const z = new T.DepthTexture(w, h, T.UnsignedShortType); z.compareFunction = T.LessEqualCompare; z.minFilter = z.magFilter = T.LinearFilter; const t = new T.WebGLRenderTarget(w, h, { format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthTexture: z, stencilBuffer: false }); return t; };
  const diam = buatPeta(petaLebar, petaTinggi), gerak = buatPeta(Q.gerak, Q.gerak);
  // nilai yang dibagi semua bahan: tekstur ditandai supaya tidak disalin UniformsUtils.clone
  const bagi = t => { t.isTexture = false; return t; }, mD = new Float32Array(16), mL = new Float32Array(16), mG = new Float32Array(16), nyala = new Float32Array([0]);
  const U = { byS: { value: bagi(diam.depthTexture) }, byG: { value: bagi(gerak.depthTexture) }, byZ: { value: bagi(diam.texture) }, byMD: { value: mD }, byML: { value: mL }, byMG: { value: mG }, byArah: { value: new Float32Array(D.toArray()) }, byAda: { value: nyala } };
  const texel = KOTAK_DEKAT / Q.dekat, S = T.ShaderChunk, kd = (Q.dekat / petaLebar).toFixed(6), kdy = (Q.dekat / petaTinggi).toFixed(6), kl = (Q.luas / petaLebar).toFixed(6), kly = (Q.luas / petaTinggi).toFixed(6), F = v => Number(v).toFixed(6);
  if (!S.__bayangan) { S.__bayangan = true;
    S.lights_pars_begin += `
#if NUM_DIR_LIGHTS > 0 && defined( STANDARD )
uniform highp sampler2DShadow byS;uniform highp sampler2DShadow byG;${Q.cari ? 'uniform highp sampler2D byZ;' : ''}
uniform highp mat4 byMD;uniform highp mat4 byML;uniform highp mat4 byMG;uniform vec3 byArah;uniform float byAda[1];
vec2 byPutar(int i,float n,float a){float k=sqrt((float(i)+.5)/n),t=float(i)*2.39996+a;return k*vec2(cos(t),sin(t));}
float bayanganMatahari(vec3 n){
	if(byAda[0]<.5)return 1.;
	highp vec3 w=cameraPosition-vViewPosition*mat3(viewMatrix);vec3 nw=n*mat3(viewMatrix);float nl=clamp(dot(nw,byArah),0.,1.),jauh=length(vViewPosition);
	#ifdef DAUN_BAYANG
		w+=byArah*DAUN_BAYANG;
	#endif
	float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=1.;
	highp vec3 q=(byMD*vec4(w+nw*${F(texel * 1.6)}*(1.6-nl),1.)).xyz;float tp=max(abs(q.x-.5),abs(q.y-.5));float d=1.-smoothstep(.46,.495,tp);
	if(d>0.){
		float lb=${F(texel * 1.5)};${Q.cari ? `
		float zb=0.,nb=0.;for(int i=0;i<${Q.cari};i++){vec2 u=clamp(q.xy+byPutar(i,${F(Q.cari)},a)*${F(.34 / KOTAK_DEKAT)},.0005,.9995);float z=texture2D(byZ,u*vec2(${kd},${kdy})).r;if(z<q.z-.004){zb+=z;nb+=1.;}}
		if(nb>0.)lb=clamp((q.z-zb/nb)*${F(DALAM * .0125)},${F(texel * 1.2)},.42);` : `lb=${F(texel * 1.7)};`}
		lb*=${F(1 / KOTAK_DEKAT)};float t=0.;for(int i=0;i<${Q.tapis};i++){vec2 u=clamp(q.xy+byPutar(i,${F(Q.tapis)},a+1.3)*lb,.0005,.9995);t+=texture(byS,vec3(u*vec2(${kd},${kdy}),q.z-.00006-lb*.02));}
		s=t*${F(1 / Q.tapis)};
	}
	if(d<1.){highp vec3 p=(byML*vec4(w+nw*${F(KOTAK_LUAS / Q.luas * 1.5)}*(1.4-nl),1.)).xyz;float e=1.,g=max(abs(p.x-.5),abs(p.y-.5));if(g<.495&&p.z<1.){e=0.;for(int i=0;i<4;i++){vec2 u=clamp(p.xy+byPutar(i,4.,a)*${F(1.1 / Q.luas)},.002,.998);e+=.25*texture(byS,vec3(vec2(${kd}+u.x*${kl},u.y*${kly}),p.z-.0008));}}s=mix(e,s,d);}
	if(byMG[3][3]>.5){highp vec3 p=(byMG*vec4(w+nw*.045*(1.4-nl),1.)).xyz;if(all(lessThan(abs(p-.5),vec3(.5)))){float e=0.;for(int i=0;i<${Q.cari ? 6 : 4};i++)e+=texture(byG,vec3(p.xy+byPutar(i,${Q.cari ? '6.' : '4.'},a)*${Q.cari ? '.0045' : '.006'},p.z-.0012));s=min(s,mix(1.,e*${F(1 / (Q.cari ? 6 : 4))},smoothstep(.0,.16,nl)));}}
	return s;
}
#endif`;
    // potongan ini ditempel di putaran lampu searah; lampu pertama = matahari
    S.lights_fragment_begin = S.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
		#if UNROLLED_LOOP_INDEX == 0 && defined( STANDARD )
		{ float by = 1.0; if( receiveShadow && dot( geometryNormal, directLight.direction ) > BATAS_BAYANG ) by = bayanganMatahari( geometryNormal );
		vec2 bq = mod( floor( gl_FragCoord.xy ), 2.0 ) - .5; by -= dFdx( by ) * bq.x; by -= dFdy( by ) * bq.y; directLight.color *= clamp( by, 0.0, 1.0 ); } // rata-rata empat piksel: butiran hilang tanpa contoh tambahan
		#endif`);
    S.lights_pars_begin = '#ifdef DAUN_BAYANG\n#define BATAS_BAYANG -2.\n#else\n#define BATAS_BAYANG 0.\n#endif\n' + S.lights_pars_begin;
    for (const k of ['standard', 'physical']) if (T.ShaderLib[k]) Object.assign(T.ShaderLib[k].uniforms, U);
  } else for (const k of ['standard', 'physical']) if (T.ShaderLib[k]) Object.assign(T.ShaderLib[k].uniforms, U);

  // ---------- bahan kedalaman
  const VS = `varying vec2 vU;void main(){vec4 p=vec4(position,1.);vU=uv;
	#ifdef USE_INSTANCING
	p=instanceMatrix*p;
	#endif
	gl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}`, FS = `varying vec2 vU;
	#ifdef POTONG
	uniform sampler2D peta;
	#endif
	void main(){
	#ifdef POTONG
	if(texture2D(peta,vU).a<POTONG)discard;
	#endif
	gl_FragColor=vec4(gl_FragCoord.z);}`;
  const bahan = new Map(), kedalaman = a => { const k = a.alphaTest > 0 && a.map ? a.map : null; if (bahan.has(k)) return bahan.get(k); const b = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: k ? { peta: { value: null } } : {}, defines: k ? { POTONG: a.alphaTest.toFixed(3) } : {}, side: T.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1.1, polygonOffsetUnits: 2 }); if (k) b.uniforms.peta.value = k; bahan.set(k, b); return b; };
  const sD = new T.Scene(), sL = new T.Scene(), sG = new T.Scene(); for (const s of [sD, sL, sG]) s.matrixWorldAutoUpdate = false;
  const kam = b => { const k = new T.OrthographicCamera(-b / 2, b / 2, b / 2, -b / 2, 0, DALAM); k.up.copy(atas); return k; }, kD = kam(KOTAK_DEKAT), kL = kam(KOTAK_LUAS), kG = kam(8); kL.far = DALAM_LUAS; kL.updateProjectionMatrix(); kG.far = 60;
  const BIAS = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), m4 = new T.Matrix4(), v = new T.Vector3();
  const arahkan = (k, x, y, z, b, n, ke) => { v.set(x, y, z); const px = b / n, a = Math.round(v.dot(kanan) / px) * px, c = Math.round(v.dot(atas) / px) * px, e = v.dot(D); v.set(0, 0, 0).addScaledVector(kanan, a).addScaledVector(atas, c).addScaledVector(D, e + k.far * .62); k.position.copy(v); k.lookAt(v.sub(D)); k.updateMatrixWorld(true); m4.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse).premultiply(BIAS).toArray(ke); };

  // ---------- pemeran: tiap mesh diam punya wakil yang memakai titik-titik yang sama, tidak terpengaruh tingkat rinci kamera
  const wakil = new Map(); let kotorD = true, kotorL = true, pusatD = null, tunda = 0; // tunda: mobil yang sedang terdorong digambar ulang tiap 3 bingkai
  const boleh = m => m.isMesh && !m.isSkinnedMesh && m.visible && m.name !== 'bayangsentuh' && !(Array.isArray(m.material) ? m.material[0] : m.material).transparent;
  function satu(m, jauh) {
    const b = kedalaman([].concat(m.material)[0]), buat = () => { let q; if (m.isInstancedMesh) { const n = m.count; q = new T.InstancedMesh(m.geometry, b, n); q.instanceMatrix.array.set(m.instanceMatrix.array.subarray(0, n * 16)); q.instanceMatrix.setUsage(T.DynamicDrawUsage); } else q = new T.Mesh(m.geometry, b); q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.matrixWorld.copy(m.matrixWorld); q.frustumCulled = false; return q; };
    const w = { m, L: buat(), D: jauh ? null : buat() }; if (m.isInstancedMesh) { w.asli = m.instanceMatrix.array.slice(0, m.count * 16); m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); w.bs = m.geometry.boundingSphere; } else { m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); w.pusat = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); w.r = m.geometry.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis(); }
    sL.add(w.L); if (w.D) sD.add(w.D); wakil.set(m, w); return w;
  }
  function tambah(g) { const L = []; g.updateMatrixWorld(true); g.traverse(m => { if (!boleh(m) || wakil.has(m)) return; if (m.castShadow) L.push(satu(m)); else if (m.name === 'pohonjauh') L.push(satu(m, true)); }); kotorD = kotorL = true;
    return () => { for (const w of L) { wakil.delete(w.m); for (const q of [w.L, w.D]) if (q) { q.removeFromParent(); q.isInstancedMesh && q.dispose(); } } kotorD = kotorL = true; }; }
  // benda berulang: hanya buah yang bayangannya bisa masuk ke kotak dekat yang digambar
  function pilih() { const t = KOTAK_DEKAT / 2; for (const w of wakil.values()) { if (!w.D) continue; if (!w.asli) { if (w.m.parent) { w.D.matrixWorld.copy(w.m.matrixWorld); w.pusat.copy(w.m.geometry.boundingSphere.center).applyMatrix4(w.m.matrixWorld); } v.copy(w.pusat); w.D.visible = Math.abs(v.dot(kanan) - pusatD.a) < t + w.r && Math.abs(v.dot(atas) - pusatD.b) < t + w.r; continue; }
    const A = w.D.instanceMatrix.array, n = w.asli.length / 16; let k = 0; for (let i = 0; i < n; i++) { m4.fromArray(w.asli, i * 16).premultiply(w.D.matrixWorld); v.copy(w.bs.center).applyMatrix4(m4); const R = w.bs.radius * m4.getMaxScaleOnAxis(); if (Math.abs(v.dot(kanan) - pusatD.a) > t + R || Math.abs(v.dot(atas) - pusatD.b) > t + R) continue; for (let e = 0; e < 16; e++) A[k * 16 + e] = w.asli[i * 16 + e]; k++; } w.D.count = k; w.D.visible = k > 0; w.D.instanceMatrix.needsUpdate = true; } }
  function geser(m, i, letak) { const w = wakil.get(m); if (!w?.asli) return; letak.toArray(w.asli, i * 16); letak.toArray(w.L.instanceMatrix.array, i * 16); w.L.instanceMatrix.needsUpdate = true; tunda = Math.max(tunda, 1); }

  // ---------- benda bergerak
  const hidup = new Map(); let jariG = 0; const kotak = new T.Box3(), pG = new T.Vector3(), warna = new T.Color();
  function bergerak(obj, pakai = true) { const L = hidup.get(obj); if (!pakai) { L?.forEach(q => q.removeFromParent()); hidup.delete(obj); } else if (!L) { const o = []; obj.updateMatrixWorld(true); obj.traverse(m => { if (!boleh(m) || m.userData.tanpaBayangan) return; const q = new T.Mesh(m.geometry, kedalaman([].concat(m.material)[0])); q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.matrixWorld = m.matrixWorld; q.frustumCulled = false; q.userData.m = m; sG.add(q); o.push(q); }); hidup.set(obj, o); }
    jariG = 0; tandaG = NaN; for (const o of hidup.keys()) { kotak.setFromObject(o); jariG = Math.max(jariG, kotak.getSize(v).length() / 2); } const b = jariG * 2 + .6; Object.assign(kG, { left: -b / 2, right: b / 2, top: b / 2, bottom: -b / 2 }); kG.updateProjectionMatrix(); if (!hidup.size) mG[15] = 0; }

  // salinan kasar peta luas di prosesor: seberapa teduh satu titik (0 = kena matahari, 1 = teduh), untuk pajanan
  let salin = null; const KS = 4; function baca() { const g = r.getContext(), n = Q.luas, a = new Uint8Array(n * n * 4); g.readPixels(Q.dekat, 0, n, n, g.RGBA, g.UNSIGNED_BYTE, a); const h = n / KS; salin ||= new Uint8Array(h * h); for (let j = 0; j < h; j++) for (let i = 0; i < h; i++) salin[j * h + i] = a[((j * KS + 2) * n + i * KS + 2) * 4]; }
  function teduh(x, y, z) { if (!salin) return 0; const h = Q.luas / KS, e = mL; let t = 0, n = 0; for (const a of [-3, 0, 3]) for (const b of [-3, 0, 3]) { const X = x + a, Z = z + b, u = e[0] * X + e[4] * y + e[8] * Z + e[12], w = e[1] * X + e[5] * y + e[9] * Z + e[13], q = e[2] * X + e[6] * y + e[10] * Z + e[14], i = u * h | 0, j = w * h | 0; if (i < 0 || j < 0 || i >= h || j >= h) continue; n++; if (salin[j * h + i] / 255 < q - .006) t++; } return n ? t / n : 0; }

  // mobil yang diam tidak digambar ulang
  let tandaG = NaN; const berubah = () => { for (const o of hidup.keys()) o.updateMatrixWorld(true); let t = 0, k = 1; for (const L of hidup.values()) for (const q of L) { const e = q.matrixWorld.elements; k += .37; t += (e[12] + e[13] * 3.1 + e[14] * 7.7 + e[0] * 1.3 + e[1] * 2.9 + e[2] * 5.3 + e[4] * .7 + e[5] * 1.9 + e[6] * 3.7) * k + (q.userData.m.visible ? k : 0); } const b = !(Math.abs(t - tandaG) < 1e-4); tandaG = t; return b; };

  const st = { calls: 0, segitiga: 0, ulang: 0 };
  const gambar = (rt, s, k, x, w) => { const h = rt === gerak ? Q.gerak : w; rt.viewport.set(x, 0, w, h); rt.scissor.set(x, 0, w, h); rt.scissorTest = true; r.setRenderTarget(rt); r.setClearColor(0xffffff, 1); r.clear(true, true, false); r.render(s, k); st.calls += r.info.render.calls; st.segitiga += r.info.render.triangles; };
  function ikut(x, y, z) {
    if (tunda && ++tunda > 3) { tunda = 0; kotorD = true; }
    v.set(x, y, z); const a = v.dot(kanan), b = v.dot(atas), pindah = !pusatD || Math.hypot(a - pusatD.a, b - pusatD.b) > GESER; st.calls = st.segitiga = 0; const adaG = hidup.size > 0; if (!pindah && !kotorD && !kotorL && !adaG) return;
    const l = { t: r.getRenderTarget(), ca: r.getClearAlpha(), ac: r.autoClear }; r.getClearColor(warna); r.autoClear = false;
    if (pindah || kotorD) { if (pindah) { arahkan(kD, x, y, z, KOTAK_DEKAT, Q.dekat, mD); pusatD = { a, b }; } pilih(); gambar(diam, sD, kD, 0, Q.dekat); kotorD = false; st.ulang++; }
    if (kotorL) { arahkan(kL, PUSAT_LUAS[0], 0, PUSAT_LUAS[2], KOTAK_LUAS, Q.luas, mL); gambar(diam, sL, kL, Q.dekat, Q.luas); baca(); kotorL = false; }
    if (adaG && berubah()) { const o0 = hidup.keys().next().value; kotak.setFromObject(o0).getCenter(pG); arahkan(kG, pG.x, pG.y, pG.z, kG.right * 2, Q.gerak, mG); for (const L of hidup.values()) for (const q of L) q.visible = q.userData.m.visible; gambar(gerak, sG, kG, 0, Q.gerak); }
    nyala[0] = 1; r.setRenderTarget(l.t); r.setClearColor(warna, l.ca); r.autoClear = l.ac;
  }
  return { tambah, teduh, bergerak, geser, ikut, goyang() { tunda = Math.max(tunda, 1); }, kotor() { kotorD = true; }, biaya: () => ({ ...st }), arah: D, memoriMB: +((petaLebar * petaTinggi + Q.gerak ** 2) * 3 / 1e6).toFixed(0) };
}
