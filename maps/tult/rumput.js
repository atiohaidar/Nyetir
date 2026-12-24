// Rumput tegak di dekat kamera: rumpun kecil di lantai jenis rumput (ground.js jenis 5), ditata ulang tiap kamera pindah 2,5 m.
// Letaknya dihitung dari koordinat petak, jadi rumpun yang sama selalu di tempat yang sama; mengecilnya di kejauhan diurus shader (daunfoto.js).
import { GEDUNG } from './asrama.js';
const PELAT = GEDUNG.map(([x, z, r]) => [x, z, Math.cos(r), Math.sin(r)]), diPelat = (x, z) => PELAT.some(([a, b, c, s]) => { const X = x - a, Z = z - b; return Math.abs(X * c - Z * s) < 9 && Math.abs(X * s + Z * c) < 26.4; }); // gedung asrama dan pelat kelilingnya
export function rumput(T, { G, mat, REG, AW, AH, hemat, sebelum, sesudah }) {
  const jangkau = hemat ? 9 : 15, SEL = hemat ? .42 : .28, maks = hemat ? 1500 : 7000, UBIN = 12, HG = .3, NU = Math.round(UBIN / HG), sumber = new Set(), ubin = new Map();
  const acak = (i, j, k = 0) => { let t = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  // ---------- lantai: segitiga semua jenis, supaya jalan setapak di atas rumput tetap bersih
  function lahan(grup) {
    const P = [], v = new T.Vector3(); grup.updateMatrixWorld(true); const balik = G.matrixWorld.clone().invert(), m4 = new T.Matrix4();
    grup.traverse(m => { const A = m.isMesh && m.geometry.attributes.aS, liar = m.name === 'lahandekat'; if (!A && !(liar && m.geometry.index)) return; const p = m.geometry.attributes.position, I = m.geometry.index; m4.multiplyMatrices(balik, m.matrixWorld); const q = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m4).toArray(q, i * 3);
      for (let i = 0; i < I.count; i += 3) { const a = I.getX(i) * 3, b = I.getX(i + 1) * 3, c = I.getX(i + 2) * 3; P.push(q[a], q[a + 2], q[b], q[b + 2], q[c], q[c + 2], liar ? q[a + 1] - .002 : q[a + 1] + A.getW(I.getX(i)) * 1e-4, liar ? 6.5 : Math.floor(A.getZ(I.getX(i)) + .001)); } });
    if (!P.length) return () => {}; const s = { P: Float32Array.from(P) }; sumber.add(s); ubin.clear(); lama.setScalar(1e9); return () => { sumber.delete(s); ubin.clear(); lama.setScalar(1e9); };
  }
  function buatUbin(a, b) {
    const x0 = a * UBIN, z0 = b * UBIN, Y = new Float32Array(NU * NU).fill(-9), J = new Float32Array(NU * NU); let ada = false;
    for (const { P } of sumber) for (let i = 0; i < P.length; i += 8) { const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], cx = P[i + 4], cz = P[i + 5]; if (Math.max(ax, bx, cx) < x0 || Math.min(ax, bx, cx) > x0 + UBIN || Math.max(az, bz, cz) < z0 || Math.min(az, bz, cz) > z0 + UBIN) continue; const D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(D) < 1e-6) continue; const y = P[i + 6], jn = P[i + 7];
      for (let j = 0; j < NU; j++) for (let k = 0; k < NU; k++) { const o = j * NU + k; if (y < Y[o]) continue; const X = x0 + (k + .5) * HG - ax, Z = z0 + (j + .5) * HG - az, u = (X * (cz - az) - (cx - ax) * Z) / D, w = ((bx - ax) * Z - X * (bz - az)) / D; if (u < 0 || w < 0 || u + w > 1) continue; Y[o] = y; J[o] = jn; ada ||= jn === 5 || jn === 6.5; } }
    return ada ? { Y, J } : null;
  }
  let jarang = false; // lahan liar di luar kompleks: rumputnya bergerombol
  const tinggi = (x, z) => { const a = Math.floor(x / UBIN), b = Math.floor(z / UBIN), k = a + ',' + b; let u = ubin.get(k); if (u === undefined) { if (ubin.size > 160) ubin.clear(); ubin.set(k, u = buatUbin(a, b)); } if (!u) return null; const o = Math.min(NU - 1, (z - b * UBIN) / HG | 0) * NU + Math.min(NU - 1, (x - a * UBIN) / HG | 0); jarang = u.J[o] === 6.5; return jarang || u.J[o] === 5 ? u.Y[o] : null; };
  // ---------- rumpun: tiga kartu bersilang
  const [rx, ry, rw, rh] = REG.gulma, p = [], n = [], uv = [], c = [], aux = [], ix = []; for (let i = 0; i < 3; i++) { const a = i * 1.05 + .2, dx = Math.cos(a) * .5, dz = Math.sin(a) * .5, o = p.length / 3, l = .16 * (i - 1); for (const [t, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { p.push(dx * t - dz * l * y, y, dz * t + dx * l * y); n.push(dx * t * .3, 1, dz * t * .3); uv.push((rx + 4 + (t + 1) / 2 * (rw - 8)) / AW, (ry + rh - 2 - y * (rh - 8)) / AH); const k = y ? 1.05 : .72; c.push(k, k, k); aux.push(2, y * .02); } ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['color', c, 3], ['aux', aux, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); g.setIndex(ix);
  // terang panggang (panggang/pakai.js): nilai bawaan, sama dengan tanaman lain yang tidak dipanggang
  g.setAttribute('aPg', new T.BufferAttribute(new Uint8Array(p.length / 3 * 4).map((_, i) => [224, 128, 0, 0][i % 4]), 4, true)); g.setAttribute('aPi', new T.BufferAttribute(new Uint8Array(p.length / 3).fill(170), 1, true));
  let m = null; const lama = new T.Vector3().setScalar(1e9), M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), S = new T.Vector3(), L = new T.Vector3(), C = new T.Color();
  function ikut(k) {
    if (!sumber.size || k.distanceToSquared(lama) < 6.25) return; lama.copy(k); if (!m) { m = new T.InstancedMesh(g, mat, maks); m.name = 'rumputdekat'; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.setColorAt(0, C); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor.setUsage(T.DynamicDrawUsage); m.onBeforeRender = sebelum; m.onAfterRender = sesudah; m.raycast = () => {}; G.add(m); }
    let q = 0; const r = Math.sqrt(Math.max(0, jangkau * jangkau - Math.max(0, k.y - 1) ** 2)) + 2.5; if (r > 3) { const i0 = Math.floor((k.x - r) / SEL), i1 = Math.ceil((k.x + r) / SEL), j0 = Math.floor((k.z - r) / SEL), j1 = Math.ceil((k.z + r) / SEL);
      for (let i = i0; i <= i1 && q < maks; i++) for (let j = j0; j <= j1 && q < maks; j++) { const x = (i + acak(i, j)) * SEL, z = (j + acak(i, j, 1)) * SEL; if ((x - k.x) ** 2 + (z - k.z) ** 2 > r * r) continue; const y = tinggi(x, z); if (y === null || diPelat(x, z)) continue; const a = acak(i >> 2, j >> 2, 2), e = acak(i, j, 3); if (e < (jarang ? .35 + .65 * acak(i >> 3, j >> 3, 7) : .16 + .3 * a)) continue; const t = (.07 + .10 * e * e + (e > .96 ? .12 : 0)) * (.75 + .6 * a), s = .24 + .22 * acak(i, j, 4), w = (jarang ? 1.3 : 1.7) + 1. * acak(i, j, 5), kering = acak(i, j, 6) * (.4 + .6 * a);
        M.compose(L.set(x, y - .012, z), Q.setFromAxisAngle(UP, e * 40), S.set(s, t, s)); M.toArray(m.instanceMatrix.array, q * 16); C.setRGB(w * (.95 + .5 * kering), w, w * (.95 - .15 * kering)).toArray(m.instanceColor.array, q * 3); q++; } }
    m.count = q; m.visible = q > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
  return { lahan, ikut };
}
