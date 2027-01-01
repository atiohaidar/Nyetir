// Angka tiap mobil pemain: ukuran, berat, mesin, ban, pegas, dan setir. Rumus geraknya satu untuk semua (gerak.js); yang membedakan mobil cuma angka di sini.
// new Mobil(x, y, t, gigi, 'avanza') membawa angkanya sendiri di m.spek, dan semua yang menerima mobil membaca dari situ. Ertiga = bawaan, juga untuk yang tidak dikenal (kabar dari versi lama).
// Tidak bergantung pada Three.js atau halaman. Satuan meter, kilogram, detik, newton, radian. Titik acuan = tengah gandar belakang, kiri dan maju positif
import { TUAS } from './rem-tangan.js';

// ---------- Suzuki Ertiga, penggerak roda depan. Angkanya dijaga uji/ertiga-tetap.mjs: sama persis sampai bit terakhirnya
export const UKURAN = { L: 2.740, W: 1.695, P: 4.265, jejakDepan: 1.480, jejakBelakang: 1.490, depan: .800, belakang: .725, Rmin: 5.2, rodaR: .311, rodaPutar: .311 }  /* rodaPutar = jari-jari ban waktu menggelinding menahan beban, untuk putaran mesin; rodaR = letak as rodanya */;
export const ATUR = {
  putaran: 1.75, kembali: 1.6,                           // putaran setir ke satu sisi; setir yang diputar mouse paling cepat sekian putaran per detik
  massa: 1260, gulir: .013, udara: .00038,               // gulir (g) dan hambatan udara (m/s2 per (m/s)2)
  merayap: 2.08, tarikRayap: .65,                        // lepas rem di D atau R, sekitar 6 km/jam (perkiraan)
  masuk: .3, tahanMundur: 2.8, balik: [3.5, 5.5],                           // kopling matic menggigit pelan-pelan sesudah tuasnya pindah (detik); R menunggu mobil di bawah laju ini kalau masih maju (m/s, 10 km/jam: katup pengamannya); balik = rem yang diinjak sendiri selama menunggu itu, tanpa dan dengan gas (m/s2)
  rem: 9.1, remPelan: 3.4, remNaik: .3, g: 9.81,         // rem penuh (m/s2, uji jalan Ertiga: 44,5 m dari 100, 27,4 sampai 28,7 m dari 80 km/jam), rem terdalam waktu merayap, waktu kaki sampai penuh
  cengkeram: 1, luncur: .8,                              // gesek ban harian di aspal kering waktu menggigit, dan waktu terkunci lalu meluncur (perkiraan)
  penggerak: 'depan', bakar: false,                      // roda yang diputar mesin, lihat PENGGERAK. bakar = sopirnya bisa memutar ban di tempat dengan rem kaki depan, lihat Mobil.satu
};
// Mesin 1.5 dan matic 4 percepatan. Torsi dan nisbahnya mengikuti kelas mobil ini (perkiraan), efisiensinya disetel ke 0-60 dan 0-100 km/jam yang asli
export const MESIN = { torsi: [[700, 88], [1500, 114], [2500, 128], [4400, 138], [6000, 122], [6400, 60], [6600, 0]], gigi: [2.875, 1.568, 1, .697], mundur: 2.3, akhir: 4.375, efisien: .82, diam: 780, selip: 1350, pengali: 1, putar: .11, berat: 40, pindah: .24, cepat: 1, kaki: null };  // pengali 1 = torsi konverter paling banyak dua kali lipat, yaitu waktu rodanya ditahan (lazimnya 1,8 sampai 2,5). berat = kelembaman roda gigi dan turbin konverter di roda, gigi satu (kg), dipakai waktu ban depan berputar di tempat. cepat = pengali putaran mesin waktu pindah gigi, kaki = mundurnya didorong kaki [m/s, m/s2] (motor)
// bagian tenaga mesin untuk [gandar depan, gandar belakang]. Ertiga depan, Avanza belakang
export const PENGGERAK = { depan: [1, 0], belakang: [0, 1] };
// Ban per gandar: kaku = gaya samping per radian per newton beban, bentuk = lengkung Magic Formula (puncak di sudut selip 12 derajat depan, 10 belakang, lalu turun landai), endap = jarak gelinding sampai gayanya jadi (m), peka dan lunak = gesek dan kekakuan yang hilang kalau beban ban jadi dua kali.
// samping = batas ke samping dibanding batas memanjang, [depan, belakang]. Depan lebih kecil: bannya rebah waktu badan miring dan menahan mesin, jadi penggerak depan habis di depan dulu (melebar), bukan melintir.
// Nilai pasti keduanya perkiraan, disetel supaya setir setengah putaran kiri lalu kanan di 70 km/jam masih pulih sendiri; batas tikungannya tetap sekitar .76 g.
// abs = [depan, belakang]. Depan: selip gelinding yang dijaga ABS (12% dari laju di puncaknya, di sini disamakan dengan tan 12 derajat puncak sampingnya). Gaya ban searah selipnya, jadi makin besar sudut selip, makin sedikit untuk mengerem dan makin banyak untuk berbelok. Belakang: bagian gesek yang tetap untuk mengerem, sedikit (EBD) supaya buntutnya tetap memegang (perkiraan)
// panas = ban yang diputar di tempat: tenaga gosokan (J) sampai kulit karet yang menyentuh aspal panas penuh, waktu dinginnya (detik), dan gesek luncur yang hilang waktu itu (perkiraan). Karet yang meleleh licin, jadi putarannya naik sendiri dan berasap
export const PANAS = { tenaga: 8000, dingin: 3, hilang: .35 };
export const BAN = { depan: 13, belakang: 17, bentuk: 1.35, endap: .35, peka: .15, lunak: .4, samping: [.8, 1], abs: [.21, .3] };
// Badan mobil: titik berat 1,55 m di depan gandar belakang dan 60 cm dari tanah (perkiraan untuk MPV sekelas ini), pegas dan peredam per roda.
export const BADAN = { b: 1.55, tinggi: .6, tinggiSamping: .6, putar: 2050, angguk: 1950, miring: 480, pegas: 23000, redam: 2300, penstabil: 24000, stabilDepan: .7, mentok: .085, pegasMentok: 160000, kaku: 0 };  // kaku = gandar belakang satu batang bertenaga: seberapa banyak ban yang diputar di tempat kehilangan pegangan sampingnya (0 = tidak dihitung)

