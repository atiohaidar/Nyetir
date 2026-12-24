// Memasang cahaya panggang (hasil panggang.py) ke bahan yang sudah ada di adegan.
//   const P = await pakai(T, { scene, hp, mobil: ertiga, cahaya: L });   // sesudah semua benda diam terpasang
//   P.gerak(ertiga);                                                     // tiap kali mobil pemakai berpindah
// Yang diredupkan hanya cahaya lingkungan (rata dan kilap); matahari langsung tetap urusan peta bayangan.
// Tidak menambah draw call. Mesh yang bentuknya sudah berubah sejak dipanggang dikenali dari tandanya dan memakai cara cadangan.
const RM = 1.3, buka = s => s * s * RM;
const UJI = { value: 0 };
const GLSL_U = `
uniform sampler2D pgLuas,pgLot,pgPetak,pgMobil;uniform vec4 pgKL,pgKT,pgKP,pgMM,pgMK;uniform vec4 pgMB;uniform vec3 pgSun;uniform float pgKuat,pgMatahari,pgUji;varying vec3 vPgW;`;
const GLSL_F = `
// terang langit di permukaan tanah: warna dari peta luas, rinciannya dari peta parkiran atau petak
vec3 pgTanah(vec2 q){vec2 l=(q-pgKL.xy)*pgKL.zw,a=(q-pgKT.xy)*pgKT.zw,b=(q-pgKP.xy)*pgKP.zw,ax=dFdx(a),ay=dFdy(a),bx=dFdx(b),by=dFdy(b),ea=min(a,1.-a),eb=min(b,1.-b);
 vec3 c=texture2D(pgLuas,clamp(l,0.,1.)).rgb;c*=c*1.3;vec2 el=min(l,1.-l);c=mix(vec3(1.),c,smoothstep(0.,.03,min(el.x,el.y)));
 float y=dot(c,vec3(.2126,.7152,.0722)),d=y,ia=smoothstep(0.,.03,min(ea.x,ea.y)),ib=smoothstep(0.,.04,min(eb.x,eb.y));
 if(ia>0.&&ib<1.){float t=textureGrad(pgLot,a,ax,ay).r;d=mix(y,t*t*1.3,ia);}
 if(ib>0.){float t=textureGrad(pgPetak,b,bx,by).r;d=mix(d,t*t*1.3,ib);}
 return c*(d/max(y,.03));}
// mobil pemakai: x = sisa cahaya langit di bawah dan di sekitarnya, y = sisa matahari (kotak lembut)
vec2 pgMob(vec3 w){vec2 p=w.xz-pgMM.zw;p=vec2(p.x*pgMM.x-p.y*pgMM.y,p.x*pgMM.y+p.y*pgMM.x);vec2 o=vec2(1.);float h=w.y-pgMB.w;
 vec2 u=(p-pgMK.xy)*pgMK.zw;if(all(lessThan(abs(u-.5),vec2(.5)))&&h<1.2&&h>-.3){vec2 t=textureLod(pgMobil,u,0.).rg;t*=t;o.x=mix(mix(t.x,t.y,clamp(h/.14,0.,1.)),1.,smoothstep(.14,.95,h));}
 if(pgMatahari>0.&&h<.6){vec2 c=p-vec2(pgMK.x+.5/pgMK.z,pgMK.y+.5/pgMK.w),e=pgMB.xy*.5;if(dot(c,c)<30.){float g=0.;for(int i=0;i<3;i++){float t=.32+float(i)*.5*(pgMB.z-.45),b=.035+t*.13;vec2 k=abs(c+pgSun.xz*t)-(e-.12*float(i)-.10);float s=length(max(k,0.))+min(max(k.x,k.y),0.)-.10;g=max(g,smoothstep(b,-b,s)*(i==2?.85:1.));}o.y=1.-g*pgMatahari*smoothstep(.6,.1,h);}}
 return o;}
void pgPasang(vec3 c,float matahari,inout ReflectedLight r,const in PhysicalMaterial m,float dnv){
 c=pow(max(c,vec3(.001)),vec3(pgKuat));float y=clamp(dot(c,vec3(.2126,.7152,.0722)),0.,1.),so=computeSpecularOcclusion(dnv,y,m.roughness);
 matahari*=smoothstep(.03,.38,y);r.indirectDiffuse*=c;r.indirectSpecular*=so;r.directDiffuse*=matahari;r.directSpecular*=matahari;
#ifdef USE_CLEARCOAT
 clearcoatSpecularIndirect*=computeSpecularOcclusion(dnv,y,m.clearcoatRoughness);clearcoatSpecularDirect*=matahari;
#endif
}
`;
// tempat menyisip: tepat sebelum cahaya dijumlahkan (baris ini ada di semua bahan standar dan fisik)
const TITIK = 'vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';
const AKHIR = { // cara -> hitungan nilai pgC (warna) dan pgS (matahari)
 tanah: 'pgC=pgTanah(vPgW.xz);{vec2 m=pgMob(vPgW);pgC*=m.x;pgS*=m.y;}',
 titik: 'pgC=vec3(vPg.x);if(vPg.y>.25){vec3 t=pgTanah(vPgW.xz);pgC=vPg.y>.75?t:mix(t,vec3(1.),smoothstep(.2,2.5,vPgW.y));}if(vPgW.y<1.2){vec2 m=pgMob(vPgW);pgC*=m.x;pgS*=m.y;}',
 atlas: 'if(vPg.w>.5)pgC=vec3(vPg.z);else{float t=texture2D(pgAtlas,vPg.xy).r;pgC=vec3(t*t*1.3);}',
 mobil: 'pgC=vec3(vPg.x*pgTerang);' };

