// Pohon yang tidak ditanam, supaya game ringan: yang berdiri di trotoar atau perkerasan jalan, separuh pohon lainnya, lalu yang
// terlalu dekat dengan pohon lain. Berlaku sama di semua mutu, karena batang pohon juga masuk peta tabrakan: sesudah diubah,
// hitung ulang tabrakannya (urutan alatnya di README). Disaring di tanam(), sesudah undian tiap pohon dijalankan, jadi
// tanaman lain tidak bergeser.
//
// ADA_POHON false = pohon besar cuma di tempat yang memang lebat (LEBAT), berjarak supaya tajuknya bertaut tanpa bertumpuk;
// di tempat lain diganti pohon kecil seperti di TULT (DIGANTI). Pohon kecil di sekitar TULT (KECIL) tetap. true = pohon besar di
// mana-mana, renggang.
export const ADA_POHON = false;
const SEMUA =
    /^(peneduh|pohon|trembesi|teduh|jarang|cemara|palem|kipas|ketapang|menjari|dadap|pucuk|kecilaula|halamanasrama)/,
  // palem raja jalan utama barat (ciri khas jalannya, murah), palem sawit, ketapang danau, palem kipas selatan, dan palem GSG: batang atau potnya ada di jaring lain, jadi daunnya tidak
  // boleh hilang sendiri
  KECIL = /^(ketapang\d|ketapangbarat|ketapangdanau|palemsawit|palemgsg|palembarat|kipasselatan|menjari|pohonlingkar|pohonhalaman$)/,
  POHON = /^(peneduh|pohon|trembesi|teduh|jarang|cemara|palem)/,
  DIKURANGI = /^(peneduh|pohon(?!lingkar)|trembesi|teduh)/,
  SEDIKIT = 4, // jenis yang buahnya cuma segini tidak dikurangi
  DIRENGGANGKAN = /^(peneduh|pohon(?!lingkar)|trembesi|teduh|jarang|cemara)/,
  RENGGANG = 13, // jarak terdekat antarpohon, meter
  LEGA = { x: -155, z: 235, r: 130, renggang: 20 }, // sekitar BTP dan TUCH: pohonnya lebih renggang, belukarnya separuh
  DAERAH = /(tengah|aula|feb|gku|danau|selatan|fks|barat|elektro|gsb|gsg|asrama|sukapura)$/;