// setir tanpa tangan: dipakai lepasSetir di gerak.js
// Angka khas mobil kecil berpenggerak depan (perkiraan, bukan data pabrik Ertiga). "Di setir" = di roda kemudi, "di roda" = di sumbu belok roda depan, kira-kira 15 kali lebih besar
export const SETIR = {
  J: .07,                                                 // kg m2 di setir: roda kemudi .035, sisanya motor power steering dan dua roda depan
  jejakBan: .024, habis: .3, jejakKaster: .02,            // m: gaya samping jatuh di belakang tengah tapak menurut arah jalan (pneumatic trail), hilang waktu selipnya .3 rad; tapak di belakang sumbu belok menurut badan mobil (mechanical trail)
  kingpin: .22, lengan: .04,                              // rad kemiringan sumbu belok, m jaraknya ke tengah tapak: roda yang berbelok mengangkat hidung mobil, beratnya menekan balik, juga waktu pelan
  puntir: 250, gelinding: .37,                            // Nm di roda: memuntir tapak dua ban di aspal waktu diam; m yang harus digelindingkan supaya puntiran itu lepas (seperlimanya kalau bannya menyelip). Jadi berhenti = tertahan, merayap = malas
  gesek: .3, redam: .5, redamLaju: .2,                   // Nm gesekan kering di setir, Nm per rad/s, dan tambahannya tiap m/s di atas 8 m/s: power steering meredam lebih kuat waktu kencang
  batasMotor: 13, redamMotor: .35,                        // rad/s: di atas laju putar ini (2 putaran per detik) motor power steering tidak sanggup mendahului dan malah menahan, Nm per rad/s tiap rad/s kelebihannya
  pusat: 4, pusatLaju: .4, pusatMaks: 12, sekitar: .25,   // Nm di setir: power steering menuntun ke tengah selama mobil jalan (active return), tambahannya tiap m/s di atas 8 m/s dan batasnya, penuh mulai sekitar .25 rad dari lurus. Ini setelan rasa, bukan angka pabrik
  tangan: .04, terus: 1,                                  // roda kemudi yang dilepas selagi diputar meneruskan putarannya: laju jari dihaluskan sekian detik, paling cepat sekian putaran per detik (lebih dari itu lewatnya dari lurus terasa meleset)
};