export async function pakai(T, { scene, hp = false, dunia = null, mobil = null, cahaya = null, renderer = null, dasar = new URL('./', import.meta.url).href, kuat = 1.2, pantulDi = 'mobil', bayangMatahari = 'otomatis', aoMobil = true } = {}) {
 const t0 = performance.now(), peringatan = [], J = await (await fetch(dasar + 'panggang.json')).json();
 const buang = async r => new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
 const kecil = hp ? .5 : 1, dasarTanah = J.tanahDi ? dasar + J.tanahDi : dasar;
 const gambar = async (nm, f, { mip = true, s = 1, lurus = false } = {}) => { const b = await (await fetch((/^(luas|lot|petak)/.test(nm) ? dasarTanah : dasar) + nm)).blob(); let im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  if (s < 1) { const c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); im.close?.(); im = c; }
  const t = new T.Texture(im); t.flipY = false; t.format = f; t.colorSpace = T.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = mip ? (hp ? 2 : 4) : 1; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
 const [bin, luas, lot, petak, tMob, atlas] = await Promise.all([fetch(dasar + 'panggang.bin').then(buang), gambar('luas.webp', T.RGBAFormat, { s: kecil }), gambar('lot.webp', T.RedFormat, { s: kecil }), gambar('petak.webp', T.RedFormat, { s: kecil }), gambar('mobil.webp', T.RGFormat, { mip: false }), gambar('bangunan.webp', T.RedFormat, { mip: false })]);
 const u8 = r => bin.subarray(r[0], r[0] + r[1]), kot = k => new T.Vector4(k[0], k[1], 1 / k[2], 1 / k[3]);
 const t1 = performance.now();
 // kerangka peta = kelompok parkiran (induk mesh tanah)
 scene.updateMatrixWorld(true); const TANAH = /^(lahan|lahandekat|asphalt|road|herring|block|red|soil|lawn|conc|walk|plaza|green|paint|yellow)$/;
 if (!dunia) scene.traverse(m => { if (!dunia && m.isMesh && TANAH.test(m.name)) { dunia = m; while (dunia.parent && dunia.parent !== scene) dunia = dunia.parent; } });
 const asal = new T.Vector3().setFromMatrixPosition(dunia.matrixWorld);
 const sun = (() => { let l = null; scene.traverse(o => { if (o.isDirectionalLight) l ??= o; }); return l; })(), sd = sun ? sun.getWorldPosition(new T.Vector3()).sub(sun.target.getWorldPosition(new T.Vector3())).normalize() : new T.Vector3(0, 1, 0);
 const U = { pgLuas: { value: luas }, pgLot: { value: lot }, pgPetak: { value: petak }, pgMobil: { value: tMob }, pgAtlas: { value: atlas }, pgKL: { value: kot(J.kotak.luas) }, pgKT: { value: kot(J.kotak.lot) }, pgKP: { value: kot(J.kotak.petak) }, pgAsal: { value: asal }, pgMM: { value: new T.Vector4(1, 0, 1e5, 1e5) }, pgMK: { value: J.mobil ? kot(J.mobil.kotak) : new T.Vector4(0, 0, 1, 1) }, pgMB: { value: J.mobil ? new T.Vector4(J.mobil.kotak[2] - 1.8, J.mobil.kotak[3] - 1.8, J.mobil.tinggi, 0) : new T.Vector4() }, pgSun: { value: new T.Vector3() }, pgKuat: { value: kuat }, pgMatahari: { value: 0 }, pgTerang: { value: 1 }, pgUji: UJI };
 // ---------- atribut
 const tandaCocok = (g, t) => { const P = g.attributes.position; if (P.count !== t[0]) return false; for (let k = 0; k < 16; k++) { const i = Math.floor(k * (P.count - 1) / 15); if (Math.abs(P.getX(i) + P.getY(i) + P.getZ(i) - t[1][k]) > .03) return false; } return true; };
 const beriTitik = (g, n, isi) => { const a = new Uint8Array(n * 4); isi(a); g.setAttribute('aPg', new T.BufferAttribute(a, 4, true)); };
 const segi = new Map(); let susun = null;
 const siapAtlas = () => { // ulangi susunan yang sama dengan panggang.py
  const { w: AW, UK, urut } = J.atlas, L = Object.entries(J.mesh).filter(e => e[1].cara === 'atlas').map(([k, r]) => ({ k, kb: u8(r.sisi), xy: new Uint16Array(r.sisi[1] * 2) })); let x = 2, y = 0, hb = 2;
  for (const k of urut) { const w = UK[k / 6 | 0], h = UK[k % 6]; if (h !== hb) { x = 0; y += hb; hb = h; } for (const o of L) for (let i = 0; i < o.kb.length; i++) if (o.kb[i] === k) { if (x + w > AW) { x = 0; y += hb; } o.xy[i * 2] = x; o.xy[i * 2 + 1] = y; x += w; } }
  for (const o of L) segi.set(o.k, o); susun = true; };
 const beriAtlas = (g, rec, kunci) => { if (!susun) siapAtlas(); const { w: AW, h: AH, UK } = J.atlas, o = segi.get(kunci), I = g.index.array, n = g.attributes.position.count, a = new Uint16Array(n * 4), su = 65535 / AW, sv = 65535 / AH; for (let i = 0; i < n; i++) { a[i * 4 + 2] = 65535 / RM; a[i * 4 + 3] = 65535; }
  const taruh = (v, x, y) => { a[v * 4] = x * su; a[v * 4 + 1] = y * sv; a[v * 4 + 3] = 0; };
  for (let q = 0; q < o.kb.length; q++) { const k = o.kb[q]; if (k === 255) continue; const i = q * 6, X = o.xy[q * 2] + .5, Y = o.xy[q * 2 + 1] + .5, w = UK[k / 6 | 0] - 1, h = UK[k % 6] - 1; let ia = 0, ic = 0; for (let j = 0; j < 3; j++) { const v = I[i + j]; if (v !== I[i + 3] && v !== I[i + 4] && v !== I[i + 5]) ia = j; const t = I[i + 3 + j]; if (t !== I[i] && t !== I[i + 1] && t !== I[i + 2]) ic = j; }
   taruh(I[i + ia], X, Y); taruh(I[i + (ia + 1) % 3], X + w, Y); taruh(I[i + 3 + ic], X + w, Y + h); taruh(I[i + (ia + 2) % 3], X, Y + h); }
  if (rec.ix) { const ix = new Uint32Array(bin.buffer.slice(bin.byteOffset + rec.ix[0], bin.byteOffset + rec.ix[0] + rec.ix[1] * 4)), v = u8(rec.nilai); for (let i = 0; i < ix.length; i++) { a[ix[i] * 4 + 2] = (v[i] / 255) ** 2 * 65535; a[ix[i] * 4 + 3] = 65535; } }
  g.setAttribute('aPg', new T.BufferAttribute(a, 4, true)); };
 // ---------- tambalan bahan
 const tambal = (m, cara) => { if (!m.isMeshStandardMaterial) { if (!m.isMeshBasicMaterial) peringatan.push('bahan bukan standar: ' + (m.name || m.type)); return; } if (m.userData.panggang) { if (m.userData.panggang !== cara) peringatan.push('bahan dipakai dua cara: ' + m.name + ' ' + m.userData.panggang + '/' + cara); return; } m.userData.panggang = cara;
  const lama = m.onBeforeCompile, kunci = m.customProgramCacheKey.bind(m), k0 = kunci();
  m.onBeforeCompile = (s, r) => { lama.call(m, s, r); Object.assign(s.uniforms, U);
   const at = cara === 'tanah' ? '' : cara === 'atlas' ? 'attribute vec4 aPg;centroid varying vec4 vPg;' : 'attribute vec4 aPg;varying vec4 vPg;\n#ifdef USE_INSTANCING\nattribute float aPi;\n#endif\n';
   s.vertexShader = s.vertexShader.replace('void main() {', `uniform vec3 pgAsal;varying vec3 vPgW;${at}\nvoid main() {`).replace(/#include <fog_vertex>/, `#include <fog_vertex>
	{vec4 q=vec4(transformed,1.);
	#ifdef USE_INSTANCING
	q=instanceMatrix*q;
	#endif
	vPgW=(modelMatrix*q).xyz-pgAsal;}
	${cara === 'tanah' ? '' : cara === 'atlas' ? 'vPg=vec4(aPg.xy,aPg.z*1.3,aPg.w);' : `vPg=vec4(aPg.x*aPg.x*1.3,aPg.y,0.,0.);
	#ifdef USE_INSTANCING
	vPg.x*=aPi*1.5;
	#endif`}`);
   let f = s.fragmentShader; if (!f.includes(TITIK) || !s.vertexShader.includes('vPgW=')) { peringatan.push('titik sisip tidak ada: ' + m.name); return; }
   // kegelapan lukisan lama yang sekarang dihitung sungguhan
   f = f.replace('float ao=vS.w;', 'float ao=1.;').replace('ao=mix(1.,.55,smoothstep(.06,.0,vW.y));', 'ao=1.;');
   f = f.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + GLSL_F);
   if (!f.includes('vec3 pgTanah(')) f = f.replace('void main() {', GLSL_F + 'void main() {');
   f = GLSL_U + (cara === 'tanah' ? '' : (cara === 'atlas' ? 'centroid ' : '') + 'varying vec4 vPg;') + (cara === 'atlas' ? 'uniform sampler2D pgAtlas;' : cara === 'mobil' ? 'uniform float pgTerang;' : '') + '\n' + f;
   f = f.replace(TITIK, `{vec3 pgC=vec3(1.);float pgS=1.;${AKHIR[cara]}pgPasang(pgC,pgS,reflectedLight,material,saturate(dot(normal,normalize(vViewPosition))));if(pgUji>0.){reflectedLight.directDiffuse=reflectedLight.directSpecular=reflectedLight.indirectSpecular=vec3(0.);reflectedLight.indirectDiffuse=pgC*.8;}}\n\t` + TITIK);
   s.fragmentShader = f; };
  m.customProgramCacheKey = () => k0 + '|pg-' + cara; m.needsUpdate = true; };
 // ---------- semua mesh
 const hitung = {}, stat = { atlas: 0, titik: 0, tanah: 0, cadangan: 0, mobil: 0 }, putih = new Map(); let blob = 0;
 const milikMobil = m => { for (let p = m; p; p = p.parent) if (p === mobil) return true; return false; };
 const L = []; scene.traverse(m => { if (m.isMesh) L.push(m); });
 for (const m of L) { const bhn = [].concat(m.material), b = bhn[0], nm = m.name || b.name || '?', c = hitung[nm] = (hitung[nm] ?? -1) + 1, kunci = nm + (c ? '#' + c : ''), mb = mobil && milikMobil(m);
  if (b.isMeshBasicMaterial) { if (nm === 'mobil_bayangan' || (mb && b.transparent)) { m.visible = false; blob++; } continue; }
  if (nm === 'bayangsentuh') { m.visible = false; blob++; continue; }
  const rec = J.mesh[kunci], g = m.geometry, cocok = rec && tandaCocok(g, rec.tanda), n = g.attributes.position.count;
  if (mb) { if (!aoMobil || !cocok) { if (aoMobil && rec) peringatan.push('mobil berubah, terang bodi dilewati: ' + kunci); continue; } const v = u8(rec.nilai); beriTitik(g, n, a => { for (let i = 0; i < n; i++) { a[i * 4] = v[i]; } }); for (const q of bhn) tambal(q, 'mobil'); stat.mobil++; continue; }
  if (TANAH.test(nm) || nm === 'kanstin') m.receiveShadow = true; // cahaya.js update() mematikannya
  if (TANAH.test(nm)) { tambal(b, 'tanah'); stat.tanah++; continue; }
  if (nm === 'lahanjauh' || nm === 'jaring') continue;
  if (rec && !cocok) peringatan.push('bentuk berubah sejak dipanggang: ' + kunci); if (!rec) peringatan.push('belum dipanggang: ' + kunci);
  if (cocok && rec.cara === 'atlas') { beriAtlas(g, rec, kunci); tambal(b, 'atlas'); stat.atlas++; }
  else { const v = cocok && rec.cara === 'titik' ? u8(rec.nilai) : null, tn = cocok && rec.cara === 'tanah'; beriTitik(g, n, a => { for (let i = 0; i < n; i++) { a[i * 4] = v ? v[i] : 224; a[i * 4 + 1] = v ? 0 : tn ? 255 : 128; } });
   if (m.isInstancedMesh) { const jm = m.instanceMatrix.count, f = new Uint8Array(jm).fill(170); if (cocok && rec.buah && rec.nb <= jm) f.set(u8(rec.buah)); g.setAttribute('aPi', new T.InstancedBufferAttribute(f, 1, true)); }
   tambal(b, 'titik'); stat[v ? 'titik' : tn ? 'tanah' : 'cadangan']++; } }
 if (cahaya?.kuat) cahaya.kuat.value = 0;
 // ---------- mobil yang bergerak
 const Mt = new T.Matrix4(), e1 = new T.Vector3(), e2 = new T.Vector3(), kisi = u8(J.kisi.d), KK = J.kisi;
 const terang = (x, z) => { const u = Math.min(KK.w - 1.001, Math.max(0, (x - KK.kotak[0]) / KK.kotak[2] * KK.w - .5)), v = Math.min(KK.h - 1.001, Math.max(0, (z - KK.kotak[1]) / KK.kotak[3] * KK.h - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, q = (I, J_) => buka(kisi[J_ * KK.w + I] / 255); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
 let terangAcuan = .93; // gambar pantulan bodi difoto di satu tempat dan sudah memuat pohon di sana: yang dihitung hanya bedanya
 const gerak = car => { if (!car || !J.mobil) return 1; car.updateWorldMatrix(true, false); const E = car.matrixWorld.elements, l = Math.hypot(E[0], E[2]) || 1, c = E[0] / l, s = E[2] / l; // sumbu x mobil di bidang datar
  U.pgMM.value.set(c, -s, E[12] - asal.x, E[14] - asal.z); U.pgMB.value.w = E[13] - asal.y;
  const k = Math.max(sd.y, .15), dx = sd.x / k, dz = sd.z / k; U.pgSun.value.set(dx * c + dz * s, 0, -dx * s + dz * c);
  const X = E[12] - asal.x, Z = E[14] - asal.z; let t = 0; for (const f of [-1.3, 0, 1.3]) t += terang(X + E[8] / l * f, Z + E[10] / l * f) / 3 + 0 * f; U.pgTerang.value = Math.min(1.25, Math.max(.35, t / terangAcuan)); return U.pgTerang.value; };
 if (mobil) { gerak(mobil); if (pantulDi) { const q = pantulDi === 'mobil' ? new T.Vector3().setFromMatrixPosition(mobil.matrixWorld) : pantulDi; terangAcuan = Math.max(.3, terang(q.x - asal.x, q.z - asal.z)); gerak(mobil); } }
 const setMatahari = v => { U.pgMatahari.value = v; }; // otomatis: bayangan matahari mobil pemakai dihitung di shader (ikut bergerak), jadi mobil keluar dari peta bayangan dan peta itu cukup digambar sekali
 if (bayangMatahari && mobil && J.mobil) { setMatahari(1); mobil.traverse(m => { m.castShadow = false; }); if (renderer) renderer.shadowMap.needsUpdate = true; }
 const byte = (t, b) => t.image.width * t.image.height * b * (t.generateMipmaps ? 1.333 : 1), info = { ms: Math.round(performance.now() - t0), msHitung: Math.round(performance.now() - t1), stat, blobDimatikan: blob, teksturMB: +((byte(luas, 4) + byte(lot, 1) + byte(petak, 1) + byte(tMob, 2) + byte(atlas, 1)) / 1e6).toFixed(1), peringatan };
 if (peringatan.length) console.warn('panggang:', peringatan.join('; '));
 return { gerak, info, kuat: U.pgKuat, bayangMatahari: setMatahari, terang, seragam: U, uji: v => { UJI.value = v ? 1 : 0; } };
}
