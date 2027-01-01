// Gerak mobil pemain, satu rumus untuk semua mobil. Angka tiap mobil (ukuran, berat, mesin, ban) ada di kendaraan.js dan dibawa mobilnya sendiri di m.spek. Titik acuan = tengah gandar belakang. Satuan meter, detik, radian. Kiri positif, maju positif.
// Arah dunia: x = +X map (utara), y = -Z map. Sudut t dihitung dari +x, berlawanan jarum jam.
import { tarikTuas, gandar } from './rem-tangan.js';
import { ERTIGA, PENGGERAK, spekMobil } from './kendaraan.js';
// yang ditulis tanpa menyebut mobilnya = angka Ertiga
export { UKURAN, ATUR, MESIN, PENGGERAK, PANAS, BAN, BADAN, SETIR, BELOK, NGEBUT, KENDUR, MUNDUR, HALUS, NIAT, RB, MENTOK, RODA } from './kendaraan.js';
import { banKasar } from './tanah.js';
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), dekati = (v, t, d) => v + Math.sign(t - v) * Math.min(Math.abs(t - v), d);
export const LANGKAH = 1 / 120;
const TURUN = .02;  // roda masih turun sejauh ini sesudah pegasnya lepas beban, sebelum ikut terangkat (m)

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
// Papan tik dan stik tidak lewat sini: tombol dilepas = tangan sopirnya masih di setir dan meluruskan (setirTombol), memang tidak pernah ada jedanya. Dengan momen ini di sana pemain tiruan jadi menyenggol kerucut zigzag
// Truk memakai rumus yang sama dengan angkanya sendiri: S = SETIR_TRUK, lalu putaran penuh setirnya, sudut roda mentok, dan jarak gandarnya
export function lepasSetir(m, h, S = m.spek.SETIR, maks = m.spek.ATUR.putaran, kunci = m.spek.MENTOK, L = m.spek.UKURAN.L) {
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
const kencang = v => lembut((v - 12) / 2.5), batasTombol = (v, gesek, k, niat, { TOMBOL: B, NIAT }) => v < 0 ? B.belok * .5 + (NIAT.mundurG - B.belok * .5) * niat : Math.min(B.belok + (B.ngebut - B.belok) * k, B.ngebut * gesek);
const keSetir = (sudut, S) => S.ATUR.putaran * Math.tan(sudut) / Math.tan(S.MENTOK), selipUntuk = (g, kaku, D, BAN) => Math.tan(Math.asin(Math.min(.95, g / D)) / BAN.bentuk) * BAN.bentuk * D / kaku;
const selisihSelip = (g, { ATUR: A, BAN }) => selipUntuk(g, BAN.depan, A.cengkeram * BAN.samping[0], BAN) - selipUntuk(g, BAN.belakang, A.cengkeram * BAN.samping[1], BAN);  // ban depan selip sedikit lebih banyak dari ban belakang, jadi rodanya harus sedikit lebih dalam
// mundur: roda yang berbelok ada di belakang arah jalan, jadi mobil mudah melintir. Batasnya separuh, seperti sopir yang mundur kencang hanya menggerakkan setir sedikit
export const setirMaks = (v, gesek = 1, k = kencang(v), niat = 0, S = ERTIGA) => { const g = batasTombol(v, gesek, k, niat, S); gesek = jepit(gesek, .05, 1); return keSetir(Math.min(S.MENTOK, g * S.ATUR.g * S.UKURAN.L / (v * v + 1e-9) + (v < 0 ? 0 : (selisihSelip(g / gesek, S) * gesek + niat * S.NIAT.dalam) * lembut((v - 3) / 6))), S); };
export const TANGAN = 2.6;                                // putaran per detik, secepat tangan orang
// gerak setir dari tombol: laju setirnya punya percepatan, jadi ketukan pendek = koreksi kecil dan gerakannya tidak tersentak
function setirTombol(m, mau, stik, h, diam, niat) {
  const S = m.spek, A = S.ATUR, NIAT = S.NIAT, u = Math.abs(m.v), tetap = mau && mau * m.arahTadi > 0; m.sigap = diam ? 0 : Math.max(kencang(m.v), Math.min((m.sigap || 0) - (tetap ? 0 : h / .8), lembut((m.v - 5) / 4)), 0);
  const n = m.niatBelok = dekati(m.niatBelok, mau && niat ? 1 : 0, h / .06), k = Math.max(m.sigap, n * lembut((m.v - 1) / 3));  // n: A dan panah kiri bareng
  // sigap: tikungan yang dimulai waktu ngebut tetap setajam itu selama tombolnya ditahan, jadi mengerem di tengahnya tidak membuat setir mengendur. Dilepas, lunturnya 0,8 detik, jadi melepas sebentar lalu menekan lagi juga tidak. Rem tangan ditarik = 0: ban belakang sudah meluncur, roda depan yang ikut tajam membuat mobil melintir
  // motor direm di tikungan: pengendaranya menegakkan motornya sedikit, jadi bannya punya sisa untuk mengerem (trail braking)
  const maks = setirMaks(m.v, (m.gesek[0] + m.gesek[1]) / 2, k, n, S) * (S.REBAH ? 1 - S.REBAH.tegakkan * lembut(m.tRem / .2) * lembut((u - 3) / 4) : 1), bb = u > 1 ? Math.atan2(m.vl, u) : 0;
  // buntut meluncur lebih dari 4 derajat: roda depan ikut arah luncurnya (caster), jadi tinggal dibalas sedikit. Selama tombolnya searah belokan yang kencang, ban belakang memang selip 4 sampai 6 derajat, jadi baru dibalas sesudah 6
  const lebih = m.v > 1 ? Math.sign(bb) * Math.max(0, Math.abs(bb) - .07 - (mau * bb < 0 ? .04 * k + NIAT.buntut * n * (1 - .5 * lembut((u - 16) / 8)) : 0)) * lembut((u - 1.5) / 3) : 0, balas = jepit(keSetir(jepit(lebih, -.4, .4), S), -A.putaran, A.putaran);
  m.tTahan = tetap ? m.tTahan + h : 0; m.arahTadi = mau;
  // tombol: 0,4 detik pertama berhenti di 60% (12 km/jam) sampai 90% (kencang) dari batasnya, terus ditahan baru penuh. Tikungan biasa jadi gampang ditakar. Waktu merayap dan parkir langsung penuh
  const awal = 1 - .38 * lembut((u - 1.2) / 2) + .08 * lembut((u - 5) / 3) + .2 * lembut((u - 6) / 6), sampai = stik ? 1 : awal + (1 - awal) * Math.max(n, lembut((m.tTahan - .35) / .4));
  // hidung yang berputar lebih cepat dari yang sanggup diikuti ban (setir baru masuk di laju tinggi) diredam, jadi masuknya cepat tanpa buntut ikut terayun. Buntut yang sudah dibuang (rem tangan) tidak ditahan di sini
  const putarLebih = mau * m.w > 0 && m.v > 1 && !lebih ? Math.sign(m.w) * Math.max(0, Math.abs(m.w) - .82 * batasTombol(m.v, 1, k, 0, S) * A.g / u) * k * (1 - n * (1 - .5 * lembut((u - 16) / 8))) * (1 - lembut((m.tTahan - .5) / .4)) : 0;
  // dilepas: rodanya sedikit melawan putaran mobil (peredam putar, seperti tangan yang meluruskan), jadi hidungnya berhenti berputar di arah yang dituju
  const tuju = jepit(mau * maks * sampai + balas - (mau ? 0 : keSetir(jepit(m.w * (.06 + .055 * k), -.08, .08), S) * Math.sign(m.v) * lembut((u - 1.5) / 3)) - keSetir(jepit(putarLebih * 12 / Math.max(12, u), -.08, .08), S), -A.putaran, A.putaran), kurang = tuju - m.s, balik = m.s * kurang < 0;
  // ditekan: 0,2 detik pertama halus untuk koreksi, sesudah itu makin cepat, belok penuh dalam sekitar setengah detik.
  // Di tengah tikungan yang ditahan, batas yang turun sedikit (gas dilepas) diikuti halus, tidak dilompati.
  // dilepas: cepat, karena sisa putaran sesudah jari diangkat itulah yang membuat pemain kelewatan dan berkelok-kelok. Lebih cepat dari tangan orang (5 putaran per detik), ini bantuan yang ada di semua game. Mulai 50 km/jam semuanya lebih sigap: ditahan lebih dari seperlima detik setirnya langsung melaju, sedangkan ketukan pendek tetap sehalus dulu. Waktu berhenti tetap malas
  const jalan = .4 + .6 * lembut(u / 1.5), dalam = Math.max(maks, .06), cepat = lembut((u - 5.5) / 5); let laju;
  if (mau && !balik) laju = Math.min(Math.abs(kurang) * 12, dalam * (stik ? 5 : 2.6 - .7 * lembut((u - 5) / 4) + .5 * lembut((u - 12) / 4) + 1.8 * lembut((m.tTahan - .22) / .25) + k * (4 * lembut((m.tTahan - .11) / .2) - 1.1) + n * NIAT.laju)); else if (mau) laju = Math.min(Math.max(dalam, Math.abs(m.s)) * (7.5 - 4 * cepat + 3 * k + n * NIAT.laju), k && !n && mau * tuju > 0 && m.tTahan > .5 ? Math.abs(kurang) * 12 : 99); else laju = Math.min(Math.abs(kurang) * 16 + dalam * .2, Math.max(dalam, Math.abs(m.s)) * (13 - 7 * cepat + 2.5 * k)) * jalan;
  if (lebih) laju = Math.max(laju, Math.min(Math.abs(kurang) * 9, 3)); laju = Math.min(laju, lebih ? 4 : TANGAN + (mau && !balik ? 2 * lembut(u / 3) : 1.2 * lembut(u / 3) + 4.8 * lembut((u - 2.8) / 1.5)));
  m.vTangan += (laju * Math.sign(kurang) - m.vTangan) * Math.min(1, h / (mau && !balik ? .05 - .03 * n : .02)); const d = m.vTangan * h; return Math.abs(d) >= Math.abs(kurang) && d * kurang > 0 ? tuju : jepit(m.s + d, -A.putaran, A.putaran);
}
export function otomatis(m, i, h) {
  const S = m.spek, A = S.ATUR, NIAT = S.NIAT, HALUS = S.HALUS, MUNDUR = S.TOMBOL.mundur;
  const mau = i.arah ?? (i.kiri ? 1 : 0) - (i.kanan ? 1 : 0), o = { auto: true, tangan: !!i.diam, niat: !!i.niat, belok: !!mau }, pijak = i.pijak ?? 1, u = Math.abs(m.v);
  if (i.setir != null) { o.setir = i.setir; o.laju = A.kembali; if (i.langsung) o.jari = true; else m.vTangan = 0; } else { o.setir = setirTombol(m, mau, i.arah != null, h, i.diam, i.niatBelok); o.laju = 99; }
  if (i.gas || i.rem || i.diam) m.jeda = 0; else if (m.v === 0) m.jeda += h;
  // kaki mengendurkan pedal secukupnya supaya ban depan masih punya sisa untuk berbelok. Gas: dari pelan banyak (W + A berputar di tempat, bukan melebar), makin cepat makin sedikit karena tenaga mesin di roda makin kecil, dan mulai 75 km/jam penuh.
  // Rem: mulai 50 km/jam paling banyak KENDUR, menurut dalamnya setir. Bukan menurut g sampingnya: begitu direm g itu turun, remnya jadi penuh lagi, dan mobil malah melebar. Jadi S sambil A atau D mempertajam tikungan, dan setir lurus = rem penuh
  const k = i.setir != null || m.v < 0 ? 0 : m.sigap, sibuk = lembut((Math.abs(m.aSamping || 0) / A.g / batasTombol(u, 1, k, 0, S) - .45) / .5), longgar = 1 - (.8 - .3 * lembut((u - 4.5) / 5) - (i.niat && i.niatBelok ? NIAT.tahan : .5) * lembut((u - 9.5) / 11.5)) * sibuk, remBelok = 1 - (mau && k ? (i.niat ? NIAT.kendur : S.TOMBOL.kendur) * k * lembut((Math.abs(m.s) / setirMaks(m.v, (m.gesek[0] + m.gesek[1]) / 2, k, 0, S) - .3) / .5) : 0);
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
  // penggerak belakang: buntut yang mulai geser selagi digas berarti ban belakangnya kehabisan pegangan, jadi kakinya mengendur sampai buntutnya kembali. Niat = pemainnya memang mau begitu
  if (A.penggerak === 'belakang' && o.gas && (!i.niat || S.REBAH && !m.sentak) && i.setir == null && m.v > 2) o.gas *= 1 - .75 * lembut((Math.abs(Math.atan2(m.vl, m.v)) - .1) / .16);
  return o;
}

export class Mobil {
  tuas = 0; putarB = null; putarD = null; panas = 0; gosok = 0; panasB = 0; gosokB = 0; bakar = false; puntir = 0; sentak = 0; usai = false; tiruan = false; jungkit = 0; vJungkit = 0; rebah = 0; vRebah = 0; jatuh = 0;  // sentak = detik sejak melesat dari diam (0 = tidak), jungkit = roda depan motor terangkat (rad): lihat lesatkan()
   // rebah = motor miring ke dalam tikungan (rad, kiri positif), jatuh = sisa detik tergeletak: lihat rebahkan().
  // panasB dan gosokB = yang sama untuk ban belakang yang diputar mesin (penggerak belakang), bakar = sedang memutar ban belakang di tempat, puntir = puntiran poros kopel dibagi jejak gandar kaku (N). panas = karet ban depan 0 sampai 1, gosok = jarak yang diputar roda depan tanpa jalan (m), untuk gambarnya. rem tangan 0 sampai 1, dan laju tapak roda belakang dan depan (m/s) selama tidak menggelinding biasa: lihat rem-tangan.js
  // parkiran = latihan parkir (kaki ringan, selesai kalau ditinggal diam), tunggu = jeda dari mengerem ke mundur (detik), no = gigi matic 0 sampai 3, rpm = putaran mesin
  constructor(x = 0, y = 0, t = 0, gigi = 'P', jenis = 'ertiga') { const spek = spekMobil(jenis); Object.assign(this, { spek, x, y, t, gigi, v: 0, vl: 0, w: 0, s: 0, vTangan: 0, tTahan: 0, arahTadi: 0, gas: 0, rem: 0, tRem: 0, a: 0, aSamping: 0, k: 0, z: null, vz: 0, angguk: 0, vAngguk: 0, miring: 0, vMiring: 0, ban: [0, 0, 0, 0], angkat: [0, 0, 0, 0], beban: [...spek.BEBAN], naik: 0, selip: 0, jd: 0, dorong: 0, tBentur: 0, jb: 0, no: 0, tPindah: 0, jedaPindah: 0, injak: 0, kopel: 1, gigiTadi: gigi, membalik: false, rpm: spek.MESIN.diam, gesek: [1, 1, 1, 1], gulir: 1, tDiam: 0, jeda: 0, parkiran: false, tunggu: 0, niat: 0, niatBelok: 0 }); }
  get jenisMobil() { return this.spek.id; }  // 'ertiga' atau 'avanza' (m.jenis sudah dipakai jenis permukaan di bawah tiap ban)
  get delta() { return Math.atan(Math.tan(this.spek.MENTOK) * this.s / this.spek.ATUR.putaran); }  // setir ke sudut roda, mentok tepat di Rmin
  // i: { gas, rem, kiri, kanan, setir }, gas dan rem boleh angka 0 sampai 1; setir = putaran yang dituju tangan, jari = setir itu putaran jari di layar HP dan dipakai apa adanya. K = permukaan jalan (Tabrakan), boleh kosong untuk jalan rata
  satu(h, i, K) {
    const spek = this.spek, { UKURAN: U, ATUR: A, MESIN, BAN, PANAS, BADAN: B, SETIR, TUAS, NIAT, BEBAN } = spek, mau = (i.kiri ? 1 : 0) - (i.kanan ? 1 : 0); if (this.jatuh > 0) i = { auto: i.auto, setir: this.s, laju: 0, gas: 0, tahan: 5.5 };  /* motornya tergeletak dan meluncur di aspal */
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
    this.lesatkan(h, i, v1, N);
    // batas gesek tiap ban: beban x gesek permukaannya. Ban yang kelebihan beban kurang menggigit, jadi beban yang pindah ke satu sisi mengurangi jumlahnya
    // gandar kaku: puntiran poros kopel mengangkat roda kanan belakang dan menekan yang kiri (sekitar 6% bebannya waktu digas penuh di gigi satu), jadi diferensial biasa habis sedikit lebih awal. Untuk yang lain puntir nol
    const daya = j => { const n = j < 2 ? N[j] : Math.max(0, N[j] + (j === 2 ? this.puntir : -this.puntir)); return A.cengkeram * this.gesek[j] * n * jepit(1 - BAN.peka * (n / BEBAN[j] - 1), .5, 1.2); }, hangat = j => this.sentak && PENGGERAK[A.penggerak][j < 2 ? 0 : 1] ? NIAT.hangat : 1, G = [0, 1, 2, 3].map(j => daya(j) * hangat(j)), Nd = N[0] + N[1], Nb = N[2] + N[3], Dd = G[0] + G[1], Db = G[2] + G[3], kakuan = j => N[j] * jepit(1 - BAN.lunak * (N[j] / BEBAN[j] - 1), .4, 1.4), Sd = Dd * BAN.samping[0], Sb = Db * BAN.samping[1];

    // memanjang: tenaga mesin ke roda penggerak dulu, sisa lingkaran geseknya untuk belok, jadi digas penuh di tikungan = melebar. Diferensialnya biasa: paling besar dua kali yang sanggup dipijak ban yang bebannya ringan.
    // rem dibagi menurut beban gandar (EBD), dan ABS menyisakan gesek untuk belok
    const arah = this.gigi === 'R' ? -1 : this.gigi === 'D' ? 1 : 0, [pd, pb] = PENGGERAK[A.penggerak], tarik = this.mesin(h, i, arah, ((pb ? this.putarB : this.putarD) ?? this.v) * arah), pijak = (bagian, x, y) => { const m = 1.94 * Math.min(x, y); return arah * jepit(tarik * bagian, -m, m) / A.massa; },
      // melesat dari diam: gas dibuka sampai bannya lepas, lalu dijaga supaya putaran lebihnya sekian m/s saja, makin kecil sampai habis
      lebihan = !this.sentak ? 0 : NIAT.selip * jepit((NIAT.bakar - this.sentak) / .3, 0, 1), bakaran = this.sentak > 0 && this.sentak < NIAT.bakar + (NIAT.kopling ? .4 : .1), usai = this.usai = bakaran || this.usai && this.putarD != null /* sampai roda depannya menggelinding lagi */, kaki = (q, v, x, y, berat) => jepit(1.94 * Math.min(x, y) + berat * (lebihan - ((q ?? v) - v)) / .06, 0, tarik);
    if (B.kaku) this.puntir = jepit(arah * tarik * U.rodaPutar / MESIN.akhir * B.stabilDepan * .7 / U.jejakBelakang, -.3 * N[3], .3 * N[3]);
    // penggerak belakang, berhenti, rem tangan ditarik sambil digas penuh: kaki kirinya menahan ban depan dengan rem dan tuasnya dikendurkan, jadi ban belakang berputar di tempat. Kalau tuasnya sungguh ditarik penuh, teromolnya menahan roda yang sama dan tidak ada yang berputar
    this.bakar = A.bakar && arah !== 0 && !!(i.tangan || i.diam) && this.gas > .6 && v1 < (this.bakar ? 4 : 1);
    const d = this.delta, sd = Math.sin(d), cd = Math.cos(d), selipD = Math.abs(cd * (this.vl + this.w * U.L) - sd * this.v) / Math.max(1, Math.abs(cd * this.v + sd * (this.vl + this.w * U.L)));  // tan sudut selip ban depan
    const sisa = (D, S, j, abs) => Math.max(abs, .97 * Math.sqrt(Math.max(0, 1 - (j / h / Math.max(1, S)) ** 2))) * D;
    const v0 = this.v, ub = Math.hypot(this.v, this.vl), lurus = ub > .05 ? v1 / ub : 1;
    const mauRem = Math.min(this.rem + (this.gigi === 'P' ? A.rem : 0), spek.REBAH ? this.remRebah(spek.REBAH) : 1e9), bagi = A.massa * mauRem / Math.max(1, Nd + Nb), remKakiD = Math.min(this.bakar ? A.massa * A.rem : bagi * Nd, .97 * Dd / Math.hypot(1, selipD / BAN.abs[0])) / A.massa, remKaki = this.bakar ? 0 : Math.min(bagi * 2 * Math.min(N[2], N[3]), sisa(Db, Sb, this.jb, BAN.abs[1])) / A.massa;
    // roda belakang yang direm tangan atau digerakkan mesin: gayanya dari putaran roda itu sendiri (rem-tangan.js). Selain itu ia menggelinding, dan remnya apa adanya
    tarikTuas(this, h, i); const tuas = this.bakar ? 0 : this.tuas * (spek.REBAH ? this.kakiBelakang(spek.REBAH) : 1), kakuB = BAN.belakang * (kakuan(2) + kakuan(3)), T = gandar(this, h, { tuas, berat: pb ? TUAS.roda + MESIN.berat : TUAS.roda, D: Db, kaku: kakuB, luncur: bakaran ? .97 : (A.luncur - PANAS.hilang * this.panasB) / A.cengkeram, dorong: pb && (this.bakar ? arah * tarik * pb : bakaran ? kaki(this.putarB, v0, G[2], G[3], TUAS.roda + MESIN.berat) : pijak(pb, G[2], G[3]) * A.massa), kaki: remKaki * A.massa, tetap: !!pb });
    if (pb && T) { const geser = T.kunci ? 0 : Math.max(0, (this.putarB - v0) * arah) * arah; this.gosokB += geser * h; this.panasB = jepit(this.panasB + (Math.abs(T.maju) * Math.max(0, Math.abs(geser) - .5) /* selip kecil waktu menarik biasa tidak menghanguskan karet */ / PANAS.tenaga - this.panasB / PANAS.dingin) * h, 0, 1); }
    // penggerak belakang bergandar kaku tanpa diferensial selip terbatas: tenaga yang melebihi dua kali gesek ban yang ringan memutar ban itu di tempat, dan yang berputar hampir tidak menahan ke samping lagi. Jadi digas dalam waktu menikung tajam dan pelan, buntutnya yang geser, bukan hidungnya yang melebar
    const batasB = 1.94 * Math.min(G[2], G[3]), putarDalam = pb && B.kaku && !this.bakar ? B.kaku * Math.min(G[2], G[3]) / Math.max(1, Db) * lembut((Math.abs(tarik * pb) - batasB) / (.35 * batasB + 1)) : 0;
    // roda depan penggerak: biasanya kaki sopir berhenti menambah gas tepat di batas bannya (pijak). Rem tangan ditarik sambil digas penuh = sengaja: batas itu dilepas, dan kalau tenaganya melebihi gesek ban, rodanya berputar di tempat. Diferensial biasa: yang tersampaikan dua kali gesek ban yang bebannya ringan
    const kakuD = BAN.depan * (kakuan(0) + kakuan(1)), batasD = 1.94 * Math.min(G[0], G[1]), sengaja = !!pd && arah !== 0 && this.tuas > .5 && this.gas > .6 && tarik * pd > .9 * batasD, vD = cd * v0 + sd * (this.vl + this.w * U.L), Td = pd ? gandar(this, h, { roda: 'putarD', tuas: 0, berat: TUAS.roda + MESIN.berat, v: vD, vl: cd * (this.vl + this.w * U.L) - sd * v0, D: batasD, kaku: kakuD, luncur: bakaran ? .97 : (A.luncur - PANAS.hilang * this.panas) / A.cengkeram, dorong: usai ? kaki(this.putarD, vD, G[0], G[1], TUAS.roda + MESIN.berat) : arah * tarik * pd, kaki: remKakiD * A.massa, tetap: sengaja || bakaran }) : null;
    if (usai && !bakaran && this.putarD != null && Math.abs(this.putarD - vD) < .4) this.putarD = null;  // decitnya selesai: ban depan menggelinding biasa lagi
    const geser = Td && this.putarD != null ? this.putarD - vD : 0; this.gosok += geser * h; this.panas = jepit(this.panas + ((Td ? Math.abs(Td.maju * geser) : 0) / PANAS.tenaga - this.panas / PANAS.dingin) * h, 0, 1);
    // di tanah yang miring ke samping, setir yang terbelok menyisakan laju sampai sepersepuluh milimeter per detik ke arah lain tiap langkah. Itu bukan laju: gaya mesin tidak boleh dihitung sebagai rem karenanya, nanti mobilnya macet selamanya
    const diamNyaris = q => F[1] !== 0 && Math.abs(v0) < 1e-3 && q.maju * arah > 0, searahD = Td && (Td.maju * v0 >= 0 || diamNyaris(Td)), ad = Td ? searahD ? Td.maju / A.massa : 0 : pd && pijak(pd, G[0], G[1]), remD = Td ? (searahD ? Td.tahan : Math.abs(Td.maju)) / A.massa : remKakiD;
    const searah = T && (T.maju * v0 >= 0 || diamNyaris(T)), ab = searah ? T.maju / A.massa : 0, remB = T ? (searah ? T.tahan : Math.abs(T.maju)) / A.massa : remKaki, a = ad + ab;
    const seret = A.gulir * A.g * this.gulir + A.udara * v0 * v0 + remD + remB, luar = a + F[0] / A.massa;
    if (Math.abs(v0) < 1e-6 && Math.abs(luar) <= seret) this.v = 0;
    else { this.v += (luar - (Math.sign(v0) || Math.sign(luar)) * seret) * h; if (v0 && Math.sign(this.v) !== Math.sign(v0) && !(Math.abs(v0) < 1e-3 && Math.abs(luar) > seret)) this.v = 0; }  // sisa laju yang nyaris nol ke arah lain tidak boleh menahan mobil yang digas: dulu bisa macet selamanya waktu setirnya terbelokkan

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
    if (T) { cb1 = T.kunci ? 0 : lentur * T.lentur; sb1 = 0; rb = T.sisa * BAN.samping[1] * (1 - putarDalam) * h; } if (Td) { cd1 = Td.kunci ? 0 : lentur * Td.lentur; sd1 = 0; rd = Td.sisa * BAN.samping[0] * h; }
    const K1 = k1 + cb1, K2 = k2 + cd1, D = K1 * K2 - k3 * k3, tb = -vb + sb1 * this.jb, td = -vd + sd1 * this.jd; let Jb = (tb * K2 - td * k3) / D, Jd = (td * K1 - tb * k3) / D;
    if (Math.abs(Jb) > rb || Math.abs(Jd) > rd) for (let n = 0; n < 8; n++) { Jb = jepit((tb - k3 * Jd) / K1, -rb, rb); Jd = jepit((td - k3 * Jb) / K2, -rd, rd); }
    X -= sd * Jd * M; Y += (Jb + cd * Jd) * M; w += (-b * Jb + e * cd * Jd) * I; this.jb = Jb; this.jd = Jd; this.dorong += (Jd / h - this.dorong) * Math.min(1, h / (h + (1 - lentur) * BAN.endap / Math.max(.5, laju)));  // dorong = gaya samping depan (N) untuk setir: di laju pelan, waktu bannya dihitung kaku, tetap butuh jarak endapnya supaya sentakan kanstin tidak menendang setir
    const lb = Math.abs(Y - w * b), ld = Math.abs(-sd * X + cd * (Y + w * e)); this.selip = Math.max(lb, ld, T ? Math.abs(this.v - (this.putarB ?? this.v)) : 0, Td ? Math.abs(this.v - (this.putarD ?? this.v)) : 0) - .1 * Math.abs(X); if (this.selip < 0) this.selip = 0; this.selip *= jepit(8 * (N[0] + N[1] + N[2] + N[3]) / (A.massa * A.g), 0, 1); /* di udara tidak ada yang digesek */ if (Math.abs(X) < 1e-5 && this.v === 0) X = 0;  // selip = kecepatan ban menggesek, di luar sudut selip yang biasa
    this.v = X; this.vl = Y - w * b; this.w = w; if (Math.abs(this.vl) < 1e-7) this.vl = 0; if (Math.abs(this.w) < 1e-7) this.w = 0;
    this.a = (this.v - v0 - belok) / h; this.aSamping = ((Jb + cd * Jd) * M + tolak) / h; this.k = Math.abs(this.v) > .05 ? this.w / this.v : Math.tan(d) / U.L;

    if (spek.REBAH) { this.imbangkan(h, spek.REBAH); this.rebahkan(h, spek.REBAH); }
    // maju sepanjang busur yang persis
    const q = this.w * h, S = Math.abs(q) > 1e-9 ? Math.sin(q) / q : 1, C = Math.abs(q) > 1e-9 ? (1 - Math.cos(q)) / q : 0, fx = (this.v * S - this.vl * C) * h, fy = (this.v * C + this.vl * S) * h, c = Math.cos(this.t), n = Math.sin(this.t);
    this.x += fx * c - fy * n; this.y += fx * n + fy * c; this.t += q;
  }
  // Motor, rem sambil rebah (seperti ABS menikung): rem paling besar (m/s2) yang masih menyisakan pegangan ban belakang untuk menahan rebahnya. Mengerem memindahkan beban ke depan, jadi ban belakang yang habis duluan.
  // Dicari ax terbesar dengan: gaya samping bagian belakang <= beban belakang yang tersisa x sisa lingkaran geseknya. Makin tegak motornya, remnya makin penuh
  remRebah(R) {
    const { ATUR: A, UKURAN: U, BADAN: B } = this.spek, v = Math.abs(this.v), mu = A.cengkeram * (this.gesek[2] + this.gesek[3]) / 2, ay = Math.max(Math.abs(this.aSamping), Math.abs(this.v * this.w)) / A.g * R.sisa; if (v < 1.5 || ay < .04) return 1e9;
    const s = 1 - B.b / U.L; let a = 0, b = mu; for (let n = 0; n < 8; n++) { const x = (a + b) / 2; if (ay * s <= Math.max(0, s - x * B.tinggi / U.L) * Math.sqrt(mu * mu - x * x)) a = x; else b = x; }
    const buntut = 1 - .8 * lembut((Math.abs(Math.atan2(this.vl, v)) - .07) / .1);  // buntutnya mulai lari: remnya dikendurkan sampai kembali
    return A.g * Math.max(R.remMin * mu, a) * buntut;
  }
  // Badan dan tangan pengendara menahan motornya supaya tidak melintir: putaran yang melebihi yang sanggup diikuti ban diredam. Bukan pegangan tambahan, motornya tetap melebar kalau terlalu cepat. Rem belakang yang sengaja ditahan waktu rebah menyisakan sebagian saja, jadi buntutnya masih bisa dibuang
  imbangkan(h, R) {
    const v = Math.abs(this.v); if (v < 3 || this.jatuh > 0) return; const batas = this.spek.ATUR.cengkeram * (this.gesek[2] + this.gesek[3]) / 2 * this.spek.ATUR.g / v * (1 - R.balas * lembut((-Math.sign(this.w) * Math.atan2(this.vl, v) - .06) / .2)) /* buntutnya sudah keluar: setangnya dibalas sampai lurus lagi */ * (1 - R.tegakRem * lembut(this.tRem / .3)) /* direm: motornya ditegakkan, juga waktu setangnya diputar jari */, lebih = Math.abs(this.w) - batas;
    if (lebih > 0) { const d = Math.sign(this.w) * lebih * (1 - Math.exp(-R.imbang * (1 - R.buang * this.tuas) * lembut((v - 3) / 3) * h)); this.w -= d; this.vl += d * this.spek.BADAN.b; }  // momen murni di titik berat; vl diukur di roda belakang, jadi ikut berubah
  }
  // rem belakang (Spasi): tegak = boleh mengunci dan menggesek lurus. Rebah atau buntutnya mulai lari = kakinya mengendur, jadi buntut cuma geser sedikit
  kakiBelakang(R) { const v = Math.abs(this.v); return v < 2 ? 1 : 1 - R.kendurB * lembut(Math.max(Math.abs(this.aSamping) / this.spek.ATUR.g / .3, Math.abs(Math.atan2(this.vl, v)) / .12)); }
  // Motor: rebahnya mengimbangi gaya samping, tan(rebah) = gaya samping / g, terlambat sedikit karena badan motor dan pengendaranya harus diayun dulu. Menabrak keras (tabrak.js) atau buntutnya terlanjur melintang waktu kencang = jatuh, lalu berdiri lagi sendiri
  rebahkan(h, R) {
    if (this.jatuh > 0) this.jatuh = Math.max(0, this.jatuh - h); else if (Math.abs(this.v) + Math.abs(this.vl) > R.laju && Math.abs(Math.atan2(this.vl, Math.abs(this.v))) > R.lintang) this.jatuhkan(-Math.sign(this.vl));
    const g = this.spek.ATUR.g, tuju = this.jatuh > R.bangun ? this.sisiJatuh * R.tergeletak : jepit(Math.atan(this.aSamping / g), -R.maks, R.maks), w = R.sigap; this.vRebah += (w * w * (tuju - this.rebah) - 2 * w * this.vRebah) * h; this.rebah += this.vRebah * h;
  }
  jatuhkan(sisi = 0) { const R = this.spek.REBAH; if (!R || this.jatuh > 0) return; this.jatuh = R.lama; this.sisiJatuh = sisi || Math.sign(this.rebah) || 1; }
  // Melesat dari diam: gas niat diinjak waktu mobilnya berhenti dan setirnya lurus. Setir dibelokkan (donat, js/drift.js) = sentakannya batal, kaki biasa. Selesai kalau gasnya dilepas, direm, atau sudah lewat waktunya (matic) dan lajunya (motor, mesin())
  // Motor: berputar di tapak ban belakang. Yang mengangkat: percepatan x tinggi titik berat. Yang menurunkan: berat x jarak titik berat di depan roda belakang, makin kecil waktu makin mendongak, dan lewat titik imbang (sekitar 50 derajat) beratnya malah ikut menarik ke belakang
  // Jadi ditahan digas = makin mendongak sampai terjengkang, gas dilepas = turun sendiri, rem belakang = turun cepat. Pengendaranya condong ke belakang (condong, m) cuma waktu sengaja melesat, dan sesudah itu condong ke depan 8 cm
  lesatkan(h, i, v1, N) {
    const A = this.spek.ATUR, lurus = !i.belok && Math.abs(this.delta) < .15, boleh = lurus && i.niat && this.gigi === 'D' && this.gas > .3 && !i.rem && !i.tahan && !i.dua && !this.parkiran && !i.diam && !i.tangan && !(this.jatuh > 0);
    if (!boleh) this.sentak = 0; else if (this.sentak) { this.sentak += h; if (!this.spek.NIAT.kopling && this.sentak > this.spek.NIAT.bakar + .3) this.sentak = 0; } else if (v1 < .8 && Math.abs(this.w) < .3) this.sentak = h;
    const R = this.spek.REBAH; if (!R) return;
    if (this.jatuh > 0) { this.jungkit *= Math.exp(-3 * h); this.vJungkit = 0; if (this.jungkit < .01) this.jungkit = 0; return; }
    const B = this.spek.BADAN, b = B.b - (this.sentak ? R.condong * Math.max(-.2, 1 - this.jungkit / .7) : -.08), t = B.tinggi, c = Math.cos(this.jungkit), s = Math.sin(this.jungkit), e = (this.a * (t * c + b * s) - A.g * (b * c - t * s)) * A.massa / (B.angguk + A.massa * (b * b + t * t)); if (!this.jungkit && e <= 0) return;
    this.vJungkit += (e - R.redam * this.vJungkit) * h; this.jungkit += this.vJungkit * h;
    if (this.jungkit <= 0) { this.vAngguk += .3 * this.vJungkit; this.jungkit = this.vJungkit = 0; return; }  // roda depannya mendarat: garpunya tertekan
    if (this.jungkit > R.jengkang) { if (this.tiruan) { this.jungkit = R.jengkang; this.vJungkit = 0; } else return this.jatuhkan(); }
    const k = .9 * Math.min(1, this.jungkit / .06), d = (N[0] + N[1]) * k / 2; N[0] *= 1 - k; N[1] *= 1 - k; N[2] += d; N[3] += d;  // roda depan terangkat: bebannya pindah ke belakang. Sepersepuluhnya disisakan untuk badan pengendaranya, jadi masih bisa diarahkan sedikit
  }
  // mesin, konverter torsi, dan matic 4 percepatan (motor: 6). Hasil: gaya dorong (N) searah giginya, negatif = rem mesin
  mesin(h, i, arah, u) {
    const { UKURAN: U, ATUR: A, MESIN: E, NIAT } = this.spek, putar = n => Math.max(0, u) / U.rodaPutar * n * E.akhir * 30 / Math.PI; this.tPindah = Math.max(0, this.tPindah - h); this.jedaPindah -= h;
    // tuas baru dipindah: koplingnya menggigit pelan-pelan. Mundur ke D boleh kapan saja, konverternya yang menahan. Maju ke R menunggu mobil cukup pelan, sampai saat itu seperti N. Keyboard selalu berhenti dulu, jadi langsung
    if (this.gigi !== this.gigiTadi) { this.gigiTadi = this.gigi; this.kopel = 0; } const tunggu = arah < 0 && !this.kopel && this.v > A.tahanMundur; if (!tunggu) this.kopel = i.auto ? 1 : Math.min(1, this.kopel + h / A.masuk);
    if (!arah || tunggu) { this.no = 0; this.rpm += (E.diam + this.gas * 2600 * E.cepat - this.rpm) * Math.min(1, h * 6); return 0; }
    if (E.kaki && arah < 0) { this.no = 0; this.rpm += (E.diam - this.rpm) * Math.min(1, h * 6); return this.gas * A.massa * E.kaki[1] * jepit((E.kaki[0] - u) / .4, 0, 1); }  // motor tidak punya gigi mundur: didorong kaki pengendaranya, jadi pelan dan mesinnya diam
    // injak = ingatan kaki: gas dilepas sebentar tidak langsung menaikkan gigi, jadi waktu digas lagi tenaganya sudah siap
    this.injak = Math.max(this.gas, this.injak - h / 4); if (arah < 0) this.no = 0;
    else if (this.jedaPindah <= 0) { const no = this.no; const cp = E.cepat; if (no < E.gigi.length - 1 && !this.bakar && !(this.sentak && u - this.v > .5) && putar(E.gigi[no]) > (1900 + (3800 + (NIAT.naik - 5700) * this.niat) * this.injak) * cp) this.no++; else if (no && putar(E.gigi[no - 1]) < (1300 + (2600 + (NIAT.turun - 3900) * this.niat) * this.gas) * cp) this.no--; if (no !== this.no) { this.lamaPindah = this.niat ? NIAT.pindah : E.pindah; this.tPindah = this.lamaPindah; this.jedaPindah = this.niat ? .35 : .7; } }
    const nisbah = (arah < 0 ? E.mundur : E.gigi[this.no]) * E.akhir, n = putar(nisbah / E.akhir), st = E.diam + E.selip * this.gas, e = (n ** 4 + st ** 4) ** .25;  // konverter: di bawah putaran selipnya mesin mendahului roda dan torsinya dikalikan
    this.rpm += (e - this.rpm) * Math.min(1, h * 14); const kali = 1 + E.pengali * Math.max(0, 1 - n / (.85 * e)), putus = this.tPindah > 0 ? 1 - .65 * Math.sin(Math.PI * this.tPindah / this.lamaPindah) : 1;
    let F = this.gas * lengkung(E.torsi, e) * (1 + NIAT.tenaga * this.niat) * kali * nisbah * E.efisien / U.rodaPutar * putus / (1 + E.putar * nisbah * nisbah / (U.rodaPutar ** 2 * A.massa));  // sebagian tenaga habis untuk memutar mesinnya sendiri
    // matic: torsi konverternya apa adanya. Kopling manual (motor) bisa dilepas di putaran tenaga puncak, jadi seluruh dayanya sampai ke roda
    if (this.sentak && NIAT.kopling) { const u = Math.max(3, Math.abs(this.v)), m = A.massa * A.g * NIAT.paling, kini = this.gas * Math.min(m, this.spek.DAYA / u), k = lembut((16 - u) / 8); if (kini > F) F += (kini - F) * k; if (!k) this.sentak = 0; F = Math.min(F, m); }  // memudar dari 30 sampai 58 km/jam: di sana tenaga mesinnya yang jadi batas, bukan bannya lagi
    if (arah < 0 && !i.auto && this.parkiran) F *= .6;  /* latihan parkir: kaki ringan */ if (!i.rem && !i.tahan) F = Math.max(F, A.massa * A.tarikRayap * Math.min(1.5, 1 - u / A.merayap));  // roda masih berputar ke arah lain: torsi konverternya naik sedikit saja
    if (this.gas < .05 && u > A.merayap) F -= A.massa * (.12 + n * .00011) * nisbah / 12.6 * jepit((u - A.merayap) / 1.5, 0, 1); return F * lembut(this.kopel);
  }
  // empat pegas berdiri di permukaan (K.ban boleh memberi gesek dan gulir = pengali gesek dan hambatan gulir, bawaan 1); hasilnya gaya mendatar [maju, kiri, putar] di kerangka mobil
  pegas(h, K) {
    const { UKURAN: U, ATUR: A, BADAN: B, RODA, BEBAN } = this.spek, c = Math.cos(this.t), s = Math.sin(this.t), Z = RODA.map(([f, w]) => K.ban(this.x + f * c - w * s, this.y + f * s + w * c, c, s, U.rodaR)), b = B.b, S = banKasar(this, h, Z); this.jenis = Z.map(g => g.jenis); this.naikRoda = Z.map(g => g.naik);
    const atas = this.z - (Z[0].z + Z[1].z + Z[2].z + Z[3].z) / 4; if (Math.abs(atas) > (this.dipindah ? .15 : atas > 0 ? 4 : 1.5)) {  /* loncat boleh setinggi 4 m */ this.z = null; this.vz = this.vAngguk = this.vMiring = 0; }  // dipindah ke tempat yang tinggi tanahnya lain (ulang, kembali ke jalan): langsung berdiri di situ, tidak jatuh atau terlempar
    this.dipindah = false; if (this.z == null) { const d = (Z[0].z + Z[1].z) / 2, l = (Z[2].z + Z[3].z) / 2; this.angguk = (d - l) / U.L; this.miring = (Z[0].z + Z[2].z - Z[1].z - Z[3].z) / 2 / U.jejakDepan; this.z = l + b * this.angguk; }
    const tanah = (Z[0].z + Z[2].z - Z[1].z - Z[3].z) / 2 / U.jejakDepan; let fz = 0, ma = 0, mm = 0, X = 0, Y = 0, P = 0, gulir = 0; this.naik = 0;
    RODA.forEach(([f, w], j) => {
      const g = Z[j], gx = g.x * c + g.y * s, gy = g.y * c - g.x * s, ux = this.v - this.w * w, uy = this.vl + this.w * f, laju = jepit(gx * ux + gy * uy, -2.5, 2.5);
      const tekan = g.z + S.r[j] - (this.z + (f - b) * this.angguk + w * this.miring), vt = laju + S.v[j] - (this.vz + (f - b) * this.vAngguk + w * this.vMiring), lebih = Math.max(0, tekan - B.mentok);
      const n = jepit(BEBAN[j] + B.pegas * tekan + B.redam * vt + B.pegasMentok * lebih - Math.sign(w) * B.penstabil / U.jejakDepan * (f ? B.stabilDepan : 1 - B.stabilDepan) * (this.miring - tanah), 0, 22000); this.beban[j] = n; this.angkat[j] = Math.max(0, this.z + (f - b) * this.angguk + w * this.miring - BEBAN[j] / B.pegas - TURUN - g.z); this.ban[j] = g.z + this.angkat[j];  /* badannya terangkat melebihi panjang pegas: rodanya menggantung dan ikut lepas dari tanah, seperti di truk */ this.gesek[j] = g.gesek ?? 1; gulir += n * (g.gulir ?? 1); if (g.naik) this.naik++;
      fz += n; ma += n * (f - b); mm += n * w; X -= n * gx; Y -= n * gy; P -= n * (f - b) * gy - n * w * gx;
    });
    // gaya ban bekerja di tanah, titik beratnya di atas: mengerem membuat hidung turun, belok membuat badan miring
    ma += A.massa * jepit(this.a, -9, 9) * B.tinggi; mm += A.massa * jepit(this.aSamping || 0, -9, 9) * B.tinggiSamping;  // batang penstabil sudah ikut di beban tiap roda, lebih banyak di depan
    this.vz += (fz / A.massa - A.g) * h; this.vAngguk += ma / B.angguk * h; this.vMiring += mm / B.miring * h; this.z += this.vz * h; this.angguk += this.vAngguk * h; this.miring += this.vMiring * h;
    this.gulir = gulir / A.massa / A.g; return [X, Y, P];
  }
  sudutRoda() { const U = this.spek.UKURAN, k = Math.tan(this.delta) / U.L; if (Math.abs(k) < 1e-6) return [0, 0]; const r = 1 / k; return [Math.atan(U.L / (r - U.jejakDepan / 2)), Math.atan(U.L / (r + U.jejakDepan / 2))]; }  // roda kiri, roda kanan
  titik(f, w) { const c = Math.cos(this.t), s = Math.sin(this.t); return [this.x + f * c - w * s, this.y + f * s + w * c]; }
  pojok() { const U = this.spek.UKURAN, f = U.L + U.depan, b = -U.belakang, w = U.W / 2; return [this.titik(f, w), this.titik(f, -w), this.titik(b, -w), this.titik(b, w)]; }  // depan kiri, depan kanan, belakang kanan, belakang kiri
  tempat() { return [this.x, this.y, this.t]; }
  kembali([x, y, t]) { this.x = x; this.y = y; this.t = t; this.v = this.vl = this.w = this.jd = this.jb = this.vTangan = this.dorong = this.tBentur = 0; this.putarB = this.putarD = null; this.bakar = false; this.puntir = 0; this.rebah = this.vRebah = this.jatuh = 0; this.dipindah = true; }
}
