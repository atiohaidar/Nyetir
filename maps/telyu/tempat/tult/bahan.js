// Bahan dan shader untuk menara, lahan, dan bidang jauh (mats).
// Cara pakai: buatBahan(bersama), dipanggil berurutan oleh index.js.
// Mengubah isi shader harus menaikkan kunci di beri().

export function buatBahan(bersama) {
  const {
    T,
    petaPantul,
    O,
    gambar,
    tRinci,
    tPanel,
    tRing,
    tKaca,
    tKacaN,
    tPita,
    tKisi,
    tKusam,
    tAneka,
    tJaring,
    tAsrama,
    tAtap,
    tLahan,
    tJauh,
  } = bersama;

  const std = o => new T.MeshStandardMaterial(o),
    beri = (m, nama, f) => {
      const l = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => {
        l?.call(m, s, r);
        f(s);
      };
      const k = m.customProgramCacheKey?.bind(m);
      m.customProgramCacheKey = () => nama;
      return m;
    };
  const kacaS = o => {
    const m = std({ vertexColors: true, metalness: 1, envMap: petaPantul, ...o });
    m.userData.pantul = true;
    return beri(m, 'tultkaca2' + o.roughness, s => {
      // kaca dilihat dari bawah memantulkan langit di atas asrama: pita gelap jadi biru kehijauan (f2); dilihat datar ke barat lebih gelap (b24)
      if (o.roughness < 0.05)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
#ifdef USE_FOG
            {
              float nk = smoothstep( .02, .30, normalize( vFogArah ).y ), gk = 1.0 - smoothstep( .03, .16,
                diffuseColor.g );
              diffuseColor.rgb = diffuseColor.rgb * mix( vec3( .84, .80, .78 ), mix( vec3( .56, .54, .52 ), vec3( .74,
                .86, .78 ), gk ), nk ) + ( vec3( .004, .008, .006 ) * nk + vec3( .003, .010,
                .007 ) * ( 1.0 - nk ) ) * gk;
            }
#endif`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          'float kacaA = clamp( ( sampledDiffuseColor.a - .6 ) * 2.5, 0.0, 1.0 );\n\tfloat roughnessFactor = mix( .6, roughness, smoothstep( .1, .5, kacaA ) );',
        )
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * kacaA;');
    });
  };
  const teduhS = (m, nama) =>
    beri(m, nama, s => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vTd;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTd = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTd;').replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
          {
            float tD = ( 1.0 - smoothstep( 34.9, 35.2, distance( vTd.xz, vec2( ${O[0]}, ${O[1]} ) ) ) )
              * step( vTd.y, 4.76 ) * step( 27.0, distance( vTd.xz, vec2( ${O[0]}, ${O[1]} ) ) );
            float tK = mix( 1.0, mix( .66, .40, smoothstep( .3, 4.6, vTd.y ) ), tD );
            reflectedLight.indirectDiffuse *= tK;
            reflectedLight.directDiffuse *= tK;
            reflectedLight.indirectSpecular *= tK;
            reflectedLight.directSpecular *= tK;
          }`,
      );
    });
  const TANAH = `uniform sampler2D tTanah;
    varying vec2 vLh;
    vec3 tnh( vec2 p ) {
      vec3 a = texture2D( tTanah, p / 23.0 ).rgb, b = texture2D( tTanah, vec2( p.y * .83 + p.x * .56,
        p.y * .56 - p.x * .83 ) / 61.0 ).rgb, c = texture2D( tTanah, vec2( p.x * .94 - p.y * .34,
        p.x * .34 + p.y * .94 ) / 190.0 ).rgb;
      return clamp( .5 + ( a - .5 ) * .85 + ( b - .5 ) * .75 + ( c - .5 ) * .6, 0.0, 1.0 );
    }
    // c = warna dari peta, hj = seberapa hijau, k = kekuatan rincian
    vec3 semakin( vec3 c, vec3 t, float hj, float k ) {
      float a = mix( t.g, t.r, hj );
      vec3 gelap = mix( vec3( .52, .50, .50 ), vec3( .34, .44, .40 ), hj ), terang = mix( vec3( 1.46, 1.42, 1.36 ),
        vec3( 1.95, 1.72, 1.30 ), hj );
      return c * mix( vec3( 1.0 ), mix( gelap, terang, a ), k );
    }`;
  const tanahS = (m, nama, isi) =>
    beri(m, nama, s => {
      s.uniforms.tTanah = { value: gambar.tanah };
      s.uniforms.tRinci = { value: tRinci };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vLh;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLh = position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D tRinci;\n' + TANAH)
        .replace('#include <map_fragment>', isi);
    });
  const lahanS = m =>
    tanahS(
      m,
      'tultlahan5',
      `#include <map_fragment>
        {
          float rJ = clamp( ( sampledDiffuseColor.a - .4 ) / .6, 0.0, 1.0 );
          vec4 rA = texture2D( tRinci, vLh / 1.9 ), rB = texture2D( tRinci, vec2( vLh.y, - vLh.x ) / 8.3 ),
            rC = texture2D( tRinci, vLh / 31.0 );
          vec3 tn = tnh( vLh );
          float rH = mix( .45 + 1.1 * mix( rA.g, rB.g, .35 ), .62 + .76 * rA.r, rJ );
          diffuseColor.rgb *= rH * ( .80 + .40 * rB.b );
          diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 1.04, .99, .87 ), vec3( .88, 1.0, .80 ), smoothstep( .36,
            .62, rC.b * .55 + rB.b * .45 ) ), rJ * .55 );
          diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 1.06, 1.12, .64 ), rJ );
          diffuseColor.rgb = semakin( diffuseColor.rgb, tn, smoothstep( -.10, .22,
            ( diffuseColor.g - diffuseColor.r ) / max( diffuseColor.g, .01 ) ), mix( .30, .92, rJ ) );
	{
            float cL = dot( diffuseColor.rgb, vec3( .2126, .7152, .0722 ) );
            diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.04, 1.0, .86 ) * cL, .5 * smoothstep( -.04, .22,
              ( diffuseColor.r - diffuseColor.g ) / max( diffuseColor.r, .01 ) ) );
          } // rumput kering itu cokelat kusam, bukan jingga
	diffuseColor.a = 1.0;
        }`,
    );
  const jauhS = m =>
    tanahS(
      m,
      'tultjauh3',
      `{
          vec3 tn = tnh( vLh ), tk = texture2D( tTanah, vLh / 7.0 ).rgb;
          vec4 rC = texture2D( tRinci, vLh / 43.0 );
          float dk = clamp( 260.0 / max( 90.0, length( vLh - vec2( -25.0, -30.0 ) ) ), 0.0, 1.0 );
          vec4 sampledDiffuseColor = texture2D( map, vMapUv + ( tk.rg - .5 ) * vec2( .0045, .007 ) * dk );
          diffuseColor.rgb *= sampledDiffuseColor.rgb;
          float al = sampledDiffuseColor.a, sw = 1.0 - smoothstep( .54, .68, al ), kr = smoothstep( .80, .95, al ),
            hj = smoothstep( -.12, .20, ( diffuseColor.g - diffuseColor.r ) / max( diffuseColor.g, .01 ) );
          vec3 sm = semakin( diffuseColor.rgb, tn, hj, .95 ), sa = diffuseColor.rgb * mix( vec3( .62, .72, .60 ),
            vec3( 1.42, 1.28, 1.20 ), texture2D( tTanah, vec2( vLh.x * .996 + vLh.y * .087,
            vLh.y * .996 - vLh.x * .087 ) / 17.0 ).b * .7 + rC.b * .3 ), kd = diffuseColor.rgb * ( .66 + .68 * tn.g );
          {
            float hz = dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ), hs = smoothstep( .30, .56, tn.g * .6 + rC.b * .4 );
            sm = mix( sm, hz * vec3( .78, .95, .42 ) * mix( .50, 1.35, tn.r ), ( 1.0 - hj ) * hs * .8 );
          }
          diffuseColor.rgb = mix( mix( sm, sa, sw ) * mix( vec3( 1.0 ), vec3( 1.12, .97, .95 ), hj ), kd,
            kr ) * ( .80 + .40 * rC.b );
          diffuseColor.a = 1.0;
        }`,
    );
  const mats = {
    putih: teduhS(std({ map: tPanel, vertexColors: true, roughness: 0.55 }), 'tultputih'),
    gelang: teduhS(std({ map: tRing, vertexColors: true, roughness: 0.62 }), 'tultgelang'),
    kaca: kacaS({ map: tKaca, normalMap: tKacaN, normalScale: new T.Vector2(0.0625, 0.0625), roughness: 0.03 }),
    pita: kacaS({ map: tPita, roughness: 0.1, metalness: 0.4 }),
    kisi: std({ map: tKisi, vertexColors: true, roughness: 0.6 }),
    polos: teduhS(std({ map: tKusam, vertexColors: true, roughness: 0.82 }), 'tultpolos'),
    aneka: std({ map: tAneka, vertexColors: true, roughness: 0.85 }),
    jaring: std({ map: tJaring, vertexColors: true, roughness: 0.95, transparent: true, side: T.DoubleSide }),
    asrama: std({ map: tAsrama, color: new T.Color(0.8, 0.785, 0.765), vertexColors: true, roughness: 0.78 }),
    genteng: std({ map: tAtap, vertexColors: true, roughness: 0.8 }),
    lahan: lahanS(std({ map: tLahan, roughness: 0.97 })),
    jauh: jauhS(std({ map: tJauh, roughness: 1, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 })),
  };

  Object.assign(bersama, { mats, std, beri });
}
