// Gerak Ertiga. Titik acuan = tengah gandar belakang. Satuan meter, detik, radian. Kiri positif, maju positif.
// Arah dunia: x = +X map (utara), y = -Z map. Sudut t dihitung dari +x, berlawanan jarum jam.
import { TUAS, tarikTuas, gandar } from './rem-tangan.js';
import { banKasar } from './tanah.js';
export const UKURAN = { L: 2.740, W: 1.695, P: 4.265, jejakDepan: 1.480, jejakBelakang: 1.490, depan: .800, belakang: .725, Rmin: 5.2, rodaR: .311 };
export const ATUR = {
  putaran: 1.75, kembali: 1.6,                           // putaran setir ke satu sisi; setir yang diputar mouse paling cepat sekian putaran per detik
  massa: 1260, gulir: .013, udara: .00038,               // gulir (g) dan hambatan udara (m/s2 per (m/s)2)
  merayap: 2.08, tarikRayap: .65,                        // lepas rem di D atau R, sekitar 6 km/jam (perkiraan)
  masuk: .3, tahanMundur: 2.8, balik: [3.5, 5.5],                           // kopling matic menggigit pelan-pelan sesudah tuasnya pindah (detik); R menunggu mobil di bawah laju ini kalau masih maju (m/s, 10 km/jam: katup pengamannya); balik = rem yang diinjak sendiri selama menunggu itu, tanpa dan dengan gas (m/s2)
  rem: 9.1, remPelan: 3.4, remNaik: .3, g: 9.81,         // rem penuh (m/s2, uji jalan Ertiga: 44,5 m dari 100, 27,4 sampai 28,7 m dari 80 km/jam), rem terdalam waktu merayap, waktu kaki sampai penuh
  cengkeram: 1, luncur: .8,                              // gesek ban harian di aspal kering waktu menggigit, dan waktu terkunci lalu meluncur (perkiraan)
  penggerak: 'depan',                                    // roda yang diputar mesin, lihat PENGGERAK
};
// Mesin 1.5 dan matic 4 percepatan. Torsi dan nisbahnya mengikuti kelas mobil ini (perkiraan), efisiensinya disetel ke 0-60 dan 0-100 km/jam yang asli
export const MESIN = { torsi: [[700, 88], [1500, 114], [2500, 128], [4400, 138], [6000, 122], [6400, 60], [6600, 0]], gigi: [2.875, 1.568, 1, .697], mundur: 2.3, akhir: 4.375, efisien: .82, diam: 780, selip: 1350, pengali: 1, putar: .11, berat: 40, pindah: .24 };  // pengali 1 = torsi konverter paling banyak dua kali lipat, yaitu waktu rodanya ditahan (lazimnya 1,8 sampai 2,5). berat = kelembaman roda gigi dan turbin konverter di roda, gigi satu (kg), dipakai waktu ban depan berputar di tempat
// bagian tenaga mesin untuk [gandar depan, gandar belakang]. Bawaannya depan; belakang sudah dihitung dan diuji (uji/tangan.mjs), belum ada pilihannya di menu
export const PENGGERAK = { depan: [1, 0], belakang: [0, 1] };
// Ban per gandar: kaku = gaya samping per radian per newton beban, bentuk = lengkung Magic Formula (puncak di sudut selip 12 derajat depan, 10 belakang, lalu turun landai), endap = jarak gelinding sampai gayanya jadi (m), peka dan lunak = gesek dan kekakuan yang hilang kalau beban ban jadi dua kali.
// samping = batas ke samping dibanding batas memanjang, [depan, belakang]. Depan lebih kecil: bannya rebah waktu badan miring dan menahan mesin, jadi penggerak depan habis di depan dulu (melebar), bukan melintir.
// Nilai pasti keduanya perkiraan, disetel supaya setir setengah putaran kiri lalu kanan di 70 km/jam masih pulih sendiri; batas tikungannya tetap sekitar .76 g.
// abs = [depan, belakang]. Depan: selip gelinding yang dijaga ABS (12% dari laju di puncaknya, di sini disamakan dengan tan 12 derajat puncak sampingnya). Gaya ban searah selipnya, jadi makin besar sudut selip, makin sedikit untuk mengerem dan makin banyak untuk berbelok. Belakang: bagian gesek yang tetap untuk mengerem, sedikit (EBD) supaya buntutnya tetap memegang (perkiraan)
// panas = ban yang diputar di tempat: tenaga gosokan (J) sampai kulit karet yang menyentuh aspal panas penuh, waktu dinginnya (detik), dan gesek luncur yang hilang waktu itu (perkiraan). Karet yang meleleh licin, jadi putarannya naik sendiri dan berasap
export const PANAS = { tenaga: 8000, dingin: 3, hilang: .35 };
export const BAN = { depan: 13, belakang: 17, bentuk: 1.35, endap: .35, peka: .15, lunak: .4, samping: [.8, 1], abs: [.21, .3] };
const U = UKURAN, A = ATUR, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), dekati = (v, t, d) => v + Math.sign(t - v) * Math.min(Math.abs(t - v), d);
export const RB = Math.sqrt(U.Rmin ** 2 - U.L ** 2) - U.jejakDepan / 2;  // radius putar tengah gandar belakang: 3,68 m
export const MENTOK = Math.atan(U.L / RB);
export const LANGKAH = 1 / 120;

// Badan mobil: titik berat 1,55 m di depan gandar belakang dan 60 cm dari tanah (perkiraan untuk MPV sekelas ini), pegas dan peredam per roda.
export const BADAN = { b: 1.55, tinggi: .6, putar: 2050, angguk: 1950, miring: 480, pegas: 23000, redam: 2300, penstabil: 24000, stabilDepan: .7, mentok: .085, pegasMentok: 160000 };
const B = BADAN;
export const RODA = [[U.L, U.jejakDepan / 2], [U.L, -U.jejakDepan / 2], [0, U.jejakBelakang / 2], [0, -U.jejakBelakang / 2]];
const BEBAN = RODA.map(([f]) => A.massa * A.g * (f ? B.b : U.L - B.b) / U.L / 2);

