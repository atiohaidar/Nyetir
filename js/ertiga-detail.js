// Cacat cat mobil: kelupasan sampai plastik hitam, lelehan abu bekas perekat, petak pudar, baret, dan goresan biru merah di bumper.
// Topengnya mobil/baret.webp: R = terkelupas, G = noda abu yang menempel, B = pudar atau baret halus. Letaknya dari sumbu mobil (+X depan, +Y atas, +Z kanan), jadi tidak ada bentuk tambahan.
// Petak atlas: bumper depan kiri (z < 0), depan kanan (z > 0), dan sepanjang bumper belakang; dilihat miring 45 derajat dari sudutnya, sedikit dari bawah.
import * as T from 'three';
const V = new URL(import.meta.url).search;
const BACA = `uniform sampler2D tBaret; varying vec3 vBaret;
float barTepi( vec2 u ) { vec2 q = min( u, 1. - u ); return smoothstep( 0., .012, min( q.x, q.y ) ); }`;
// dt = R G B topeng, dw = biru dan merah
const TOPENG = `
	vec4 dt = vec4( 0. ); vec2 dw = vec2( 0. );
	{
		bool depan = vBaret.x > 0., kanan = vBaret.z > 0.; float h = vBaret.x + abs( vBaret.z );
		vec2 u = depan ? vec2( ( ( abs( vBaret.z ) - vBaret.x ) * .70711 + 1.02 ) / .535, ( 1.147 - h * .17106 - vBaret.y * .97030 ) / .502 ) : vec2( ( vBaret.z + .86 ) / 1.72, ( 1.13 + vBaret.x * .17 - vBaret.y * .985 ) / .63 );
		vec2 a = depan ? vec2( u.x * .5 + ( kanan ? .5 : 0. ), u.y * .714286 ) : vec2( u.x, .714286 + u.y * .285714 ), ax = dFdx( a ), ay = dFdy( a ); float t = barTepi( u );
		if ( t > 0. && ( depan || vBaret.x < -1.55 ) ) {
			dt = textureGrad( tBaret, a, ax, ay ) * t;
			if ( depan && kanan ) { vec2 k = ( u * vec2( 1024., 960. ) - vec2( 490., 601. ) ) / vec2( 81., 38. ); if ( barTepi( k ) > 0. ) dw = textureGrad( tBaret, ( vec2( 202., 328. ) + k * vec2( 81., 38. ) ) / vec2( 2048., 1344. ), ax, ay ).rg; }
		}
	}
	float dK = smoothstep( .25, .7, dt.r ), dG = dt.g * ( 1. - dK ), dP = dt.b * ( 1. - dK ), dC = max( dw.x, dw.y ) * ( 1. - dK ), dA = 1.;
	#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	dA = vColor.r;
	#endif
	// logamnya hilang belakangan (dK pangkat tiga): kalau bersamaan, tepi kelupasan jadi garis putih
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .50 + .16 * dP * dP ) * dA, dP * .7 ); metalnessFactor = mix( metalnessFactor, .40, dP ); roughnessFactor = mix( roughnessFactor, .60, dP );
	diffuseColor.rgb *= mix( vec3( 1. ), vec3( .40, .385, .36 ), dG ); metalnessFactor = mix( metalnessFactor, .72, dG ); roughnessFactor = mix( roughnessFactor, .50, dG );
	diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( .50, .085, .055 ), vec3( .035, .17, .46 ), dw.x / max( dw.x + dw.y, .001 ) ) * dA, dC * .85 ); metalnessFactor *= 1. - dC;
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .021, .022, .027 ) * dA, dK ); metalnessFactor *= 1. - dK * dK * dK; roughnessFactor = mix( roughnessFactor, .66, dK );
`;
const DEBU_CAT = `
	float dD = debuJalan( vBaret ); diffuseColor.rgb = mix( diffuseColor.rgb, warnaDebu( vBaret ) * dA, dD ); metalnessFactor *= 1. - dD; roughnessFactor = mix( roughnessFactor, .95, dD );
`;
// tepi kelupasan turun setebal cat, lelehan sedikit menonjol: kemiringannya dari beda topeng antar titik layar
const TEPI = `
	{ float hB = dG * .00004 - dK * .00006; vec2 hd = vec2( dFdx( hB ), dFdy( hB ) ); if ( dot( hd, hd ) > 0. ) { vec3 sx = - dFdx( vViewPosition ), sy = - dFdy( vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dd = dot( sx, r1 ); vec3 g = sign( dd ) * ( hd.x * r1 + hd.y * r2 ); normal = normalize( max( abs( dd ), 1e-12 ) * normal - g ); } }
`;
// ---------- debu jalan: menempel di badan bawah, di belakang roda, dan di buritan (udara di belakang mobil berputar), supaya mobilnya satu dunia dengan jalannya. Dipakai juga mobil lawan (lawan.js)
// p = letak dari sumbu mobil (meter); roda memakai letak dari sumbunya sendiri dan dikenali dari ukurannya. Noda dan butirnya dari derau bersama (gfDerau, grafis/inti.js), jadi tidak ada gambar tambahan
export const debu = (ringan, [depan, belakang] = [1.3325, -1.4075], tipis = '') => `
#ifdef USE_FOG
float debuJalan( vec3 p ) {
	vec2 q = vec2( p.x + p.z * .9, p.y ); float a = texture2D( gfDerau, q * .62 + .13 ).z, b = ${ringan ? 'a' : 'texture2D( gfDerau, q.yx * 2.7 ).z'}, j = length( p.xy ), d;
	if ( j < .34 && abs( p.z ) < .15 ) d = .16 + .20 * smoothstep( .07, .25, j ); // pelek
	else { float t = p.y + ( a - .5 ) * .34; vec2 e = vec2( p.x - ( p.x > 0. ? ${depan} : - ${-belakang} ) + .40, p.y - .34 ) / vec2( .30, .26 );
		d = .44 * smoothstep( .74, .18, t ) + .26 * exp( - dot( e, e ) ) * smoothstep( .55, .75, abs( p.z ) ) + .14 * smoothstep( - 1.80, - 2.08, p.x ) * smoothstep( 1.20, .50, t ); }
	return min( d * ( .28 + 1.44 * smoothstep( .28, .72, a * .45 + b * .55 ) ), .60 )${tipis}; } // bernoda dan berbutir, bukan lapisan yang rata
#else
float debuJalan( vec3 p ) { return 0.; }
#endif
vec3 warnaDebu( vec3 p ) { return mix( vec3( .190, .164, .130 ), vec3( .272, .240, .196 ), smoothstep( .2, .8, p.y ) ); }`;
// yang menghadap ke bawah memantulkan jalan yang kena matahari: hangat, bukan abu sejuk seperti langitnya
const pantulJalan = (hangat = '1.13, 1.01, .83') => `
	#ifdef USE_ENVMAP
	{ float bw = smoothstep( .15, - .45, inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix ).y ) * smoothstep( 1.10, .45, vBaret.y ); vec3 wj = mix( vec3( 1. ), vec3( ${hangat} ), bw ); radiance *= wj; iblIrradiance *= wj;
	#ifdef USE_CLEARCOAT
	clearcoatRadiance *= wj;
	#endif
	}
	#endif`;