// g: paling tajam yang diminta tombol. Di jalan kampus (sampai 40 km/jam) di bawah batas ban supaya gampang ditakar. Mulai 50 km/jam tombol yang ditahan memakai seluruh ban: roda depan berhenti di sudut selip sekitar 6 sampai 8 derajat,
// tempat gaya sampingnya sudah 90 sampai 97 persen. Lebih dalam dari itu cuma menggesek dan memakan laju. Batasnya ikut turun di permukaan yang gesekannya kecil
export const BELOK = .54, NGEBUT = .79, KENDUR = .45;  // KENDUR = bagian rem yang dilepas kaki waktu setirnya dibelokkan penuh sambil ngebut: sisanya dipakai ban depan untuk berbelok
export const MUNDUR = 7;                                  // m/s: laju mundur waktu kaki sopir berhenti menambah gas (25 km/jam)
export const HALUS = { maju: 2.8, mundur: .95, gas: .375, lepas: 1.25 }; // latihan parkir: kaki sopir ringan, jadi mobil menetap di sekitar laju ini (m/s) tanpa batas yang kaku, dan waktu dilepas kakinya sudah di atas rem (m/s2)
// ---------- niat: W dan panah atas ditekan bareng, begitu juga S, A, dan D dengan panahnya. Sopirnya mengerahkan tenaga; ban, berat, dan lingkaran geseknya tetap yang sama, jadi mobil tetap bisa melebar atau melintir.
// Pedal: kaki = detik sampai gas penuh, rem = detik sampai rem penuh, tekan = rem sedalam-dalamnya (m/s2, sampai batas gesek ban; ABS yang menahannya), kendur = bagian rem yang masih dilepas waktu belok,
// tenaga = mesinnya diperas: tambahan dari mesin biasa (setelan permainan, bukan angka Ertiga), naik dan turun = putaran mesin waktu matic menaikkan dan menurunkan gigi, pindah = detik tiap pindah gigi, mundur = laju mundur waktu gasnya berhenti ditambah (m/s, 47 km/jam, putaran mesinnya sekitar 4000).
// Setir: laju = secepat apa tangan membanting (kali sudut penuhnya tiap detik), dalam = sudut tambahan di atas batas tombol biasa (rad, roda depan sampai puncak gesek bannya), mundurG = batas belok waktu mundur, hampir mentok, untuk J-turn, buntut = sejauh apa buntut boleh keluar (rad) sebelum tangan membalas sendiri selama tombolnya ditahan
export const NIAT = { kaki: .1, rem: .12, tekan: 9.7, kendur: .5, tenaga: .3, naik: 6100, turun: 4600, pindah: .13, mundur: 13, laju: 14, dalam: .08, mundurG: 3, buntut: .2, tahan: .1,
  // sentakan dari diam (W + panah): gas dibuka penuh dalam sepersepuluh detik tanpa menahan di batas ban, jadi kalau dorongan mesinnya lebih besar dari gesek ban penggeraknya, ban itu berdecit sampai kaki sopirnya menahan lagi
  // selip = putaran lebih paling besar yang dibiarkan (m/s), bakar = lamanya (detik), hangat = gesek waktu itu dibanding biasanya, paling = percepatan paling besar yang diminta (g), kopling = kopling manual yang bisa dilepas mendadak di putaran tenaga puncak (motor); matic tidak bisa
  selip: 5, bakar: .3, hangat: 1, paling: 9, kopling: false };

