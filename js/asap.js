// Asap ban: karet yang diputar di tempat sampai panas, ban belakang yang terkunci rem tangan, dan debu waktu ban menggaruk tanah atau rumput.
// Hanya gambar. Banyaknya mengikuti panas dan gosokan ban dari gerak.js, jadi tidak ada tombol asapnya sendiri.
import * as T from 'three';
import { ERTIGA } from './kendaraan.js';
const jepit = v => Math.min(1, Math.max(0, v)), WARNA = { aspal: [.86, .86, .85], tanah: [.52, .43, .33] };  // linier, sekitar seterang beton kena matahari
export function buatAsap(scene, r, hemat) {
  const N = hemat ? 34 : 80, P = Array.from({ length: N }, () => ({ umur: 9, lama: 1 })), g = new T.BufferGeometry(), at = (n, s) => { const a = new T.BufferAttribute(new Float32Array(N * s), s).setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const letak = at('position', 3), rupa = at('rupa', 3), warna = at('warna', 3);  // rupa = besar (m), pekat, putaran
  // gumpalan lembut: beberapa bola kabur bertumpuk, dibuat sekali
  const n = 96, D = new Uint8Array(n * n * 4); let s = 77; const acak = () => (s = s * 16807 % 2147483647) / 2147483647, B = Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, q = .62 * Math.sqrt(i / 26); return [Math.cos(a) * q, Math.sin(a) * q, (.12 + .14 * acak()) * (1.2 - q), .25 + .55 * acak()]; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1; let k = 0; for (const [a, b, j, p] of B) k += p * Math.exp(-((u - a) ** 2 + (v - b) ** 2) / (j * j)); const tepi = jepit((1 - Math.hypot(u, v)) / .3), a = 1 - Math.exp(-k * .95), sisi = 200 + 55 * jepit(.5 - v * .7 + k * .2); D.set([sisi, sisi, sisi, 255 * a * tepi], (y * n + x) * 4); }
  const peta = new T.DataTexture(D, n, n); peta.magFilter = peta.minFilter = T.LinearFilter; peta.needsUpdate = true;
  const bahan = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { peta: { value: peta }, tinggi: { value: 1 } },
    vertexShader: 'attribute vec3 rupa; attribute vec3 warna; uniform float tinggi; varying vec4 vW; varying vec2 vQ; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(900., rupa.x * tinggi * projectionMatrix[1][1] * .5 / max(.3, -p.z)); vW = vec4(warna, rupa.y * smoothstep(.4, 1.8, -p.z)); vQ = vec2(cos(rupa.z), sin(rupa.z)); }',
    fragmentShader: 'uniform sampler2D peta; varying vec4 vW; varying vec2 vQ; void main(){ vec2 q = gl_PointCoord - .5; q = vec2(q.x * vQ.x - q.y * vQ.y, q.x * vQ.y + q.y * vQ.x) + .5; vec4 t = texture2D(peta, q); t.a *= vW.a; if (t.a < .004) discard; gl_FragColor = vec4(vW.rgb * t.r, t.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const O = new T.Points(g, bahan); O.name = 'asap'; O.frustumCulled = false; O.renderOrder = 5; scene.add(O); const ukur = new T.Vector2(); O.onBeforeRender = () => { const t = r.getRenderTarget(); bahan.uniforms.tinggi.value = t ? t.height : r.getDrawingBufferSize(ukur).y; };
  let no = 0, gambar = 0; const sisa = [0, 0, 0, 0];
  const lahir = (x, y, z, vx, vy, vz, besar, pekat, C) => { const p = P[no = (no + 1) % N]; Object.assign(p, { x, y, z, vx, vy, vz, besar, pekat, C, umur: 0, lama: hemat ? 1.1 + Math.random() * .5 : 1.7 + Math.random() * 1.1, q: Math.random() * 6.3, w: (Math.random() - .5) * 1.2 }); };
  return { O, bersih() { for (const p of P) p.umur = 9; }, langkah(m, dt) {
    if (!m.ban || dt <= 0) return; const c = Math.cos(m.t), n = Math.sin(m.t), gD = m.putarD == null ? 0 : m.putarD - m.v, gB = m.putarB == null ? 0 : m.putarB - m.v, geserB = Math.hypot(gB, m.vl), putarB = jepit(((m.panasB || 0) - .3) / .6) * jepit(Math.abs(gB) / 3);  // putarB = ban belakang yang diputar mesin sampai panas (penggerak belakang)
    (m.spek || ERTIGA).RODA.forEach(([f, w], j) => {
      const lunak = m.jenis?.[j]?.lunak || 0, depan = j < 2, geser = depan ? Math.abs(gD) : geserB, kuat = lunak ? .5 * lunak * jepit((geser - 2) / 6) : depan ? jepit((m.panas - .3) / .6) * jepit(geser / 3) : gB ? Math.max(putarB, .45 * jepit((geserB - 3.5) / 7)) : 0;
      if (kuat < .03 || !(m.beban[j] > 200)) return void (sisa[j] = 0); sisa[j] += dt * kuat * (hemat ? 14 : 22); if (sisa[j] > 3) sisa[j] = 3;
      while (sisa[j] >= 1) { sisa[j]--; const a = f - .12 * Math.sign((putarB && !depan ? gB : gD) || 1), x = m.x + a * c - (w + .12 * Math.sign(w)) * n, y = m.y + a * n + (w + .12 * Math.sign(w)) * c, balik = (depan ? -.16 * gD : putarB ? -.16 * gB : .10 * m.v) * (.4 + Math.random()), k = (Math.random() - .3) * 1.5 * Math.sign(w); lahir(x, m.ban[j] + .04, -y, balik * c - k * n, .10 + Math.random() * .30, -(balik * n + k * c), .26 + .22 * Math.random(), (lunak ? .45 : .62) * (.45 + .55 * kuat), lunak ? WARNA.tanah : WARNA.aspal); }
    });
    let hidup = 0; for (const p of P) { if ((p.umur += dt) >= p.lama) continue; const t = p.umur / p.lama, rem = Math.exp(-1.6 * dt); p.vx *= rem; p.vz *= rem; p.vy += (.45 - p.vy) * dt; p.x += (p.vx + .15) * dt; p.y += p.vy * dt; p.z += p.vz * dt; const besar = p.besar * (1 + 4.2 * Math.sqrt(t));
      letak.setXYZ(hidup, p.x, p.y + besar * .30, p.z); rupa.setXYZ(hidup, besar, p.pekat * jepit(t * 9) * (1 - t) ** 1.2, p.q + p.w * p.umur); warna.setXYZ(hidup, ...p.C); hidup++; }
    g.setDrawRange(0, hidup); O.visible = hidup > 0 || gambar++ < 4; if (hidup) letak.needsUpdate = rupa.needsUpdate = warna.needsUpdate = true;  // beberapa gambar pertama tetap tampil walau kosong: programnya disusun waktu memuat, bukan waktu burnout pertama
  } };
}
