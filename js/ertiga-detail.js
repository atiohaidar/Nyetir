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
// tepi kelupasan turun setebal cat, lelehan sedikit menonjol: kemiringannya dari beda topeng antar titik layar
const TEPI = `
	{ float hB = dG * .00004 - dK * .00006; vec2 hd = vec2( dFdx( hB ), dFdy( hB ) ); if ( dot( hd, hd ) > 0. ) { vec3 sx = - dFdx( vViewPosition ), sy = - dFdy( vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dd = dot( sx, r1 ); vec3 g = sign( dd ) * ( hd.x * r1 + hd.y * r2 ); normal = normalize( max( abs( dd ), 1e-12 ) * normal - g ); } }
`;
const sisip = (s, cari, tambah) => { if (!s.includes(cari)) console.warn('detail mobil: penanda shader hilang ' + cari); return s.replace(cari, () => cari + tambah); };
function pasangBaret(m, ringan, aniso) {
  const t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; const U = { value: t };
  m.userData.baret = new T.TextureLoader().loadAsync('./mobil/' + (ringan ? 'baret-ringan.webp' : 'baret.webp') + V).then(g => { g.flipY = false; g.colorSpace = T.NoColorSpace; g.anisotropy = aniso; g.generateMipmaps = true; g.minFilter = T.LinearMipmapLinearFilter; U.value = g; t.dispose(); }).catch(e => console.warn('topeng baret gagal dimuat, catnya polos:', e));
  const lama = m.onBeforeCompile, kunci = m.customProgramCacheKey.bind(m), k0 = kunci();
  m.onBeforeCompile = (s, r) => { lama.call(m, s, r); s.uniforms.tBaret = U;
    s.vertexShader = 'varying vec3 vBaret;\n' + sisip(s.vertexShader, '#include <begin_vertex>', '\nvBaret = position;');
    s.fragmentShader = sisip(sisip(sisip(s.fragmentShader, '#include <common>', '\n' + BACA), '#include <clearcoat_normal_fragment_maps>', TOPENG + (ringan ? '' : TEPI)), '#include <lights_physical_fragment>', `
	#ifdef USE_CLEARCOAT
	material.clearcoat *= ( 1. - dK ) * ( 1. - .85 * dG ) * ( 1. - .85 * dP ) * ( 1. - .8 * dC );
	#endif`); };
  m.customProgramCacheKey = () => k0 + '|baret' + +!!ringan; m.needsUpdate = true;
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
	vec2 hd = vec2( dFdx( tH ), dFdy( tH ) ); if ( dot( hd, hd ) > 0. ) { vec3 sx = - dFdx( vViewPosition ), sy = - dFdy( vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dd = dot( sx, r1 ); normal = normalize( max( abs( dd ), 1e-12 ) * normal - sign( dd ) * ( hd.x * r1 + hd.y * r2 ) ); } }
`;
function pasangBan(m) {
  const lama = m.onBeforeCompile, k0 = m.customProgramCacheKey.call(m); m.defines.GF_MULUS = ''; // butir permukaan map menempel di dunia dan tertarik jadi serat kayu di permukaan lengkung
  m.onBeforeCompile = (s, r) => { lama.call(m, s, r); s.vertexShader = 'varying vec3 vTrim;\n' + sisip(s.vertexShader, '#include <begin_vertex>', '\nvTrim = position;'); s.fragmentShader = sisip(sisip(s.fragmentShader, '#include <common>', '\n' + BAN), '#include <normal_fragment_maps>', TANAH); };
  m.customProgramCacheKey = () => k0 + '|ban'; m.needsUpdate = true;
}
// dipanggil sekali di akhir buatBahan, sesudah onBeforeCompile lain dipasang (yang lama tetap dijalankan)
export function pasangDetail(B, aniso) { pasangBaret(B.paint, aniso <= 4, aniso); pasangBan(B.trim); }
