// Memadatkan bentuk Ertiga untuk js/ertiga.js. Jalankan: node alat/ertiga.mjs <ertiga.glb> <ertiga_lite.glb>
// Letak titik dibulatkan ke kisi 1/15 mm yang sama untuk semua bagian (jadi sambungan antar panel tetap rapat), arah permukaan 2 x 12 bit.
// Yang disimpan selisih terhadap titik sebelumnya, byte bawah dan atas dipisah, lalu dimampatkan (deflate). Berkas ringan juga berisi "bayang": bentuk kasar untuk bayangan.
import fs from 'node:fs'; import { tulis } from './berkas-mobil.mjs';
const [, , utuh, ringan] = process.argv;
const JENIS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, LEBAR = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function bacaGlb(f) {
  const B = fs.readFileSync(f), n = B.readUInt32LE(12), j = JSON.parse(B.subarray(20, 20 + n)), o = 28 + n;
  const ambil = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], J = JENIS[a.componentType], k = LEBAR[a.type], s = v.byteStride || k * J.BYTES_PER_ELEMENT, D = new Float64Array(a.count * k), dv = new DataView(B.buffer, B.byteOffset + o + (v.byteOffset || 0) + (a.byteOffset || 0)), u = J.BYTES_PER_ELEMENT, baca = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType]; for (let e = 0; e < a.count; e++) for (let c = 0; c < k; c++) D[e * k + c] = dv[baca](e * s + c * u, true); return D; };
  return j.meshes.map(m => { const p = m.primitives[0], a = p.attributes; return { nama: m.name, bahan: j.materials[p.material].name, P: ambil(a.POSITION), N: ambil(a.NORMAL), C: a.COLOR_0 != null ? ambil(a.COLOR_0) : null, U: a.TEXCOORD_0 != null ? ambil(a.TEXCOORD_0) : null, I: ambil(p.indices) }; });
}
// bentuk bayangan: kulit luar saja (tanpa kabin, kaca depan, dan lampu), titik yang berdekatan disatukan
function bayang(D) {
  const S = .028, peta = new Map(), P = [], n = [], I = [], KABIN = new Set([14, 15, 16, 17, 18]);  // urutan palet: dark, cabin_beige, cabin_dark, seat_taupe, seat_charcoal
  for (const nama of ['paint', 'trim', 'glass_tint']) { const m = D.find(m => m.nama === nama), titik = v => { const p = m.P.subarray(v * 3, v * 3 + 3), k = [...p].map(q => Math.round(q / S)).join(); let i = peta.get(k); if (i == null) { peta.set(k, i = n.length); P.push(0, 0, 0); n.push(0); } n[i]++; for (let c = 0; c < 3; c++) P[i * 3 + c] += p[c]; return i; };
    for (let t = 0; t < m.I.length; t += 3) { if (nama === 'trim' && KABIN.has(m.U[m.I[t] * 2] * 64 | 0)) continue; const q = [titik(m.I[t]), titik(m.I[t + 1]), titik(m.I[t + 2])]; if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) I.push(q); } }
  const ada = new Set(), F = I.filter(q => { const k = [...q].sort((a, b) => a - b).join(); return !ada.has(k) && ada.add(k); }); return { nama: 'bayang', P: Float64Array.from(P, (v, i) => v / n[i / 3 | 0]), I: F.flat() };
}
// sel reflektor di sekitar bohlam rem ikut lampu rem, jadi cahayanya memudar halus dan tidak berhenti di tepi sel
const rem = D => { const a = D.find(m => m.nama === 'lamp_tail'), b = D.find(m => m.nama === 'lamp_brake'), I = [], J = [...b.I], n = b.P.length / 3; for (let t = 0; t < a.I.length; t += 3) { const q = [a.I[t], a.I[t + 1], a.I[t + 2]], ya = q.every(v => a.P[v * 3] > -2.01 && a.P[v * 3] < -1.86 && a.P[v * 3 + 1] > 1.012); (ya ? J : I).push(...q.map(v => ya ? v + n : v)); }
  const pakai = new Map(), dari = []; b.I = J.map(v => { if (!pakai.has(v)) { pakai.set(v, dari.length); dari.push(v); } return pakai.get(v); }); for (const k of ['P', 'N', 'C']) b[k] = Float64Array.from(dari.flatMap(v => { const m = v < n ? b : a, i = (v < n ? v : v - n) * 3; return [...m[k].subarray(i, i + 3)]; })); a.I = I; return D; };
// lumpuran belakang menembus ban sampai 16 mm: digeser mundur sampai 7 mm di luar tapaknya
const lumpuran = D => { for (const m of D) if (m.nama === 'paint' || m.nama === 'trim') for (let i = 0; i < m.P.length; i += 3) { const x = m.P[i] + 1.4075, y = m.P[i + 1] - .311; if (x < -.28 && x > -.34 && y < .1 && y > -.16 && Math.abs(m.P[i + 2]) > .77 && Math.hypot(x, y) < .318) m.P[i] = -1.4075 - Math.sqrt(.318 ** 2 - y * y); } return D; };
const siapkan = f => lumpuran(rem(bacaGlb(f))), R = siapkan(ringan); tulis([...R, bayang(R)], 'ertiga-ringan.bin'); tulis(siapkan(utuh), 'ertiga-lengkap.bin');
