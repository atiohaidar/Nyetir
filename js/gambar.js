// Mutu gambar, tahap gambar akhir (seperti kamera), penjaga kelancaran, dan pantulan lingkungan di cat mobil.
//
// Dua jalur:
//   langsung  HP: digambar ke kanvas dengan MSAA kanvas dan lengkung nada di tiap bahan, tanpa tahap tambahan
//   bertahap  laptop: warna HDR ke sasaran MSAA 10 bit -> gelap celah (GTAO) -> sebaran terang -> warna film -> tepi halus, tajam, butiran
// Warna HDR disimpan mampat: e = sqrt(c / (1 + maks(c))). Muat di RGB10_A2 (4 byte), dan rata-rata MSAA dihitung di ruang yang mirip mata,
// jadi daun di depan langit terang tidak bergerigi dan cat tembus pandang berbaur sama seperti sebelumnya.
import * as T from 'three';

// ---------- pilihan mutu. tinggi = kartu grafis sendiri, sedang = laptop biasa, ringan = HP
export const MUTU = ['ringan', 'sedang', 'tinggi'];
const KUNCI = 'nyetir-mutu', KUNCI_AUTO = 'nyetir-mutu-auto', baca = k => { try { return localStorage.getItem(k); } catch { return null; } }, tulis = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* penyimpanan ditutup */ } };
function namaGPU() { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } }
// dipanggil sebelum renderer dibuat, karena MSAA kanvas hanya dipakai jalur langsung
export function pilihMutu(hp) {
  let p = null; try { p = new URLSearchParams(location.search).get('mutu'); } catch { /* bukan peramban */ }
  if (!MUTU.includes(p)) p = baca(KUNCI); const dipilih = MUTU.includes(p); if (!dipilih) p = baca(KUNCI_AUTO);
  if (!MUTU.includes(p)) p = hp ? 'ringan' : /NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M\d|Arc\W+A\d/i.test(namaGPU()) ? 'tinggi' : 'sedang';
  return { mutu: p, dipilih, langsung: hp && p === 'ringan' };
}
let aktif = null;
// untuk menu: 'tinggi' | 'sedang' | 'ringan' | 'otomatis'. Berlaku langsung; true = bayangan dan langit baru ikut berubah sesudah halaman dimuat ulang
export function setMutu(v) { tulis(KUNCI, MUTU.includes(v) ? v : null); if (v === 'otomatis') tulis(KUNCI_AUTO, null); return aktif ? aktif.setMutu(v) : false; }
export const mutuKini = () => ({ pilihan: MUTU.includes(baca(KUNCI)) ? baca(KUNCI) : 'otomatis', dipakai: aktif?.mutu || null, skala: aktif?.skala || 1 });

// warna film di ruang mata: bayangan sedikit biru, terang sedikit hangat, hijau diredam ke zaitun, merah menyala diredam
const FILM = `vec3 warnaFilm( vec3 c ){ c *= vec3( .988, 1.0, 1.022 ); c = mix( c, c * c * ( 3.0 - 2.0 * c ), .10 ); float l = dot( c, vec3( .2126, .7152, .0722 ) ), h = max( 0.0, c.g - max( c.r * .96, c.b ) ); c.g -= h * .28; c.r += h * .05; h = max( 0.0, c.r - max( c.g, c.b ) - .30 ); c.r -= h * .16; c.gb += h * .10;
	return c + vec3( -.007, .000, .012 ) * ( 1.0 - smoothstep( .0, .45, l ) ) * smoothstep( .0, .08, l ) + vec3( .006, .002, -.004 ) * smoothstep( .5, .95, l ); }`;
// ---------- dua lengkung yang menumpang nama milik three.js, dipasang sebelum bahan pertama disusun: Reinhard = mampat (jalur bertahap), Cineon = nada + warna film (jalur langsung)
export function pasangMampat() { const S = T.ShaderChunk; if (S.__mampat) return; S.__mampat = true;
  S.tonemapping_pars_fragment = S.tonemapping_pars_fragment.replace('vec3 ReinhardToneMapping(', 'vec3 ReinhardAsli(').replace('vec3 CineonToneMapping(', 'vec3 CineonAsli(') + `
${FILM}
vec3 CineonToneMapping( vec3 c ) { c = warnaFilm( sqrt( max( CustomToneMapping( c * 1.12 ), 0.0 ) ) ); return clamp( c * c, 0.0, 1.0 ); }
vec3 ReinhardToneMapping( vec3 c ) { c = max( c * toneMappingExposure, 0.0 ); return sqrt( c / ( 1.0 + max( c.r, max( c.g, c.b ) ) ) ); }`; }