// ---------- satu mobil lengkap: yang diturunkan dari angkanya dihitung sekali di sini. Isinya selalu bernama dan berurutan sama, jadi mesin JavaScript membaca semua mobil secepat membaca satu mobil
function rakit(id, nama, { UKURAN: U, ATUR: A, MESIN, BAN, PANAS, BADAN: B, SETIR, TUAS, TOMBOL, NIAT, HALUS, REBAH = null }) {
  const RB = Math.sqrt(U.Rmin ** 2 - U.L ** 2) - U.jejakDepan / 2, RODA = [[U.L, U.jejakDepan / 2], [U.L, -U.jejakDepan / 2], [0, U.jejakBelakang / 2], [0, -U.jejakBelakang / 2]];
  // RB = radius putar tengah gandar belakang waktu setir mentok (Ertiga 3,68 m), TENGAH = tengah badan di depan gandar belakang, BEBAN = beban diam tiap roda (N)
  const DAYA = Math.max(...MESIN.torsi.map(([n, t]) => n * t)) * Math.PI / 30 * MESIN.efisien;  // tenaga paling besar yang sampai ke roda (W)
  return { id, nama, DAYA, UKURAN: U, ATUR: A, MESIN, BAN, PANAS, BADAN: B, SETIR, TUAS, TOMBOL, NIAT, HALUS, RB, MENTOK: Math.atan(U.L / RB), RODA, TENGAH: (U.L + U.depan - U.belakang) / 2, BEBAN: RODA.map(([f]) => A.massa * A.g * (f ? B.b : U.L - B.b) / U.L / 2), TEPI: null /* tepi badan untuk benturan, diisi tabrak.js */, REBAH };
}
export const ERTIGA = rakit('ertiga', 'Ertiga', { UKURAN, ATUR, MESIN, BAN, PANAS, BADAN, SETIR, TUAS, TOMBOL: { belok: BELOK, ngebut: NGEBUT, kendur: KENDUR, mundur: MUNDUR }, NIAT, HALUS });
export const RB = ERTIGA.RB, MENTOK = ERTIGA.MENTOK, RODA = ERTIGA.RODA;

// ---------- Toyota Avanza 1.3 G matic, generasi pertama sesudah facelift (2006 sampai 2011): mesin membujur di depan, penggerak roda belakang, gandar belakang kaku.
// Dari sumber (daftarnya di uji/avanza.mjs): panjang, lebar, jarak sumbu, jejak, radius putar 4,7 m, ban 185/70 R14, 92 PS di 6000 rpm, 120 Nm di 4400 rpm, nisbah gigi A4Q-D, 0-100 km/jam 17,4 detik dan laju puncak 150 km/jam (uji jalan Kompas).
// Perkiraan: berat 1.155 kg termasuk sopir, letak titik berat, kelembaman, pegas, bentuk kurva torsi di luar dua titik itu, sifat ban, dan jarak rem
const AVANZA = rakit('avanza', 'Avanza', {
  UKURAN: { L: 2.655, W: 1.63, P: 4.12, jejakDepan: 1.405, jejakBelakang: 1.415, depan: .63, belakang: .835, Rmin: 4.7, rodaR: .307, rodaPutar: .295 },
  ATUR: { ...ATUR, massa: 1155, udara: .00046, rem: 9, cengkeram: .94, luncur: .76, penggerak: 'belakang', bakar: true },
  MESIN: { torsi: [[700, 72], [1000, 86], [1500, 97], [2000, 104], [2500, 110], [3000, 114], [3500, 117], [4000, 119.3], [4400, 120], [5000, 117], [5500, 112.5], [6000, 107.7], [6300, 98], [6600, 0]], gigi: [2.731, 1.526, 1, .696], mundur: 2.29, akhir: 5.571, efisien: .745, diam: 750, selip: 1350, pengali: .9, putar: .1, berat: 38, pindah: .3, cepat: 1, kaki: null },
  BAN: { ...BAN, depan: 12.5, belakang: 18.5, samping: [.86, 1] }, PANAS: { ...PANAS, hilang: .25 },
  BADAN: { b: 1.38, tinggi: .62, tinggiSamping: .62, putar: 1700, angguk: 1700, miring: 470, pegas: 21000, redam: 2400, penstabil: 21000, stabilDepan: .75, mentok: .09, pegasMentok: 150000, kaku: .8 },
  SETIR: { ...SETIR }, TUAS: { ...TUAS, torsi: 7600 }, TOMBOL: { belok: BELOK, ngebut: .785, kendur: KENDUR, mundur: MUNDUR }, NIAT: { ...NIAT }, HALUS: { ...HALUS },
});

