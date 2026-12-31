// khusus game: mutu "Super ringan", untuk HP yang kartu grafisnya paling kecil. Yang paling mahal di sana adalah hitungan
// tiap titik layar, jadi hitungannya diganti, bukan cuma ketajamannya diturunkan. Dipasang inti.js kalau enteng: true.
// cahaya langit ke enam arah (dihitung dari gambar langit yang sama, sudah diratakan): menggantikan 2 bacaan peta pantul yang masing-masing 2 ambilan dan banyak hitungan
const KUBUS = `
	vec3 gfKubus( vec3 n ) { vec3 q = n * n; return q.x * ( n.x > 0.0 ? vec3( .635, .606, .547 ) : vec3( .471, .467, .447 ) ) + q.y * ( n.y > 0.0 ? vec3( .802, .807, .787 ) : vec3( .239, .218, .190 ) ) + q.z * ( n.z > 0.0 ? vec3( .756, .707, .618 ) : vec3( .455, .455, .439 ) ); }`;
// satu ambilan bayangan (2 x 2, disaring kartu grafis) dari satu peta saja
export const BAYANG_SUPER = `
#ifdef GF_DAUN
	#define GF_MUNDUR .00065
#else
	#define GF_MUNDUR 0.0
#endif
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	float gfPcf( sampler2DShadow m, vec3 c, float n ) { return texture( m, c ); }
	float gfBayang() {
		vec3 c; vec2 e; float d;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			c = vDirectionalShadowCoord[ i ].xyz; e = abs( c.xy - .5 ); d = max( e.x, e.y );
			if ( d < .49 && c.z > 0.0 && c.z < 1.0 ) { d = textureLod( directionalShadowMap[ i ], vec3( c.xy, c.z - directionalLightShadows[ i ].shadowBias - GF_MUNDUR ), 0.0 ); return d; }
		}
		#pragma unroll_loop_end
		return 1.0; }
#endif`;
// udara: rumusnya sama, tanpa pangkat dan tanpa pendar matahari yang sempit
export const UDARA_SUPER = `
gl_FragColor.rgb = clamp( gl_FragColor.rgb, 0.0, 5.0 );
#ifdef USE_FOG
	{ float gfJ = length( vFogArah ); if ( gfJ > 25.0 ) { vec3 gfD = vFogArah / gfJ; float gfT = gfTebal( gfD, gfJ, cameraPosition.y ), m = .5 + .5 * dot( normalize( gfD.xz + 1e-5 ), normalize( gfPusat.xz ) );
		gl_FragColor.rgb = mix( mix( vec3( .47, .53, .61 ), vec3( .95, .90, .82 ), m * m ) * mix( .64, 1.0, smoothstep( .1, 2.2, gfT ) ), gl_FragColor.rgb, exp( - gfT ) ); } }
#endif`;
// ganti = fungsi pengganti potongan shader dari inti.js
export function pasangSuper(S, ganti) {
  const E = S.envmap_physical_pars_fragment,
    i = E.indexOf('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );');
  if (i < 0) throw new Error('grafis: versi Three.js tidak cocok (pantulan)');
  S.envmap_physical_pars_fragment = E.replace('#ifdef USE_ENVMAP', () => '#ifdef USE_ENVMAP' + KUBUS)
    .replace(
      'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );',
      'vec3 envMapColor = gfKubus( worldNormal );',
    )
    // yang mengilap (cat mobil, kaca) tetap membaca peta pantul, sisanya cukup arah pantulnya
    .replace(
      'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );',
      'vec3 envMapColor; if ( roughness < .32 ) envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness ).rgb; else envMapColor = gfKubus( reflectVec );',
    );
  const L = 'lights_physical_pars_fragment';
  ganti(
    S,
    L,
    'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',
    'if ( material.roughness < .55 ) reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',
  );
  ganti(
    S,
    L,
    'vec3 singleScattering = vec3( 0.0 );\n\tvec3 multiScattering = vec3( 0.0 );',
    'if ( material.roughness >= .55 ) { reflectedLight.indirectSpecular += radiance * material.specularColor * .8; reflectedLight.indirectDiffuse += material.diffuseColor * irradiance * RECIPROCAL_PI; return; }\n\tvec3 singleScattering = vec3( 0.0 );\n\tvec3 multiScattering = vec3( 0.0 );',
  );
}