const V = `out vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
const BUKA = `vec3 buka( vec3 e ){ e *= e; return e / max( 1.0 - max( e.r, max( e.g, e.b ) ), .004 ); }
float terang( vec3 c ){ return dot( c, vec3( .2126, .7152, .0722 ) ); }`;
const DALAM = `uniform highp sampler2D tD; uniform vec4 uP; uniform vec2 uZ; // uP: 1/P00, 1/P11, P20, P21; uZ: dekat, jauh
float jarakZ( float d ){ return uZ.x * uZ.y / ( uZ.y - d * ( uZ.y - uZ.x ) ); }
vec3 letak( vec2 u, float z ){ return vec3( ( u * 2.0 - 1.0 + uP.zw ) * uP.xy * z, - z ); }`;
const KEMAS = `vec2 kemas( float z ){ float a = clamp( z / 160.0, 0.0, 1.0 ) * 255.0; return vec2( floor( a ) / 255.0, fract( a ) ); }
float lepas( vec2 k ){ return ( k.x * 255.0 + k.y ) / 255.0 * 160.0; }`;

// ---------- 1. gelap celah: GTAO (Jimenez 2016) setengah ukuran, pola acak 4x4 yang tepat habis oleh perata 4x4
const CELAH = `precision highp float; in vec2 v; out vec4 o; uniform vec2 uT; uniform float uR; ${DALAM} ${KEMAS}
const float PI = 3.14159265;
void main(){
	ivec2 q = ivec2( gl_FragCoord.xy ); float d = texelFetch( tD, ivec2( v / uT ), 0 ).r, z = jarakZ( d );
	if( d >= 1.0 || z > 70.0 ){ o = vec4( 1.0, kemas( min( z, 160.0 ) ), 1.0 ); return; }
	vec2 u = ( floor( v / uT ) + .5 ) * uT; vec3 p = letak( u, z );
	vec2 ex = vec2( uT.x, 0.0 ), ey = vec2( 0.0, uT.y );
	float zl = jarakZ( textureLod( tD, u - ex, 0.0 ).r ), zr = jarakZ( textureLod( tD, u + ex, 0.0 ).r ), zb = jarakZ( textureLod( tD, u - ey, 0.0 ).r ), zt = jarakZ( textureLod( tD, u + ey, 0.0 ).r );
	vec3 dx = abs( zl - z ) < abs( zr - z ) ? p - letak( u - ex, zl ) : letak( u + ex, zr ) - p, dy = abs( zb - z ) < abs( zt - z ) ? p - letak( u - ey, zb ) : letak( u + ey, zt ) - p;
	vec3 n = normalize( cross( dx, dy ) ), w = normalize( - p ); p += n * z * .0012;
	int b = ( ( q.x & 3 ) << 2 ) | ( q.y & 3 ); float a1 = fract( float( ( b * 7 ) & 15 ) / 16.0 + .03125 ), a2 = fract( float( ( b * 11 + 5 ) & 15 ) / 16.0 + .03125 );
	vec2 jari = vec2( uR / z ) / uP.xy * .5; jari *= min( 1.0, .11 / jari.y ); float R = jari.y * 2.0 * uP.y * z, R2 = R * R, total = 0.0;
	for( int i = 0; i < IRIS; i ++ ){
		float f = ( float( i ) + a1 ) * PI / float( IRIS ); vec2 s = vec2( cos( f ), sin( f ) ); vec3 e = vec3( s, 0.0 ), t = e - dot( e, w ) * w, sb = normalize( cross( e, w ) ), pn = n - sb * dot( n, sb );
		float lp = length( pn ), cn = clamp( dot( pn, w ) / max( lp, 1e-4 ), 0.0, 1.0 ), g = sign( dot( t, pn ) ) * acos( cn );
		vec2 low = vec2( cos( g - PI * .5 ), cos( g + PI * .5 ) ), h = low;
		for( int j = 0; j < TAPAK; j ++ ){ float r = ( float( j ) + a2 ) / float( TAPAK ); r = r * r * .96 + .04; vec2 k = s * r * jari; k += sign( k ) * uT * .7;
			vec2 u1 = u - k, u2 = u + k; vec3 d1 = letak( u1, jarakZ( textureLod( tD, u1, 0.0 ).r ) ) - p, d2 = letak( u2, jarakZ( textureLod( tD, u2, 0.0 ).r ) ) - p;
			vec2 l2 = vec2( dot( d1, d1 ), dot( d2, d2 ) ), c = vec2( dot( d1, w ), dot( d2, w ) ) / sqrt( max( l2, 1e-8 ) ), m = clamp( 1.6 - 1.6 * l2 / R2, 0.0, 1.0 );
			h = max( h, mix( low, c, m ) ); }
		vec2 a = vec2( - acos( clamp( h.x, -1.0, 1.0 ) ), acos( clamp( h.y, -1.0, 1.0 ) ) ); a = g + clamp( a - g, - PI * .5, PI * .5 );
		vec2 k = cn + 2.0 * a * sin( g ) - cos( 2.0 * a - g ); total += lp * ( k.x + k.y ) * .25; }
	float ao = clamp( total / float( IRIS ), 0.0, 1.0 ); o = vec4( mix( ao, 1.0, smoothstep( 40.0, 70.0, z ) ), kemas( z ), 1.0 ); }`;
const RATA = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; ${KEMAS}
void main(){ ivec2 q = ivec2( gl_FragCoord.xy ), m = textureSize( t, 0 ) - 1; vec4 c = texelFetch( t, q, 0 ); float z = lepas( c.gb ), s = 0.0, w = 0.0;
	for( int j = -2; j < 2; j ++ ) for( int i = -2; i < 2; i ++ ){ vec4 a = texelFetch( t, clamp( q + ivec2( i, j ), ivec2( 0 ), m ), 0 ); float k = max( 0.0, 1.0 - abs( lepas( a.gb ) - z ) / ( .06 + z * .035 ) ) + 1e-3; s += a.r * k; w += k; }
	o = vec4( s / w, c.gb, 1.0 ); }`;