// ---------- Suzuki GSX-R150, motor sport 150 cc. Rumusnya sama dengan mobil: dua ban depan dan dua ban belakang yang hampir berimpit (jejak 30 cm) mewakili satu ban lebar, dan beban samping tidak pindah antar ban karena motornya rebah (tinggiSamping 0).
// Dari sumber pabrik: jarak sumbu 1.300 mm, berat 131 kg, 19,2 PS di 10.500 rpm, 14 Nm di 9.000 rpm, 6 gigi. Perkiraan: pengendara 75 kg, titik berat, kelembaman, pegas, sifat ban, rem, dan efisiensi (disetel ke 0-100 sekitar 11 detik dan laju puncak sekitar 135 km/jam)
// REBAH: maks = rebah paling dalam (rad), sigap = secepat apa badannya mengayun, laju dan lintang = jatuh kalau buntutnya melintang lebih dari sekian rad di atas laju itu, benturan = m/s yang menjatuhkan, lama dan bangun = detik tergeletak dan detik berdirinya. Roda depan terangkat: condong = pengendaranya mundur (m), redam = badannya menahan ayunan (per detik), jengkang = terbalik ke belakang lewat sudut ini (rad)
const MOTOR = rakit('motor', 'GSX-R150', {
  UKURAN: { L: 1.3, W: .7, P: 2.005, jejakDepan: .3, jejakBelakang: .3, depan: .288, belakang: .417, Rmin: 3, rodaR: .307, rodaPutar: .3 },
  ATUR: { ...ATUR, putaran: 1.1, kembali: 1.2, massa: 206, gulir: .016, udara: .0011, tarikRayap: 0, masuk: .2, balik: [3, 4.5], rem: 8.6, remPelan: 3.2, remNaik: .25, cengkeram: 1, luncur: .78, penggerak: 'belakang', bakar: false },
  MESIN: { torsi: [[1000, 6], [2500, 8.6], [4000, 10.4], [6000, 12.2], [8000, 13.6], [9000, 14], [10500, 12.9], [11500, 11], [12500, 6], [13000, 0]], gigi: [2.75, 1.81, 1.38, 1.17, 1, .87], mundur: 2.75, akhir: 10.2, efisien: .91, diam: 1500, selip: 4300, pengali: 0, putar: .004, berat: 5, pindah: .16, cepat: 1.9, kaki: [1.25, .9] },
  BAN: { ...BAN, depan: 16, belakang: 19, endap: .2, peka: .08, samping: [.93, 1] }, PANAS: { ...PANAS, tenaga: 3000, hilang: .2 },
  BADAN: { b: .65, tinggi: .55, tinggiSamping: 0, putar: 34, angguk: 36, miring: 16, pegas: 14000, redam: 900, penstabil: 0, stabilDepan: .5, mentok: .07, pegasMentok: 60000, kaku: 0 },
  SETIR: { ...SETIR, J: .16, pusat: 1.2, pusatLaju: .1, pusatMaks: 3, redam: 1.1, gesek: .15, redamMotor: 0 }, TUAS: { torsi: 1500, naik: .15, lepas: .08, roda: 6 },
  TOMBOL: { belok: .6, ngebut: .84, kendur: .4, mundur: 1.3 }, NIAT: { ...NIAT, tekan: 9.2, tenaga: .15, mundur: 1.6, dalam: .05, pindah: .1, buntut: .12, selip: 1.2, bakar: .35, hangat: 1.08, paling: 1, kopling: true }, HALUS: { ...HALUS, mundur: .7 },
  // tegakkan, sisa, remMin, kendurB, imbang, buang, balas, tegakRem: rem sambil rebah, lihat remRebah(), kakiBelakang(), dan imbangkan() di gerak.js
  REBAH: { tegakkan: .75, sisa: 1.05, remMin: .35, kendurB: .95, imbang: 14, buang: .3, balas: .7, tegakRem: .5, maks: .84, sigap: 9, laju: 6, lintang: .85, benturan: 5, tergeletak: 1.3, lama: 2.4, bangun: .7, condong: .28, redam: 4.5, jengkang: 1.05 },
});

export const KENDARAAN = { ertiga: ERTIGA, avanza: AVANZA, motor: MOTOR }, JENIS_MOBIL = Object.keys(KENDARAAN);
// nama mobil yang sah. Apa pun yang tidak dikenal (kabar dari luar, simpanan lama, kosong) = ertiga
export const rapikanJenis = v => typeof v === 'string' && Object.hasOwn(KENDARAAN, v) ? v : 'ertiga';
export const spekMobil = v => KENDARAAN[rapikanJenis(v)];
