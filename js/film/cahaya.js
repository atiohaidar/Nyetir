// Waktu di film: terang (bawaan), sore, senja, malam. Peta aslinya selalu pagi cerah; di sini cahayanya diwarnai ulang di shader, tanpa mengubah maps/telyu.
// Arah mataharinya tetap (rendah, 29 derajat), jadi bayangannya sama panjang di semua waktu. Malamnya: cahaya bulan, langit berbintang, lampu jalan, lampu mobil, dan pantulan strobo.
// titipkan() dipanggil SEBELUM dunia dibuat: potongan shader Three.js diberi nilai suasana. Nilainya 1 semua kalau terang, jadi gambarnya sama persis dengan di game.
import * as T from 'three';
import { rapat } from './jalan.js'; import { letakDi } from './kamera.js';
const LAMPU = 26, nol = n => new Float32Array(n), isi = (a, v) => { a.set(v); return a; };
// surya = cahaya langsung, langit = cahaya teduh, udara = kabut dan cakrawala, puncak dan kaki = warna langit (linier), pendar = di sekitar matahari atau bulan, awan = sekuat apa awannya, malam = 0 sampai 1 (lampu dan bintang)
const SUASANA = {
  terang: null,
  sore: { surya: [1.45, .80, .30], langit: [.80, .62, .58], udara: [1.02, .72, .44], puncak: [.20, .30, .50], kaki: [1.05, .62, .30], pendar: [1.9, .95, .32], awan: 1, malam: 0, sinar: true },
  senja: { surya: [.20, .13, .11], langit: [.20, .24, .37], udara: [.36, .29, .36], puncak: [.035, .070, .19], kaki: [.62, .32, .20], pendar: [1.1, .36, .14], awan: .8, malam: .75, sinar: false },
  malam: { surya: [.040, .056, .100], langit: [.085, .110, .185], udara: [.045, .062, .110], puncak: [.005, .009, .024], kaki: [.032, .046, .085], pendar: [.10, .12, .16], awan: .35, malam: 1, sinar: false } };
