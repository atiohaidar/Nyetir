// Yang berat untuk laptop di mutu Tinggi dan Ultra (foto tanah 1k, cahaya ruang, pohon dari foto; sekitar 27 MB) tidak ditunggu waktu memuat.
// Diminta satu per satu lewat map.perkaya(), hanya sesudah gambarnya lancar beberapa saat, dan dihentikan begitu penjaga mutu menurunkan gambar.
// HP, Ringan, dan Super tidak punya bagian berat, jadi di sana tidak pernah ada yang diminta. Tanpa Three.js, diuji uji/susul.mjs
//   const S = buatSusul(map, { hemat });   S.bingkai(dt, utuh)   // tiap gambar. utuh = penjaga masih di tingkat waktu dimuat dan iramanya tidak dikunci
export const TENANG = 8, SESUDAH_TURUN = 40, LANCAR = .0215; // detik lancar sebelum satu bagian diminta, sesudah pernah diturunkan, dan jeda gambar rata-rata yang dianggap lancar (sekitar 47 per detik)
const hematData = () => !!globalThis.navigator?.connection?.saveData;
export function buatSusul(map, { hemat = hematData } = {}) {
  let tenang = 0, perlu = TENANG, waktu = 0, n = 0, jalan = false;
  return {
    get tenang() { return tenang; }, get sibuk() { return jalan; },
    bingkai(dt, utuh) {
      if (!map.sisaBerat?.length) return;
      if (!utuh || hemat()) { if (jalan) map.perkaya(false); tenang = waktu = n = 0; if (!utuh) perlu = SESUDAH_TURUN; return; }
      if (jalan) return; waktu += dt; if (++n < 30) return;
      tenang = waktu / n <= LANCAR ? tenang + waktu : 0; waktu = n = 0; if (tenang < perlu) return;
      tenang = 0; jalan = true; map.perkaya().catch(e => console.warn('bagian berat gagal dimuat:', e)).finally(() => { jalan = false; tenang = waktu = n = 0; });
    },
  };
}