// letak pohon di trotoar (denah)
const TROTOAR = [
  [-63.6, 23.3], [-66.4, 23.4], [-57.4, 22.3], [-52.8, 22.3], [-73, 24], [-360.1, 286.1], [-356.8, 305.5],
  [-362.6, 316.5], [-235.3, 356.6], [-243.5, 366.1], [-247.5, 370.8], [-255.1, 380.6], [-258.9, 385.5],
  [-265.5, 396], [-268.4, 401.6], [-274, 412.9], [-277, 418.3], [-284.3, 428.3], [-288.4, 433], [-262.2, 373.6],
  [-275.3, 391.3], [-279.6, 396.8], [-239.4, 361.3], [-251.4, 375.7], [-262.5, 390.5], [-271.3, 407.2],
  [-280.3, 423.6], [-291.5, 436.4], [-245, 352.7], [-247, 355.5], [-249, 358.2], [-250.9, 360.8], [-274.9, 360.4],
  [-274.8, 365], [-275.4, 334.4], [-272.3, 344.8], [-393, 83.9], [-401, 83.9], [-409, 83.9], [-416, 83.9],
  [-440.7, 65.2], [-561.5, 264.4], [-401.2, 288.4], [-562.5, 309.3], [-561.3, 315], [-567, 321.4], [-565.9, 325],
  [-528.5, 336.5], [-562.7, 286.4], [-336, 490], [-350.5, 504.8], [-350.1, 505], [-345.8, 500.2], [-341.5, 495.5],
  [-337.1, 490.8], [-332.8, 486.1], [-328.5, 481.4], [-324.2, 476.6], [-319.9, 471.9], [-315.6, 467.1],
  [-311.3, 462.4], [-378.1, 513.1], [-373, 507.7], [-368.1, 502.2], [-363.1, 496.7], [-358.2, 491.2],
  [-353.2, 485.8], [-348.1, 480.3], [-338.2, 469.4], [-317.6, 465.4], [-323.4, 471.8], [-330.4, 479.6], [-85, 28.6],
  [-79.4, 24.6], [-69.6, 28.4], [-65, 24.4], [-82.4, 30.6], [-72.4, 24.4], [-56, 24.6], [-51.6, 24.4],
  [-197.3, 49.7], [-196.9, 57.3], [-196.8, 63.7], [-196.7, 70.1], [-196.6, 75.7], [-196.6, 83.8], [-196.5, 90],
  [-196.4, 96.1], [-196.4, 102.3], [-196.3, 110], [-196.2, 115.6], [-196.2, 121.9], [-196.2, 128.8], [-196.1, 136.3],
  [-196.1, 142.5], [-196.1, 149.2], [-196, 155.6], [-196, 162.9], [-195.9, 168.7], [-195.9, 175], [-195.8, 181.9],
  [-195.7, 195.7], [-195.5, 201.1], [-195.2, 208.9], [-194.4, 215.8], [-193, 220.9], [-631.3, 160.3],
  [-630.5, 169.4], [-627.1, 316.5], [-649.8, 278.4], [-643, 359.8], [-650.2, 360.1], [-657.6, 360.2],
  [-664.5, 360.7], [-672.1, 361.1], [-679.3, 361.1], [-686.3, 361.6], [-693.5, 361.5], [-700.6, 362],
  [-707.7, 362.8], [-715.1, 363.7], [-779.9, 365.6], [-786.8, 365.9], [-801, 365.6], [-808.1, 364], [-813.9, 359.6],
  [-819, 354.5], [-823.9, 349.8], [-829, 344.1], [-833.9, 338.7], [-838, 333.1], [-850.2, 153.8], [-850.3, 146.5],
  [-850.6, 139.5], [-643.3, 349.7], [-650.1, 349.8], [-657.1, 349.9], [-663.9, 350.1], [-671.4, 350.8], [-678, 351],
  [-685, 351], [-692, 351.6], [-698.8, 351.7], [-713, 352.7], [-719.7, 353.8], [-726.9, 353.9], [-734.1, 353.8],
  [-740.7, 354], [-748.1, 354.1], [-754.9, 354.7], [-762.1, 354.6], [-768.9, 355.1], [-776.1, 355.2], [-783, 355.3],
  [-789.9, 355.6], [-796.8, 356], [-803.7, 354.9], [-809.3, 350.4], [-813.7, 345.2], [-818.9, 340], [-823.5, 334.7],
  [-828, 329.8], [-830.8, 323.3], [-831.4, 316], [-831.6, 309.2], [-831.7, 302.5], [-831.8, 295.2], [-832.1, 288.1],
  [-832.4, 281], [-833.3, 274.1], [-833.8, 267.4], [-834.1, 260.1], [-835, 253.5], [-835.1, 246.1], [-838.3, 197.1],
  [-838.5, 190.5], [-838.7, 183.3], [-839.1, 176.6], [-838.9, 169.4], [-839.6, 162.7], [-839.6, 155.3],
  [-840, 148.5], [-840.2, 141.2], [-840.7, 134.6], [-841.2, 127.5], [-840.7, 120.4], [-840.2, 113.4],
  [-837.6, 107.2], [-828.4, 97], [-823.1, 91.9], [-817.5, 88.1], [-810.2, 86.5], [-803.6, 85.9], [-796.6, 85.4],
  [-789.7, 84.8], [-782.8, 84], [-775.3, 83.4], [-768.9, 83.1], [-761.8, 82.5], [-754.5, 82.6], [-747.6, 82],
  [-740.5, 81.4], [-733.7, 81.2], [-726.5, 80.6], [-719.9, 80.7], [-712.8, 80], [-705.6, 80], [-698.5, 79.4],
  [-691.8, 79.3], [-684.5, 78.8], [-677.7, 78.6], [-670.5, 78.2], [-663.7, 77.6], [-656.7, 78], [-731.2, 99.7],
  [-731.4, 111.9], [-729.7, 116.7], [-687.7, 118.8], [-801.3, 124.8], [-775.1, 125], [-688.9, 120.5],
  [-687.1, 120.1], [-774, 129.9], [-695.4, 130.8], [-809.6, 133], [-720.8, 134.7], [-809.2, 181.5], [-675.1, 272.2],
  [-661.4, 271], [-730.8, 276], [-649.4, 148.8], [-649.4, 157.2], [-649.4, 165.6], [-649.4, 174], [-649.4, 182.4],
];
const kunci = (x, z) => Math.round(x) + ',' + Math.round(z),
  petak = new Map();