const U = { fsSurya: { value: nol(3).fill(1) }, fsLangit: { value: nol(3).fill(1) }, fsUdara: { value: nol(3).fill(1) }, fsPuncak: { value: nol(3) }, fsKaki: { value: nol(3) }, fsPendar: { value: nol(3) }, fsCuaca: { value: nol(2) } /* x kabut, y hujan */, fsAtur: { value: nol(4) } /* x malam, y banyak lampu, z suasana menyala (2 = langitnya tetap langit asli), w awan */, fsLetak: { value: nol(LAMPU * 4) } /* x y z jangkauan */, fsArah: { value: nol(LAMPU * 4) } /* arah, cos kerucut (-2 = ke segala arah) */, fsWarna: { value: nol(LAMPU * 4) } };
const SERAGAM = `uniform vec3 fsSurya, fsLangit, fsUdara; uniform vec4 fsAtur; uniform vec2 fsCuaca;\n`, MULAI = '// fs-suasana\n';
// langit dan udara yang jauh ikut diwarnai
const udara = s => s.includes(MULAI) ? s : s.replace('return gfHambur( normalize( vec3( d.x, 0.0, d.z ) ) )', 'return fsUdara * gfHambur( normalize( vec3( d.x, 0.0, d.z ) ) )');
const sisip = { fog_pars_fragment: s => s.includes('gfHambur') && !s.includes(MULAI) ? `#ifdef USE_FOG\n${MULAI}${SERAGAM}uniform vec4 fsLetak[ ${LAMPU} ], fsArah[ ${LAMPU} ], fsWarna[ ${LAMPU} ];\n#endif\n` + udara(s) : s,
  opaque_fragment: s => s.includes('vFogArah') && !s.includes(MULAI) ? `${MULAI}#ifdef USE_FOG
  if ( fsAtur.z > .5 ) {
#ifdef STANDARD
    vec3 fsL = reflectedLight.directDiffuse + reflectedLight.directSpecular, fsT = reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular, fsE = vec3( 0.0 ), fsK = vec3( 0.0 );
    vec3 fsW = cameraPosition + vFogArah, fsN = inverseTransformDirection( normal, viewMatrix ), fsV = - normalize( vFogArah ); float fsB = fsCuaca.y * smoothstep( .85, .97, fsN.y ), fsR = mix( material.roughness, .16, fsB ); // aspal basah waktu hujan: lebih gelap dan memantul
    for ( int i = 0; i < ${LAMPU}; i ++ ) {
      if ( float( i ) >= fsAtur.y ) break;
      vec3 q = fsLetak[ i ].xyz - fsW; float d = length( q ), a = max( 0.0, 1.0 - d / fsLetak[ i ].w );
      if ( a <= 0.0 ) continue;
      q /= max( d, .05 ); float k = fsArah[ i ].w < -1.5 ? 1.0 : smoothstep( fsArah[ i ].w, mix( fsArah[ i ].w, 1.0, .6 ), dot( - q, fsArah[ i ].xyz ) );
      vec3 w = fsWarna[ i ].rgb * a * a * k / ( 1.0 + d * d * fsWarna[ i ].w );
      fsE += w * clamp( .22 + .78 * dot( fsN, q ), 0.0, 1.0 ); // sedikit melingkar: pantulan dari sekelilingnya
      fsK += w * pow( max( dot( fsN, normalize( q + fsV ) ), 0.0 ), mix( 260.0, 12.0, fsR ) ) * mix( .9, .03, smoothstep( .05, .6, fsR ) );
    }
#if ! defined( GF_MULUS ) && ! defined( GF_DAUN ) && ! defined( USE_ALPHATEST ) && ! defined( ALPHA_TO_COVERAGE ) && ! defined( USE_ALPHAHASH )
    // jendela gedung: kaca yang gelap dan licin, sebagian ruangannya menyala
    if ( fsAtur.x > .1 && abs( fsN.y ) < .25 && material.roughness < .45 && dot( diffuseColor.rgb, vec3( .333 ) ) < .16 && diffuseColor.b < diffuseColor.r * 1.8 + .02 ) { vec2 u = vec2( dot( fsW, normalize( vec3( - fsN.z, 0.0, fsN.x ) + 1e-5 ) ) / 3.7, fsW.y / 3.45 ), g = floor( u ); float b = fract( sin( dot( g, vec2( 41.3, 289.1 ) ) + floor( dot( fsN.xz, vec2( 3.1, 5.7 ) ) ) ) * 7531.7 );
      fsK += step( .66, b ) * mix( vec3( .62, .42, .20 ), vec3( .50, .54, .52 ), step( .9, b ) ) * ( .45 + .55 * fract( b * 91.7 ) ) * ( .7 + .3 * fract( u.y ) ) * fsAtur.x; }
#endif
    outgoingLight = max( outgoingLight - fsL - fsT - totalEmissiveRadiance, vec3( 0.0 ) ) * fsLangit + fsL * fsSurya + fsT * fsLangit + totalEmissiveRadiance + diffuseColor.rgb * fsE * .318 + fsK;
    outgoingLight = outgoingLight * ( 1.0 - .34 * fsB ) + fsUdara * vec3( .50, .55, .61 ) * fsB * ( .03 + .45 * pow( 1.0 - max( dot( fsN, fsV ), 0.0 ), 5.0 ) );
#else
    outgoingLight *= fsLangit;
#endif
  }
#endif\n` + s.replace('mix( mix( vec3( .47, .53, .61 )', 'mix( fsUdara * mix( vec3( .47, .53, .61 )') + `\n#ifdef USE_FOG\n if ( fsCuaca.x > 0.0 ) { float j = length( vFogArah ); gl_FragColor.rgb = mix( gfWarnaUdara( vFogArah / max( j, 1e-4 ), 9.0 ), gl_FragColor.rgb, exp( - j * fsCuaca.x * .035 ) ); }\n#endif\n` : s };
export function titipkan() {
  for (const k in sisip) { let v = T.ShaderChunk[k]; Object.defineProperty(T.ShaderChunk, k, { configurable: true, enumerable: true, get: () => T.ShaderChunk.fog_fragment === '' ? sisip[k](v) : v /* grafis/inti.js masih menyusunnya: jangan diubah dulu */, set: b => { v = b; } }); }
  for (const l of Object.values(T.ShaderLib)) if (l.uniforms?.fogDensity) Object.assign(l.uniforms, { fsSurya: U.fsSurya, fsLangit: U.fsLangit, fsUdara: U.fsUdara, fsAtur: U.fsAtur, fsCuaca: U.fsCuaca, fsLetak: U.fsLetak, fsArah: U.fsArah, fsWarna: U.fsWarna });
}
// pendar di lensa lampunya sendiri: titik yang selalu menghadap kamera
function buatPendar(scene) { const N = 90, g = new T.BufferGeometry(), at = (n, s) => { const a = new T.BufferAttribute(nol(N * s), s).setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }, p = at('position', 3), w = at('warna', 3), b = at('besar', 1), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, uniforms: { tinggi: { value: 1 }, encer: { value: 1 } },
    vertexShader: 'attribute vec3 warna; attribute float besar; uniform float tinggi; varying vec3 vW; void main() { vec4 p = modelViewMatrix * vec4( position, 1. ); vW = warna; gl_Position = projectionMatrix * p; vec4 m = projectionMatrix * vec4( p.xy, p.z + min( .35, - p.z * .3 ), 1. ); gl_Position.z = m.z / m.w * gl_Position.w; gl_PointSize = clamp( besar * projectionMatrix[ 1 ][ 1 ] * tinggi * .5 / max( .3, - p.z ), 2., 400. ); }',
    fragmentShader: 'varying vec3 vW; uniform float encer; void main() { float r = length( gl_PointCoord - .5 ) * 2., a = pow( max( 0., 1. - r ), 3. ) * .55 + smoothstep( .26, .10, r ); if ( a < .004 ) discard; gl_FragColor = vec4( vW * a * encer, 1. ); }' }), O = new T.Points(g, m); O.frustumCulled = false; O.visible = false; O.renderOrder = 6; O.name = 'pendar film'; scene.add(O);
  return { O, isi(L, tinggi) { let n = 0; for (const q of L) { if (n >= N) break; p.setXYZ(n, ...q.p); w.setXYZ(n, ...q.w); b.setX(n++, q.b); } g.setDrawRange(0, n); p.needsUpdate = w.needsUpdate = b.needsUpdate = true; m.uniforms.tinggi.value = tinggi; } }; }

