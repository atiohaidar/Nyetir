// Bagian kampus di selatan TULT yang sudah punya daerah sendiri. Kampung dan pohon latar tidak ditaruh di dalamnya.
// Koordinat denah: x utara, z timur, meter. Letak diukur dari foto satelit, bentuk dari rekaman drone (Juli sampai November 2026).
// Jalan yang sudah dicocokkan dengan foto 360 dari atap mobil (30 Desember 2026) dan OpenStreetMap: selatan, sambung, timur, aula, masuk, raya, utama, boulevard, lapangan.
export const WILAYAH = [
  [[-24, 95], [4, 95], [9, 128], [-1, 131], [-9, 172], [-14, 203], [-20, 221], [-34, 234], [-56, 245], [-81, 257], [-92, 275], [-102, 294], [-128, 372], [-150, 400], [-200, 404], [-345, 396], [-345, 240], [-206, 230], [-206, 22], [-46, 30], [-46, 95]],
  [[-206, 236], [-206, 12], [-213, -48], [-300, -48], [-320, -20], [-500, -20], [-500, 240], [-345, 244]],
  [[-654, 56], [-499, 56], [-499, 162], [-600, 162], [-600, 452], [-640, 452], [-654, 402]],
  [[-600, 160], [-500, 160], [-500, 238], [-344, 242], [-344, 392], [-400, 392], [-440, 412], [-452, 452], [-600, 452]],
  [[-640, 400], [-452, 440], [-400, 390], [-262, 386], [-200, 398], [-150, 400], [-132, 366], [-128, 372], [-150, 420], [-200, 480], [-262, 580], [-300, 640], [-640, 640]],
  [[49, 81], [69, 203], [83, 314], [100, 459], [102, 494], [115, 517], [122, 592], [118, 631], [79, 656], [29, 645], [-21, 627], [-101, 587], [-139, 572], [-214, 580], [-223, 521], [-131, 512], [-74, 534], [4, 572], [44, 587], [79, 596], [63, 606], [62, 594], [58, 535], [42, 501], [40, 462], [23, 322], [9, 212], [-10, 86]],
];
const dalam = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const diKampus = (x, z) => WILAYAH.some(p => dalam(p, x, z));
// sumbu jalan yang dipakai lebih dari satu daerah: [titik, lebar]
export const JALAN = {
  selatan: [[[-1.7, 100], [-4.6, 115.5], [-7.7, 131], [-10.6, 147], [-13.6, 163], [-16.6, 178], [-19.6, 194], [-21.1, 202], [-23.2, 209.6], [-26.2, 217], [-31, 223], [-37.5, 227.7], [-44.4, 231.6], [-58.8, 238.6], [-73.4, 245.2], [-80.8, 248.6], [-86.6, 252.4], [-91.6, 258.8], [-98.2, 270.2], [-108, 287.5]], 4.8],
  // jalan di depan Convention Hall, jalan di utara gedung ekonomi, dan jalan utama industri kreatif ke selatan
  aula: [[[[-163, 255], [-168.5, 265.5], [-176, 279.5], [-186, 295], [-196, 308], [-207.5, 320]], 6.8], [[[-147.5, 355], [-154, 352.3], [-161.5, 348.1], [-176, 338.9], [-191.2, 329.3], [-198.7, 324.6], [-207.5, 320]], 6], [[[-207.5, 320], [-213.9, 325.5], [-219.1, 330.6], [-224.8, 337.2], [-236.2, 350.8], [-251.5, 368.5], [-260, 379.5], [-268.5, 391]], 7.1]],
  // jalan di depan asrama putri, dan jalan dari tepi kolam ke depan GKU
  putri: [[[-205, 17.8], [-209, 31], [-215, 42], [-230, 49], [-262, 53], [-300, 55], [-345, 56], [-362, 62], [-378, 74], [-396, 82.5], [-420, 84.5], [-500, 85.5]], 8.4],
  gku: [[[-200, 226], [-216, 216], [-238, 210], [-252, 200], [-264, 189], [-280, 176], [-300, 171], [-344, 171], [-412, 172]], 7],
  // jalan utama dari gerbang depan sampai halaman rektorat
  utama: [[[-493, 236], [-493.3, 259], [-492.2, 276], [-491.2, 300], [-490, 325], [-489, 343]], 7.6],
  // jalan raya di selatan kampus, jalan masuk gerbang tengah, dan jalan di belakang gedung ekonomi
  raya: [[[-640, 484], [-612, 473], [-582, 459], [-552, 451.5], [-520, 454], [-495, 460], [-482.5, 466.2], [-469.6, 474.1], [-457, 484.3], [-445, 495], [-433.4, 506], [-422, 517.1], [-410.6, 528.4], [-391.7, 546.9], [-376, 562], [-359, 574], [-338, 595], [-322, 616], [-314, 640]], 9.5],
  masuk: [[[-375.2, 520.9], [-369, 514.3], [-360, 504.3], [-350.5, 493.8], [-336.2, 478.3], [-314.3, 454], [-304.9, 443.8], [-291.5, 429], [-284.5, 421], [-279, 412], [-274, 401.5], [-268.5, 391]], 8],
  belakang: [[[-322, 612], [-304, 598], [-286, 580], [-276, 560], [-262, 526], [-240, 492], [-216, 457], [-196, 426], [-176, 398], [-159, 373], [-147.5, 355]], 6.5],
  kolam: [[[-200, 21], [-200, 120], [-200, 229]], 6],
  // sambungan jalan belakang: dari ujung jalan selatan ke belakang gedung ekonomi, dan dari ujung jalan kolam ke depan Convention Hall
  // (letaknya dari OpenStreetMap, © kontributor OpenStreetMap, ODbL)
  timur: [[[-108, 287.5], [-117.3, 302], [-125.3, 315.7], [-134.1, 331.4], [-147.5, 355]], 6.2],
  // sisi barat: dari ujung jalan asrama putri sampai jalan raya, menurut OpenStreetMap
  barat: [[[-500, 85.5], [-506, 84.6], [-511, 82], [-515, 78.2], [-519.5, 74.6], [-525, 72.6], [-531, 72], [-560, 72.6], [-622, 74.3], [-627, 74.9], [-631.4, 77], [-634.6, 80.6], [-636.6, 85.4], [-637, 91], [-636, 200], [-633, 300], [-630.6, 356], [-628.6, 372], [-625.4, 386], [-620, 398], [-612, 409], [-594, 428.4], [-582, 440.4], [-576.6, 447.4], [-573, 455]], 6.6],
  // Jl. Sukapura di timur kampus, dari kebun TULT sampai jalan belakang, menurut OpenStreetMap
  sukapura: [[[20.8, 74.2], [19.6, 83.6], [23.9, 111.6], [38.9, 207.6], [48.9, 283.6], [52.9, 317.6], [69.8, 441.6], [70.5, 460.6], [71.8, 486.6], [72.1, 497.6], [74.5, 506.6], [82.8, 518.6], [86.2, 525.6], [87.8, 534.6], [89.8, 547.6], [91.8, 592.6], [92, 610.6], [90.4, 618.6], [85.8, 624.2], [78.8, 626], [69.8, 624.1], [36.9, 615.6], [14.8, 609.6], [-8.2, 599.6], [-27.1, 590.6], [-43.1, 582.6], [-87.2, 560.6], [-97.2, 555.6], [-110.2, 548.6], [-122.2, 544.6], [-135.2, 542.2], [-151.2, 541], [-164.2, 542.6], [-218.2, 550.8], [-238.1, 553.9], [-250.1, 555.7], [-264.1, 557.8], [-276.1, 559.6]], 6.8],
  sambung: [[[-200, 229], [-195, 232], [-189, 236.4], [-180, 243.1], [-171.5, 249.3], [-163, 255], [-148, 264.6], [-134, 273.6], [-121, 281.6], [-108, 287.5]], 5.8],
};
// Semua jalan yang saling bertemu, dipakai simpang.js untuk memotong kanstin di mulut jalan dan membulatkan sudutnya.
//   daerah  berkas yang menggambarnya     titik, lebar  kalau tidak diambil dari JALAN     pakai(p)  bagian yang berkanstin
//   polos   digambar tanpa kanstin        tanpa         sudah digambar di tempat lain, hanya memotong kanstin jalan lain
//   sisi    [1] atau [-1] = kanstin di satu sisi saja            bahan  permukaannya, bawaan aspal [6, 3]
// halaman aspal di samping jalan masuk dipakai latihan drift, manuver, dan motor: di sisi ini jalan masuknya tanpa kanstin dan tanpa pohon, supaya jalurnya tidak terpotong
export const diLatihan = (x, z) => { const S = JALAN.masuk[0]; if (z < 391 || z > 447) return false; let i = 1; while (S[S.length - 1 - i][1] < z) i++; const a = S[S.length - i], b = S[S.length - 1 - i]; return x > a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); };
export const JARINGAN = [
  { nama: 'asrama', titik: [[-206, 17.7], [-60, 17.7]], lebar: 6.2, tanpa: true },
  { nama: 'selatan', daerah: 'tengah' }, { nama: 'kolam', daerah: 'tengah' }, { nama: 'timur', daerah: 'aula' }, { nama: 'sambung', daerah: 'aula' },
  { nama: 'aula', titik: JALAN.aula[0][0], lebar: 6.8, daerah: 'aula' }, { nama: 'aula2', titik: JALAN.aula[1][0], lebar: 6, daerah: 'aula' }, { nama: 'kreatif', titik: JALAN.aula[2][0], lebar: 7.1, daerah: 'aula', pakai: p => p[1] < 338 },
  { nama: 'pelataran', titik: [[-185, 293.6], [-174, 297.5]], lebar: 8, y: .016, daerah: 'aula', polos: true },
  { nama: 'putri', daerah: 'gku' }, { nama: 'gku', daerah: 'gku' }, { nama: 'samping', titik: [[-420, 85], [-420, 172]], lebar: 5.5, y: .014, daerah: 'gku', polos: true },
  ...[[-263, 6.5, 53, 84], [-248, 5.5, 53, 84], [-229.5, 5.5, 49, 84], [-213, 7.5, 40, 84], [-213, 7.5, 198, 214], [-307, 7.5, 55, 171], [-326, 7.5, 72, 171]].map(([x, lebar, a, b], i) => ({ nama: 'lorong' + i, titik: [[x, a], [x, b]], lebar, tanpa: true })),
  { nama: 'danaugku', titik: [[-462, 204], [-452, 192], [-446, 180], [-434, 174], [-410, 172]], lebar: 5.4, tanpa: true },
  { nama: 'utama', daerah: 'danau', y: .024, bahan: [0, 3], pakai: p => p[1] > 262 }, // boulevard gerbang depan: jalur masuk dan jalur keluar, masing-masing satu arah, dipisah median bertanaman
  { nama: 'boulevardmasuk', titik: [[-489.9, 352], [-489.6, 366], [-488.4, 390], [-487.4, 418], [-486.7, 441.9], [-486.1, 457.5], [-486.2, 464.7]], lebar: 6.7, y: .024, bahan: [0, 3], daerah: 'danau' }, { nama: 'boulevardkeluar', titik: [[-483.5, 352], [-482.3, 366], [-481.4, 380], [-480, 410], [-479.4, 427], [-478.7, 460.3], [-478.9, 466.5]], lebar: 4.4, y: .0245, bahan: [0, 3], daerah: 'danau' },
  { nama: 'putaran', titik: Array.from({ length: 33 }, (_, i) => [-489 + 6 * Math.sin(i / 16 * Math.PI), 343 - 6 * Math.cos(i / 16 * Math.PI)]), lebar: 12, y: .026, bahan: [0, 3], daerah: 'danau', sisi: [-1] },
  { nama: 'lapangan', titik: [[-495, 345.4], [-499, 346.5], [-508, 347.3], [-527, 348], [-549, 349], [-571, 350.4], [-592, 352.4], [-603, 353.4], [-617.6, 354.6], [-631, 355.2]], lebar: 10.6, y: .016, bahan: [0, 3], daerah: 'selatan' },
  { nama: 'barat', daerah: 'barat' }, { nama: 'sukapura', daerah: 'sukapura', y: .0287, polos: true }, { nama: 'raya', daerah: 'selatan', y: .0291 }, { nama: 'masuk', daerah: 'selatan', y: .0293, pakai: p => p[1] > 398 && !diLatihan(...p) }, { nama: 'belakang', daerah: 'selatan', y: .0295 },
  // gerbang tengah: jalur keluar dan jalur masuk mengapit pos jaga
  { nama: 'gerbangkeluar', titik: [[-375.2, 520.9], [-377.8, 527.5], [-380.8, 533.2], [-384.6, 538.6], [-391.7, 546.7]], lebar: 6.3, y: .0289, daerah: 'selatan' }, { nama: 'gerbangmasuk', titik: [[-375.2, 520.9], [-386.2, 527.5], [-390.2, 530.1], [-399.7, 539.1]], lebar: 4.5, y: .0285, daerah: 'selatan' },
  // parkiran FIT: jalan masuk, jalan keluar, jalan satu arah di depan gedung, dan sambungannya ke petak parkir
  { nama: 'fitmasuk', titik: [[-336.2, 478.3], [-345.7, 471], [-357.5, 460.8]], lebar: 5.5, y: .021, bahan: [0, 3], daerah: 'selatan' }, { nama: 'fitkeluar', titik: [[-328.5, 470.1], [-342, 458.6], [-349.5, 452.2]], lebar: 5.4, y: .0215, bahan: [0, 3], daerah: 'selatan' },
  { nama: 'fitdepan', titik: [[-349.5, 452.2], [-356.4, 461.7], [-369.4, 473.9], [-380.5, 485.6], [-392, 497.7], [-405, 511.4]], lebar: 7.7, y: .022, bahan: [0, 3], daerah: 'selatan' },
  { nama: 'fitujung1', titik: [[-365, 471.5], [-360, 479]], lebar: 7, y: .0225, bahan: [0, 3], daerah: 'selatan', polos: true }, { nama: 'fitujung2', titik: [[-401.5, 508], [-392, 514]], lebar: 7.5, y: .0225, bahan: [0, 3], daerah: 'selatan', polos: true },
  // dari jalan masuk ke halaman dan parkiran FKB
  { nama: 'fkb1', titik: [[-314.2, 454.1], [-309.3, 457.1], [-300, 463]], lebar: 7, y: .021, bahan: [0, 3], daerah: 'selatan' }, { nama: 'fkb2', titik: [[-300, 463], [-305.2, 470.5], [-310.2, 476.6], [-315.2, 482.4], [-318.5, 486.6]], lebar: 8.4, y: .0215, bahan: [0, 3], daerah: 'selatan' },
];