const sisip = (s, cari, tambah) => { if (!s.includes(cari)) console.warn('detail mobil: penanda shader hilang ' + cari); return s.replace(cari, () => cari + tambah); };
// mobil tanpa topeng (Avanza): catnya mulus, cuma debu jalan (tipis = pengalinya: di cat hitam debu setebal di cat perak kelihatan seperti lumpur) dan pantulan jalan. Baret kecil di bumper kiri belakangnya ada di bentuk lengkapnya
const POLOS = `
	float dK = 0., dG = 0., dP = 0., dC = 0., dA = 1.;
	#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	dA = vColor.r;
	#endif
`;
function pasangBaret(m, ringan, aniso, R) {
  const ada = R.baret, t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; const U = { value: t };
  if (ada) m.userData.baret = new T.TextureLoader().loadAsync('./mobil/' + (ringan ? 'baret-ringan.webp' : 'baret.webp') + V).then(g => { g.flipY = false; g.colorSpace = T.NoColorSpace; g.anisotropy = aniso; g.generateMipmaps = true; g.minFilter = T.LinearMipmapLinearFilter; U.value = g; t.dispose(); }).catch(e => console.warn('topeng baret gagal dimuat, catnya polos:', e));
  const lama = m.onBeforeCompile, kunci = m.customProgramCacheKey.bind(m), k0 = kunci();
  m.onBeforeCompile = (s, r) => { lama.call(m, s, r); if (ada) s.uniforms.tBaret = U;
    s.vertexShader = 'varying vec3 vBaret;\n' + sisip(s.vertexShader, '#include <begin_vertex>', '\nvBaret = position;');
    s.fragmentShader = sisip(sisip(sisip(sisip(sisip(s.fragmentShader, '#include <common>', '\n' + (ada ? BACA : 'varying vec3 vBaret;')), '#include <fog_pars_fragment>', debu(ringan, R.POROS, R.debu)), '#include <lights_fragment_maps>', pantulJalan(R.hangat)), '#include <clearcoat_normal_fragment_maps>', (ada ? TOPENG : POLOS) + DEBU_CAT + (ringan || !ada ? '' : TEPI)), '#include <lights_physical_fragment>', `
	#ifdef USE_CLEARCOAT
	material.clearcoat *= ( 1. - dK ) * ( 1. - .85 * dG ) * ( 1. - .85 * dP ) * ( 1. - .8 * dC ) * ( 1. - min( 1., 1.35 * dD ) );
	#endif`); };
  m.customProgramCacheKey = () => k0 + '|baret' + +!!ringan + (ada ? '' : R.berkas); m.needsUpdate = true;
}