export function buatCahaya({ scene, map, K, mutu }) {
  const pendar = buatPendar(scene), langit = map.cahaya.langit.material; let kini = null, nama = 'terang', sinarLama = true, tambahan = [];
  { // kubah langit: warnanya dihitung ulang, bentuk awan dan gununya tetap dari peta
    const f = langit.fragmentShader, akhir = /c = mix\( gfWarnaUdara\( d, 9\.0 \), c, smoothstep\( - \.005, \.03, d\.y \) \);/; if (!akhir.test(f) || !f.includes('void main()')) throw Error('shader langitnya berubah; js/film/cahaya.js perlu disesuaikan');
    langit.fragmentShader = `${MULAI}${SERAGAM}uniform vec3 fsPuncak, fsKaki, fsPendar;\n float fsAcak( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }\n` + udara(f).replace(akhir, m => `if ( fsAtur.z > .5 && fsAtur.z < 1.5 ) {
      float y = max( d.y, 0.0 ), l = dot( c, vec3( .2126, .7152, .0722 ) ), aw = smoothstep( .78, 1.15, c.r / max( c.b, .01 ) ) * smoothstep( .05, .25, y ) * fsAtur.w * ( 1.0 - .8 * smoothstep( .9, 1.0, s ) );
      vec3 n = mix( fsKaki, fsPuncak, 1.0 - exp( - y * 4.2 ) ) * mix( .55, 1.0, .5 + .5 * dot( normalize( d.xz + 1e-5 ), normalize( gfPusat.xz ) ) );
      n = mix( n, ( fsKaki * .75 + fsPuncak ) * clamp( l, .4, 1.5 ), aw * .7 ) + fsPendar * ( .45 * pow( s, 9.0 ) + .8 * pow( s, 60.0 ) );
      if ( fsAtur.x > .9 ) { n += vec3( .78, .84, .95 ) * smoothstep( .99978, .99986, s ) * 1.6;
        vec3 g = floor( d * 190.0 ), u = fract( d * 190.0 ) - .5; float b = fsAcak( g ); n += vec3( .8, .88, 1.0 ) * step( .9965, b ) * smoothstep( .34, .05, length( u ) ) * fract( b * 7919.0 ) * .9 * smoothstep( .04, .35, y ) * ( 1.0 - aw ); }
      else n += fsPendar * 4.0 * smoothstep( .99985, .99997, s ) * ( 1.0 - fsAtur.x );
      c = n; }
      if ( fsAtur.z > .5 ) { float y = max( d.y, 0.0 ); vec3 u = gfWarnaUdara( d, 9.0 ); c = mix( c, mix( u, vec3( dot( u, vec3( .333 ) ) ), .6 ) * mix( .95, .62, smoothstep( 0.0, .7, y ) ), min( 1.0, fsCuaca.y * 1.6 ) ); c = mix( c, u, min( 1.0, fsCuaca.x * 1.6 ) * exp( - y * 2.5 * ( 1.2 - fsCuaca.x ) ) ); }\n ` + m); Object.assign(langit.uniforms, U); langit.needsUpdate = true;
  }
  // ---------- lampu jalan: ditaruh di tiang atau pohon yang berdiri di pinggir jalan, paling rapat 24 m. Dihitung sekali per petak 60 m
  const petak = new Map(); function lampuJalan(i, j) { const k = i * 1009 + j; let L = petak.get(k); if (L) return L; petak.set(k, L = []); const calon = [], kena = new Set(), N = 600, di = (a, b) => K.petak(i * 60 + a * .1 + .05, j * 60 + b * .1 + .05) === 2;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { if (!di(a, b) || kena.has(a * N + b)) continue; let n = 0, tebal = false; for (let u = -1; u <= 4 && !tebal; u++) for (let v = -3; v <= 3; v++) if (di(a + u, b + v)) { kena.add((a + u) * N + b + v); if (++n > 14) { tebal = true; break; } } /* yang tebal tembok atau pagar */ if (tebal) continue; const x = i * 60 + a * .1 + .1, y = j * 60 + b * .1 + .05, r = rapat(x, y, 5); if (r && r.jauh > .6) calon.push([x, y, r.titik, n * .25 + Math.abs(r.jauh - 2)]); } calon.sort((a, b) => a[3] - b[3]); // tiang lampu lebih ramping daripada batang pohon
    for (const [x, y, t] of calon) { if (L.some(q => Math.hypot(q.x - x, q.y - y) < 24)) continue; const d = Math.hypot(t[0] - x, t[1] - y) || 1, g = Math.min(1.5, d); L.push({ x: x + (t[0] - x) / d * g, y: y + (t[1] - y) / d * g, z: K.tinggi(t[0], t[1]) + 6.25 }); } return L; }
  const dekat = (x, y) => { const o = []; for (let i = Math.floor((x - 75) / 60); i <= Math.floor((x + 75) / 60); i++) for (let j = Math.floor((y - 75) / 60); j <= Math.floor((y + 75) / 60); j++) o.push(...lampuJalan(i, j)); return o.map(q => ({ ...q, d: Math.hypot(q.x - x, q.y - y) })).filter(q => q.d < 75).sort((a, b) => a.d - b.d).slice(0, 12); };
  const tigaD = (x, y, z) => [x, z, -y]; let rem = {};
  return {
    get nama() { return nama; }, warnaiAsap(O) { const m = O.material; if (m.fragmentShader.includes('fsLangit')) return; m.fragmentShader = m.fragmentShader.replace('uniform sampler2D peta;', 'uniform sampler2D peta; uniform vec3 fsLangit;').replace('vW.rgb * t.r', 'vW.rgb * t.r * fsLangit'); m.uniforms.fsLangit = U.fsLangit; m.needsUpdate = true; },
    set tambahan(v) { tambahan = v; }, get asli() { return !kini; },
    // kabut dan hujan, 0 sampai 1, boleh di waktu mana pun. Hujan menutup matahari dan mengaburkan kejauhan
    pilih(n, { kabut = 0, hujan = 0 } = {}) { nama = n || 'terang'; kini = SUASANA[nama]; rem = {}; if (kabut || hujan) { const q = kini || { surya: [1, 1, 1], langit: [1, 1, 1], udara: [1, 1, 1], puncak: [0, 0, 0], kaki: [0, 0, 0], pendar: [0, 0, 0], awan: 1, malam: 0, sinar: true, langitAsli: true }, s = Math.min(1, hujan * 1.5); kini = { ...q, surya: q.surya.map(v => v * (1 - .85 * s) * (1 - .35 * kabut)), langit: q.langit.map((v, i) => v * (1 - [.3, .25, .18][i] * s)), udara: q.udara.map((v, i) => v * (1 - [.3, .25, .2][i] * s)), pendar: q.pendar.map(v => v * (1 - s)), sinar: q.sinar && hujan < .2, kabut: Math.min(1, kabut + hujan * .12), hujan }; } const sinar = kini ? kini.sinar : true; if (map.cahaya.pasca && sinar !== sinarLama) { sinarLama = sinar; map.cahaya.olah(sinar ? mutu : { ...mutu, berkas: false }); } },
    // selama f suasananya menyala; di luar itu petanya kembali terang, supaya peta pantul mobilnya tidak digelapkan dua kali
    dengan(f, { mati = false } = {}) { if (!kini || mati) return f(); const q = map.cahaya.pasca ? 1 - .3 * kini.malam : 1, k = a => a.map(v => v * q); isi(U.fsSurya.value, k(kini.surya)); isi(U.fsLangit.value, k(kini.langit)); isi(U.fsUdara.value, k(kini.udara)); isi(U.fsPuncak.value, k(kini.puncak)); isi(U.fsKaki.value, k(kini.kaki)); isi(U.fsPendar.value, k(kini.pendar)); U.fsAtur.value[0] = kini.malam; U.fsAtur.value[2] = kini.langitAsli ? 2 : 1; U.fsAtur.value[3] = kini.awan; U.fsCuaca.value[0] = kini.kabut || 0; U.fsCuaca.value[1] = kini.hujan || 0; pendar.O.visible = kini.malam > 0; try { return f(); } finally { for (const n of ['fsSurya', 'fsLangit', 'fsUdara']) U[n].value.fill(1); U.fsAtur.value[2] = 0; U.fsCuaca.value.fill(0); pendar.O.visible = false; } },
    // lampu untuk satu gambar: lampu jalan di sekitar, lampu depan dan belakang semua kendaraan, strobo polisi
    susun(h, R, aktor, tinggi) { if (!kini?.malam) { U.fsAtur.value[1] = 0; return; } const L = [], G = [], m = kini.malam; const depan = [h.lihat[0] - h.mata[0], h.lihat[1] - h.mata[1]], l = Math.hypot(...depan) || 1, px = h.mata[0] + depan[0] / l * 24, py = h.mata[1] + depan[1] / l * 24;
      for (const q of aktor) { const p = letakDi(R, q.id, h.t), lalu = letakDi(R, q.id, h.t - .12), c = Math.cos(p.t), s = Math.sin(p.t), ke = (f, w, z) => tigaD(p.x + f * c - w * s, p.y + f * s + w * c, p.z + z), motor = q.P.jenis === 'motor', truk = q.P.jenis === 'truk', P = p.panjang / 2, z = truk ? 1 : motor ? .95 : .68, w = motor ? 0 : truk ? .95 : .6, hadap = tigaD(c * .998, s * .998, -.06), ngerem = h.t > .12 && lalu.v - p.v > .18 || Math.abs(p.v) < .25;
        L.push({ p: ke(P + .15, 0, z), r: 42, a: [...hadap, motor ? .90 : .84], w: [6 * m, 5.4 * m, 4.5 * m], e: .006 }); const kv = [h.mata[0] - p.x, h.mata[1] - p.y], kd = Math.hypot(...kv) || 1, muka = (kv[0] * c + kv[1] * s) / kd;
        for (const e of motor ? [0] : [1, -1]) { const a = Math.max(0, muka) ** .7, b = Math.max(0, -muka) ** .5; if (a > .05) G.push({ p: ke(P - .1, e * w, z), w: [a, a * .93, a * .78], b: .5 + .9 * a }); if (b > .05 && !truk) G.push({ p: ke(-P + .05, e * (w + .05), motor ? .8 : .9), w: ngerem ? [1.0 * b, .05 * b, .03 * b] : [.5 * b, .02 * b, .015 * b], b: ngerem ? .75 : .42 }); }
        if (!truk) L.push({ p: ke(-P - .3, 0, .7), r: 6, a: [0, 0, 0, -2], w: ngerem ? [1.1 * m, .06, .04] : [.35 * m, .02, .01], e: .2 }); if (q.sirine && q.P.patroli) { const f = h.t / .76 * 2 * Math.PI, a = Math.max(0, Math.sin(f)) ** .7, b = Math.max(0, -Math.sin(f)) ** .7; for (const [e, k] of [[1, a], [-1, b]]) L.push({ p: ke(.4, e * 1.3, 1.5), r: 20, a: [0, 0, 0, -2], w: [.05 * k * m, .28 * k * m, 1.7 * k * m], e: .03 }); } }
      for (const q of tambahan) { L.push({ p: q.p, r: q.r, a: [0, 0, 0, -2], w: q.w.map(v => v * 5 * m), e: .02 }); G.push({ p: q.p, w: q.w.map(v => v * m), b: 1 }); }
      L.sort((a, b) => Math.hypot(a.p[0] - px, a.p[2] + py) - Math.hypot(b.p[0] - px, b.p[2] + py)); L.length = Math.min(L.length, LAMPU - 10); for (const q of dekat(px, py)) { const k = 1 - Math.max(0, (q.d - 55) / 20); G.push({ p: tigaD(q.x, q.y, q.z), w: [k, k * .72, k * .36], b: 1.3 }); if (L.length < LAMPU) L.push({ p: tigaD(q.x, q.y, q.z), r: 19, a: [0, 0, 0, -2], w: [9 * k * m, 6.1 * k * m, 3.1 * k * m], e: .012 }); }
      L.forEach((q, i) => { U.fsLetak.value.set([...q.p, q.r], i * 4); U.fsArah.value.set(q.a, i * 4); U.fsWarna.value.set([...q.w, q.e], i * 4); }); U.fsAtur.value[1] = L.length; pendar.isi(G, tinggi); } };
}
