// Memadatkan bentuk Ertiga untuk js/ertiga.js. Jalankan: node alat/ertiga.mjs <ertiga.glb> <ertiga_lite.glb>
// Letak titik dibulatkan ke kisi 1/15 mm yang sama untuk semua bagian (jadi sambungan antar panel tetap rapat), arah permukaan 2 x 12 bit.
// Yang disimpan selisih terhadap titik sebelumnya, byte bawah dan atas dipisah, lalu dimampatkan (deflate). Berkas ringan juga berisi "bayang": bentuk kasar untuk bayangan.
import { tulis, bacaGlb, bayang } from './berkas-mobil.mjs';
const [, , utuh, ringan] = process.argv;
// sel reflektor di sekitar bohlam rem ikut lampu rem, jadi cahayanya memudar halus dan tidak berhenti di tepi sel
const rem = D => { const a = D.find(m => m.nama === 'lamp_tail'), b = D.find(m => m.nama === 'lamp_brake'), I = [], J = [...b.I], n = b.P.length / 3; for (let t = 0; t < a.I.length; t += 3) { const q = [a.I[t], a.I[t + 1], a.I[t + 2]], ya = q.every(v => a.P[v * 3] > -2.01 && a.P[v * 3] < -1.86 && a.P[v * 3 + 1] > 1.012); (ya ? J : I).push(...q.map(v => ya ? v + n : v)); }
  const pakai = new Map(), dari = []; b.I = J.map(v => { if (!pakai.has(v)) { pakai.set(v, dari.length); dari.push(v); } return pakai.get(v); }); for (const k of ['P', 'N', 'C']) b[k] = Float64Array.from(dari.flatMap(v => { const m = v < n ? b : a, i = (v < n ? v : v - n) * 3; return [...m[k].subarray(i, i + 3)]; })); a.I = I; return D; };
// lumpuran belakang menembus ban sampai 16 mm: digeser mundur sampai 7 mm di luar tapaknya
const lumpuran = D => { for (const m of D) if (m.nama === 'paint' || m.nama === 'trim') for (let i = 0; i < m.P.length; i += 3) { const x = m.P[i] + 1.4075, y = m.P[i + 1] - .311; if (x < -.28 && x > -.34 && y < .1 && y > -.16 && Math.abs(m.P[i + 2]) > .77 && Math.hypot(x, y) < .318) m.P[i] = -1.4075 - Math.sqrt(.318 ** 2 - y * y); } return D; };
const siapkan = f => lumpuran(rem(bacaGlb(f))), R = siapkan(ringan); tulis([...R, bayang(R)], 'ertiga-ringan.bin'); tulis(siapkan(utuh), 'ertiga-lengkap.bin');