// ---------- ban dan plastik doff, di bahan trim. Dikenali dari nomor warnanya di PALET: 2 plastik hitam, 38 tapak ban, 39 bahu ban.
// Ban: karet gelap dengan tanah kering yang menggumpal di alur. Letaknya dari sumbu roda (satuan mm), jadi ikut berputar; alur yang lebih tipis dari satu titik layar dibaurkan supaya tidak berkerlip.
const BAN = `varying vec3 vTrim;
float acak3( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float gumpal( vec3 p ) { vec3 i = floor( p ), f = p - i; f = f * f * ( 3. - 2. * f ); vec2 e = vec2( 0., 1. );
	return mix( mix( mix( acak3( i ), acak3( i + e.yxx ), f.x ), mix( acak3( i + e.xyx ), acak3( i + e.yyx ), f.x ), f.y ), mix( mix( acak3( i + e.xxy ), acak3( i + e.yxy ), f.x ), mix( acak3( i + e.xyy ), acak3( i + e.yyy ), f.x ), f.y ), f.z ); }
float alur( float jarak, float lebar, float q ) { return ( 1. - smoothstep( lebar - .5 * q, lebar + .5 * q, abs( jarak ) ) ) * min( 1., 2. * lebar / q ); }`;
const TANAH = `
	{ int nomor = int( vMapUv.x * 64. ); vec3 tP = vTrim * 1000.; float tQ = max( length( dFdx( tP ) ), length( dFdy( tP ) ) ), tH = 0.;
	if ( nomor == 38 || nomor == 39 ) {
		float s = atan( tP.y, tP.x ) * 11.459156, z = abs( tP.z ), q = max( tQ, .35 ), k = q / 27.1, g = 0., m; // s: 1 satuan = satu blok, 27,1 mm di tapak
		float kasar = gumpal( tP * .055 ), halus = mix( gumpal( tP * .30 ), .5, smoothstep( 1.5, 4., tQ ) ), pasir = mix( gumpal( tP * 1.4 ), .5, smoothstep( .35, .9, tQ ) );
		if ( nomor == 38 ) {
			float a = s + .010 * ( z - 48. ) + .02 * ( halus - .5 ), b = s + .011 * tP.z;
			g = max( alur( z - 36., 3.6, q ), alur( tP.z, 4., q ) ) ;
			g = max( g, alur( fract( a ) - .5, .050, k ) * smoothstep( 46., 48., z ) );
			g = max( g, .75 * alur( fract( a + .5 ) - .5, .022, k ) * smoothstep( 55., 57., z ) * ( 1. - smoothstep( 71., 73., z ) ) );
			g = max( g, .8 * alur( fract( b + .25 ) - .5, .026, k ) * smoothstep( 9., 11., z ) * ( 1. - smoothstep( 29., 31., z ) ) );
			g = max( g, .7 * alur( z - 53., .9, q ) );
			m = smoothstep( .30, .72, kasar * .45 + halus * .35 + pasir * .20 ) * .66 + .14; m = mix( m, .30 + .55 * smoothstep( .45, .62, halus * .6 + kasar * .4 ), g );
		} else m = smoothstep( .46, .74, kasar * .5 + halus * .35 + pasir * .15 ) * .42 * smoothstep( 288., 300., length( tP.xy ) );
		diffuseColor.rgb = mix( vec3( .0185, .0180, .0180 ) * ( .8 + .4 * pasir ), vec3( .135, .110, .086 ) * ( .72 + .56 * pasir ), m ) * mix( 1., .30, g * ( 1. - .55 * m ) );
		#ifdef USE_COLOR
		diffuseColor.rgb *= vColor.r;
		#endif
		roughnessFactor = mix( .80, .98, max( m, g ) ); tH = ( ( halus * .5 + pasir * .22 ) * m - g * 1.1 ) * .001 * ( 1. - smoothstep( .8, 2.5, tQ ) );
	} else if ( nomor == 2 ) { float dekat = 1. - smoothstep( .30, .80, tQ ); if ( dekat > 0. ) { float b = gumpal( tP * 1.5 ) - .5; diffuseColor.rgb *= 1. + b * .22 * dekat; roughnessFactor += b * .10 * dekat; } }
	if ( nomor < 38 || nomor > 39 ) { float dD = debuJalan( vTrim ) * ( nomor == 40 || nomor == 41 ? .35 : 1. ); /* mika merah tetap merah */ vec3 wD = warnaDebu( vTrim );
		#ifdef USE_COLOR
		wD *= vColor.r;
		#endif
		diffuseColor.rgb = mix( diffuseColor.rgb, wD, dD ); metalnessFactor *= 1. - dD; roughnessFactor = mix( roughnessFactor, .95, dD ); }
	vec2 hd = vec2( dFdx( tH ), dFdy( tH ) ); if ( dot( hd, hd ) > 0. ) { vec3 sx = - dFdx( vViewPosition ), sy = - dFdy( vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dd = dot( sx, r1 ); normal = normalize( max( abs( dd ), 1e-12 ) * normal - sign( dd ) * ( hd.x * r1 + hd.y * r2 ) ); } }
`;
// mutu ringan dan super ringan: bannya satu warna karet berdebu. Tapak bergambar di atas itu shader terpanjang di seluruh game, dan di sebagian HP (Mali) semua bagian berbahan trim, termasuk roda dan kisi depan, tidak tergambar
const TANAH_RINGAN = `
	{ int nomor = int( vMapUv.x * 64. );
	if ( nomor == 38 || nomor == 39 ) {
		diffuseColor.rgb = nomor == 38 ? vec3( .062, .053, .045 ) : vec3( .034, .031, .029 ); roughnessFactor = .92;
		#ifdef USE_COLOR
		diffuseColor.rgb *= vColor.r;
		#endif
	} else { float dD = debuJalan( vTrim ) * ( nomor == 40 || nomor == 41 ? .35 : 1. ); vec3 wD = warnaDebu( vTrim );
		#ifdef USE_COLOR
		wD *= vColor.r;
		#endif
		diffuseColor.rgb = mix( diffuseColor.rgb, wD, dD ); metalnessFactor *= 1. - dD; roughnessFactor = mix( roughnessFactor, .95, dD ); } }
`;
function pasangBan(m, ringan, R) {
  const lama = m.onBeforeCompile, k0 = m.customProgramCacheKey.call(m); m.defines.GF_MULUS = ''; // butir permukaan map menempel di dunia dan tertarik jadi serat kayu di permukaan lengkung
  m.onBeforeCompile = (s, r) => { lama.call(m, s, r); s.vertexShader = 'varying vec3 vTrim;\n' + sisip(s.vertexShader, '#include <begin_vertex>', '\nvTrim = position;'); s.fragmentShader = sisip(sisip(sisip(s.fragmentShader, '#include <common>', '\n' + (ringan ? 'varying vec3 vTrim;' : BAN)), '#include <fog_pars_fragment>', debu(ringan, R.POROS, R.debu)), '#include <normal_fragment_maps>', ringan ? TANAH_RINGAN : TANAH); };
  m.customProgramCacheKey = () => k0 + '|ban' + +!!ringan + R.berkas; m.needsUpdate = true;
}
// ---------- isi lampu bergambar (Avanza): satu gambar untuk semua ruang lampu, dibuat rumus alat/avanza/lampu.py. Paruh atas = warna; paruh bawah = kemiringan segi pemantulnya (R, G) dan terangnya waktu menyala (B).
// Jadi ratusan segi, alur, dan prisma memantulkan langit sendiri-sendiri tanpa segitiga tambahan, dan semua bahan lampunya memakai satu program
const ISI_LAMPU = `
	vec3 lpD = texture2D( map, vec2( vMapUv.x, vMapUv.y * .5 + .5 ) ).rgb;
	{ vec2 lpS = ( lpD.xy * 255. - 127.5 ) / 127.5; lpS *= 1.0; vec2 a = dFdx( vMapUv ), b = dFdy( vMapUv ); vec3 p = dFdx( - vViewPosition ), q = dFdy( - vViewPosition ), qp = cross( q, normal ), pp = cross( normal, p ), tu = qp * a.x + pp * b.x, tv = qp * a.y + pp * b.y; float k = max( dot( tu, tu ), dot( tv, tv ) );
	if ( dot( a, a ) + dot( b, b ) > 1e-13 ) /* petak polos: uv-nya tetap, turunannya cuma derau */ normal = normalize( ( tu * lpS.x + tv * lpS.y ) * inversesqrt( k ) + normal * sqrt( max( .08, 1. - dot( lpS, lpS ) ) ) ); }`;