// ---------- 2. sebaran terang di lensa: hanya yang jauh lebih terang daripada tembok putih di bawah matahari
const TURUN = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 uT; ${BUKA}
vec4 ambil( vec2 u ){
	#ifdef PERTAMA
	vec3 c = min( buka( textureLod( t, u, 0.0 ).rgb ), vec3( 40.0 ) ); float m = max( c.r, max( c.g, c.b ) ), k = clamp( m - AMBANG * .6, 0.0, AMBANG * .8 ); k = k * k / ( AMBANG * 1.6 );
	c *= max( k, m - AMBANG ) / max( m, 1e-3 ); return vec4( c, 1.0 ) / ( 1.0 + terang( c ) );
	#else
	return vec4( textureLod( t, u, 0.0 ).rgb, 1.0 );
	#endif
}
void main(){ vec4 s = ambil( v + uT * vec2( -1.0, -1.0 ) ) + ambil( v + uT * vec2( 1.0, -1.0 ) ) + ambil( v + uT * vec2( -1.0, 1.0 ) ) + ambil( v + uT * vec2( 1.0, 1.0 ) ); o = vec4( s.rgb / s.a, 1.0 ); }`;
const NAIK = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 uT; uniform float uK;
void main(){ vec3 s = textureLod( t, v, 0.0 ).rgb * 4.0; for( int i = 0; i < 4; i ++ ){ vec2 a = vec2( ( i & 1 ) * 2 - 1, ( i >> 1 ) * 2 - 1 ); s += textureLod( t, v + a * uT, 0.0 ).rgb + textureLod( t, v + ( i < 2 ? vec2( a.x, 0.0 ) : vec2( 0.0, a.x ) ) * uT, 0.0 ).rgb * 2.0; } o = vec4( s / 16.0 * uK, 1.0 ); }`;

// ---------- 3. latar kabur lembut, hanya waktu gambar diam (hasil latihan)
const KABUR = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 uT; uniform float uF, uJ; ${DALAM} ${BUKA}
float bulat( vec2 u ){ float z = jarakZ( textureLod( tD, u, 0.0 ).r ); return clamp( ( z - uJ - 3.0 ) / ( z + 4.0 ) * 1.25, 0.0, 1.0 ) * uF; }
void main(){ float c = bulat( v ); vec3 s = buka( textureLod( t, v, 0.0 ).rgb ); float w = 1.0;
	if( c > .02 ) for( int i = 1; i < 40; i ++ ){ float f = float( i ) * 2.39996323, r = sqrt( float( i ) / 40.0 ); vec2 u = v + vec2( cos( f ) * uT.x / uT.y, sin( f ) ) * r * c * .0125; float k = smoothstep( 0.0, .3, bulat( u ) ); s += min( buka( textureLod( t, u, 0.0 ).rgb ), vec3( 14.0 ) ) * k; w += k; }
	o = vec4( s / w, c ); }`;

// ---------- 4. gabungan: gelap celah, gerak kabur di pinggir, sebaran, silau matahari, lengkung nada, warna film
const V_GABUNG = `out vec2 v; flat out float vSilau; uniform highp sampler2D tD; uniform vec3 uSurya; uniform float uAspek;
void main(){ v = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0.0, 1.0 ); float s = 0.0;
	if( uSurya.z > 0.0 ) for( int i = 0; i < 32; i ++ ){ float f = float( i ) * 2.39996, r = sqrt( ( float( i ) + .5 ) / 32.0 ) * .03; s += step( 1.0, textureLod( tD, clamp( uSurya.xy + vec2( cos( f ) / uAspek, sin( f ) ) * r, .002, .998 ), 0.0 ).r ); }
	vSilau = s / 32.0 * uSurya.z; }`;
const gabung = nada => `precision highp float; precision highp int; in vec2 v; flat in float vSilau; out vec4 o;
#define saturate( a ) clamp( a, 0.0, 1.0 )
uniform sampler2D t, tA, tB, tK; uniform vec2 uT; uniform vec3 uSurya; uniform vec3 uWarna; uniform float uAspek, uG, uF, uS, uAO; uniform mat4 uLama, uMobil; uniform vec3 uKotak; uniform float uPj; ${DALAM} ${BUKA} ${KEMAS}
${nada}
${FILM}
float celah( vec2 u, float z ){ vec2 n = vec2( textureSize( tA, 0 ) ), g = u * n - .5, f = fract( g ); ivec2 b = ivec2( floor( g ) ), m = ivec2( n ) - 1; float s = 0.0, w = 0.0;
	for( int i = 0; i < 4; i ++ ){ ivec2 a = ivec2( i & 1, i >> 1 ); vec4 c = texelFetch( tA, clamp( b + a, ivec2( 0 ), m ), 0 ); float k = ( a.x == 1 ? f.x : 1.0 - f.x ) * ( a.y == 1 ? f.y : 1.0 - f.y ) * ( 1.0 / ( .02 + abs( lepas( c.gb ) - z ) / ( .02 + z * .012 ) ) ) + 1e-5; s += c.r * k; w += k; } return s / w; }
