// Kamera pembuka balapan. "Siap-siap": dari atas asrama, kampusnya terhampar. Hitungan 3: rendah di belakang barisan start, menara TULT menjulang di depannya. Hitungan 2: menyusuri samping mobil lawan. Tepat di hitungan 1 sudah di kamera pemain.
// Fungsi dari waktu saja, tanpa ingatan: sama halusnya di 30 dan 144 gambar per detik, dan aman kalau dijeda. Tidak bergantung pada Three.js, jadi bisa diuji di Node (uji/pembuka.mjs). Koordinat gerak: x utara, y barat, tinggi ke atas.
const RAD = Math.PI / 180, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), halus = q => { q = jepit(q, 0, 1); return q * q * q * (q * (6 * q - 15) + 10); };
export const SAMPAI = -1, PINDAH = 1.15;  // tiba di kamera pemain, dan lama perpindahan terakhirnya (detik)
// kunci: [waktu, maju, kiri, tinggi mata (meter dari tengah barisan ke arah jalannya), arah pandang dan tunduk (derajat; 0 = searah mobil), sudut lebar]
export const KUNCI = [
  [-5, -58, -18, 31, 18, 7, 55],
  [-4, -37, -7, 24, 14, 4, 57],
  [-3, -17.5, 3, 2.9, 8, -13, 66],
  [-2.6, -14, 3.6, 2.6, 0, -10, 66],
  [-2, -7, 3.9, 2.4, -24, 1, 62],
  [-1.5, -2.5, 4, 2.5, -18, 5, 56],
  [-1, 0, 3.4, 2.8, 0, 8, 52],
];
// kurva lewat semua kunci, kemiringannya dijaga supaya tidak pernah melewati kuncinya (Fritsch dan Carlson)
const lereng = KUNCI[0].map((_, j) => { const d = KUNCI.slice(1).map((k, i) => (k[j] - KUNCI[i][j]) / (k[0] - KUNCI[i][0])); return KUNCI.map((_, i) => i === 0 || i === KUNCI.length - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); });
export function lintasanKamera(t) {
  t = jepit(t, KUNCI[0][0], KUNCI.at(-1)[0]); let i = 0; while (i < KUNCI.length - 2 && t > KUNCI[i + 1][0]) i++; const a = KUNCI[i], b = KUNCI[i + 1], h = b[0] - a[0], q = (t - a[0]) / h, q2 = q * q, q3 = q2 * q;
  return a.map((v, j) => v * (2 * q3 - 3 * q2 + 1) + lereng[j][i] * h * (q3 - 2 * q2 + q) + b[j] * (3 * q2 - 2 * q3) + lereng[j][i + 1] * h * (q3 - q2));
}
// tempat = [x, y, arah] tiap mobil di barisan start
export function buatPembuka(tempat, tinggi = () => 0) {
  const n = tempat.length, x0 = tempat.reduce((s, p) => s + p[0] + 1.4 * Math.cos(p[2]), 0) / n, y0 = tempat.reduce((s, p) => s + p[1] + 1.4 * Math.sin(p[2]), 0) / n, a = Math.atan2(tempat.reduce((s, p) => s + Math.sin(p[2]), 0), tempat.reduce((s, p) => s + Math.cos(p[2]), 0)), c = Math.cos(a), s = Math.sin(a), z0 = tinggi(x0, y0) || 0, ke = (f, w, z) => [x0 + f * c - w * s, y0 + f * s + w * c, z0 + z];
  // akhir = kamera pemain: { mata, lihat, fov }. Hasilnya null kalau pembukanya sudah selesai
  return (t, akhir) => {
    if (t >= SAMPAI) return null; const [, f, w, z, arah, tunduk, fov] = lintasanKamera(t), k = halus((t - SAMPAI + PINDAH) / PINDAH), mata = ke(f, w, z).map((v, i) => v + (akhir.mata[i] - v) * k);
    // pandangannya dicampur sebagai sudut, bukan titik: menolehnya rata, tidak menyentak waktu mobilnya dekat
    const [dx, dy, dz] = akhir.lihat.map((v, i) => v - akhir.mata[i]), r = Math.hypot(dx, dy), A = a + arah * RAD, B = -tunduk * RAD, h = A + Math.atan2(Math.sin(Math.atan2(dy, dx) - A), Math.cos(Math.atan2(dy, dx) - A)) * k, v = B + (Math.atan2(dz, r) - B) * k, d = Math.hypot(r, dz);
    return { mata, lihat: [mata[0] + d * Math.cos(v) * Math.cos(h), mata[1] + d * Math.cos(v) * Math.sin(h), mata[2] + d * Math.sin(v)], fov: fov + (akhir.fov - fov) * k, sisa: 1 - k };
  };
}
