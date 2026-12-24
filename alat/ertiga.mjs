// Memadatkan bentuk Ertiga untuk js/ertiga.js. Jalankan: node alat/ertiga.mjs <ertiga.glb> <ertiga_lite.glb>
// Letak titik dibulatkan ke kisi 1/15 mm yang sama untuk semua bagian (jadi sambungan antar panel tetap rapat), arah permukaan 2 x 12 bit.
// Yang disimpan selisih terhadap titik sebelumnya, byte bawah dan atas dipisah, lalu dimampatkan (deflate). Berkas ringan juga berisi "bayang": bentuk kasar untuk bayangan.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const SKALA = 15000, [, , utuh, ringan] = process.argv, KE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../mobil');
const JENIS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, LEBAR = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function bacaGlb(f) {
  const B = fs.readFileSync(f), n = B.readUInt32LE(12), j = JSON.parse(B.subarray(20, 20 + n)), o = 28 + n;
  const ambil = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], J = JENIS[a.componentType], k = LEBAR[a.type], s = v.byteStride || k * J.BYTES_PER_ELEMENT, D = new Float64Array(a.count * k), dv = new DataView(B.buffer, B.byteOffset + o + (v.byteOffset || 0) + (a.byteOffset || 0)), u = J.BYTES_PER_ELEMENT, baca = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType]; for (let e = 0; e < a.count; e++) for (let c = 0; c < k; c++) D[e * k + c] = dv[baca](e * s + c * u, true); return D; };
  return j.meshes.map(m => { const p = m.primitives[0], a = p.attributes; return { nama: m.name, bahan: j.materials[p.material].name, P: ambil(a.POSITION), N: ambil(a.NORMAL), C: a.COLOR_0 != null ? ambil(a.COLOR_0) : null, U: a.TEXCOORD_0 != null ? ambil(a.TEXCOORD_0) : null, I: ambil(p.indices) }; });
}
// urutan segitiga supaya titik yang baru dipakai segera dipakai lagi (tipsify), lalu titik diurutkan menurut pemakaian pertamanya
function urut(I, n) {
  const K = 16, m = I.length / 3, hidup = new Uint32Array(n); for (const v of I) hidup[v]++; const awal = new Uint32Array(n + 1); for (let v = 0; v < n; v++) awal[v + 1] = awal[v] + hidup[v]; const isi = awal.slice(), T = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) T[isi[I[i]]++] = i / 3 | 0;
  const jam = new Int32Array(n), sudah = new Uint8Array(m), tumpuk = [], O = []; let f = 0, s = K + 1, kur = 0;
  while (f >= 0) { const calon = []; for (let e = awal[f]; e < awal[f + 1]; e++) { const t = T[e]; if (sudah[t]) continue; sudah[t] = 1; for (let c = 0; c < 3; c++) { const v = I[t * 3 + c]; O.push(v); tumpuk.push(v); calon.push(v); hidup[v]--; if (s - jam[v] > K) jam[v] = s++; } }
    let b = -1, nilai = -1; for (const v of calon) if (hidup[v]) { const p = s - jam[v] + 2 * hidup[v] <= K ? s - jam[v] : 0; if (p > nilai) { nilai = p; b = v; } } if (b < 0) { while (tumpuk.length) { const v = tumpuk.pop(); if (hidup[v]) { b = v; break; } } } if (b < 0) { while (kur < n && !hidup[kur]) kur++; b = kur < n ? kur : -1; } f = b; }
  const ke = new Int32Array(n).fill(-1), dari = []; return { I: O.map(v => { if (ke[v] < 0) { ke[v] = dari.length; dari.push(v); } return ke[v]; }), dari };
}
const zig = v => v << 1 ^ v >> 31, tanda = v => v < 0 ? -1 : 1;
function tulis(daftar, keluar) {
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
// bentuk bayangan: kulit luar saja (tanpa kabin, kaca depan, dan lampu), titik yang berdekatan disatukan
function bayang(D) {
  const S = .028, peta = new Map(), P = [], n = [], I = [], KABIN = new Set([14, 15, 16, 17, 18]);  // urutan palet: dark, cabin_beige, cabin_dark, seat_taupe, seat_charcoal
  for (const nama of ['paint', 'trim', 'glass_tint']) { const m = D.find(m => m.nama === nama), titik = v => { const p = m.P.subarray(v * 3, v * 3 + 3), k = [...p].map(q => Math.round(q / S)).join(); let i = peta.get(k); if (i == null) { peta.set(k, i = n.length); P.push(0, 0, 0); n.push(0); } n[i]++; for (let c = 0; c < 3; c++) P[i * 3 + c] += p[c]; return i; };
    for (let t = 0; t < m.I.length; t += 3) { if (nama === 'trim' && KABIN.has(m.U[m.I[t] * 2] * 32 | 0)) continue; const q = [titik(m.I[t]), titik(m.I[t + 1]), titik(m.I[t + 2])]; if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) I.push(q); } }
  const ada = new Set(), F = I.filter(q => { const k = [...q].sort((a, b) => a - b).join(); return !ada.has(k) && ada.add(k); }); return { nama: 'bayang', P: Float64Array.from(P, (v, i) => v / n[i / 3 | 0]), I: F.flat() };
}
// jarum di panel depan sopir digerakkan oleh game, jadi yang diam dibuang
const tanpaJarum = D => { const m = D.find(m => m.nama === 'lamp_tail'), I = []; for (let t = 0; t < m.I.length; t += 3) if (m.P[m.I[t] * 3] < .7 || m.P[m.I[t] * 3] > .77) I.push(m.I[t], m.I[t + 1], m.I[t + 2]); m.I = I; return D; };
// sel reflektor di sekitar bohlam rem ikut lampu rem, jadi cahayanya memudar halus dan tidak berhenti di tepi sel
const rem = D => { const a = D.find(m => m.nama === 'lamp_tail'), b = D.find(m => m.nama === 'lamp_brake'), I = [], J = [...b.I], n = b.P.length / 3; for (let t = 0; t < a.I.length; t += 3) { const q = [a.I[t], a.I[t + 1], a.I[t + 2]], ya = q.every(v => a.P[v * 3] > -2.01 && a.P[v * 3] < -1.86 && a.P[v * 3 + 1] > 1.012); (ya ? J : I).push(...q.map(v => ya ? v + n : v)); }
  const pakai = new Map(), dari = []; b.I = J.map(v => { if (!pakai.has(v)) { pakai.set(v, dari.length); dari.push(v); } return pakai.get(v); }); for (const k of ['P', 'N', 'C']) b[k] = Float64Array.from(dari.flatMap(v => { const m = v < n ? b : a, i = (v < n ? v : v - n) * 3; return [...m[k].subarray(i, i + 3)]; })); a.I = I; return D; };
