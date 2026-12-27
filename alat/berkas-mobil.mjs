// Berkas bentuk mobil (mobil/*.bin): ditulis alat/ertiga.mjs, alat/avanza/berkas.mjs, dan alat/lawan.mjs, dibaca js/ertiga.js. Letak titik di kisi 1/15 mm, arah permukaan 2 x 12 bit, semuanya disimpan sebagai selisih lalu dimampatkan (deflate).
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const SKALA = 15000, KE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../mobil');
// urutan segitiga supaya titik yang baru dipakai segera dipakai lagi (tipsify), lalu titik diurutkan menurut pemakaian pertamanya
function urut(I, n) {
  const K = 16, m = I.length / 3, hidup = new Uint32Array(n); for (const v of I) hidup[v]++; const awal = new Uint32Array(n + 1); for (let v = 0; v < n; v++) awal[v + 1] = awal[v] + hidup[v]; const isi = awal.slice(), T = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) T[isi[I[i]]++] = i / 3 | 0;
  const jam = new Int32Array(n), sudah = new Uint8Array(m), tumpuk = [], O = []; let f = 0, s = K + 1, kur = 0;
  while (f >= 0) { const calon = []; for (let e = awal[f]; e < awal[f + 1]; e++) { const t = T[e]; if (sudah[t]) continue; sudah[t] = 1; for (let c = 0; c < 3; c++) { const v = I[t * 3 + c]; O.push(v); tumpuk.push(v); calon.push(v); hidup[v]--; if (s - jam[v] > K) jam[v] = s++; } }
    let b = -1, nilai = -1; for (const v of calon) if (hidup[v]) { const p = s - jam[v] + 2 * hidup[v] <= K ? s - jam[v] : 0; if (p > nilai) { nilai = p; b = v; } } if (b < 0) { while (tumpuk.length) { const v = tumpuk.pop(); if (hidup[v]) { b = v; break; } } } if (b < 0) { while (kur < n && !hidup[kur]) kur++; b = kur < n ? kur : -1; } f = b; }
  const ke = new Int32Array(n).fill(-1), dari = []; return { I: O.map(v => { if (ke[v] < 0) { ke[v] = dari.length; dari.push(v); } return ke[v]; }), dari };
}
const zig = v => v << 1 ^ v >> 31, tanda = v => v < 0 ? -1 : 1;
export function tulis(daftar, keluar) {
  const isi = [], lapis = (A, n) => { for (let b = 0; b < n; b++) isi.push(Uint8Array.from(A, v => v >>> b * 8 & 255)); }, selisih = A => { let p = 0; return A.map(v => { const d = v - p << 16 >> 16; p = v; return zig(d); }); };
  const mesh = daftar.map(m => {
    const { I, dari } = urut(m.I, m.P.length / 3); for (let c = 0; c < 3; c++) lapis(selisih(dari.map(v => Math.round(m.P[v * 3 + c] * SKALA))), 2);
    if (m.N) { const Q = dari.map(v => { let [x, y, z] = m.N.subarray(v * 3, v * 3 + 3); const s = Math.abs(x) + Math.abs(y) + Math.abs(z); x /= s; y /= s; if (z < 0) [x, y] = [(1 - Math.abs(y)) * tanda(x), (1 - Math.abs(x)) * tanda(y)]; return [Math.round(x * 2047), Math.round(y * 2047)]; }); lapis(selisih(Q.map(q => q[0])), 2); lapis(selisih(Q.map(q => q[1])), 2); }
    if (m.C) lapis(selisih(dari.map(v => m.C[v * 3])), 2); if (m.U) for (let c = 0; c < 2; c++) lapis(selisih(dari.map(v => Math.round(m.U[v * 2 + c] * 4096))), 2);
    let h = 0; lapis(I.map(v => { const k = h - v; if (!k) h++; return k; }), 3); return [m.nama, dari.length, I.length, m.N ? 1 : 0, m.C ? 1 : 0, m.U ? 1 : 0];
  });
  const j = Buffer.from(JSON.stringify({ skala: SKALA, mesh })), k = Buffer.alloc(4); k.writeUInt32LE(j.length); const z = zlib.deflateSync(Buffer.concat([k, j, ...isi]), { level: 9, memLevel: 9 }); fs.writeFileSync(path.join(KE, keluar), z);
  console.log(keluar, (z.length / 1e6).toFixed(2) + ' MB', mesh.reduce((a, m) => a + m[2] / 3, 0), 'segitiga', mesh.reduce((a, m) => a + m[1], 0), 'titik');
}
// kebalikannya: daftar bagian { nama, P, N, C, U, I }, warna 0 sampai 255
export function baca(berkas) {
  const B = zlib.inflateSync(fs.readFileSync(path.join(KE, berkas))), n = B.readUInt32LE(0), H = JSON.parse(B.subarray(4, 4 + n)); let o = 4 + n; const selisih = n => { const A = new Int16Array(n); let p = 0; for (let i = 0; i < n; i++) { const z = B[o + i] | B[o + n + i] << 8; A[i] = p = p + (z >>> 1 ^ -(z & 1)); } o += n * 2; return A; };
  return H.mesh.map(([nama, n, m, arah, warna, uv]) => { const P = new Float64Array(n * 3); for (let c = 0; c < 3; c++) { const A = selisih(n); for (let v = 0; v < n; v++) P[v * 3 + c] = A[v] / H.skala; } let N = null, C = null, U = null;
    if (arah) { const X = selisih(n), Y = selisih(n); N = new Float64Array(n * 3); for (let v = 0; v < n; v++) { let x = X[v] / 2047, y = Y[v] / 2047; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const s = Math.hypot(x, y, z); N.set([x / s, y / s, z / s], v * 3); } }
    if (warna) { const A = selisih(n); C = new Float64Array(n * 3); for (let v = 0; v < n; v++) C[v * 3] = C[v * 3 + 1] = C[v * 3 + 2] = A[v]; } if (uv) { const X = selisih(n), Y = selisih(n); U = new Float64Array(n * 2); for (let v = 0; v < n; v++) { U[v * 2] = X[v] / 4096; U[v * 2 + 1] = Y[v] / 4096; } }
    const I = []; let h = 0; for (let v = 0; v < m; v++) { const q = B[o + v] | B[o + m + v] << 8 | B[o + m * 2 + v] << 16; I.push(h - q); if (!q) h++; } o += m * 3; return { nama, P, N, C, U, I }; });
}