function pasangLampu(B, ringan, aniso, R) {
  const t = new T.DataTexture(new Uint8Array([128, 128, 128, 255, 128, 128, 0, 255]), 1, 2); t.needsUpdate = true; const L = ['lamp_low', 'lamp_turn', 'lamp_fog', 'lamp_tail', 'lamp_brake', 'lamp_reverse'].map(n => B[n]);
  for (const m of L) { m.map = t; m.emissiveMap = null; m.customProgramCacheKey = () => 'isilampu'; m.onBeforeCompile = s => { let f = s.fragmentShader; for (const [cari, ganti] of [['#include <map_fragment>', 'diffuseColor.rgb *= pow( texture2D( map, vec2( vMapUv.x, vMapUv.y * .5 ) ).rgb, vec3( 2.2 ) );'], ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + ISI_LAMPU], ['#include <emissivemap_fragment>', 'totalEmissiveRadiance *= lpD.b;']]) { if (!f.includes(cari)) console.warn('isi lampu: penanda shader hilang ' + cari); f = f.replace(cari, () => ganti); } s.fragmentShader = f; }; }
  B.lamp_low.userData.gambar = new T.TextureLoader().loadAsync(`./mobil/${R.lampu}${ringan ? '-ringan' : ''}.webp` + V).then(g => { g.flipY = false; g.colorSpace = T.NoColorSpace; g.anisotropy = aniso; g.generateMipmaps = true; g.minFilter = T.LinearMipmapLinearFilter; for (const m of L) m.map = g; t.dispose(); }).catch(e => console.warn('gambar isi lampu gagal dimuat, lampunya polos:', e));
}
// dipanggil sekali di akhir buatBahan, sesudah onBeforeCompile lain dipasang (yang lama tetap dijalankan)
export function pasangDetail(B, aniso, R) { pasangBaret(B.paint, aniso <= 4, aniso, R); pasangBan(B.trim, aniso <= 4, R); if (R.lampu) pasangLampu(B, aniso <= 4, aniso, R); }