// kabin: celah di bawah tiang tengah ditutup, dan tepi kiri pelindung matahari diberi arah permukaan yang sama dengan bawahnya (tadinya muncul garis putus-putus)
function kabin(D) {
  const m = D.find(m => m.nama === 'trim'), KREM = 15.5 / 32, P = [], N = [], C = [], U = [], I = [], n = m.P.length / 3;
  for (let v = 0; v < n; v++) { const [x, y, z] = m.P.subarray(v * 3, v * 3 + 3); if (z > .166 && z < .1685 && x > .345 && x < .515 && y > 1.43 && y < 1.5 && m.N[v * 3 + 2] / Math.hypot(...m.N.subarray(v * 3, v * 3 + 3)) < -.99) m.N.set([-.27, -.963, 0], v * 3); }
  for (const s of [1, -1]) { const o = n + P.length / 3; for (const [x, y] of [[-.19, .33], [-.02, .33], [-.02, 1.02], [-.19, 1.02]]) { P.push(x, y, s * .765); N.push(0, 0, -s); C.push(...Array(3).fill(.45)); U.push(KREM, .5); } I.push(...(s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).map(i => o + i)); }
  const maks = m.C.reduce((a, v) => Math.max(a, v), 0), sambung = (A, B) => Float64Array.from([...A, ...B]); m.P = sambung(m.P, P); m.N = sambung(m.N, N); m.C = sambung(m.C, C.map(v => Math.round(v * maks))); m.U = sambung(m.U, U); m.I = sambung(m.I, I); return D;
}
// lumpuran belakang menembus ban sampai 16 mm: digeser mundur sampai 7 mm di luar tapaknya
const lumpuran = D => { for (const m of D) if (m.nama === 'paint' || m.nama === 'trim') for (let i = 0; i < m.P.length; i += 3) { const x = m.P[i] + 1.4075, y = m.P[i + 1] - .311; if (x < -.28 && x > -.34 && y < .1 && y > -.16 && Math.abs(m.P[i + 2]) > .77 && Math.hypot(x, y) < .318) m.P[i] = -1.4075 - Math.sqrt(.318 ** 2 - y * y); } return D; };
const siapkan = f => kabin(lumpuran(rem(tanpaJarum(bacaGlb(f))))), R = siapkan(ringan); tulis([...R, bayang(R)], 'ertiga-ringan.bin'); tulis(siapkan(utuh), 'ertiga-lengkap.bin');