for (const q of TROTOAR) {
  const k = kunci(...q);
  petak.set(k, [...(petak.get(k) || []), q]);
}
const diTrotoar = (x, z) => {
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      if (petak.get(kunci(x + i, z + j))?.some(([a, b]) => Math.abs(a - x) < 0.12 && Math.abs(b - z) < 0.12)) return true;
  return false;
};

// Deret di dua sisi jalan ke MSU ciri khas jalannya, jadi tidak dibuang: digeser ke tanah di belakang trotoarnya.
// Hasilnya daftar yang sama urutannya, jadi undian tiap pohon tidak berubah
export const geserDeret = daftar =>
  daftar.map(p => {
    const [x, z] = p;
    if (x < -800 || x > -640 || z < 349 || z > 367 || !diTrotoar(x, z)) return p;
    return [x, z + (z > 357.5 ? 4 : -4.5), ...p.slice(2)];
  });

// tempat yang memang lebat (denah): x, z, jari-jari, lalu jarak terdekat antarpohon kalau sama rata sampai ke tengahnya (parkiran)
const LEBAT = [
    [-155, 250, 115], // BTP dan TUCH
    [-272, 200, 75], // parkiran GKU
    [-450, 235, 80], // sekeliling Rektorat (rekaman drone 17 Agustus 2026)
    [-395, 320, 75], // tepi danau
    [-450, 385, 70], // danau sebelah selatan
    [-668, 388, 80], // MSU
    [-545, 355, 65], // jalan ke MSU
    [-605, 262, 55],
    [-290, 345, 65], // parkiran Fakultas Industri Kreatif
    [-739, 129, 90], // fakultas belakang
    [-805, 305, 85],
    [-587, 138, 60], // jalan barat
    [-643, 140, 68], // jalan utama barat dan mediannya
    [-690, 90, 45],
    [-247, 112, 72, 13], // parkiran motor GKU
    [-340, 105, 65, 11], // parkiran mobil GKU
    [-425, 110, 48, 9], // sisi barat GKU
    [-490, 105, 48, 10],
    [-52, 185, 52, 8], // jalan dari TULT ke BTP
    [-165, 15, 50, 12], // jalan depan asrama
    [-65, 15, 50, 12],
    [-330, 490, 80, 10], // jalan gerbang selatan
    [-580, 212, 52, 6], // parkiran antara GSG dan Gedung Bangkit
    [-697, 220, 52, 7], // tepi halaman GSG
  ],
  RAPAT = 7.5, // jarak terdekat antarpohon di sana, meter: selebar tajuknya
  RAPAT_JAUH = 16, // yang jauhnya lebih dari TEPI dari jalan
  TEPI = 18;
const diLebat = (x, z) => LEBAT.some(([a, b, r]) => Math.hypot(x - a, z - b) < r),
  rataDi = (x, z) => LEBAT.find(([a, b, r, j]) => j && Math.hypot(x - a, z - b) < r)?.[3];

const diLega = (x, z) => Math.hypot(x - LEGA.x, z - LEGA.z) < LEGA.r;

// Pengganti pohon besar di luar TULT dan LEBAT: ketapang kecil seperti di TULT, renggang, cuma di pinggir jalan dan bukan di trotoar.
// pengganti()(nama, daftar) -> { nama, daftar } untuk tanam(), atau null kalau daerah itu tidak perlu diganti. Jarak dan undian
// dari letaknya sendiri, jadi undian bersama tidak bergeser.
const DIGANTI = /^(peneduh|pohon|trembesi|teduh)/,
  JAUH_JALAN = 16, // paling jauh dari tepi jalan, meter
  ANTARA = 24; // jarak terdekat antarpohon kecil, meter
