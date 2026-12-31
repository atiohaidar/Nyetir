// Tanjakan dan turunan di koordinat game (x utara, y barat). Rumus dan datanya di maps/telyu/perkakas/lereng.js; di sini cuma titik nolnya yang disamakan.
// Peta tabrakan .bin dan data lintasan menyimpan tinggi dari tanah datar. Tinggi sebenarnya = nilai itu + tinggiTanah(x, y)
import { tinggiLereng, landaiLereng } from '../maps/telyu/perkakas/lereng.js';
const NOL = [11.85, 4.6];
export const tinggiTanah = (x, y) => tinggiLereng(x + NOL[0], NOL[1] - y);
export const landaiTanah = (x, y, e) => { const [a, b] = landaiLereng(x + NOL[0], NOL[1] - y, e); return [a, b ? -b : 0]; };  // naik per meter ke +x dan ke +y
// kemiringan tanah dilihat dari benda yang menghadap t: [angguk (hidung naik), miring (kiri naik)], untuk benda yang digambar tanpa pegas
export const sandarTanah = (x, y, t, e = 1) => { const [a, b] = landaiTanah(x, y, e), c = Math.cos(t), s = Math.sin(t); return [a * c + b * s, b * c - a * s]; };