const RATA = { ban: () => ({ z: 0, x: 0, y: 0, naik: false }), tinggi: () => 0 };
const lengkung = (T, x) => { for (let i = 1; i < T.length; i++) if (x < T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * Math.max(0, (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return 0; };
const lembut = q => { q = jepit(q, 0, 1); return q * q * (3 - 2 * q); };

// ---------- setir HP = tangan. Jari memutar gambar setir, dan angkanya langsung dipakai kendaraan: tidak dibatasi laju, tidak ditahan, tidak dibantu
// sudut yang ditempuh jalan lurus a ke b dilihat dari pusat setir. Di dalam lingkaran r (dekat pusat) sudutnya tidak pasti, jadi yang dihitung geseran menyampingnya: lewat tepat di tengah = 0, bukan 180 derajat
const silang = (a, b) => a[0] * b[1] - a[1] * b[0], antara = (a, b) => Math.atan2(silang(a, b), a[0] * b[0] + a[1] * b[1]);
export function sudutJari(a, b, r) {
  const x = b[0] - a[0], y = b[1] - a[1], A2 = x * x + y * y, B1 = a[0] * x + a[1] * y, D = B1 * B1 - A2 * (a[0] ** 2 + a[1] ** 2 - r * r); if (!A2) return 0; if (D <= 0) return antara(a, b);
  const u = jepit((-B1 - Math.sqrt(D)) / A2, 0, 1), v = jepit((-B1 + Math.sqrt(D)) / A2, 0, 1); if (v <= u) return antara(a, b); const p = [a[0] + x * u, a[1] + y * u], q = [a[0] + x * v, a[1] + y * v]; return (u ? antara(a, p) : 0) + silang(p, q) / (r * r) + (v < 1 ? antara(q, b) : 0);
}
// satu jari yang memegang setir. Letak jari dari pusat setir dalam titik layar (y ke bawah), waktu dalam milidetik, s = putaran (kiri positif)
export class Pegangan {
  pegang(x, y, s, t, r, maks) { Object.assign(this, { p: [x, y], s, t, r, maks, w: 0 }); return s; }
  putar(x, y, t) {
    const a = this.p, b = this.p = [x, y], dt = t - this.t, duga = dt < 150 ? jepit(this.w * dt, -1.2, 1.2) : 0; let d;  // paling jauh seperlima putaran: jari yang mendadak berhenti atau berbalik tidak menambah satu putaran palsu
    // jentikan yang lompat jauh antar kabar: lajunya tadi menunjukkan ke arah mana jari memutar, jadi sedikit lebih dari setengah putaran tidak terbaca terbalik
    if (Math.abs(duga) > .8 && Math.hypot(...a) > this.r && Math.hypot(...b) > this.r) { d = antara(a, b); d += 2 * Math.PI * Math.round((duga - d) / (2 * Math.PI)); } else d = sudutJari(a, b, this.r);
    if (dt > 0) { this.w += (jepit(d / dt, -.04, .04) - this.w) * Math.min(1, dt / 12); this.t = t; }
    return this.s = jepit(this.s - d / (2 * Math.PI), -this.maks, this.maks);  // mentok: putaran lebihnya dibuang, jadi jari berbalik = setir langsung berbalik
  }
}
// Setir yang dituntun ke satu arah: truk yang menjaga jalur latihannya waktu dilepas. Mundur menunggu sebentar (tangan pindah pegangan). Yang bebas memakai lepasSetir di bawah, mobil dan truk
export const PULANG = { tunggu: .2, laju: 1.4, kejar: 6.5 };  // laju = bagian dari putaran penuh per detik
export function pulangkan(m, h, putaran, tuju = 0, kuat = lembut(Math.abs(m.v) / 5.6)) {
  if ((m.tLepas -= h) > 0) { m.vPulang = 0; return m.s; } const kurang = Math.abs(tuju - m.s); m.vPulang += (Math.min(PULANG.laju * putaran, kurang * PULANG.kejar + .1) * kuat - m.vPulang) * Math.min(1, h / .06); return dekati(m.s, tuju, m.vPulang * h);
}

// ---------- MOBIL: setir tanpa tangan, dari keseimbangan momen di sumbu setir. Tidak ada jeda dan tidak ada laju yang dikejar: J x percepatan = ban + kingpin + power steering - redaman - gesekan.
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
// Papan tik dan stik tidak lewat sini: tombol dilepas = tangan sopirnya masih di setir dan meluruskan (setirTombol), memang tidak pernah ada jedanya. Dengan momen ini di sana pemain tiruan jadi menyenggol kerucut zigzag
// Truk memakai rumus yang sama dengan angkanya sendiri: S = SETIR_TRUK, lalu putaran penuh setirnya, sudut roda mentok, dan jarak gandarnya
export function lepasSetir(m, h, S = SETIR, maks = A.putaran, kunci = MENTOK, L = U.L) {
  if (Math.hypot(m.v, m.vl) < .02) { m.vTangan = 0; return m.s; }  // berhenti: gesekan ban dengan aspal menahan setir di tempat
  const P2 = 2 * Math.PI, d = m.delta, sd = Math.sin(d), cd = Math.cos(d), n = Math.tan(kunci) * cd * cd / (maks * P2);  // n = roda berbelok sekian rad tiap rad setir, jadi juga pembagi momennya
  const Y = m.vl + m.w * L, u = cd * m.v + sd * Y, y = cd * Y - sd * m.v, V = Math.hypot(u, y), jalan = V / (V + 1), cepat = Math.max(0, Math.abs(m.v) - 8);  // laju roda depan sepanjang dan melintang bidangnya
  const lekat = Math.max(0, 1 - Math.atan2(Math.abs(y), Math.abs(u) + .3) / S.habis), jejak = S.jejakKaster + S.jejakBan * u / (Math.abs(u) + .3) * lekat, sudut = m.s * P2;  // lekat: 1 = tapak menggigit, 0 = seluruhnya menggesek
  const lepas = S.gelinding * (.2 + .8 * lekat), puntir = S.puntir * lepas / Math.hypot(V, lepas * (m.w + m.vTangan * P2 * n), 1e-3);  // Nm per rad/s putaran tapak terhadap aspal
  const M = n * (-m.dorong * jejak - (m.beban[0] + m.beban[1]) * Math.sin(S.kingpin) * S.lengan * sd - puntir * m.w) - Math.min(S.pusatMaks, S.pusat + S.pusatLaju * cepat) * Math.tanh(sudut / S.sekitar) * jalan, c = S.redam + S.redamLaju * cepat + S.redamMotor * Math.max(0, Math.abs(m.vTangan) * P2 - S.batasMotor) + n * n * puntir;
  const w = (m.vTangan * P2 + M * h / S.J) / (1 + c * h / S.J); m.vTangan = dekati(w, 0, S.gesek * h / S.J / (1 + c * h / S.J)) / P2; let s = m.s + m.vTangan * h;
  if (m.tBentur > 0) s = m.s > 0 ? jepit(s, 0, m.s) : jepit(s, m.s, 0);  // baru menabrak: sopir mencengkeram setirnya, jadi boleh pulang tetapi tidak terlempar
  if (Math.abs(s) >= maks || m.tBentur > 0 && (s === m.s || !s)) m.vTangan = 0; return jepit(s, -maks, maks);
}

// ---------- Keyboard dan stik, seperti game mobil: W maju, S mengerem lalu mundur, giginya pindah sendiri, Spasi rem tangan.
// A dan D menggerakkan setir, bukan melompatkannya: mulai halus, makin lama ditahan makin dalam, dilepas = kembali sendiri karena mobilnya jalan (caster).
// i.langsung = dua stik remote DJI: setirnya persis letak stik
// i.arah = -1 sampai 1 dan i.pijak = 0 sampai 1 kalau dari stik. Disetel dengan uji/pemain.mjs dan uji/rasa.mjs
// g: paling tajam yang diminta tombol. Di jalan kampus (sampai 40 km/jam) di bawah batas ban supaya gampang ditakar. Mulai 50 km/jam tombol yang ditahan memakai seluruh ban: roda depan berhenti di sudut selip sekitar 6 sampai 8 derajat,
// tempat gaya sampingnya sudah 90 sampai 97 persen. Lebih dalam dari itu cuma menggesek dan memakan laju. Batasnya ikut turun di permukaan yang gesekannya kecil
export const BELOK = .54, NGEBUT = .79, KENDUR = .45;  // KENDUR = bagian rem yang dilepas kaki waktu setirnya dibelokkan penuh sambil ngebut: sisanya dipakai ban depan untuk berbelok
const kencang = v => lembut((v - 12) / 2.5), batasTombol = (v, gesek = 1, k = kencang(v), niat = 0) => v < 0 ? BELOK * .5 + (NIAT.mundurG - BELOK * .5) * niat : Math.min(BELOK + (NGEBUT - BELOK) * k, NGEBUT * gesek);
export const MUNDUR = 7;                                  // m/s: laju mundur waktu kaki sopir berhenti menambah gas (25 km/jam)
export const HALUS = { maju: 2.8, mundur: .95, gas: .375, lepas: 1.25 }; // latihan parkir: kaki sopir ringan, jadi mobil menetap di sekitar laju ini (m/s) tanpa batas yang kaku, dan waktu dilepas kakinya sudah di atas rem (m/s2)
// ---------- niat: W dan panah atas ditekan bareng, begitu juga S, A, dan D dengan panahnya. Sopirnya mengerahkan tenaga; ban, berat, dan lingkaran geseknya tetap yang sama, jadi mobil tetap bisa melebar atau melintir.
// Pedal: kaki = detik sampai gas penuh, rem = detik sampai rem penuh, tekan = rem sedalam-dalamnya (m/s2, sampai batas gesek ban; ABS yang menahannya), kendur = bagian rem yang masih dilepas waktu belok,
// tenaga = mesinnya diperas: tambahan dari mesin biasa (setelan permainan, bukan angka Ertiga), naik dan turun = putaran mesin waktu matic menaikkan dan menurunkan gigi, pindah = detik tiap pindah gigi, mundur = laju mundur waktu gasnya berhenti ditambah (m/s, 47 km/jam, putaran mesinnya sekitar 4000).
// Setir: laju = secepat apa tangan membanting (kali sudut penuhnya tiap detik), dalam = sudut tambahan di atas batas tombol biasa (rad, roda depan sampai puncak gesek bannya), mundurG = batas belok waktu mundur, hampir mentok, untuk J-turn, buntut = sejauh apa buntut boleh keluar (rad) sebelum tangan membalas sendiri selama tombolnya ditahan
export const NIAT = { kaki: .1, rem: .12, tekan: 9.7, kendur: .5, tenaga: .3, naik: 6100, turun: 4600, pindah: .13, mundur: 13, laju: 14, dalam: .08, mundurG: 3, buntut: .2, tahan: .1 };
const keSetir = sudut => A.putaran * Math.tan(sudut) / Math.tan(MENTOK), selipUntuk = (g, kaku, D) => Math.tan(Math.asin(Math.min(.95, g / D)) / BAN.bentuk) * BAN.bentuk * D / kaku;
const selisihSelip = g => selipUntuk(g, BAN.depan, A.cengkeram * BAN.samping[0]) - selipUntuk(g, BAN.belakang, A.cengkeram * BAN.samping[1]);  // ban depan selip sedikit lebih banyak dari ban belakang, jadi rodanya harus sedikit lebih dalam
// mundur: roda yang berbelok ada di belakang arah jalan, jadi mobil mudah melintir. Batasnya separuh, seperti sopir yang mundur kencang hanya menggerakkan setir sedikit
export const setirMaks = (v, gesek = 1, k = kencang(v), niat = 0) => { const g = batasTombol(v, gesek, k, niat); gesek = jepit(gesek, .05, 1); return keSetir(Math.min(MENTOK, g * A.g * U.L / (v * v + 1e-9) + (v < 0 ? 0 : (selisihSelip(g / gesek) * gesek + niat * NIAT.dalam) * lembut((v - 3) / 6)))); };
export const TANGAN = 2.6;                                // putaran per detik, secepat tangan orang
// gerak setir dari tombol: laju setirnya punya percepatan, jadi ketukan pendek = koreksi kecil dan gerakannya tidak tersentak
function setirTombol(m, mau, stik, h, diam, niat) {
  const u = Math.abs(m.v), tetap = mau && mau * m.arahTadi > 0; m.sigap = diam ? 0 : Math.max(kencang(m.v), Math.min((m.sigap || 0) - (tetap ? 0 : h / .8), lembut((m.v - 5) / 4)), 0);
  const n = m.niatBelok = dekati(m.niatBelok, mau && niat ? 1 : 0, h / .06), k = Math.max(m.sigap, n * lembut((m.v - 1) / 3));  // n: A dan panah kiri bareng
  // sigap: tikungan yang dimulai waktu ngebut tetap setajam itu selama tombolnya ditahan, jadi mengerem di tengahnya tidak membuat setir mengendur. Dilepas, lunturnya 0,8 detik, jadi melepas sebentar lalu menekan lagi juga tidak. Rem tangan ditarik = 0: ban belakang sudah meluncur, roda depan yang ikut tajam membuat mobil melintir
  const maks = setirMaks(m.v, (m.gesek[0] + m.gesek[1]) / 2, k, n), bb = u > 1 ? Math.atan2(m.vl, u) : 0;
  // buntut meluncur lebih dari 4 derajat: roda depan ikut arah luncurnya (caster), jadi tinggal dibalas sedikit. Selama tombolnya searah belokan yang kencang, ban belakang memang selip 4 sampai 6 derajat, jadi baru dibalas sesudah 6
  const lebih = m.v > 1 ? Math.sign(bb) * Math.max(0, Math.abs(bb) - .07 - (mau * bb < 0 ? .04 * k + NIAT.buntut * n * (1 - .5 * lembut((u - 16) / 8)) : 0)) * lembut((u - 1.5) / 3) : 0, balas = jepit(keSetir(jepit(lebih, -.4, .4)), -A.putaran, A.putaran);
  m.tTahan = tetap ? m.tTahan + h : 0; m.arahTadi = mau;
  // tombol: 0,4 detik pertama berhenti di 60% (12 km/jam) sampai 90% (kencang) dari batasnya, terus ditahan baru penuh. Tikungan biasa jadi gampang ditakar. Waktu merayap dan parkir langsung penuh
  const awal = 1 - .38 * lembut((u - 1.2) / 2) + .08 * lembut((u - 5) / 3) + .2 * lembut((u - 6) / 6), sampai = stik ? 1 : awal + (1 - awal) * Math.max(n, lembut((m.tTahan - .35) / .4));
  // hidung yang berputar lebih cepat dari yang sanggup diikuti ban (setir baru masuk di laju tinggi) diredam, jadi masuknya cepat tanpa buntut ikut terayun. Buntut yang sudah dibuang (rem tangan) tidak ditahan di sini
  const putarLebih = mau * m.w > 0 && m.v > 1 && !lebih ? Math.sign(m.w) * Math.max(0, Math.abs(m.w) - .82 * batasTombol(m.v, 1, k) * A.g / u) * k * (1 - n * (1 - .5 * lembut((u - 16) / 8))) * (1 - lembut((m.tTahan - .5) / .4)) : 0;
  // dilepas: rodanya sedikit melawan putaran mobil (peredam putar, seperti tangan yang meluruskan), jadi hidungnya berhenti berputar di arah yang dituju
  const tuju = jepit(mau * maks * sampai + balas - (mau ? 0 : keSetir(jepit(m.w * (.06 + .055 * k), -.08, .08)) * Math.sign(m.v) * lembut((u - 1.5) / 3)) - keSetir(jepit(putarLebih * 12 / Math.max(12, u), -.08, .08)), -A.putaran, A.putaran), kurang = tuju - m.s, balik = m.s * kurang < 0;
  // ditekan: 0,2 detik pertama halus untuk koreksi, sesudah itu makin cepat, belok penuh dalam sekitar setengah detik.
  // Di tengah tikungan yang ditahan, batas yang turun sedikit (gas dilepas) diikuti halus, tidak dilompati.
  // dilepas: cepat, karena sisa putaran sesudah jari diangkat itulah yang membuat pemain kelewatan dan berkelok-kelok. Lebih cepat dari tangan orang (5 putaran per detik), ini bantuan yang ada di semua game. Mulai 50 km/jam semuanya lebih sigap: ditahan lebih dari seperlima detik setirnya langsung melaju, sedangkan ketukan pendek tetap sehalus dulu. Waktu berhenti tetap malas
  const jalan = .4 + .6 * lembut(u / 1.5), dalam = Math.max(maks, .06), cepat = lembut((u - 5.5) / 5); let laju;
  if (mau && !balik) laju = Math.min(Math.abs(kurang) * 12, dalam * (stik ? 5 : 2.6 - .7 * lembut((u - 5) / 4) + .5 * lembut((u - 12) / 4) + 1.8 * lembut((m.tTahan - .22) / .25) + k * (4 * lembut((m.tTahan - .11) / .2) - 1.1) + n * NIAT.laju)); else if (mau) laju = Math.min(Math.max(dalam, Math.abs(m.s)) * (7.5 - 4 * cepat + 3 * k + n * NIAT.laju), k && !n && mau * tuju > 0 && m.tTahan > .5 ? Math.abs(kurang) * 12 : 99); else laju = Math.min(Math.abs(kurang) * 16 + dalam * .2, Math.max(dalam, Math.abs(m.s)) * (13 - 7 * cepat + 2.5 * k)) * jalan;
  if (lebih) laju = Math.max(laju, Math.min(Math.abs(kurang) * 9, 3)); laju = Math.min(laju, lebih ? 4 : TANGAN + (mau && !balik ? 2 * lembut(u / 3) : 1.2 * lembut(u / 3) + 4.8 * lembut((u - 2.8) / 1.5)));
  m.vTangan += (laju * Math.sign(kurang) - m.vTangan) * Math.min(1, h / (mau && !balik ? .05 - .03 * n : .02)); const d = m.vTangan * h; return Math.abs(d) >= Math.abs(kurang) && d * kurang > 0 ? tuju : jepit(m.s + d, -A.putaran, A.putaran);
}
export function otomatis(m, i, h) {
  const mau = i.arah ?? (i.kiri ? 1 : 0) - (i.kanan ? 1 : 0), o = { auto: true, tangan: !!i.diam, niat: !!i.niat }, pijak = i.pijak ?? 1, u = Math.abs(m.v);
  if (i.setir != null) { o.setir = i.setir; o.laju = A.kembali; if (i.langsung) o.jari = true; else m.vTangan = 0; } else { o.setir = setirTombol(m, mau, i.arah != null, h, i.diam, i.niatBelok); o.laju = 99; }
  if (i.gas || i.rem || i.diam) m.jeda = 0; else if (m.v === 0) m.jeda += h;
  // kaki mengendurkan pedal secukupnya supaya ban depan masih punya sisa untuk berbelok. Gas: dari pelan banyak (W + A berputar di tempat, bukan melebar), makin cepat makin sedikit karena tenaga mesin di roda makin kecil, dan mulai 75 km/jam penuh.
  // Rem: mulai 50 km/jam paling banyak KENDUR, menurut dalamnya setir. Bukan menurut g sampingnya: begitu direm g itu turun, remnya jadi penuh lagi, dan mobil malah melebar. Jadi S sambil A atau D mempertajam tikungan, dan setir lurus = rem penuh
  const k = i.setir != null || m.v < 0 ? 0 : m.sigap, sibuk = lembut((Math.abs(m.aSamping || 0) / A.g / batasTombol(u, 1, k) - .45) / .5), longgar = 1 - (.8 - .3 * lembut((u - 4.5) / 5) - (i.niat && i.niatBelok ? NIAT.tahan : .5) * lembut((u - 9.5) / 11.5)) * sibuk, remBelok = 1 - (mau && k ? (i.niat ? NIAT.kendur : KENDUR) * k * lembut((Math.abs(m.s) / setirMaks(m.v, (m.gesek[0] + m.gesek[1]) / 2, k) - .3) / .5) : 0);
  // kaki ringan di latihan parkir: gasnya berkurang sendiri mendekati laju itu. Di tempat lain gasnya penuh
  const kali = i.niat ? 1.6 : 1, ringan = (laju, v) => jepit((laju * kali - v) / laju / kali * 1.5, 0, 1) * HALUS.gas * kali;
  if (!i.rem) m.tDiam = 0;
  if (i.dua && u < .5) { o.dua = 1; m.gigi = 'D'; m.tDiam = Math.max(m.tunggu, .3); }  // W dan S waktu berhenti: mesin meraung, mobil ditahan rem. S dilepas = melesat, W dilepas = sebentar kemudian mundur
  else if (i.rem) {
    if (m.v > .05) { o.rem = pijak * remBelok; m.tDiam = m.tunggu || .1; }
    else if ((m.tDiam -= h) > 0) o.tahan = 3;                      // baru saja berhenti: sepersepuluh detik, lalu mundur
    else { m.gigi = 'R'; const v = Math.max(0, -m.v); o.gas = pijak * longgar * (m.parkiran ? ringan(HALUS.mundur, v) : i.niat ? jepit((NIAT.mundur - v) / 2, 0, 1) : .85 * jepit((MUNDUR - v) / 2, 0, 1)); if (m.parkiran && v > HALUS.mundur * kali) o.tahan = Math.min(1, (v - HALUS.mundur * kali) * 2); }
  } else if (i.gas) { if (m.v < -.05 && !(i.niat && Math.abs(m.w) > 1)) o.rem = pijak;  /* mobilnya sedang berputar (J-turn): langsung ke D dan digas, tidak direm dulu */ else { m.gigi = 'D'; o.gas = pijak * longgar * (m.parkiran ? ringan(HALUS.maju, m.v) : 1); } }
  else if (i.diam) o.tahan = .01;  // tuas saja: kakinya tidak di pedal mana pun, lampu rem tidak menyala
  else { o.tahan = m.v === 0 ? 2.4 : m.parkiran ? HALUS.lepas : .42 + .9 * lembut((1.9 - u) / 1.3); if (m.jeda > 1.2) { if (m.parkiran) m.gigi = 'P'; else if (m.gigi === 'R') m.gigi = 'D'; } }  // dilepas: meluncur, lalu berhenti halus. P hanya kalau latihannya memang parkir
  return o;
}

export class Mobil {
  tuas = 0; putarB = null; putarD = null; panas = 0; gosok = 0;  // panas = karet ban depan 0 sampai 1, gosok = jarak yang diputar roda depan tanpa jalan (m), untuk gambarnya. rem tangan 0 sampai 1, dan laju tapak roda belakang dan depan (m/s) selama tidak menggelinding biasa: lihat rem-tangan.js
  // parkiran = latihan parkir (kaki ringan, selesai kalau ditinggal diam), tunggu = jeda dari mengerem ke mundur (detik), no = gigi matic 0 sampai 3, rpm = putaran mesin
  constructor(x = 0, y = 0, t = 0, gigi = 'P') { Object.assign(this, { x, y, t, gigi, v: 0, vl: 0, w: 0, s: 0, vTangan: 0, tTahan: 0, arahTadi: 0, gas: 0, rem: 0, tRem: 0, a: 0, aSamping: 0, k: 0, z: null, vz: 0, angguk: 0, vAngguk: 0, miring: 0, vMiring: 0, ban: [0, 0, 0, 0], beban: [...BEBAN], naik: 0, selip: 0, jd: 0, dorong: 0, tBentur: 0, jb: 0, no: 0, tPindah: 0, jedaPindah: 0, injak: 0, kopel: 1, gigiTadi: gigi, membalik: false, rpm: MESIN.diam, gesek: [1, 1, 1, 1], gulir: 1, tDiam: 0, jeda: 0, parkiran: false, tunggu: 0, niat: 0, niatBelok: 0 }); }
  get delta() { return Math.atan(Math.tan(MENTOK) * this.s / A.putaran); }  // setir ke sudut roda, mentok tepat di Rmin
  // i: { gas, rem, kiri, kanan, setir }, gas dan rem boleh angka 0 sampai 1; setir = putaran yang dituju tangan, jari = setir itu putaran jari di layar HP dan dipakai apa adanya. K = permukaan jalan (Tabrakan), boleh kosong untuk jalan rata
  satu(h, i, K) {
    const mau = (i.kiri ? 1 : 0) - (i.kanan ? 1 : 0);
    this.tBentur = Math.max(0, this.tBentur - h);
    if (i.jari) { this.vTangan = Math.abs(i.setir) >= A.putaran ? 0 : jepit(this.vTangan + ((i.setir - this.s) / h - this.vTangan) * Math.min(1, h / SETIR.tangan), -SETIR.terus, SETIR.terus); this.s = i.setir; }
    else if (i.setir != null) this.s = dekati(this.s, i.setir, (i.laju || 3.2) * h);
    else if (mau) this.s += mau * TANGAN * .6 * h;
    else this.s = lepasSetir(this, h);  // tangan lepas: ban dan berat mobil yang memutar setir, mobil diam membiarkannya
    this.s = jepit(this.s, -A.putaran, A.putaran);

    // dua = gas dan rem diinjak bareng: selama mobil berhenti mesinnya meraung di putaran selip konverternya (2100 rpm) dan mobil diam ditahan remnya. Rem kaki ikut menjepit roda depan yang diputar mesin, jadi ban tidak berputar; yang bisa cuma rem tangan, karena itu hanya roda belakang
    // kaki: gas penuh dalam seperempat detik. Rem naik cepat, dan mengendur waktu hampir berhenti supaya tidak menyentak. Kaki diangkat = rem lepas dalam sepersepuluh detik
    // tuas dipindah ke R selagi maju: remnya diinjak sendiri sampai hampir berhenti, lalu mobil langsung mundur. Jadi pemain tidak perlu mengerem dulu. Waktu berputar mundur (J-turn) tidak ikut, di sana arahnya memang sudah mundur
    if (this.gigi !== 'R' || this.v < .3 || i.auto) this.membalik = false; else if (this.gigi !== this.gigiTadi) this.membalik = true;
    this.niat = dekati(this.niat, i.niat ? 1 : 0, h / .1); const v1 = Math.abs(this.v), tahan = i.dua && v1 < .5, gas = +(tahan ? i.dua : i.gas || 0), sendiri = this.membalik ? A.balik[gas ? 1 : 0] : 0, injak = Math.max(sendiri, tahan ? A.rem : i.rem ? +i.rem * (A.remPelan + ((i.niat ? NIAT.tekan : A.rem) - A.remPelan) * jepit((v1 - .8) / 2.5, 0, 1)) : Math.max(0, i.tahan || 0));
    this.gas = dekati(this.gas, gas, h / (gas > this.gas ? i.niat ? NIAT.kaki : .24 : .12)); this.tRem = i.rem || sendiri ? this.tRem + h : 0;
    this.rem = dekati(this.rem, injak, (injak > this.rem ? A.rem / (i.niat ? NIAT.rem : A.remNaik) : 70) * h);

    // gaya dorong permukaan dari pegas dan bentuk tanah: kanstin, gundukan, dan jalan miring
    const F = this.pegas(h, K || RATA), N = this.beban; if (this.gas > .3 && v1 < 1.2 && F[0] * (this.gigi === 'R' ? -1 : 1) < 0) { F[0] *= .45; F[1] *= .45; F[2] *= .45; }  // ban yang digas ikut menarik dirinya naik ke kanstin
    // batas gesek tiap ban: beban x gesek permukaannya. Ban yang kelebihan beban kurang menggigit, jadi beban yang pindah ke satu sisi mengurangi jumlahnya
    const daya = j => A.cengkeram * this.gesek[j] * N[j] * jepit(1 - BAN.peka * (N[j] / BEBAN[j] - 1), .5, 1.2), G = [0, 1, 2, 3].map(daya), Nd = N[0] + N[1], Nb = N[2] + N[3], Dd = G[0] + G[1], Db = G[2] + G[3], kakuan = j => N[j] * jepit(1 - BAN.lunak * (N[j] / BEBAN[j] - 1), .4, 1.4), Sd = Dd * BAN.samping[0], Sb = Db * BAN.samping[1];

    // memanjang: tenaga mesin ke roda penggerak dulu, sisa lingkaran geseknya untuk belok, jadi digas penuh di tikungan = melebar. Diferensialnya biasa: paling besar dua kali yang sanggup dipijak ban yang bebannya ringan.
    // rem dibagi menurut beban gandar (EBD), dan ABS menyisakan gesek untuk belok
    const arah = this.gigi === 'R' ? -1 : this.gigi === 'D' ? 1 : 0, [pd, pb] = PENGGERAK[A.penggerak], tarik = this.mesin(h, i, arah, ((pb ? this.putarB : this.putarD) ?? this.v) * arah), pijak = (bagian, x, y) => { const m = 1.94 * Math.min(x, y); return arah * jepit(tarik * bagian, -m, m) / A.massa; };
    const d = this.delta, sd = Math.sin(d), cd = Math.cos(d), selipD = Math.abs(cd * (this.vl + this.w * U.L) - sd * this.v) / Math.max(1, Math.abs(cd * this.v + sd * (this.vl + this.w * U.L)));  // tan sudut selip ban depan
    const sisa = (D, S, j, abs) => Math.max(abs, .97 * Math.sqrt(Math.max(0, 1 - (j / h / Math.max(1, S)) ** 2))) * D;
    const v0 = this.v, ub = Math.hypot(this.v, this.vl), lurus = ub > .05 ? v1 / ub : 1;
    const mauRem = this.rem + (this.gigi === 'P' ? A.rem : 0), bagi = A.massa * mauRem / Math.max(1, Nd + Nb), remKakiD = Math.min(bagi * Nd, .97 * Dd / Math.hypot(1, selipD / BAN.abs[0])) / A.massa, remKaki = Math.min(bagi * 2 * Math.min(N[2], N[3]), sisa(Db, Sb, this.jb, BAN.abs[1])) / A.massa;
    // roda belakang yang direm tangan atau digerakkan mesin: gayanya dari putaran roda itu sendiri (rem-tangan.js). Selain itu ia menggelinding, dan remnya apa adanya
    tarikTuas(this, h, i); const kakuB = BAN.belakang * (kakuan(2) + kakuan(3)), T = gandar(this, h, { D: Db, kaku: kakuB, luncur: A.luncur / A.cengkeram, dorong: pb && pijak(pb, G[2], G[3]) * A.massa, kaki: remKaki * A.massa, tetap: !!pb });
    // roda depan penggerak: biasanya kaki sopir berhenti menambah gas tepat di batas bannya (pijak). Rem tangan ditarik sambil digas penuh = sengaja: batas itu dilepas, dan kalau tenaganya melebihi gesek ban, rodanya berputar di tempat. Diferensial biasa: yang tersampaikan dua kali gesek ban yang bebannya ringan
    const kakuD = BAN.depan * (kakuan(0) + kakuan(1)), batasD = 1.94 * Math.min(G[0], G[1]), sengaja = !!pd && arah !== 0 && this.tuas > .5 && this.gas > .6 && tarik * pd > .9 * batasD, vD = cd * v0 + sd * (this.vl + this.w * U.L), Td = pd ? gandar(this, h, { roda: 'putarD', tuas: 0, berat: TUAS.roda + MESIN.berat, v: vD, vl: cd * (this.vl + this.w * U.L) - sd * v0, D: batasD, kaku: kakuD, luncur: (A.luncur - PANAS.hilang * this.panas) / A.cengkeram, dorong: arah * tarik * pd, kaki: remKakiD * A.massa, tetap: sengaja }) : null;
    const geser = Td && this.putarD != null ? this.putarD - vD : 0; this.gosok += geser * h; this.panas = jepit(this.panas + ((Td ? Math.abs(Td.maju * geser) : 0) / PANAS.tenaga - this.panas / PANAS.dingin) * h, 0, 1);
    const searahD = Td && Td.maju * v0 >= 0, ad = Td ? searahD ? Td.maju / A.massa : 0 : pd && pijak(pd, G[0], G[1]), remD = Td ? (searahD ? Td.tahan : Math.abs(Td.maju)) / A.massa : remKakiD;
    const searah = T && T.maju * v0 >= 0, ab = searah ? T.maju / A.massa : 0, remB = T ? (searah ? T.tahan : Math.abs(T.maju)) / A.massa : remKaki, a = ad + ab;
    const seret = A.gulir * A.g * this.gulir + A.udara * v0 * v0 + remD + remB, luar = a + F[0] / A.massa;
    if (Math.abs(v0) < 1e-6 && Math.abs(luar) <= seret) this.v = 0;
    else { this.v += (luar - (Math.sign(v0) || Math.sign(luar)) * seret) * h; if (v0 && Math.sign(this.v) !== Math.sign(v0)) this.v = 0; }

    // Menyamping dan berputar. Gaya ban F = C(sudut selip) x sudut selip, terlambat sejauh panjang endapnya, dihitung implisit supaya tenang di laju berapa pun.
    // Pelan (di bawah 2 m/s) kelenturannya nol: ban menggelinding tepat menurut geometri, jadi parkir dan radius 5,2 m tetap persis
    const M = 1 / A.massa, I = 1 / B.putar, b = B.b, e = U.L - b;
    let X = this.v, Y = this.vl + this.w * b + F[1] * M * h, w = this.w + F[2] * I * h, belok = 0, tolak = 0;  // tolak = perubahan laju ke samping dari gaya memanjang roda yang berbelok
    // tarikan mesin dan rem roda depan searah rodanya, bukan searah badan: di sini selisihnya. Digas sambil belok hidungnya ikut ditarik ke dalam, direm ditahan ke luar. Mobil yang hampir melintang: remnya melawan arah gelinding roda itu sendiri
    if (this.v && v0) { const f = Math.sign(v0), guling = jepit(10 * f * (cd * v0 + sd * (this.vl + this.w * U.L)) / ub, -1, 1), j = (ad - f * guling * remD) * h; tolak = sd * j; X += cd * j - (ad - f * remD) * h; Y += tolak; w += e * tolak * A.massa * I; }
    { const q = w * h, c = Math.cos(q), s = Math.sin(q), x = X; X = x * c + Y * s; Y = Y * c - x * s; belok = X - x; }  // belok = perubahan laju karena arah badannya berputar. Itu bukan gaya, jadi tidak boleh ikut membuat hidung turun dan buntut ringan
    if (this.v === 0 && Math.abs(X) < 1e-4) X = 0;
    const vb = Y - w * b, vd = -sd * X + cd * (Y + w * e), laju = Math.abs(X), lentur = lembut((laju - 2) / 3), k1 = M + b * b * I, k2 = M + (e * cd) ** 2 * I, k3 = cd * M - b * e * cd * I;
    const ban = (vs, D, L, kaku, jl) => { // D dan L = batas ke samping dan memanjang, jl = gaya memanjang yang sudah terpakai. Hasil: kelenturan, kecepatan dari gaya yang tersimpan, dan batas dorongannya
      const batas = Math.sqrt(Math.max(.05, 1 - (jl / Math.max(1, L)) ** 2)) * D, C0 = Math.max(1, kaku), al = Math.atan(Math.abs(vs) / Math.max(1, laju)), x = C0 / (BAN.bentuk * Math.max(1, D)) * al, C = C0 * (x > 1e-3 ? Math.sin(BAN.bentuk * Math.atan(x)) / (BAN.bentuk * x) * al / Math.tan(al) : 1) * batas / Math.max(1, D) || 1;
      const endap = Math.min(BAN.endap, laju * laju * A.massa / 4 / C0) * lentur; return [lentur * (laju * h + endap) / (C * h * h), lentur * endap / (C * h * h), batas * h]; };
    let [cd1, sd1, rd] = ban(vd, Sd, Dd, kakuD, A.massa * (ad - Math.sign(v0) * remD)), [cb1, sb1, rb] = ban(vb, Sb, Db, kakuB, A.massa * (ab - Math.sign(v0) * remB));
    if (T) { cb1 = T.kunci ? 0 : lentur * T.lentur; sb1 = 0; rb = T.sisa * h; } if (Td) { cd1 = Td.kunci ? 0 : lentur * Td.lentur; sd1 = 0; rd = Td.sisa * BAN.samping[0] * h; }
    const K1 = k1 + cb1, K2 = k2 + cd1, D = K1 * K2 - k3 * k3, tb = -vb + sb1 * this.jb, td = -vd + sd1 * this.jd; let Jb = (tb * K2 - td * k3) / D, Jd = (td * K1 - tb * k3) / D;
    if (Math.abs(Jb) > rb || Math.abs(Jd) > rd) for (let n = 0; n < 8; n++) { Jb = jepit((tb - k3 * Jd) / K1, -rb, rb); Jd = jepit((td - k3 * Jb) / K2, -rd, rd); }
    X -= sd * Jd * M; Y += (Jb + cd * Jd) * M; w += (-b * Jb + e * cd * Jd) * I; this.jb = Jb; this.jd = Jd; this.dorong += (Jd / h - this.dorong) * Math.min(1, h / (h + (1 - lentur) * BAN.endap / Math.max(.5, laju)));  // dorong = gaya samping depan (N) untuk setir: di laju pelan, waktu bannya dihitung kaku, tetap butuh jarak endapnya supaya sentakan kanstin tidak menendang setir
    const lb = Math.abs(Y - w * b), ld = Math.abs(-sd * X + cd * (Y + w * e)); this.selip = Math.max(lb, ld, T ? Math.abs(this.v - (this.putarB ?? this.v)) : 0, Td ? Math.abs(this.v - (this.putarD ?? this.v)) : 0) - .1 * Math.abs(X); if (this.selip < 0) this.selip = 0; if (Math.abs(X) < 1e-5 && this.v === 0) X = 0;  // selip = kecepatan ban menggesek, di luar sudut selip yang biasa
    this.v = X; this.vl = Y - w * b; this.w = w; if (Math.abs(this.vl) < 1e-7) this.vl = 0; if (Math.abs(this.w) < 1e-7) this.w = 0;
    this.a = (this.v - v0 - belok) / h; this.aSamping = ((Jb + cd * Jd) * M + tolak) / h; this.k = Math.abs(this.v) > .05 ? this.w / this.v : Math.tan(d) / U.L;

    // maju sepanjang busur yang persis
    const q = this.w * h, S = Math.abs(q) > 1e-9 ? Math.sin(q) / q : 1, C = Math.abs(q) > 1e-9 ? (1 - Math.cos(q)) / q : 0, fx = (this.v * S - this.vl * C) * h, fy = (this.v * C + this.vl * S) * h, c = Math.cos(this.t), n = Math.sin(this.t);
    this.x += fx * c - fy * n; this.y += fx * n + fy * c; this.t += q;
  }
  // mesin, konverter torsi, dan matic 4 percepatan. Hasil: gaya dorong (N) searah giginya, negatif = rem mesin
  mesin(h, i, arah, u) {
    const E = MESIN, putar = n => Math.max(0, u) / U.rodaR * n * E.akhir * 30 / Math.PI; this.tPindah = Math.max(0, this.tPindah - h); this.jedaPindah -= h;
    // tuas baru dipindah: koplingnya menggigit pelan-pelan. Mundur ke D boleh kapan saja, konverternya yang menahan. Maju ke R menunggu mobil cukup pelan, sampai saat itu seperti N. Keyboard selalu berhenti dulu, jadi langsung
    if (this.gigi !== this.gigiTadi) { this.gigiTadi = this.gigi; this.kopel = 0; } const tunggu = arah < 0 && !this.kopel && this.v > A.tahanMundur; if (!tunggu) this.kopel = i.auto ? 1 : Math.min(1, this.kopel + h / A.masuk);
    if (!arah || tunggu) { this.no = 0; this.rpm += (E.diam + this.gas * 2600 - this.rpm) * Math.min(1, h * 6); return 0; }
    // injak = ingatan kaki: gas dilepas sebentar tidak langsung menaikkan gigi, jadi waktu digas lagi tenaganya sudah siap
    this.injak = Math.max(this.gas, this.injak - h / 4); if (arah < 0) this.no = 0;
    else if (this.jedaPindah <= 0) { const no = this.no; if (no < 3 && putar(E.gigi[no]) > 1900 + (3800 + (NIAT.naik - 5700) * this.niat) * this.injak) this.no++; else if (no && putar(E.gigi[no - 1]) < 1300 + (2600 + (NIAT.turun - 3900) * this.niat) * this.gas) this.no--; if (no !== this.no) { this.lamaPindah = this.niat ? NIAT.pindah : E.pindah; this.tPindah = this.lamaPindah; this.jedaPindah = this.niat ? .35 : .7; } }
    const nisbah = (arah < 0 ? E.mundur : E.gigi[this.no]) * E.akhir, n = putar(nisbah / E.akhir), st = E.diam + E.selip * this.gas, e = (n ** 4 + st ** 4) ** .25;  // konverter: di bawah putaran selipnya mesin mendahului roda dan torsinya dikalikan
    this.rpm += (e - this.rpm) * Math.min(1, h * 14); const kali = 1 + E.pengali * Math.max(0, 1 - n / (.85 * e)), putus = this.tPindah > 0 ? 1 - .65 * Math.sin(Math.PI * this.tPindah / this.lamaPindah) : 1;
    let F = this.gas * lengkung(E.torsi, e) * (1 + NIAT.tenaga * this.niat) * kali * nisbah * E.efisien / U.rodaR * putus / (1 + E.putar * nisbah * nisbah / (U.rodaR ** 2 * A.massa));  // sebagian tenaga habis untuk memutar mesinnya sendiri
    if (arah < 0 && !i.auto && this.parkiran) F *= .6;  /* latihan parkir: kaki ringan */ if (!i.rem && !i.tahan) F = Math.max(F, A.massa * A.tarikRayap * Math.min(1.5, 1 - u / A.merayap));  // roda masih berputar ke arah lain: torsi konverternya naik sedikit saja
    if (this.gas < .05 && u > A.merayap) F -= A.massa * (.12 + n * .00011) * nisbah / 12.6 * jepit((u - A.merayap) / 1.5, 0, 1); return F * lembut(this.kopel);
  }
  // empat pegas berdiri di permukaan (K.ban boleh memberi gesek dan gulir = pengali gesek dan hambatan gulir, bawaan 1); hasilnya gaya mendatar [maju, kiri, putar] di kerangka mobil
  pegas(h, K) {
    const c = Math.cos(this.t), s = Math.sin(this.t), Z = RODA.map(([f, w]) => K.ban(this.x + f * c - w * s, this.y + f * s + w * c, c, s)), b = B.b, S = banKasar(this, h, Z); this.jenis = Z.map(g => g.jenis); this.naikRoda = Z.map(g => g.naik);
    if (this.z == null) { const d = (Z[0].z + Z[1].z) / 2, l = (Z[2].z + Z[3].z) / 2; this.angguk = (d - l) / U.L; this.miring = (Z[0].z + Z[2].z - Z[1].z - Z[3].z) / 2 / U.jejakDepan; this.z = l + b * this.angguk; }
    const tanah = (Z[0].z + Z[2].z - Z[1].z - Z[3].z) / 2 / U.jejakDepan; let fz = 0, ma = 0, mm = 0, X = 0, Y = 0, P = 0, gulir = 0; this.naik = 0;
    RODA.forEach(([f, w], j) => {
      const g = Z[j], gx = g.x * c + g.y * s, gy = g.y * c - g.x * s, ux = this.v - this.w * w, uy = this.vl + this.w * f, laju = jepit(gx * ux + gy * uy, -2.5, 2.5);
      const tekan = g.z + S.r[j] - (this.z + (f - b) * this.angguk + w * this.miring), vt = laju + S.v[j] - (this.vz + (f - b) * this.vAngguk + w * this.vMiring), lebih = Math.max(0, tekan - B.mentok);
      const n = jepit(BEBAN[j] + B.pegas * tekan + B.redam * vt + B.pegasMentok * lebih - Math.sign(w) * B.penstabil / U.jejakDepan * (f ? B.stabilDepan : 1 - B.stabilDepan) * (this.miring - tanah), 0, 22000); this.beban[j] = n; this.ban[j] = g.z; this.gesek[j] = g.gesek ?? 1; gulir += n * (g.gulir ?? 1); if (g.naik) this.naik++;
      fz += n; ma += n * (f - b); mm += n * w; X -= n * gx; Y -= n * gy; P -= n * (f - b) * gy - n * w * gx;
    });
    // gaya ban bekerja di tanah, titik beratnya di atas: mengerem membuat hidung turun, belok membuat badan miring
    ma += A.massa * jepit(this.a, -9, 9) * B.tinggi; mm += A.massa * jepit(this.aSamping || 0, -9, 9) * B.tinggi;  // batang penstabil sudah ikut di beban tiap roda, lebih banyak di depan
    this.vz += (fz / A.massa - A.g) * h; this.vAngguk += ma / B.angguk * h; this.vMiring += mm / B.miring * h; this.z += this.vz * h; this.angguk += this.vAngguk * h; this.miring += this.vMiring * h;
    this.gulir = gulir / A.massa / A.g; return [X, Y, P];
  }
  sudutRoda() { const k = Math.tan(this.delta) / U.L; if (Math.abs(k) < 1e-6) return [0, 0]; const r = 1 / k; return [Math.atan(U.L / (r - U.jejakDepan / 2)), Math.atan(U.L / (r + U.jejakDepan / 2))]; }  // roda kiri, roda kanan
  titik(f, w) { const c = Math.cos(this.t), s = Math.sin(this.t); return [this.x + f * c - w * s, this.y + f * s + w * c]; }
  pojok() { const f = U.L + U.depan, b = -U.belakang, w = U.W / 2; return [this.titik(f, w), this.titik(f, -w), this.titik(b, -w), this.titik(b, w)]; }  // depan kiri, depan kanan, belakang kanan, belakang kiri
  tempat() { return [this.x, this.y, this.t]; }
  kembali([x, y, t]) { this.x = x; this.y = y; this.t = t; this.v = this.vl = this.w = this.jd = this.jb = this.vTangan = this.dorong = this.tBentur = 0; this.putarB = this.putarD = null; }
}