const undi = (x, z, n) => Math.abs(Math.sin(x * 12.99 + z * 78.23 + n * 37.7) * 43758.5) % 1;
export function pengganti(diJalan) {
  const berdiri = new Map();
  return (nama, daftar) => {
    if (ADA_POHON || !DIGANTI.test(nama) || KECIL.test(nama)) return null;
    const daerah = nama.match(DAERAH)?.[1] || '',
      L = berdiri.get(daerah) || [],
      isi = [];
    berdiri.set(daerah, L);
    for (const [x, z] of daftar) {
      if (diLebat(x, z) || diTrotoar(x, z) || diJalan(x, z, 1.5) || !diJalan(x, z, JAUH_JALAN)) continue;
      const sudah = L.some(([a, b]) => Math.hypot(a - x, b - z) < 0.01);
      if (!sudah && L.some(([a, b]) => Math.hypot(a - x, b - z) < ANTARA)) continue;
      if (!sudah) L.push([x, z]);
      const k = 0.5 + 0.16 * undi(x, z, 1);
      isi.push([x, z, 1.05 + 0.4 * undi(x, z, 2), 6.28 * undi(x, z, 3), [k, k * 1.06, k * 0.8], 0]);
    }
    return isi.length ? { nama: nama.length % 2 ? 'ketapang4' : 'ketapang5', daftar: isi } : null;
  };
}

// Satu penyaring untuk satu peta. ditanam(nama, daftar letak [x, z, …]) -> benar untuk tiap pohon yang jadi ditanam.
// Jarak hanya dibandingkan di dalam satu daerah, jadi hasilnya tidak bergantung daerah mana yang dimuat dulu. Daerah yang
// dimuat ulang mendapat pohon yang sama: pohon yang sudah tercatat selalu lolos.
export function penyaring(diJalan) {
  const berdiri = new Map();
  const besar = (nama, daftar) => {
    const daerah = nama.match(DAERAH)?.[1] || '',
      L = berdiri.get(daerah) || [];
    berdiri.set(daerah, L);
    return daftar.map(([x, z]) => {
      if (!diLebat(x, z) || diTrotoar(x, z) || diJalan(x, z, nama === 'peneduhmudabarat' ? 0.7 : 1.2)) return false; // pohon muda di median
      if (L.some(([a, b]) => Math.hypot(a - x, b - z) < 0.01)) return true;
      const jarak = rataDi(x, z) || (diJalan(x, z, TEPI) ? RAPAT : RAPAT_JAUH);
      if (L.some(([a, b]) => Math.hypot(a - x, b - z) < jarak)) return false;
      L.push([x, z]);
      return true;
    });
  };
  return (nama, daftar) => {
    if (!ADA_POHON && SEMUA.test(nama) && !KECIL.test(nama))
      return DIGANTI.test(nama) ? besar(nama, daftar) : daftar.map(() => false);
    let no = 0;
    if (/^(perdubelukar|semakgulma|semakrambat)/.test(nama)) return daftar.map(([x, z]) => !(diLega(x, z) && no++ % 2));
    if (!POHON.test(nama)) return daftar.map(() => true);
    const kurang = DIKURANGI.test(nama) && daftar.length > SEDIKIT,
      renggang = DIRENGGANGKAN.test(nama),
      daerah = nama.match(DAERAH)?.[1] || '',
      L = berdiri.get(daerah) || [];
    berdiri.set(daerah, L);
    return daftar.map(([x, z]) => {
      if (diTrotoar(x, z) || (kurang && no++ % 2)) return false;
      if (!renggang) return true;
      const jarak = diLega(x, z) ? LEGA.renggang : RENGGANG;
      let sudah = false,
        dekat = false;
      for (const [a, b] of L) {
        const d = Math.hypot(a - x, b - z);
        if (d < 0.01) sudah = true;
        else if (d < jarak) dekat = true;
      }
      if (sudah) return true;
      if (!dekat) L.push([x, z]);
      return !dekat;
    });
  };
}
