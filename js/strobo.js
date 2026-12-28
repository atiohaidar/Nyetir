// Strobo dan tulisan mobil patroli. Lampunya biru semua, sepasang di tiga tempat: di tepi bawah kaca depan (dekat wiper), di celah hitam grill, dan di tepi bawah kaca belakang; bukan sirene di atap. Dipasang lawan.js, letaknya mengikuti badan mobilnya.
// Lampunya menyaru: waktu mati tidak ada yang kelihatan, yang tampak cuma cahayanya. Tiap lampu = garis cahaya di permukaannya, ditambah pendar yang selalu menghadap kamera. Yang kiri dan kanan berkedip bergantian, tiap sisi 1,4 kali per detik: di bawah 3 kali per detik supaya aman untuk yang peka cahaya. Yang meminta gerakan dikurangi (setelan perangkat) mendapat nyala yang tetap
import * as T from 'three';
const TENANG = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, PUTARAN = .72, BIRU = 'vec3( .02, .16, 1. )';
// sumbu model mobil (rupa.js): [x depan, tinggi, z dari tengah, setengah lebar, setengah tinggi, rebah ke belakang (rad), menghadap depan 1 / belakang -1]. Angkanya diukur dari bentuk Ertiga: yang di kaca 1 cm di luar kacanya, yang di grill 8 cm di belakang bilahnya
const LAMPU = [[1.258, 1.135, .26, .16, .030, 1.15, 1], [1.985, .665, .20, .10, .020, 0, 1], [-2.045, 1.20, .26, .16, .026, .46, -1]], LENGKUNG = [.15, 0, .15];  // kacanya melengkung ke samping
export function buatStrobo() {
  const O = new T.Group(), P = []; O.matrixAutoUpdate = false; O.visible = false; O.name = 'strobo';
  const tinggi = { value: 400 };
  for (const sisi of [1, -1]) { const p = [], u = [], x = [], t = [], kuat = { value: 0 };
    for (const [no, [X, Y, Z, l, h, r, d]] of LAMPU.entries()) { const n = p.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(X - d * (Math.sin(r) * h * b + LENGKUNG[no] * a * sisi * l), Y + Math.cos(r) * h * b, Z * sisi + a * l); u.push(a, b); } x.push(n, n + 1, n + 2, n, n + 2, n + 3); t.push(X + d * .09, Y, Z * sisi); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(x);
    const bilah = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { kuat }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: `uniform float kuat; varying vec2 vU; void main() { float x = max( 0., 1. - vU.x * vU.x ), y = max( 0., 1. - vU.y * vU.y ), a = x * y * kuat; if ( a < .01 ) discard; gl_FragColor = vec4( mix( ${BIRU}, vec3( .7, .85, 1. ), smoothstep( .35, .9, x * y ) ), a ); }` }));
    const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute(t, 3));
    const pendar = new T.Points(gp, new T.ShaderMaterial({ uniforms: { kuat, tinggi }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'uniform float tinggi; void main() { vec4 p = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * p; gl_PointSize = max( 7., ( .8 + .014 * -p.z ) * projectionMatrix[1][1] * tinggi * .5 / -p.z ); }',
      fragmentShader: `uniform float kuat; void main() { vec2 q = ( gl_PointCoord - .5 ) * 2.; float r = length( q * vec2( .82, 1.25 ) ), a = pow( max( 0., 1. - r ), 2.6 ) * .85 + pow( max( 0., 1. - length( q * vec2( 1., 9. ) ) ), 2. ) * .35; a *= kuat; if ( a < .01 ) discard; gl_FragColor = vec4( ${BIRU}, a ); }` }));
    for (const m of [bilah, pendar]) { m.frustumCulled = false; m.name = 'strobo'; O.add(m); } pendar.renderOrder = 6; P.push(kuat); }
  let t = 0;
  // letak = matriks badan mobilnya, besar = tinggi kanvas dalam titik
  O.langkah = (nyala, letak, dt, besar) => { O.visible = nyala; if (!nyala) { t = 0; return; } t = (t + dt) % PUTARAN; O.matrix.copy(letak); O.matrixWorldNeedsUpdate = true; tinggi.value = besar; P.forEach((k, i) => { k.value = TENANG ? .75 : (t < PUTARAN / 2) === !i ? 1 : 0; }); };
  return O;
}
// tulisan di badan: putih di pita biru. Warnanya dibaca shader cat lawan.js, jadi menempel persis di lekuk badannya
export function tulisanPatroli() { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#FFF'; g.font = '800 84px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PATROLI', 256, 52, 490); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
// di shader cat: vMobil.r di atas 1.5 = mobil patroli
export const CAT_PATROLI = `if ( vMobil.r > 1.5 ) { vec3 cP = vec3( .78 ); float samping = step( .60, abs( vLetak.z ) ), pita = samping * step( .60, vLetak.y ) * step( vLetak.y, .86 );
	vec2 uP = vec2( ( vLetak.x * sign( vLetak.z ) + 1.0 ) / 2.0, ( vLetak.y - .62 ) / .22 ); float dalam = step( 0., uP.x ) * step( uP.x, 1. ) * step( 0., uP.y ) * step( uP.y, 1. ), huruf = texture2D( petaPatroli, clamp( uP, 0., 1. ) ).r * dalam * samping;
	cP = mix( cP, vec3( .012, .055, .30 ), pita ); diffuseColor.rgb *= mix( cP, vec3( .85 ), huruf ); } else diffuseColor.rgb *= vMobil.rgb;`;
