// Strobo dan tulisan mobil patroli. Lampunya biru semua, sepasang di tiga tempat: di tepi bawah kaca depan (dekat wiper), di celah hitam grill, dan di tepi atas kaca belakang; bukan sirene di atap. Dipasang lawan.js, letaknya mengikuti badan mobilnya.
// Lampunya menyaru: waktu mati tidak ada yang kelihatan, yang tampak cuma cahayanya. Tiap lampu = garis cahaya di permukaannya, ditambah pendar yang selalu menghadap kamera. Yang kiri dan kanan berkedip bergantian, tiap sisi 1,4 kali per detik: di bawah 3 kali per detik supaya aman untuk yang peka cahaya. Yang meminta gerakan dikurangi (setelan perangkat) mendapat nyala yang tetap
import * as T from 'three';
const TENANG = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, PUTARAN = .72, BIRU = 'vec3( .02, .16, 1. )';
// sumbu model mobil (rupa.js): [x depan, tinggi, z dari tengah, setengah lebar, setengah tinggi, rebah ke belakang (rad), menghadap depan 1 / belakang -1]. Angkanya diukur dari bentuk tiap mobil: yang di kaca 1 cm di luar kacanya, yang di grill mengisi lubang di antara kromnya, 2 sampai 5 cm di belakang krom itu
const LAMPU = {  // lalu lengkung kacanya ke samping, dan berapa meter pendarnya di depan lampunya (grill 0: tanpa pendar, supaya yang menyala cuma lubangnya dan kromnya tetap bersih)
  ertiga: [[1.258, 1.135, .26, .16, .030, 1.15, 1, .15], [2.052, .643, .165, .14, .022, 0, 1, 0, 0], [2.052, .728, .165, .14, .017, 0, 1, 0, 0], [-1.925, 1.435, .26, .16, .026, .5, -1, .15]],
  avanza: [[.967, 1.195, .26, .16, .028, .98, 1, .06], [1.885, .734, .175, .125, .030, 0, 1, 0, 0], [-1.902, 1.485, .26, .16, .024, .64, -1, .12]] };
function satuan(lampu, tinggi) {
  const O = new T.Group(), P = O.kuat = []; O.visible = false; O.name = 'strobo';
  for (const sisi of [1, -1]) { const p = [], u = [], x = [], t = [], kuat = { value: 0 };
    for (const [X, Y, Z, l, h, r, d, lengkung, maju = .09] of lampu) { const n = p.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(X - d * (Math.sin(r) * h * b + lengkung * a * sisi * l), Y + Math.cos(r) * h * b, Z * sisi + a * l); u.push(a, b); } x.push(n, n + 1, n + 2, n, n + 2, n + 3); if (maju) t.push(X + d * maju, Y, Z * sisi); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(x);
    const bilah = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { kuat }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: `uniform float kuat; varying vec2 vU; void main() { float x = max( 0., 1. - vU.x * vU.x ), y = max( 0., 1. - vU.y * vU.y ), a = x * y * kuat; if ( a < .01 ) discard; gl_FragColor = vec4( mix( ${BIRU}, vec3( .7, .85, 1. ), smoothstep( .35, .9, x * y ) ), a ); }` }));
    const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute(t, 3));
    const pendar = new T.Points(gp, new T.ShaderMaterial({ uniforms: { kuat, tinggi }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'uniform float tinggi; void main() { vec4 p = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * p; gl_PointSize = max( 7., ( .8 + .014 * -p.z ) * projectionMatrix[1][1] * tinggi * .5 / -p.z ); }',
      fragmentShader: `uniform float kuat; void main() { vec2 q = ( gl_PointCoord - .5 ) * 2.; float r = length( q * vec2( .82, 1.25 ) ), a = pow( max( 0., 1. - r ), 2.6 ) * .85 + pow( max( 0., 1. - length( q * vec2( 1., 9. ) ) ), 2. ) * .35; a *= kuat; if ( a < .01 ) discard; gl_FragColor = vec4( ${BIRU}, a ); }` }));
    for (const m of [bilah, pendar]) { m.frustumCulled = false; m.name = 'strobo'; O.add(m); } pendar.renderOrder = 6; P.push(kuat); }
  return O;
}
export function buatStrobo() {
  const O = new T.Group(), tinggi = { value: 400 }, S = {}; O.matrixAutoUpdate = false; O.visible = false; for (const j in LAMPU) O.add(S[j] = satuan(LAMPU[j], tinggi));
  let t = 0;
  // letak = matriks badan mobilnya, besar = tinggi kanvas dalam titik
  O.langkah = (nyala, letak, dt, besar, jenis) => { O.visible = nyala; if (!nyala) { t = 0; return; } t = (t + dt) % PUTARAN; O.matrix.copy(letak); O.matrixWorldNeedsUpdate = true; tinggi.value = besar; for (const j in S) S[j].visible = j === jenis; (S[jenis]?.kuat || []).forEach((k, i) => { k.value = TENANG ? .75 : (t < PUTARAN / 2) === !i ? 1 : 0; }); };
  return O;
}
// badannya hitam doff, tulisannya putih dengan garis biru tipis di bawahnya. Warnanya dibaca shader cat lawan.js, jadi menempel persis di lekuk badannya
export function tulisanPatroli() { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#FFF'; g.font = '800 84px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PATROLI', 256, 52, 490); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
// di shader cat: vMobil.r di atas 1.5 = mobil patroli
export const CAT_PATROLI = `if ( vMobil.r > 1.5 ) { vec3 cP = vec3( .010, .0105, .0115 ); float samping = step( .60, abs( vLetak.z ) ), pita = samping * step( .575, vLetak.y ) * step( vLetak.y, .60 );
	vec2 uP = vec2( ( vLetak.x * sign( vLetak.z ) + 1.0 ) / 2.0, ( vLetak.y - .62 ) / .22 ); float dalam = step( 0., uP.x ) * step( uP.x, 1. ) * step( 0., uP.y ) * step( uP.y, 1. ), huruf = texture2D( petaPatroli, clamp( uP, 0., 1. ) ).r * dalam * samping;
	cP = mix( cP, vec3( .015, .08, .45 ), pita ); diffuseColor.rgb *= mix( cP, vec3( .85 ), huruf ); } else diffuseColor.rgb *= vMobil.rgb;`;
export const DOFF_PATROLI = 'if ( vMobil.r > 1.5 ) roughnessFactor = .62;';