// ---------- dari GLB buatan Blender ke daftar bagian yang sama
const JENIS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, LEBAR = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export function bacaGlb(f) {
  const B = fs.readFileSync(f), n = B.readUInt32LE(12), j = JSON.parse(B.subarray(20, 20 + n)), o = 28 + n;
  const ambil = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], J = JENIS[a.componentType], k = LEBAR[a.type], s = v.byteStride || k * J.BYTES_PER_ELEMENT, D = new Float64Array(a.count * k), dv = new DataView(B.buffer, B.byteOffset + o + (v.byteOffset || 0) + (a.byteOffset || 0)), u = J.BYTES_PER_ELEMENT, baca = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType]; for (let e = 0; e < a.count; e++) for (let c = 0; c < k; c++) D[e * k + c] = dv[baca](e * s + c * u, true); return D; };
  const tiga = (D, k) => k === 3 ? D : D.filter((_, i) => i % k < 3); // warna titik boleh disimpan dengan alfa
  return j.meshes.map(m => { const p = m.primitives[0], a = p.attributes; return { nama: m.name, bahan: j.materials[p.material].name, P: ambil(a.POSITION), N: ambil(a.NORMAL), C: a.COLOR_0 != null ? tiga(ambil(a.COLOR_0), LEBAR[j.accessors[a.COLOR_0].type]) : null, U: a.TEXCOORD_0 != null ? ambil(a.TEXCOORD_0) : null, I: ambil(p.indices) }; });
}
// bentuk bayangan: kulit luar saja (tanpa kabin, kaca depan, dan lampu), titik yang berdekatan disatukan
export function bayang(D) {
  const S = .028, peta = new Map(), P = [], n = [], I = [], KABIN = new Set([14, 15, 16, 17, 18]);  // urutan palet: dark, cabin_beige, cabin_dark, seat_taupe, seat_charcoal
  for (const nama of ['paint', 'trim', 'glass_tint']) { const m = D.find(m => m.nama === nama), titik = v => { const p = m.P.subarray(v * 3, v * 3 + 3), k = [...p].map(q => Math.round(q / S)).join(); let i = peta.get(k); if (i == null) { peta.set(k, i = n.length); P.push(0, 0, 0); n.push(0); } n[i]++; for (let c = 0; c < 3; c++) P[i * 3 + c] += p[c]; return i; };
    for (let t = 0; t < m.I.length; t += 3) { if (nama === 'trim' && KABIN.has(m.U[m.I[t] * 2] * 64 | 0)) continue; const q = [titik(m.I[t]), titik(m.I[t + 1]), titik(m.I[t + 2])]; if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) I.push(q); } }
  const ada = new Set(), F = I.filter(q => { const k = [...q].sort((a, b) => a - b).join(); return !ada.has(k) && ada.add(k); }); return { nama: 'bayang', P: Float64Array.from(P, (v, i) => v / n[i / 3 | 0]), I: F.flat() };
}