void main(){ float d = textureLod( tD, v, 0.0 ).r, z = jarakZ( d ); vec3 c = buka( textureLod( t, v, 0.0 ).rgb );
	#ifdef GERAK
	if( uG > 0.0 ){ vec4 p = vec4( letak( v, min( z, 400.0 ) ), 1.0 ); vec3 m = abs( ( uMobil * p ).xyz ); // titik di badan mobil sendiri tidak ikut kabur
		if( any( greaterThan( m, uKotak ) ) ){ vec4 l = uLama * p; vec2 g = ( v - ( l.xy / l.w * .5 + .5 ) ) * uG; float r = length( g * vec2( uAspek, 1.0 ) ); g *= min( 1.0, .022 / max( r, 1e-5 ) );
			if( r > .0008 ){ float w = 1.0; for( int i = 1; i < 8; i ++ ){ vec2 u = v + g * ( float( i ) / 7.0 - .5 ); float k = step( z * .8, jarakZ( textureLod( tD, u, 0.0 ).r ) ); c += min( buka( textureLod( t, u, 0.0 ).rgb ), vec3( 24.0 ) ) * k; w += k; } c /= w; } } }
	#endif
	#ifdef CELAH
	{ float a = celah( v, z ), l = terang( c ); a = pow( a, 1.25 ); vec3 q = clamp( c / max( l, .02 ), 0.0, 1.6 ); a = mix( 1.0, a, uAO * ( 1.0 - .55 * smoothstep( .35, 1.6, l ) ) ); c *= mix( vec3( a ), pow( vec3( max( a, .02 ) ), vec3( 1.12 ) - .14 * q ), .6 ); } // di tempat kena matahari celah tetap lebih terang
	#endif
	#ifdef FOKUS
	{ vec4 k = textureLod( tK, v, 0.0 ); c = mix( c, k.rgb, smoothstep( .05, .3, k.a ) ); }
	#endif
	#ifdef SEBAR
	c += textureLod( tB, v, 0.0 ).rgb * uS;
	#endif
	vec2 q = ( v - uSurya.xy ) * vec2( uAspek, 1.0 ); float r = length( q );
	if( vSilau > 0.0 ){ float f = atan( q.y, q.x ), j = pow( abs( cos( f * 3.0 + .4 ) ), 60.0 ) * exp( - r * 9.0 ) * .5; c += uWarna * vSilau * ( .04 * exp( - r * 1.7 ) + .5 * exp( - r * 11.0 ) + 2.2 * exp( - r * 46.0 ) + j * .45 ); }
	vec2 k = ( v - .5 ) * vec2( min( uAspek, 1.9 ) / 1.9, 1.0 ); float vg = 1.0 - dot( k, k ) * .36; c *= vg * vg; // tepi lensa
	c = CustomToneMapping( c * uPj );
	c = warnaFilm( pow( max( c, 0.0 ), vec3( 1.0 / 2.2 ) ) );
	o = vec4( clamp( c, 0.0, 1.0 ), sqrt( clamp( terang( c ), 0.0, 1.0 ) ) );
	#ifdef TERAKHIR
	o = vec4( o.rgb + ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.0, 1.0 );
	#endif
}`;

// ---------- 5. tepi halus (cara FXAA 3.11), dibesarkan ke ukuran kanvas, dipertajam sedikit, butiran film
const AKHIR = `precision highp float; precision highp int; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 uT; uniform float uJam, uB, uTajam;
float L( vec2 u ){ return textureLod( t, u, 0.0 ).a; }
uint acak( uvec3 a ){ a = a * 1664525u + 1013904223u; a.x += a.y * a.z; a.y += a.z * a.x; a.z += a.x * a.y; a ^= a >> 16u; a.x += a.y * a.z; return a.x; }
void main(){ vec4 m = textureLod( t, v, 0.0 ); vec4 n4 = textureLod( t, v + vec2( 0.0, uT.y ), 0.0 ), s4 = textureLod( t, v - vec2( 0.0, uT.y ), 0.0 ), e4 = textureLod( t, v + vec2( uT.x, 0.0 ), 0.0 ), w4 = textureLod( t, v - vec2( uT.x, 0.0 ), 0.0 );
	float n = n4.a, s = s4.a, e = e4.a, w = w4.a, hi = max( m.a, max( max( n, s ), max( e, w ) ) ), lo = min( m.a, min( min( n, s ), min( e, w ) ) ), k = hi - lo; vec3 c = m.rgb;
	if( k > max( .045, hi * .125 ) ){
		float nw = L( v + vec2( - uT.x, uT.y ) ), ne = L( v + uT ), sw = L( v - uT ), se = L( v + vec2( uT.x, - uT.y ) );
		float eh = abs( nw + sw - 2.0 * w ) + 2.0 * abs( n + s - 2.0 * m.a ) + abs( ne + se - 2.0 * e ), ev = abs( nw + ne - 2.0 * n ) + 2.0 * abs( e + w - 2.0 * m.a ) + abs( sw + se - 2.0 * s );
		bool h = eh >= ev; float a = h ? s : w, b = h ? n : e, ga = abs( a - m.a ), gb = abs( b - m.a ), g = .25 * max( ga, gb ), tl = h ? uT.y : uT.x; if( ga >= gb ) tl = - tl; float ra = .5 * ( ( ga >= gb ? a : b ) + m.a );
		vec2 u = v, l = h ? vec2( uT.x, 0.0 ) : vec2( 0.0, uT.y ); if( h ) u.y += tl * .5; else u.x += tl * .5;
		vec2 u1 = u - l, u2 = u + l; float d1 = L( u1 ) - ra, d2 = L( u2 ) - ra; bool f1 = abs( d1 ) >= g, f2 = abs( d2 ) >= g;
		for( int i = 0; i < 6 && !( f1 && f2 ); i ++ ){ float j = i < 3 ? 1.5 : 3.0; if( !f1 ){ u1 -= l * j; d1 = L( u1 ) - ra; f1 = abs( d1 ) >= g; } if( !f2 ){ u2 += l * j; d2 = L( u2 ) - ra; f2 = abs( d2 ) >= g; } }
		float x1 = h ? v.x - u1.x : v.y - u1.y, x2 = h ? u2.x - v.x : u2.y - v.y, x = min( x1, x2 ); bool benar = ( ( x1 < x2 ? d1 : d2 ) < 0.0 ) != ( m.a - ra < 0.0 );
		float geser = benar ? .5 - x / ( x1 + x2 ) : 0.0, sb = clamp( abs( ( 2.0 * ( n + s + e + w ) + nw + ne + sw + se ) / 12.0 - m.a ) / k, 0.0, 1.0 ); sb = smoothstep( 0.0, 1.0, sb ); geser = max( geser, sb * sb * .55 );
		c = textureLod( t, h ? v + vec2( 0.0, geser * tl ) : v + vec2( geser * tl, 0.0 ), 0.0 ).rgb;
	} else { // pertajam bagian tenang saja, dibatasi supaya tidak ada garis putih
		vec3 r = ( n4.rgb + s4.rgb + e4.rgb + w4.rgb ) * .25; c += clamp( ( c - r ) * uTajam, -.03, .03 ); }
	float g = float( acak( uvec3( gl_FragCoord.xy, uint( uJam ) ) ) & 65535u ) / 65535.0 + float( acak( uvec3( gl_FragCoord.yx, uint( uJam ) + 77u ) ) & 65535u ) / 65535.0 - 1.0; float l = dot( c, vec3( .3, .6, .1 ) );
	o = vec4( c + g * uB * ( .35 + 1.3 * sqrt( max( l, 0.0 ) ) * ( 1.0 - l ) ), 1.0 ); }`;

// ---------- mutu tiap tingkat dan tangga penjaga kelancaran
const ISI = {
  tinggi: { contoh: 4, iris: 3, tapak: 4, sebar: 5, gerak: true, akhir: true, titik: 3.7e6 },
  sedang: { contoh: 4, iris: 2, tapak: 3, sebar: 4, gerak: false, akhir: true, titik: 2.1e6 },
  ringan: { contoh: 4, iris: 0, tapak: 0, sebar: 3, gerak: false, akhir: false, titik: 1.25e6 },
};
// [mutu, skala, perkiraan biaya]. Turun sampai SETENGAH kalau tidak dapat 60 bingkai; lebih rendah dari itu hanya kalau 35 pun tidak dapat
const TANGGA = [['tinggi', 1, 1], ['tinggi', .85, .78], ['sedang', 1, .62], ['sedang', .86, .49], ['sedang', .74, .39], ['ringan', 1, .38], ['ringan', .86, .30], ['ringan', .72, .23], ['ringan', .6, .18]], SETENGAH = 4;

export function buatGambar({ renderer: r, scene, kam, hp, pilihan, mobil, surya }) {
  const g = r.getContext(), langsung = pilihan.langsung, muatAwal = pilihan.mutu; let mutu = pilihan.mutu, paksa = pilihan.dipilih, tingkat = TANGGA.findIndex(a => a[0] === mutu), skala = 1;
  const adaHF = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'));
  r.toneMapping = langsung ? T.CineonToneMapping : T.ReinhardToneMapping;
  // ---------- sasaran dan bahan
  const segi = new T.BufferGeometry(); segi.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const layar = new T.Mesh(segi), S2 = new T.Scene(), K2 = new T.Camera(); layar.frustumCulled = false; S2.add(layar); S2.matrixWorldAutoUpdate = false;
  const bahan = (f, u, defines = {}, v = V, lain = {}) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'precision highp float; precision highp int; in vec3 position; ' + v, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, a]) => [k, { value: a }])), defines, depthTest: false, depthWrite: false, toneMapped: false, ...lain });
  const lukis = (m, sasaran) => { layar.material = m; r.setRenderTarget(sasaran); r.render(S2, K2); };
  const rt = (w, h, type = T.UnsignedByteType, filter = T.LinearFilter) => new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type, depthBuffer: false, minFilter: filter, magFilter: filter, generateMipmaps: false });
  const P4 = new T.Vector4(), Z2 = new T.Vector2(), nadaTeks = T.ShaderChunk.tonemapping_pars_fragment.match(/vec3 CustomToneMapping\([\s\S]*?\n?\treturn[^\n]*\}/)?.[0].replaceAll('toneMappingExposure', '1.0');
  const kotak = [1.35, .9, 2.4, .92, 1.05]; // badan mobil sendiri yang tidak ikut kabur: tengah x, tengah y, setengah panjang, tinggi, lebar
  let R = null, M = null, cw = 1, ch = 1, w = 1, h = 1;
  const buang = () => { if (!R) return; for (const a of Object.values(R).flat()) { a?.depthTexture?.dispose(); a?.dispose(); } R = null; };
  function siapkan() { // ukuran atau mutu berubah
    buang(); const I = ISI[mutu], t = new T.Vector2(1 / w, 1 / h);
    const s = new T.WebGLRenderTarget(w, h, { samples: Math.min(I.contoh, r.capabilities.maxSamples), format: T.RGBAFormat, type: 'UNSIGNED_INT_2_10_10_10_REV', internalFormat: 'RGB10_A2', colorSpace: T.LinearSRGBColorSpace, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); s.isXRRenderTarget = true; // supaya three.js memakai toneMapping di sasaran ini
    s.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); s.depthTexture.minFilter = s.depthTexture.magFilter = T.NearestFilter; s.scissorTest = false;
    R = { s, a: null, b: null, k: null, l: null, c: [] }; if (I.iris) { R.a = rt(w >> 1, h >> 1, T.UnsignedByteType, T.NearestFilter); R.b = rt(w >> 1, h >> 1, T.UnsignedByteType, T.NearestFilter); }
    if (adaHF) for (let i = 0; i < I.sebar; i++) R.c.push(rt(Math.round(w / 4) >> i, Math.round(h / 4) >> i, T.HalfFloatType));
    if (I.akhir) R.l = rt(w, h);
    const D = { tD: s.depthTexture, uP: P4, uZ: Z2 }, kunci = mutu; if (M?.kunci === kunci) { ikat(); return; }
    for (const m of Object.values(M || {})) m.dispose?.();
    M = { kunci, celah: I.iris && bahan(CELAH, { ...D, uT: t, uR: .75 }, { IRIS: I.iris, TAPAK: I.tapak }), rata: bahan(RATA, { t: null }), turun1: bahan(TURUN, { t: null, uT: t }, { PERTAMA: 1, AMBANG: '4.2' }), turun: bahan(TURUN, { t: null, uT: new T.Vector2() }), naik: bahan(NAIK, { t: null, uT: new T.Vector2(), uK: 1 }, {}, V, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true }),
      kabur: bahan(KABUR, { ...D, t: null, uT: t, uF: 0, uJ: 8 }), akhir: bahan(AKHIR, { t: null, uT: t, uJam: 0, uB: .02, uTajam: .35 }) };
    const U = { ...D, t: null, tA: null, tB: null, tK: null, uT: t, uSurya: new T.Vector3(), uWarna: new T.Vector3(...surya.warna), uAspek: 1, uG: 0, uF: 0, uPj: 1.2, uS: .10, uAO: .95, uLama: new T.Matrix4(), uMobil: new T.Matrix4(), uKotak: new T.Vector3(kotak[2], kotak[3], kotak[4]) }, def = { ...(I.iris ? { CELAH: 1 } : {}), ...(R.c.length ? { SEBAR: 1 } : {}), ...(I.gerak ? { GERAK: 1 } : {}), ...(I.akhir ? {} : { TERAKHIR: 1 }) };
    M.gabung = bahan(gabung(nadaTeks), U, def, V_GABUNG); M.gabungF = bahan(gabung(nadaTeks), U, { ...def, FOKUS: 1 }, V_GABUNG); M.gabungF.uniforms = M.gabung.uniforms; ikat(); }
  function ikat() { const t = new T.Vector2(1 / w, 1 / h); for (const m of [M.celah, M.kabur, M.gabung]) if (m) m.uniforms.tD.value = R.s.depthTexture; for (const m of [M.celah, M.turun1, M.kabur, M.akhir, M.gabung]) if (m) m.uniforms.uT.value = t;
    M.turun1.uniforms.t.value = M.kabur.uniforms.t.value = M.gabung.uniforms.t.value = R.s.texture; if (R.a) M.gabung.uniforms.tA.value = R.b.texture; if (R.c[0]) M.gabung.uniforms.tB.value = R.c[0].texture; if (R.l) M.akhir.uniforms.t.value = R.l.texture; }

  function ukur() { const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, hp ? 1.5 : 2); kam.aspect = W / H; kam.updateProjectionMatrix();
    if (langsung) { r.setPixelRatio(k * skala); r.setSize(W, H, false); return; }
    // kanvas dan gambar 3D punya ukuran sendiri; penjaga hanya mengubah yang 3D
    const batas = Math.min(1, Math.sqrt(5e6 / (W * H * k * k))); r.setPixelRatio(k * batas); r.setSize(W, H, false); cw = r.domElement.width; ch = r.domElement.height; const s = skala * Math.min(1, Math.sqrt(ISI[mutu].titik / (cw * ch))); w = Math.max(2, Math.round(cw * s)); h = Math.max(2, Math.round(ch * s)); siapkan(); }

  // ---------- gambar satu bingkai
  const lama = new T.Matrix4(), kini = new T.Matrix4(), pKam = new T.Vector3(), pMobil = new T.Vector3(1e9, 0, 0), v3 = new T.Vector3(), opsi = { gerakKabur: true, butiran: true }; let laju = 0, fokus = 0, fokusTuju = 0, jam = 0, biaya = {};
  function gambar(dt) {
    if (langsung) { r.setRenderTarget(null); r.render(scene, kam); biaya = { calls: r.info.render.calls, tri: r.info.render.triangles, tahap: 0 }; return; }
    r.setRenderTarget(R.s); r.render(scene, kam); biaya = { calls: r.info.render.calls, tri: r.info.render.triangles };
    const I = ISI[mutu], p = kam.projectionMatrix.elements, U = M.gabung.uniforms, ac = r.autoClear; r.autoClear = false; let tahap = 0;
    P4.set(1 / p[0], 1 / p[5], p[8], p[9]); Z2.set(kam.near, kam.far);
    if (M.celah) { lukis(M.celah, R.a); M.rata.uniforms.t.value = R.a.texture; lukis(M.rata, R.b); tahap += 2; }
    if (R.c.length) { lukis(M.turun1, R.c[0]); for (let i = 1; i < R.c.length; i++) { M.turun.uniforms.t.value = R.c[i - 1].texture; M.turun.uniforms.uT.value.set(.5 / R.c[i - 1].width, .5 / R.c[i - 1].height); lukis(M.turun, R.c[i]); }
      for (let i = R.c.length - 1; i > 0; i--) { M.naik.uniforms.t.value = R.c[i].texture; M.naik.uniforms.uT.value.set(1 / R.c[i].width, 1 / R.c[i].height); lukis(M.naik, R.c[i - 1]); } tahap += R.c.length * 2 - 1; }
    // gerak kabur: hanya dari gerak kamera, makin cepat makin terasa, dan mobil sendiri tetap tajam
    if (I.gerak) { kini.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); const v = dt > 0 ? pMobil.distanceTo(mobil.position) / dt : 0; laju += (Math.min(v, 40) - laju) * (1 - Math.exp(-dt * 4)); const loncat = pKam.distanceTo(kam.position) > 2.5; const k = opsi.gerakKabur && !loncat && dt > 0 && dt < .09 ? Math.min(1, Math.max(0, (laju - 4) / 7)) : 0;
      U.uG.value = k * .55 / 60 / Math.max(dt, .004); U.uLama.value.multiplyMatrices(lama, kam.matrixWorld); U.uMobil.value.copy(mobil.matrixWorld).invert().multiply(kam.matrixWorld); U.uMobil.value.premultiply(new T.Matrix4().makeTranslation(-kotak[0], -kotak[1], 0)); lama.copy(kini); pKam.copy(kam.position); pMobil.copy(mobil.position); }
    // matahari di bingkai
    v3.set(...surya.arah).transformDirection(kam.matrixWorldInverse); const depan = -v3.z; if (depan > .05) { const x = (v3.x * p[0] / depan - p[8]) * .5 + .5, y = (v3.y * p[5] / depan - p[9]) * .5 + .5, luar = Math.max(0, -x, x - 1, -y, y - 1); U.uSurya.value.set(x, y, Math.max(0, 1 - luar * 4)); } else U.uSurya.value.set(0, 0, 0);
    U.uPj.value = 1.2 * (1 + .22 * Math.min(1, Math.max(0, (r.toneMappingExposure - 2.2) / .5))); U.uAspek.value = w / h; // di dalam bayangan gedung mata membuka lebih lebar
    if (Math.abs(fokus - fokusTuju) > .001) fokus += (fokusTuju - fokus) * (1 - Math.exp(-Math.max(dt, .008) * 5)); else fokus = fokusTuju;
    if (fokus > .01) { R.k ||= rt(w >> 1, h >> 1, T.HalfFloatType); M.kabur.uniforms.uF.value = fokus; M.kabur.uniforms.uJ.value = kam.position.distanceTo(mobil.position); lukis(M.kabur, R.k); U.tK.value = R.k.texture; tahap++; }
    lukis(fokus > .01 ? M.gabungF : M.gabung, R.l); tahap++; if (R.l) { M.akhir.uniforms.uJam.value = jam = (jam + 1) % 997; M.akhir.uniforms.uB.value = opsi.butiran ? .012 : .004; lukis(M.akhir, null); tahap++; }
    r.setRenderTarget(null); r.autoClear = ac; Object.assign(r.info.render, { calls: biaya.calls, triangles: biaya.tri }); biaya.tahap = tahap; }

  // ---------- penjaga kelancaran: waktu kartu grafis diukur di detik pertama, lalu diawasi terus. Turun cepat, naik pelan, gagal naik = menunggu dua kali lebih lama
  const tq = g.getExtension('EXT_disjoint_timer_query_webgl2'), antre = [], contoh = [], bingkai = []; let berjalan = null, lewat = 0, tenang = 0, tunggu = 6, naikPada = -1e9, detik = 0, tahan = 0;
  const mulaiUkur = () => { if (!tq || antre.length > 3) return; berjalan = g.createQuery(); g.beginQuery(tq.TIME_ELAPSED_EXT, berjalan); };
  const selesaiUkur = () => { if (berjalan) { g.endQuery(tq.TIME_ELAPSED_EXT); antre.push(berjalan); berjalan = null; } while (antre.length && g.getQueryParameter(antre[0], g.QUERY_RESULT_AVAILABLE)) { const q = antre.shift(); if (!g.getParameter(tq.GPU_DISJOINT_EXT)) { const ms = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; if (ms > 0) contoh.push(ms); } g.deleteQuery(q); } };
  const tengah = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  function pindah(i, sebab) { if (i === tingkat) return; const naik = i < tingkat; tingkat = i; mutu = TANGGA[i][0]; skala = TANGGA[i][1]; if (langsung) { mutu = 'ringan'; } ukur(); contoh.length = bingkai.length = 0; tahan = 12; tenang = 0; if (naik) naikPada = detik; if (!paksa && !langsung) tulis(KUNCI_AUTO, mutu); gambar_.catatan = sebab; }
  const boleh = i => i >= 0 && i < TANGGA.length && (langsung ? TANGGA[i][0] === 'ringan' : !paksa || TANGGA[i][0] === mutu);
  function hemat(dt) { detik += dt; if (lewat < 15) { lewat++; contoh.length = 0; return; } if (tahan > 0) { tahan--; contoh.length = 0; return; } bingkai.push(dt * 1000); if (bingkai.length < 40 && !(bingkai.length >= 16 && tengah(bingkai) > 45)) return;
    const f = tengah(bingkai), ms = contoh.length >= 8 ? tengah(contoh) : null, kerja = ms ?? f; bingkai.length = contoh.length = 0;
    // tanpa pengukur, waktu bingkai menempel di jeda layar (16,7 ms), jadi ambangnya sedikit di atasnya
    const terlalu = ms ? ms > 15.5 && f > 18 : f > 19.5, berat = langsung ? f > 37 : ms ? ms > 27 : f > 29, cukup = langsung ? 32 : 27; // HP dan laptop lama cukup 30 bingkai
    let i = tingkat;
    if (terlalu && (tingkat < SETENGAH || berat)) { do { let j = i + 1; while (j < TANGGA.length && !boleh(j)) j++; if (j >= TANGGA.length) break; i = j; } while (kerja * TANGGA[i][2] / TANGGA[tingkat][2] > (i >= SETENGAH ? cukup : 15)); if (detik - naikPada < 12) tunggu = Math.min(240, tunggu * 2); pindah(i, `turun ${kerja.toFixed(1)} ms`); return; }
    if (ms ? ms < 10 : f < 17.6) tenang += f * 40 / 1000; else tenang = 0; let j = tingkat - 1; while (j >= 0 && !boleh(j)) j--; if (j < 0 || tenang < tunggu) return; if (ms && ms * TANGGA[j][2] / TANGGA[tingkat][2] > 13) { tenang = 0; return; } pindah(j, 'naik'); }

  const gambar_ = aktif = {
    ukur, hemat, opsi, get bahan() { return M; }, gambar(dt) { mulaiUkur(); gambar(dt); selesaiUkur(); },
    get mutu() { return mutu; }, get skala() { return skala; }, langsung, muatAwal,
    fokus(v) { fokusTuju = langsung ? 0 : Math.max(0, Math.min(1, v)); return !langsung; },
    kotakMobil(...a) { a.forEach((v, i) => { kotak[i] = v; }); M?.gabung.uniforms.uKotak.value.set(kotak[2], kotak[3], kotak[4]); }, // untuk kendaraan lain, misalnya truk
    setMutu(v) { paksa = MUTU.includes(v); if (paksa && !langsung) { tingkat = TANGGA.findIndex(a => a[0] === v); mutu = v; skala = 1; ukur(); } contoh.length = bingkai.length = 0; tenang = 0; tunggu = 6; return paksa ? v !== muatAwal : false; },
    biaya: () => ({ ...biaya, lebar: langsung ? r.domElement.width : w, tinggi: langsung ? r.domElement.height : h, memoriMB: langsung ? 0 : +((w * h * (ISI[mutu].contoh * 8 + 8 + (R.l ? 4 : 0) + (R.a ? 2 : 0) + .7)) / 1e6).toFixed(0) }),
  };
  addEventListener('resize', ukur); ukur(); return gambar_;
}

// Pantulan di sekitar mobil diambil satu sisi kubus per bingkai supaya tidak tersendat, lalu disaring sekali. Diulang tiap mobil pindah JARAK meter.
const JARAK = { tinggi: 14, sedang: 30, ringan: 1e9 };
export function buatPantulan({ renderer: r, scene, map, mutu, bahan, sembunyi }) {
  const pm = new T.PMREMGenerator(r), cc = new T.WebGLCubeRenderTarget(mutu === 'ringan' ? 128 : 256, { type: T.HalfFloatType }), cu = new T.CubeCamera(.3, 900, cc), kini = new T.Vector3(1e9, 0, 0); let sisi = -1, hasil = null;
  cu.coordinateSystem = r.coordinateSystem; cu.updateCoordinateSystem();
  function satu(i) { const k = cu.children[i], lihat = sembunyi.map(o => o.visible), l = { t: r.getRenderTarget(), n: r.toneMapping }; sembunyi.forEach(o => { o.visible = false; }); cu.updateMatrixWorld(true); map.susun(k); r.toneMapping = T.NoToneMapping; r.setRenderTarget(cc, i); r.render(scene, k); r.setRenderTarget(l.t); r.toneMapping = l.n; sembunyi.forEach((o, j) => { o.visible = lihat[j]; }); }
  function selesai() { cc.texture.mapping = T.CubeReflectionMapping; hasil = pm.fromCubemap(cc.texture, hasil); for (const b of bahan()) if (b.envMap !== hasil.texture) { b.envMap = hasil.texture; b.needsUpdate = true; } }
  return {
    get peta() { return hasil?.texture || null; },
    // sekaligus: dipakai waktu layar muat masih menutup
    penuh(p) { kini.copy(p); cu.position.copy(p).setY(p.y + 1.1); for (let i = 0; i < 6; i++) satu(i); selesai(); sisi = -1; },
    // tiap bingkai, sebelum map.ikut(kamera)
    langkah(p) { if (sisi < 0) { if (!hasil || kini.distanceTo(p) < JARAK[mutu]) return; kini.copy(p); cu.position.copy(p).setY(p.y + 1.1); sisi = 0; } if (sisi < 6) satu(sisi++); else { selesai(); sisi = -1; } },
  };
}
