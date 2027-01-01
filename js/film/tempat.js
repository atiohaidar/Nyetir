// Nama tempat untuk naskah film. Angkanya koordinat gerak dalam meter: x = utara, y = barat (js/dunia.js). Titik jalannya dirapatkan ke petak jalan terdekat oleh jalan.js.
// titik = tempat berdiri di jalan, lihat = bangunan atau benda yang jadi latarnya, alias = sebutan lain yang juga diterima
export const TEMPAT = {
  tult: { judul: 'Simpang di depan TULT', titik: [2, -22], lihat: [43, 75], alias: ['gedung tult', 'simpang tult'] },
  parkiran_tult: { judul: 'Parkiran TULT, sempit', titik: [-28.2, 2], lihat: [43, 75], alias: ['tult parkir'] },
  lingkar_tult: { judul: 'Jalan melingkar di TULT', titik: [27, 27], lihat: [43, 75], alias: ['ring tult', 'bundaran tult'] },
  jalan_utara: { judul: 'Jalan utara, dari TULT ke Convention Hall', titik: [-15, -90], lihat: [-106, -140], alias: ['jalan raya kampus', 'boulevard tult'] },
  asrama: { judul: 'Jalan asrama putra, lurus 200 m', titik: [-110, -14], lihat: [-110, 30], alias: ['asrama putra', 'jalan asrama'] },
  convention_hall: { judul: 'Convention Hall', titik: [-120, -228], lihat: [-114, -179], alias: ['aula', 'gedung bundar', 'tuch'] },
  feb: { judul: 'Fakultas Ekonomi dan Bisnis', titik: [-137, -309], lihat: [-203, -351], alias: ['ekonomi'] },
  fik: { judul: 'Fakultas Industri Kreatif', titik: [-208, -309], lihat: [-297, -290], alias: ['industri kreatif'] },
  danau_utara: { judul: 'Jalan taman di utara parkiran besar', titik: [-215, -120], lihat: [-180, -73], alias: ['kolam'] },
  parkiran_besar: { judul: 'Parkiran besar di depan GKU', titik: [-320, -110], lihat: [-390, -119], alias: ['parkiran gku', 'parkiran tengah'] },
  gku: { judul: 'Gedung Kuliah Umum', titik: [-395, -156], lihat: [-390, -119], alias: ['gedung kuliah umum'] },
  asrama_putri: { judul: 'Jalan asrama putri', titik: [-330, -52], lihat: [-330, -10], alias: ['putri'] },
  danau: { judul: 'Jalan dekat danau dan GKU', titik: [-370, -182], lihat: [-391, -290], alias: ['danau galau', 'situ', 'tepi danau'] },
  rektorat: { judul: 'Rektorat (Gedung Bangkit)', titik: [-503, -252], lihat: [-504, -211], alias: ['gedung bangkit', 'bangkit'] },
  simpang_rektorat: { judul: 'Bundaran kecil di timur rektorat', titik: [-503, -341], lihat: [-504, -211], alias: ['bundaran rektorat', 'simpang tengah'] },
  boulevard: { judul: 'Boulevard gerbang depan', titik: [-500, -400], lihat: [-504, -211], alias: ['boulevard depan'] },
  gerbang_depan: { judul: 'Jalan dekat gerbang depan', titik: [-440, -500], lihat: [-410, -445], alias: ['gerbang', 'gerbang utama', 'pintu masuk'] },
  fit: { judul: 'Fakultas Ilmu Terapan', titik: [-385, -512], lihat: [-410, -445], alias: ['ilmu terapan'] },
  lapangan: { judul: 'Jalan utama di barat lapangan', titik: [-580, -346], lihat: [-551, -407], alias: ['lapangan rumput', 'jalan utama'] },
  gerbang_tengah: { judul: 'Simpang jalan lapangan dan lingkar', titik: [-645, -350], lihat: [-688, -405], alias: ['simpang masjid'] },
  masjid: { judul: 'Masjid Syamsul Ulum', titik: [-700, -353], lihat: [-688, -405], alias: ['msu', 'masjid syamsul ulum'] },
  parkiran_motor: { judul: 'Lapangan parkir luas dekat masjid (enak untuk drift)', titik: [-757, -405], lihat: [-688, -405], alias: ['lapangan drift', 'parkir motor', 'area drift'] },
  gsg: { judul: 'Halaman GSG, lapang (enak untuk drift)', titik: [-705, -210], lihat: [-786, -215], alias: ['gedung h', 'halaman gsg', 'gedung serba guna'] },
  parkiran_rektorat: { judul: 'Parkiran di selatan rektorat', titik: [-600, -205], lihat: [-504, -211], alias: ['parkir rektorat'] },
  informatika: { judul: 'Jalan lingkar selatan, Fakultas Informatika', titik: [-855, -230], lihat: [-817, -293], alias: ['jalan selatan', 'lingkar selatan', 'fif'] },
  kedokteran: { judul: 'Fakultas Kedokteran, sisi barat lingkar', titik: [-800, -76], lihat: [-801, -134], alias: ['fk'] },
  jalan_barat: { judul: 'Jalan utama barat, panjang dan lurus', titik: [-590, -65], lihat: [-530, -22], alias: ['barat', 'telkomart', 'tj mart'] },
  simpang_barat: { judul: 'Simpang barat', titik: [-655, -70], lihat: [-690, -94], alias: ['gerbang barat'] },
};
export const rapikan = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
// jarak ejaan, untuk menebak maksudnya
export function beda(a, b) { const L = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = L[0]; L[0] = i; for (let j = 1; j <= b.length; j++) { const q = L[j]; L[j] = Math.min(q + 1, L[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return L[b.length]; }
export function tebak(kata, daftar) { const k = rapikan(kata); let d = 1e9, n = null; for (const q of daftar) { const r = rapikan(q), e = r.includes(k) && k.length > 2 || k.includes(r) && r.length > 2 ? .5 : beda(k, r); if (e < d) { d = e; n = q; } } return d <= Math.max(2, k.length * .4) ? n : null; }
export function cariTempat(nama) { const k = rapikan(nama).replace(/^(depan|dekat|di|ke)_/, ''); if (TEMPAT[k]) return k; for (const [n, q] of Object.entries(TEMPAT)) if (q.alias.some(a => rapikan(a) === k)) return n; return null; }
export const tebakTempat = nama => { const S = Object.entries(TEMPAT).flatMap(([n, q]) => [n, ...q.alias]), t = tebak(nama, S); return t && (cariTempat(t) || null); };
