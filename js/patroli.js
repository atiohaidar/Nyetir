// Mobil patroli di jalan bebas. Ia berkeliling pelan di jalan kampus. Kalau MELIHAT pemain ngebut, atau ditabrak pemain, strobonya menyala dan ia mengejar sampai pemainnya tertangkap (busted) atau hilang dari pandangan.
// Fisikanya sama dengan mobil pemain (gerak.js); yang berbeda mesin dan bannya (setel) dan sopirnya: PIT, J-turn, putar balik rem tangan, buntut dibuang di tikungan. Tanpa three.js, jadi bisa diuji di Node: node uji/patroli.mjs. Gambarnya lawan.js dan strobo.js
// Ada tiga mobil dalam satu tim: bintang 1 dikejar satu mobil, bintang 2 datang satu lagi menyongsong dari depan lalu ikut memepet, bintang 3 satu lagi memblokade jalan di depan. Satu yang melihat, semuanya tahu
//   const P = buatPatroli({ saat: { kejar, tertangkap, lolos } }); P.lawan = [mobilnya] untuk L.lawan; P.langkah(m, h, K) sesudah tiap langkah fisika mobil pemain
// Ke tempat yang tidak ada rutenya ia mengikuti jejak pemain: yang bisa dilewati pemain pasti bisa ia lewati juga. Begitu jalannya kosong sampai ke pemain, ia memotong lurus
import { Mobil, ATUR, TANGAN } from './gerak.js'; import { Lintasan } from './bot.js'; import { badanMobil, taruh, ambil } from './tabrak.js'; import { SIRKUIT } from './sirkuit.js'; import { LAJUR } from './rute-patroli.js'; import { buatMata, buatPeta, lengkung } from './patroli-mata.js';
export const ATURAN = { batas: 40 / 3.6, sabar: .7 /* detik di atas batas sebelum dikejar */, pandang: 75, pandangKejar: 110 /* sudah tahu mobilnya: dikenali dari lebih jauh */, keliling: 6.2, puncak: 38, hilang: 15 /* detik tidak kelihatan = lolos */, busted: 2.5 /* detik berhenti di dekatnya */, dekat: 12, jeda: 8 /* detik sesudahnya tidak langsung dikejar lagi */, naik: [0, 0, 20, 55] /* detik pengejaran waktu bintang 2 dan 3 menyala; menabrak patrolinya mempercepat */ };
// Mobil patroli = mobil yang sama, disetel untuk mengejar: torsinya 2,3 kali dan bannya ban sport (1,2 g). Selebihnya fisikanya persis mobil pemain: putar balik, selip, dan senggolannya hasil hitungan ban dan benturan, tidak ada yang didorong diam-diam
const setel = S => ({ ...S, DAYA: S.DAYA * 2.3, MESIN: { ...S.MESIN, torsi: S.MESIN.torsi.map(([n, t]) => [n, t * 2.3]) }, ATUR: { ...S.ATUR, cengkeram: 1.2, luncur: 1, rem: 10.8 } }), SAMPING = .85, GARIS = .6;  // g waktu mengejar: SAMPING paling tajam ia berani membelok, GARIS untuk menghitung laju masuk tikungan (selisihnya cadangan untuk membetulkan arah)
const G = ATUR.g, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), putar = a => Math.atan2(Math.sin(a), Math.cos(a)), RUAS = 1.5, INGAT = 400, JAUH = 170;

const tepiKotak = (b, o) => { const n = Math.ceil(b.p * 2 / .4), l = Math.ceil(b.l * 2 / .4), t = (f, w) => o.push(b.x + f * b.c - w * b.s, b.y + f * b.s + w * b.c); for (let i = 0; i <= n; i++) for (const g of [-1, 1]) t(-b.p + 2 * b.p * i / n, g * b.l); for (let i = 1; i < l; i++) for (const g of [-1, 1]) t(g * b.p, -b.l + 2 * b.l * i / l); };
const LAJU_KAWAL = 6.5, JARAK_KAWAL = 9.5;  // iring-iringan sesudah tertangkap: 23 km/jam, dan meter antar tengah mobil
export function buatPatroli({ saat = {}, acak = Math.random, jenis = 'avanza', banyak = 3 } = {}) {
  const J = new Lintasan(SIRKUIT[0]), lajur = Float32Array.from(LAJUR, v => v / 100), jejak = [], kabari = (n, ...a) => saat[n]?.(...a), unit = [];
  // yang dipakai bersama satu tim
  let kebal = 0, takLihat = 0, isi = 0, lihatTim = false, lama = 0, puncak = 0, bintang = 0, vPemain = [0, 0], kebalTabrak = 0, peta = null, mata = null, jalan = null, medan = null, umurMedan = 9;
  // jarak lewat jalan ke tempat pemainnya sebentar lagi berada, dipakai bersama: dihitung ulang paling cepat tiap .6 detik, dan cuma kalau ada yang memerlukannya
  const keMedan = m => { if (umurMedan < .6) return medan; jalan ||= buatPeta(); umurMedan = 0; const v = Math.abs(m.v), c = vPemain[0] / (v || 1), s = vPemain[1] / (v || 1); for (let j = v > 3 ? Math.min(40, v * 1.8) : 0; ; j -= 8) { const x = m.x + c * Math.max(0, j), y = m.y + s * Math.max(0, j); if (j <= 0 || jalan.ada(x, y)) return medan = jalan.medan(x, y); } };
  const ruteDekat = (x, y) => { let d = 1e9, f = 0; for (let i = 0; i < J.n; i++) { const e = (J.x[i] - x) ** 2 + (J.y[i] - y) ** 2; if (e < d) { d = e; f = i; } } return { f, d: Math.sqrt(d) }; }, diRute = f => { const [x, y] = J.titik(f, J.di(lajur, f)), t = J.arah(f); return [x, y, t]; };
  // iring-iringan sesudah tertangkap (kawal.js): satu mobil mengikuti lajur patroli dengan laju vt, setir dan pedalnya lewat fisika yang sama. f = letaknya di rute, ikut diperbarui
  const iring = (m, a, vt) => { const { UKURAN: U, MENTOK, ATUR } = m.spek, v = Math.max(0, m.v), p = J.cari(a.f, m.x, m.y), f = p.f + (4.2 + v * .5) / J.d; a.f = (p.f % J.n + J.n) % J.n; let tajam = 0; for (let i = 0; i < 6; i++) tajam = Math.max(tajam, Math.abs(putar(J.arah(f + i + 1) - J.arah(f + i - 1))) / (2 * J.d)); vt = Math.min(vt, Math.sqrt(1.5 / (tajam + 1e-3))); const [x, y] = diRute(f), dx = x - m.x, dy = y - m.y, k = 2 * Math.sin(putar(Math.atan2(dy, dx) - m.t)) / Math.max(2.5, Math.hypot(dx, dy)), d = Math.atan(U.L * k) + .003 * v * v * k, kurang = vt - v; m.gigi = 'D'; m.auto = true; return { auto: true, laju: TANGAN, setir: jepit(ATUR.putaran * Math.tan(jepit(d, -MENTOK, MENTOK)) / Math.tan(MENTOK), -ATUR.putaran, ATUR.putaran), gas: kurang < -.4 ? 0 : jepit(.1 + kurang * .5, 0, .8), rem: vt < .3 ? 1 : kurang < -.7 ? jepit(-(kurang + .5) * .3, .08, 1) : 0 }; };
  const buatUnit = no => {
  // baling-baling keadaan: tidur (belum ada di dunia), keliling, kejar, diam (sesudah pengejaran, menunggu pemainnya pergi)
  let fase = 'tidur', tunggu = 1, bantuan = 0, ikut = 0, ngebut = 0, buta = 0, lihat = false, tPikir = 0, tLihat = 0, tSekitar = 0, parkir = [], u = 0, potong = false, blokade = 0, antre = 0, intai = false, terjepit = 0, lain = [], kPilih = 0, bersih = 99, tJalur = 0, jalur = [];
  const q = { patroli: true, nama: 'Patroli', no, pelat: 'PATROLI', jenisMobil: jenis, cat: [2, 0, 0] /* tanda untuk shader cat: strobo.js */, m: null, k: null, kini: null, lalu: null, tampil: false, strobo: false, f: 0, w: 0 }, o = { auto: true, setir: 0, laju: TANGAN, gas: 0, rem: 1 };
  q.m = new Mobil(0, 0, 0, 'D', jenis); q.m.spek = setel(q.m.spek); q.m.auto = true; q.k = badanMobil(q.m); q.lalu = q.kini = { x: 0, y: 0, t: 0 };
  const jauhkan = () => { q.tampil = false; q.k.x = q.k.x0 = q.k.y = q.k.y0 = 1e6; q.k.vx = q.k.vy = q.k.w = 0; q.k.kena = false; }; jauhkan();
  const taruhDi = (x, y, t, v = 0) => { q.m.kembali([x, y, t]); q.m.z = null; q.m.gigi = 'D'; q.m.v = v; q.lalu = q.kini = { x, y, t }; q.tampil = true; taruh(q.k); macet = mundur = kali = 0; man = null; };
  let macet = 0, mundur = 0, kali = 0;

  // ---------- melihat: tembok dan pohon di petak menutupi, kanstin dan rumput tidak. Dua garis sejajar, supaya satu tiang lampu tidak menyembunyikan mobil
  const tertutup = (K, ax, ay, bx, by) => { const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / .4); for (let i = 3; i < n - 3; i++) if (K.petak(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) === 2) return true; return false; };
  const kelihatan = (K, m, a = q.m, sampai = fase === 'kejar' ? ATURAN.pandangKejar : ATURAN.pandang) => { const dx = m.x - a.x, dy = m.y - a.y, d = Math.hypot(dx, dy); if (d > sampai) return false; if (d < 6) return true; const nx = -dy / d * .8, ny = dx / d * .8; return !tertutup(K, a.x + nx, a.y + ny, m.x + nx, m.y + ny) || !tertutup(K, a.x - nx, a.y - ny, m.x - nx, m.y - ny); };
  // jalan selebar mobil dari patroli ke titik itu kosong: aspal rata, tanpa mobil parkir
  const kosong = (K, bx, by, sisa = 0) => { const { x: ax, y: ay } = q.m, d = Math.hypot(bx - ax, by - ay); if (fase === 'kejar') return !mata.ada(ax, ay, (bx - ax) / d, (by - ay) / d, 2.2, Math.max(2.3, d - sisa), -1.12, 1.12, lain); const n = Math.ceil((d - sisa) / .5), nx = -(by - ay) / d, ny = (bx - ax) / d; for (let i = 2; i < n; i++) { const s = i * .5 / d, x = ax + (bx - ax) * s, y = ay + (by - ay) * s; for (const w of [-1.15, -.4, .4, 1.15]) { const X = x + nx * w, Y = y + ny * w; { const j = K.petak(X, Y); if (j) return false; } for (const k of parkir) { const u = X - k.x, v = Y - k.y; if (Math.abs(u * k.c + v * k.s) < k.p && Math.abs(v * k.c - u * k.s) < k.l) return false; } } } return true; };

  // ---------- menyetir ke satu titik dengan laju vt
  function setir(x, y, vt) {
    const { m } = q, { UKURAN: U, MENTOK } = m.spek, dx = x - m.x, dy = y - m.y, l = Math.max(2.5, Math.hypot(dx, dy)), a = putar(Math.atan2(dy, dx) - m.t), v = Math.max(0, m.v); let k = Math.abs(a) > 1.4 ? Math.sign(a) * .19 : 2 * Math.sin(a) / l, minggir = false, pepet = false; bersih = 99; if (fase === 'kejar') terjepit = Math.abs(m.v) > 2 ? 0 : vt > 1.5 && Math.abs(m.v) < .6 ? terjepit + PIKIR : Math.max(0, terjepit - PIKIR * .3); const nekat = terjepit > 2; /* depan dan belakangnya sempit: keluar pelan-pelan walau bodinya menyentuh */
    // membaca rintangan: lengkungan setir yang diinginkan diuji dulu sepanjang jarak yang ia perlukan. Kalau ada yang menghalangi, dari lima belas lengkungan dipilih yang paling lega dan paling dekat dengan yang diinginkan, lalu lajunya dibatasi supaya selalu sempat berhenti sebelum menyentuhnya
    if (fase === 'kejar' && vt > .3) { const perlu = jepit(4 + v * .8 + v * v / 11, 6, 38), jauh = Math.min(perlu, Math.abs(a) < 1.4 ? Math.max(2, l - 1) : perlu), A = U.L + U.depan, b = U.W / 2 + .2 + v * .012, P = mata.depan(m, jauh, lain); if (P.length) {
      // mobilnya tidak langsung berbelok begitu setirnya diputar: selama .3 detik pertama ia masih meluncur menurut putarannya yang sekarang, jadi pilihannya dihitung dari letaknya sesudah itu
      const T = .3, d0 = v * T, kk = jepit(m.w / Math.max(3, v), -.25, .25), b0 = jepit(m.vl / Math.max(3, v), -.4, .4), awal = lengkung(P, kk, d0 + .01, A, U.W / 2 + .06), th = kk * d0, f0 = d0 * Math.cos(th / 2 + b0), w0 = d0 * Math.sin(th / 2 + b0), c0 = Math.cos(th), s0 = Math.sin(th), P2 = new Array(P.length); for (let i = 0; i < P.length; i += 2) { const f = P[i] - f0, w = P[i + 1] - w0; P2[i] = f * c0 + w * s0; P2[i + 1] = w * c0 - f * s0; } const lega = (z, b) => awal < d0 ? awal : Math.min(jauh, d0 + lengkung(P2, z, Math.max(1, jauh - d0), A, b));
      bersih = lega(k, b);
      if (bersih < jauh - .1) { const M = Math.min(.23, .6 * G / Math.max(9, v * v)), nilai = (c, z) => Math.abs(z - k) / M * .55 + (1 - c / jauh) * 3 - (kPilih && Math.sign(z - k) === Math.sign(kPilih) ? .12 : 0); let n = nilai(bersih, k), z0 = k; for (let i = -7; i <= 7; i++) { const z = M * i * Math.abs(i) / 49, c = lega(z, b), e = nilai(c, z); if (e < n) { n = e; z0 = z; bersih = c; } } minggir = z0 !== k; kPilih = z0 - k; k = z0; if (bersih < jauh - .1) { const c = lega(k, U.W / 2 + .06); const aman = Math.sqrt(2 * 4.5 * Math.max(0, Math.max(bersih, c * .7) - .7 - v * .12)); if (aman < vt) { vt = nekat ? Math.max(2.5, aman) : aman; pepet = true; } } } else kPilih = 0; } else kPilih = 0; }
    vt = Math.min(vt, Math.sqrt((fase === 'kejar' ? SAMPING : .55) * G / (Math.abs(k) + 1e-3))); if (Math.abs(a) > 1 && !minggir) vt = Math.min(vt, 4.5);
    // patroli lain persis di depannya: jaga jarak. Kalau yang di depan itu tidak bergerak, sesudah 2 detik dicari jalan memutar
    if (fase === 'kejar') { let sempit = false; const c = Math.cos(m.t), s = Math.sin(m.t); for (const b of unit) { const g = b.q.m; if (g === m || !b.q.tampil) continue; const f = (g.x - m.x) * c + (g.y - m.y) * s, w = (g.y - m.y) * c - (g.x - m.x) * s; if (f > 1.5 && f < 7 + v * .5 && Math.abs(w) < 1.9) { const w2 = Math.max(0, g.v * Math.cos(g.t - m.t)) + (f - 6) * 1.2; if (w2 < vt) { vt = Math.max(antre > 2 ? 3 : 0, w2); sempit = true; } } } antre = sempit && v < 1 ? antre + PIKIR : sempit ? antre : 0; }
    // buntutnya lari: roda depan diarahkan ke mana mobilnya meluncur. Tikungan tajam yang dimasuki kencang: buntutnya sengaja dibuang sebentar dengan rem tangan
    const luncur = fase === 'kejar' && v > 4 ? Math.atan2(m.vl + m.w * m.spek.BADAN.b, v) : 0, balas = Math.abs(luncur) > .14 ? luncur * .8 : 0; o.tangan = false;
    if (fase === 'kejar') { if (buang > 0) { buang = bersih < v * .7 ? 0 : buang - PIKIR; o.tangan = buang > 1.6 && Math.abs(luncur) < .5; } else if (!minggir && bersih > 98 && Math.abs(a) > .75 && Math.abs(a) < 2.1 && v > 8.5 && v < 17 && pit <= 0) { buang = 1.95; hitungMan.buang++; } }
    const d = balas + Math.atan(U.L * k) + .003 * v * v * k + jepit((v * k - m.w) * .2, -.1, .1) * jepit((v - 2) / 4, 0, 1), kurang = vt - v;
    o.setir = jepit(m.spek.ATUR.putaran * Math.tan(jepit(d, -MENTOK, MENTOK)) / Math.tan(MENTOK), -m.spek.ATUR.putaran, m.spek.ATUR.putaran); o.gas = vt < .3 ? 0 : jepit(.1 + kurang * (fase === 'kejar' ? .9 : .5), 0, 1); o.rem = vt < .3 ? 1 : kurang < -.7 ? jepit(-(kurang + .5) * (pepet ? .7 : .3), .08, 1) : pepet && kurang < 0 ? .15 : 0; if (o.rem) o.gas = 0; m.gigi = 'D';
    // tersangkut: mundur sebentar sambil membalas setir
    if (fase === 'kejar' && peta) { if (mundur > .3 && m.v < .5 && terhalang(-1, .5 + Math.max(0, -m.v) * .25 + Math.min(0, m.v) ** 2 / 11)) mundur = .3; else if (mundur <= 0 && v < 6 && (Math.abs(a) > .9 && terhalang(1, .5 + v * .3) || v < 1 && bersih < 1.1 && !(nekat && kali % 2)) && !terhalang(-1, 1)) { mundur = 2.1; macet = -.9; } }
    if (mundur > 0) { mundur -= PIKIR; m.gigi = 'R'; const maju = m.v > 1; o.gas = mundur < .3 || maju ? 0 : .7; o.rem = mundur < .3 || maju ? 1 : 0; if (maju) mundur += PIKIR; else o.setir *= kali % 3 === 2 ? .8 : -.8; /* cara yang sama gagal dua kali: setirnya ke arah lain */ } else { macet = v < (kali ? 1.5 : .5) && vt > 1.5 ? macet + PIKIR : macet > 0 ? Math.max(0, macet - PIKIR * 3) : Math.min(0, macet + PIKIR); if (macet > (fase === 'kejar' ? .8 : 1.2)) { macet = -.9; /* sesudah mundur diberi waktu memindah gigi dan melaju dulu */ mundur = fase === 'kejar' ? 1.2 + .5 * Math.min(3, kali) : 1.7; kali++; } if (v > 5) kali = 0; }
  }
  // ada tembok, pohon, atau mobil parkir selebar badan di depan (arah 1) atau di belakang (-1), sejauh j meter
  const terhalang = (arah, j) => { const { m } = q, U = m.spek.UKURAN, a = arah > 0 ? U.L + U.depan : -U.belakang, w = terjepit > 2 ? .8 : .95; if (terjepit > 2) j *= .3; return mata.ada(m.x, m.y, Math.cos(m.t), Math.sin(m.t), arah > 0 ? a : a - j, arah > 0 ? a + j : a, -w, w, lain); };
  const PIKIR = 1 / 30;

  // ---------- keliling
  // muncul di rute, cukup jauh dari pemain, dan kalau bisa di balik gedung sambil menuju ke arahnya
  function munculkan(m, K) {
    let terbaik = null, nilai = -1; for (let n = 0; n < 40; n++) { const f = acak() * J.n, [x, y, t] = diRute(f), d = Math.hypot(x - m.x, y - m.y); if (d < 70 || d > 125) continue; const v = acak() * .5 + (kelihatan(K, m, { x, y }) ? 0 : 2) + (Math.cos(t) * (m.x - x) + Math.sin(t) * (m.y - y) > 0 ? 1 : 0) + (Math.abs(m.v) > 3 ? 2.5 * ((x - m.x) * vPemain[0] + (y - m.y) * vPemain[1]) / d / Math.abs(m.v) : 0) /* pemain yang jalan bertemu dengannya di depan, bukan ditinggalkan di belakang */; if (v > nilai) { nilai = v; terbaik = [f, x, y, t]; } }
    if (!terbaik) return false; const [f, x, y, t] = terbaik; q.f = f; taruhDi(x, y, t, 4); fase = 'keliling'; return true;
  }
  function keliling(m) {
    const p = J.cari(q.f, q.m.x, q.m.y), v = Math.max(0, q.m.v), L = 4.5 + v * .55, f = p.f + L / J.d; q.f = (p.f % J.n + J.n) % J.n; let lengkung = 0; for (let i = 0; i < 5; i++) lengkung = Math.max(lengkung, Math.abs(putar(J.arah(f + i + 1) - J.arah(f + i - 1))) / (2 * J.d)); let vt = Math.min(ATURAN.keliling, Math.sqrt(1.6 / (lengkung + 1e-3))), w = J.di(lajur, f);
    // pemain di depannya: ikut di belakang, atau lewat di sisi yang lega kalau ia berhenti
    const c = Math.cos(q.m.t), s = Math.sin(q.m.t), dx = m.x + 1.4 * Math.cos(m.t) - q.m.x, dy = m.y + 1.4 * Math.sin(m.t) - q.m.y, d = dx * c + dy * s, e = dy * c - dx * s; if (d > 0 && d < 16 && Math.abs(e) < 2.6) { const wm = J.cari(p.f, m.x, m.y).w, kiri = J.di(J.kiri, f) - wm, kanan = J.di(J.kanan, f) + wm; if (Math.abs(m.v) < 1 && Math.max(kiri, kanan) > 3.5) { w = wm + (kanan > kiri ? -2.5 : 2.5); vt = Math.min(vt, 3); if (Math.abs(e) < 1.9 && d < 7) vt = 0; } else vt = Math.min(vt, Math.max(0, m.v + (d - 8) * .6)); }
    const [x, y] = J.titik(f, w); setir(x, y, vt); return Math.abs(p.w) < 12;
  }

  // ---------- manuver, dipilih menurut keadaannya: J-turn (berhenti atau pelan, pemainnya di belakang), putar balik rem tangan (melaju, pemainnya ke arah sebaliknya), dan membuang buntut di tikungan tajam. Teknik dan waktunya dari sopir contoh manuver.js.
  // Yang dikirim cuma setir, gas, rem, tuas, dan gigi, sama dengan yang bisa dilakukan pemain; tangannya paling cepat 3,5 putaran per detik. Tempatnya harus lega dulu; kalau tidak, ia mundur dan maju seperti biasa
  let man = null, jedaMan = 0, buang = 0; const hitungMan = { jturn: 0, putar: 0, buang: 0, hadang: 0, blokade: 0, samping: 0, intai: 0 };
  const lapang = (K, m, f0, f1, w0, w1) => { const { m: a } = q, c = Math.cos(a.t), s = Math.sin(a.t); { const f = (m.x - a.x) * c + (m.y - a.y) * s, w = (m.y - a.y) * c - (m.x - a.x) * s; if (f > f0 - 3 && f < f1 + 3 && w > w0 - 1.5 && w < w1 + 1.5) return false; } return !mata.ada(a.x, a.y, c, s, f0, f1, w0, w1, lain); };
  const pilihManuver = (K, m, arah) => { const { m: a } = q, v = a.v; if (jedaMan > 0 || mundur > 0 || Math.abs(arah) < 2.1) return false; const mulai = (id, sisi) => { man = { id, sisi, tahap: 1, lama: 0, umur: 0, t0: a.t, tuju: a.t + arah, s: a.s }; hitungMan[id]++; pit = 0; return true; };
    if (v > 6.5) for (const w of [Math.sign(arah), -Math.sign(arah)]) { const L = v * .45; if (lapang(K, m, 2, L + 9, Math.min(w * 5.5, -w * 2), Math.max(w * 5.5, -w * 2))) return mulai('putar', w); }
    if (Math.abs(v) < 3) for (const w of [Math.sign(arah), -Math.sign(arah)]) if (lapang(K, m, -21, 2, -1.4, 1.4) && lapang(K, m, -21, -9, Math.min(w * 3.2, -w * 1.5), Math.max(w * 3.2, -w * 1.5))) return mulai('jturn', w); return false; };
  // menghadang: pemainnya melaju ke arahnya. Mengerem, lalu setir penuh dan rem tangan sampai mobilnya melintang di jalan, dan diam di situ sampai pemainnya lewat
  const hadang = m => { const { m: a } = q, p = ruteDekat(a.x, a.y), dx = J.x[p.f] - a.x, dy = J.y[p.f] - a.y, w = Math.sign(dy * Math.cos(a.t) - dx * Math.sin(a.t)) || 1; man = { id: 'hadang', sisi: w, tahap: 1, lama: 0, umur: 0, t0: a.t, tuju: a.t, s: a.s, m }; hitungMan.hadang++; pit = 0; };
  function jalankanManuver(h) {
    const { m: a } = q, S = a.spek, w = man.sisi, lebar = S.RB / 5.2, luncur = Math.atan2(a.vl + a.w * S.BADAN.b, Math.max(1, Math.abs(a.v)) * (Math.sign(a.v) || 1)), ke = n => { man.tahap = n; man.lama = 0; }, roda = d => S.ATUR.putaran * Math.tan(jepit(d, -.6, .6)) / Math.tan(S.MENTOK); let mau = 0, cepat = 2.6, i = {};
    man.lama += h; man.umur += h; const putarSudah = putar(a.t - man.t0), sisa = putar(man.tuju - a.t);
    if (man.id === 'putar') { i.gas = 0; a.gigi = 'D';
      if (man.tahap === 1) { if (a.v > 12.5) i.rem = .8; else ke(2); }
      if (man.tahap === 2) { mau = w * .8; i.tangan = man.lama > .12; if (man.lama > .3 && w * sisa < Math.abs(a.w) * .33 && w * sisa > -1.5 && Math.abs(putarSudah) > 1 || man.lama > 1.9) ke(3); }
      if (man.tahap === 3) { mau = jepit(sisa * 1.2, -1, 1); if (man.lama > .25 && (Math.abs(a.w) < 1.2 || a.v < -1)) ke(4); }
      if (man.tahap === 4) { mau = (a.v < 0 ? -1 : 1) * jepit(sisa * 1.5 - a.w * .2, -.7, .7); i.gas = .8; if (a.v > 4.5) return selesaiManuver(); }
    } else if (man.id === 'hadang') { a.gigi = 'D'; const p = man.m, dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy), depan = dx * Math.cos(p.t) + dy * Math.sin(p.t);
      if (man.tahap === 1) { i.rem = .75; if (a.v < 7) ke(2); }
      if (man.tahap === 2) { mau = w * S.ATUR.putaran; cepat = 3.5; i.gas = a.v < 3 ? .35 : 0; i.tangan = a.v > 4.5 && man.lama > .15; if (Math.abs(putarSudah) > 1.15 || man.lama > 2.2) ke(3); }
      if (man.tahap === 3) i.rem = 1;
      if (depan < -3 || d > 60 || Math.abs(p.v) < 1.5 && man.tahap === 3 || man.umur > 6) return selesaiManuver();
      man.s += jepit(mau - man.s, -cepat * h, cepat * h); return { jari: true, setir: man.s, gas: 0, rem: 0, ...i };
    } else {
      // mundur dengan setir ke sisi w: hidungnya terlempar ke sisi sebaliknya
      if (man.tahap === 1) { a.gigi = 'R'; i.gas = 1; mau = putarSudah * 3; if (-a.v > 8.8) ke(2); else if (man.lama > 2.6) return selesaiManuver(); }
      if (man.tahap === 2) { mau = w * S.ATUR.putaran; cepat = 3.5; if (Math.abs(putarSudah) > 1.4) ke(3); else if (man.lama > 1.8) return selesaiManuver(); }
      if (man.tahap === 3) { if (man.lama > .17) a.gigi = 'D'; if (man.lama > .35) ke(4); }
      if (man.tahap === 4) { a.gigi = 'D'; mau = a.v > 1 ? roda(luncur - a.w * .1 + (Math.abs(a.w) < .6 ? sisa * .5 : 0)) : 0; i.gas = .8; if (a.v > 5) return selesaiManuver(); }
    }
    if (man.umur > 6 || man.umur > 1.2 && man.tahap > 1 && Math.hypot(a.v, a.vl) < .3 && (man.diam = (man.diam || 0) + h) > .4) return selesaiManuver(); man.s += jepit(mau - man.s, -cepat * h, cepat * h); return { jari: true, setir: man.s, gas: 0, rem: 0, ...i };
  }
  const selesaiManuver = () => { q.m.gigi = 'D'; man = null; jedaMan = 1.5; macet = 0; return null; };

  // ---------- mengejar
  let pit = 0, jedaPit = 0, sisiPit = 0, nPit = 0, dekati = 0, lurusLama = 0; const DI_BUNTUT = -3.1;  // letak as belakang patroli dari as belakang pemain: bemper depannya setengah meter lewat roda belakang pemain
  // sisi yang lega di samping pemain: 1 kiri, -1 kanan, 0 dua-duanya sempit. Sisi yang sekarang ditempati didahulukan
  const arahPit = (K, m, c, s, sisi) => { const lega = w => !mata.ada(m.x, m.y, c, s, -5.5, 9, w > 0 ? 1 : -3, w > 0 ? 3 : -1, lain), lain = unit.find(b => b.q !== q && b.q.tampil && Math.hypot(b.q.m.x - m.x, b.q.m.y - m.y) < 7)?.q.m, sana = lain ? Math.sign((lain.y - m.y) * c - (lain.x - m.x) * s) : 0, w = sana ? -sana : Math.abs(sisi) > .4 ? Math.sign(sisi) : sisiPit || 1; /* sisi yang sudah ditempati patroli lain dihindari: dipepet dari dua sisi */ return lega(w) ? w : lega(-w) ? -w : 0; };
  // belum bertemu jejaknya (terlihat dari jalan lain): lewat jalan kampus dulu, ke arah yang lebih dekat dengan pemain
  let ruteKe = 0, tRute = 0; /* lewat jalan mana pun yang tersambung, dicari yang terpendek di peta jalan */ function lewatJalan(m) { const { m: a } = q, D = keMedan(m); if (!D) return lewatRute(m); if ((tJalur -= PIKIR) <= 0 || !jalur.length) { tJalur = .3; jalur = D.jalur(a.x, a.y, 60); } if (jalur.length < 3) return lewatRute(m);
    let b = 1e9, i0 = 0; jalur.forEach(([x, y], i) => { const e = (x - a.x) ** 2 + (y - a.y) ** 2; if (e < b) { b = e; i0 = i; } }); const v = Math.max(0, a.v), n = jalur.length - 1, rata = i => { let x = 0, y = 0, k = 0; for (let j = Math.max(0, i - 3); j <= Math.min(n, i + 3); j++) { x += jalur[j][0]; y += jalur[j][1]; k++; } return [x / k, y / k]; }; let vt = 24; for (let i = i0 + 4; i < n - 4; i += 2) { const p = rata(i - 4), c = rata(i), r = rata(i + 4), k = Math.abs(putar(Math.atan2(r[1] - c[1], r[0] - c[0]) - Math.atan2(c[1] - p[1], c[0] - p[0]))) / Math.max(3, Math.hypot(r[0] - p[0], r[1] - p[1]) / 2); vt = Math.min(vt, Math.sqrt(GARIS * G / (k + 1e-3) + 10 * (i - i0))); }
    let i = Math.min(n, i0 + Math.round(5 + v * .5)); while (i > i0 + 4 && !kosong(peta, ...rata(i))) i--; setir(...rata(i), vt); }
  function lewatRute(m) { const { m: a } = q; if ((tRute -= PIKIR) <= 0) { tRute = .5; ruteKe = ruteDekat(m.x, m.y).f; const p = ruteDekat(a.x, a.y); if (p.d < 25) q.f = p.f; } const p = J.cari(q.f, a.x, a.y), beda = ((ruteKe - p.f) % J.n + J.n * 1.5) % J.n - J.n / 2, w = Math.sign(beda) || 1, v = Math.max(0, a.v), L = (4 + v * .45) / J.d; q.f = (p.f % J.n + J.n) % J.n; let vt = 22; for (let i = 0; i < 24; i++) { const f = p.f + w * i, k = Math.abs(putar(J.arah(f + 1) - J.arah(f - 1))) / (2 * J.d); vt = Math.min(vt, Math.sqrt(GARIS * G / (k + 1e-3) + 10 * i * J.d)); } const f = p.f + w * L; setir(...J.titik(f, J.di(lajur, f)), vt); }
  function kejar(m, K) {
    if (man) return; jedaMan = Math.max(0, jedaMan - PIKIR);
    if (no) { const { m: a } = q, dx = a.x - m.x, dy = a.y - m.y, d = Math.hypot(dx, dy), depan = dx * Math.cos(m.t) + dy * Math.sin(m.t);
      // blokade: diam melintang sampai pemainnya lewat, berhenti, atau ternyata tidak ke sini
      if (blokade > 0) { blokade -= PIKIR; if (depan < (intai ? -12 : 0) || d < 30 && Math.abs(m.v) < 1.5 || d > 170) blokade = 0; else if (intai && d < 15 + Math.abs(m.v) * 1.5) blokade = 0; else { o.gas = 0; o.rem = 1; o.setir = 0; o.tangan = true; return; } if (blokade <= 0) { intai = false; q.strobo = true; } }
      if (d < 14 + Math.abs(m.v) * 1.6 && d > 11 && depan > 0 && m.v > 5 && a.v > 3 && Math.abs(dy * Math.cos(m.t) - dx * Math.sin(m.t)) < 7 && Math.cos(a.t - m.t) < -.6 && lihat && !jedaMan && ruteDekat(a.x, a.y).d < 7) return hadang(m); }
    if (Math.abs(m.v) < 1.6 && lihat && mundur <= 0 && Math.hypot(m.x - q.m.x, m.y - q.m.y) < 11) return setir(m.x, m.y, 0);  // pemainnya sudah berhenti di dekatnya: ikut berhenti di situ, tidak usah merapikan letak
    // pemainnya berhenti di belakangnya: tidak usah berputar, mundur saja ke dekatnya
    if (Math.abs(m.v) < 2.5 && lihat && blokade <= 0) { const { m: a } = q, dx = m.x - a.x, dy = m.y - a.y, d = Math.hypot(dx, dy), e = putar(Math.atan2(dy, dx) - a.t - Math.PI), c = -dx / d, n = -dy / d; if (d < 32 && Math.abs(e) < .7 && terjepit < 2 && !mata.ada(a.x, a.y, -c, -n, 1.4, d - 4, -1, 1, lain)) { const S = a.spek.ATUR.putaran, vt = Math.min(6.5, Math.sqrt(5 * Math.max(0, d - 9))); mundur = macet = 0; o.tangan = false; o.setir = jepit(-e * 2.2, -S * .8, S * .8); if (a.v > .6) { o.gas = 0; o.rem = 1; } else { a.gigi = 'R'; o.gas = -a.v < vt ? .6 : 0; o.rem = -a.v > vt + .8 ? .6 : 0; } return; } }
    // pemainnya datang dari belakang: tidak usah berputar menyongsong. Terus maju di lajurnya sambil menambah laju, jadi waktu dilewati patrolinya sudah melaju di sampingnya
    { const { m: a } = q, dx = m.x - a.x, dy = m.y - a.y, d = Math.hypot(dx, dy) || 1, c = Math.cos(a.t), s = Math.sin(a.t), dekat = -(dx * m.v * Math.cos(m.t) + dy * m.v * Math.sin(m.t)) / d; if (dx * c + dy * s < -3 && dekat > 4 && d > 9 && d < 95 && Math.cos(m.t - a.t) > .3 && a.v > -1 && mundur <= 0) { const p = ruteDekat(a.x, a.y); if (p.d < 9 && Math.abs(Math.cos(J.arah(p.f) - a.t)) > .7) { const w = Math.cos(J.arah(p.f) - a.t) > 0 ? 1 : -1, v = Math.max(0, a.v), f = p.f + w * (4 + v * .5) / J.d; let vt = Math.max(6, Math.abs(m.v) * (d > 40 ? .55 : .8)); for (let i = 0; i < 16; i++) { const g = p.f + w * i, k = Math.abs(putar(J.arah(g + 1) - J.arah(g - 1))) / (2 * J.d); vt = Math.min(vt, Math.sqrt(GARIS * G / (k + 1e-3) + 10 * i * J.d)); } return setir(...J.titik(f, J.di(lajur, f)), vt); } } }
    const { m: a } = q, d = Math.hypot(m.x - a.x, m.y - a.y), v = Math.max(0, a.v), n = jejak.length, laju = Math.abs(m.v);
    const e2 = i => (jejak[i].x - a.x) ** 2 + (jejak[i].y - a.y) ** 2;
    // u = titik jejak yang terdekat dengan patrolinya. Terlempar jauh dari jejak: dicari titik paling depan yang jalannya kosong
    if (tLihat === 0) { potong = d < (n && jejak[Math.min(u, n - 1)] && e2(Math.min(u, n - 1)) < 9 ? 19 : 34) && kosong(K, m.x, m.y, 4); if (potong) u = Math.max(0, n - 1); }
    if (n && !potong) { u = Math.min(u, n - 1); let b = e2(u); for (let i = Math.max(0, u - 12); i < Math.min(n, u + 25); i++) if (e2(i) < b) { b = e2(i); u = i; } if (b > 36 && tLihat === 0) for (let i = n - 1; i >= 0; i -= 2) if (e2(i) < 1600 && kosong(K, jejak[i].x, jejak[i].y)) { u = i; b = -1; break; } if (b === -1) return setir(jejak[u].x, jejak[u].y, 12); if (b > 36 || no && d > 30 && !lihat) return lewatJalan(m); } else if (!potong && no) return lewatJalan(m);
    { const p = potong || !n ? m : jejak[Math.min(n - 1, u + 6)]; if (d > 9 && pilihManuver(K, m, putar(Math.atan2(p.y - a.y, p.x - a.x) - a.t))) return; }
    if (potong) {
      const c = Math.cos(m.t), s = Math.sin(m.t), depan = (a.x - m.x) * c + (a.y - m.y) * s, sisi = (a.y - m.y) * c - (a.x - m.x) * s, ke = (f, w) => [m.x + f * c - w * s, m.y + f * s + w * c], searah = Math.cos(a.t - m.t); jedaPit = Math.max(0, jedaPit - PIKIR);
      // sudah berhenti: rapat di dekatnya, jangan didorong. Merayap: dilewati dari sisi yang lega lalu dihadang dari depan
      if (laju < 1) return setir(m.x, m.y, Math.sqrt(Math.max(0, d - 5.8) * 9));
      if (laju < 6 && m.v > 0 && d < 22) { if (depan > 4.5 && Math.abs(sisi) < 1.6) return setir(...ke(12, 0), depan > 6 ? 0 : laju + 1); const w = arahPit(K, m, c, s, sisi); if (w && depan < 6) return setir(...ke(depan + 6, Math.abs(depan) < 6 && Math.abs(sisi) < 2.2 ? w * 3.2 : w * 2.5), laju + 5); if (depan > 0) return setir(...ke(depan + 5, 0), laju + 1.5); return setir(m.x, m.y, Math.max(1.5, Math.sqrt(Math.max(0, d - 5) * 9))); }
      // PIT: rapat di samping buntutnya, hidung patroli sejajar roda belakang pemain, lajunya disamakan, lalu setir ke arahnya. Buntut pemain terdorong ke samping, bannya lepas, mobilnya melintir. Yang memutar cuma benturan dan ban
      lurusLama = Math.abs(m.w) < .035 * laju ? lurusLama + PIKIR : 0; if (pit > 0) { dekati = 0; pit -= PIKIR; if (pit <= 0 || depan < -7 || Math.abs(sisi) > 4 || Math.abs(Math.atan2(m.vl, Math.max(1, m.v))) > .7) { pit = 0; jedaPit = 2; } else if (lengkung(mata.depan(a, 14, lain, 6), -sisiPit * .5 * G / Math.max(36, v * v), 14, a.spek.UKURAN.L + a.spek.UKURAN.depan, .98) < v * .55) { pit = 0; jedaPit = 1; /* ada tiang atau pohon di depannya: batal, menghindar dulu */ } else { const k = .8 * G / Math.max(36, v * v), S = a.spek; o.setir = -sisiPit * jepit(S.ATUR.putaran * Math.tan(jepit(S.UKURAN.L * k + .003 * v * v * k, 0, S.MENTOK)) / Math.tan(S.MENTOK), 0, S.ATUR.putaran); o.gas = v < laju + 3 ? 1 : .3; o.rem = 0; o.tangan = false; a.gigi = 'D'; return; } }
      if (laju > 6 && d < 9 && !jedaPit && lurusLama > .4 && searah > .9 && depan < 1) { if ((dekati += PIKIR) > 2.6) { jedaPit = 3; dekati = 0; } const w = arahPit(K, m, c, s, sisi); if (w) { const galat = DI_BUNTUT - depan; sisiPit = w; if (Math.abs(galat) < .9 && sisi * w > 1.5 && sisi * w < 2.6 && searah > .97) { pit = 1.7; nPit++; } /* masih persis di belakangnya: geser dulu ke samping, baru maju */ const vt = depan < -5.2 && Math.abs(sisi - w * 2) > .7 && depan > -8 ? laju + .5 : laju + jepit(galat * .9, -4, 12); return setir(...ke(depan + Math.max(5, v * .5), w * 1.95), vt); } }
      const maju = Math.min(1.3, d / Math.max(8, v)) * m.v; return setir(m.x + c * (maju - .6), m.y + s * (maju - .6), Math.max(4, laju + Math.min(12, Math.sqrt(10 * Math.max(.4, d - 4)))));
    }
    if (!n) return setir(m.x, m.y, 5); const tuju = Math.min(n - 1, u + Math.round((3.2 + v * .42) / RUAS));
    // lajunya di jejak: dari lengkung tikungan di depannya dan jarak untuk mengerem ke sana, bukan dari laju pemainnya. Jadi di tiap tikungan yang diambil pemain dengan ragu-ragu, jaraknya berkurang
    let vt = ATURAN.puncak, jauh = 0; for (let i = Math.max(3, u - 1); i < n - 3 && jauh < 70; i++) { const p = jejak[i - 3], q = jejak[i], r = jejak[i + 3], l1 = Math.hypot(q.x - p.x, q.y - p.y), l2 = Math.hypot(r.x - q.x, r.y - q.y), k = Math.abs(putar(Math.atan2(r.y - q.y, r.x - q.x) - Math.atan2(q.y - p.y, q.x - p.x))) / Math.max(1, (l1 + l2) / 2); vt = Math.min(vt, Math.sqrt(Math.max(20, GARIS * G / (k + 1e-3)) + 2 * 5 * jauh)); jauh += l2 / 3; }
    if (Math.sqrt(e2(u)) > 2) vt = Math.min(vt, 12); setir(jejak[tuju].x, jejak[tuju].y, vt);
  }
  // tersangkut, atau pemainnya sudah beberapa detik hilang: muncul lagi di jejaknya, di belakang dan di luar pandangan, seperti mobil patroli lain yang meneruskan. Paling banyak dua kali tiap pengejaran, jadi tetap bisa lolos
  function susul(m, K) { let jauh = 0; for (let i = jejak.length - 1; i > 0; i--) { jauh += Math.hypot(jejak[i].x - jejak[i - 1].x, jejak[i].y - jejak[i - 1].y); const j = jejak[i], depan = (j.x - m.x) * Math.cos(m.t) + (j.y - m.y) * Math.sin(m.t); if (jauh < 40 || depan > -25) continue; const b = new Mobil(j.x, j.y, j.t, 'D', jenis); if (K.cek(b) || dihuni(j.x, j.y)) continue; taruhDi(j.x, j.y, j.t, Math.min(20, j.v + 2)); u = i; return true; } return false; }

  const dihuni = (x, y) => unit.some(b => b.q !== q && b.q.tampil && Math.hypot(b.q.m.x - x, b.q.m.y - y) < 9);
  // bantuan datang di luar pandangan pemain. cara: 'samping' = dari jalan mana pun, diutamakan yang memotong dari samping; 'blokade' = diam melintang di jalan di depannya, disisakan celah di satu sisi; 'intai' = menunggu di jalan samping dengan lampu mati, lalu keluar waktu pemainnya lewat
  function datang(m, K, cara) {
    const t = Math.abs(m.v) > 2 ? Math.atan2(vPemain[1], vPemain[0]) : m.t, p = ruteDekat(m.x, m.y), w = Math.cos(J.arah(p.f) - t) > 0 ? 1 : -1, taruhkan = (x, y, T, v) => { const S = q.m.spek, b = new Mobil(x - S.TENGAH * Math.cos(T), y - S.TENGAH * Math.sin(T), T, 'D', jenis); if (dihuni(x, y) || K.cek(b) || mata.ada(b.x, b.y, Math.cos(T), Math.sin(T), -1.2, 5, -1, 1, null)) return false; taruhDi(b.x, b.y, T, v); mulai(); return true; }, sembunyi = (x, y) => !kelihatan(K, m, { x, y }, 130);
    if (cara === 'blokade') { if (p.d > 14) return false; for (let n = 0; n < 14; n++) { const f = p.f + w * (75 + n * 7) / J.d, [x, y, arah] = diRute(f); if (Math.hypot(x - m.x, y - m.y) < 60 || !sembunyi(x, y)) continue; const kiri = J.di(J.kiri, f), kanan = J.di(J.kanan, f), sisi = acak() < .5 ? 1 : -1, tepi = Math.max(0, (kiri + kanan) / 2 - 2.7), [X, Y] = J.titik(f, (kiri - kanan) / 2 + sisi * tepi); if (taruhkan(X, Y, arah + sisi * (Math.PI / 2 - .12), 0)) { blokade = 25; hitungMan.blokade++; return true; } } return false; }
    umurMedan = 9; const D = keMedan(m); if (!D || !D.terisi.length) return false; let calon = [];
    for (let n = 0; n < 160; n++) { const [x, y] = jalan.tempat(D.terisi[Math.floor(acak() * D.terisi.length)]), l = D.di(x, y), dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (l === Infinity || d < (cara === 'intai' ? 40 : 45) || d > 140 || l < 25 || l > 150) continue; const sudut = Math.abs(putar(Math.atan2(dy, dx) - t)), r = ruteDekat(x, y).d;
      if (cara === 'intai' && (sudut > 1 || r < 9 || r > 26 || l > 110)) continue; calon.push([Math.abs(sudut - 1.4) + l / 160 + (sudut > 2.4 ? 1 : 0) + acak() * .5, x, y]); }
    calon.sort((a, b) => a[0] - b[0]); for (const [, x, y] of calon.slice(0, 14)) { if (!sembunyi(x, y)) continue; const g = D.jalur(x, y, 9); if (g.length < 6) continue; const T = Math.atan2(g.at(-1)[1] - y, g.at(-1)[0] - x); if (taruhkan(x, y, T, cara === 'intai' ? 0 : 7)) { if (cara === 'intai') { blokade = 25; intai = true; q.strobo = false; hitungMan.intai++; } else hitungMan.samping++; return true; } }
    return false;
  }
  function mulai() { fase = 'kejar'; q.strobo = true; man = null; jedaMan = buang = bantuan = ikut = pit = jedaPit = nPit = buta = blokade = antre = kPilih = terjepit = 0; intai = false; jalur = []; tLihat = tSekitar = 0; u = Math.max(0, jejak.length - 1); potong = false; }
  function sudah() { ngebut = 0; if (fase !== 'kejar') return; fase = 'diam'; man = null; q.m.gigi = 'D'; q.strobo = false; blokade = tunggu = 0; }
  const tidurkan = t => { fase = 'tidur'; tunggu = t; q.strobo = false; jauhkan(); };

  return {
    q, get fase() { return fase; }, get lihat() { return lihat; }, get pit() { return nPit; }, get manuver() { return { ...hitungMan, kini: man?.id || (buang > 0 ? 'buang' : blokade > 0 ? intai ? 'intai' : 'blokade' : '') }; }, mulai, sudah, datang,
    // dikawal: mulai di letak f, digerakkan timnya, lalu yang di depan keliling lagi dan yang lain menunggu pemainnya pergi
    kawal(f) { taruhDi(...diRute(f), LAJU_KAWAL); q.f = f; fase = 'kawal'; q.strobo = true; }, antar(vt, h, K) { const { m: a, k } = q; a.satu(h, iring(a, q, vt), K); K.tumbuk(a, h, K.mobil.filter(b => !b.lawan && (b.x - a.x) ** 2 + (b.y - a.y) ** 2 < 64)); taruh(k); k.ax = k.vx; k.ay = k.vy; k.kena = false; q.lalu = q.kini; q.kini = { x: a.x, y: a.y, t: a.t }; },
    lepas() { if (fase !== 'kawal') return; fase = no ? 'diam' : 'keliling'; tunggu = 0; q.strobo = false; }, pulang() { if (fase !== 'tidur') { fase = 'tidur'; tunggu = 1; q.strobo = false; jauhkan(); } },
    geserJejak(kosong) { u = kosong ? 0 : Math.max(0, u - 1); },
    langkah(m, h, K) {
      const { m: a, k } = q, laju = Math.abs(m.v);
      if (fase === 'tidur') { if (!no && (tunggu -= h) <= 0 && !munculkan(m, K)) tunggu = 2; return; }
      // ditabrak pemain: yang salah yang sedang melaju ke arahnya
      if (k.kena) { const dx = k.x - m.x, dy = k.y - m.y, d = Math.hypot(dx, dy) || 1, keras = Math.hypot(k.vx - k.ax, k.vy - k.ay), arah = (vPemain[0] * dx + vPemain[1] * dy) / d, balik = -(k.ax * dx + k.ay * dy) / d; ambil(k); if (d < (m.spek ? 7 : 18 /* truk: badannya jauh di belakang kabin */) && arah > 1.2) { if (fase === 'keliling' && !kebal && keras > .5) mulaiKejar('tabrak'); else if (fase === 'kejar' && keras > 1.5 && arah > 3 && arah > balik * 1.5 && !blokade && man?.id !== 'hadang' /* yang sengaja memotong jalan bukan salah pemainnya */) ditabrak(); } }
      if ((tSekitar -= h) <= 0) { tSekitar = .25; parkir = K.mobil.filter(b => !b.lawan && (b.x - a.x) ** 2 + (b.y - a.y) ** 2 < 2500); lain = []; if (fase === 'kejar') { for (const b of [...parkir, ...unit.filter(u => u.q !== q && u.q.tampil && Math.abs(u.q.m.v) < 1).map(u => u.q.k)]) tepiKotak(b, lain); for (const b of K.benda?.dekat(a.x, a.y, 34) || []) if (!b.jatuh || b.jenis === 'benda') { if (b.jenis === 'benda') tepiKotak(b, lain); else lain.push(b.x, b.y); } } }
      if ((tLihat -= h) <= 0) { tLihat = 0; lihat = kelihatan(K, m); } const d = Math.hypot(m.x - a.x, m.y - a.y);
      if (fase === 'keliling') { ngebut = laju > ATURAN.batas && lihat && !kebal ? ngebut + h : Math.max(0, ngebut - h); if (ngebut > ATURAN.sabar) mulaiKejar('ngebut'); }
      if ((tPikir -= h) <= 0) { tPikir += PIKIR; o.tangan = false;
        if (fase === 'keliling') { if (no && (d > 60 || !lihat && d > 30)) return tidurkan(1); /* bantuannya pulang */ if (!keliling(m) || kali > 2 || d > JAUH || d > 95 && !lihat && Math.abs(m.v) > 3 && (a.x - m.x) * vPemain[0] + (a.y - m.y) * vPemain[1] < 0) { if (d > 45 || !lihat) return tidurkan(1 + acak() * 4); } }
        else if (fase === 'kejar') { kejar(m, K); buta = lihat || blokade > 0 ? 0 : buta + PIKIR;
          // tertinggal: selama ada teman yang masih melihat pemainnya boleh menyusul tiga kali, dari belakang atau dari depan. Kalau semuanya kehilangan jejak cuma patroli pertama yang boleh, dua kali
          if (takLihat < 1 ? no && ikut < 3 && buta > 5 && d > 60 && (datang2(m, K) || susul(m, K)) || !no && ikut < 3 && buta > 5 && d > 60 && susul(m, K) : !no && (!lihat || kali > 4 && d > 60) && (kali > 2 || bantuan < 2 && lama > 3 && buta > (bantuan ? 6 : 2.5) && d > 50) && susul(m, K)) { if (takLihat < 1) ikut++; else bantuan++; kali = 0; buta = 0; } }
        else { o.gas = 0; o.rem = 1; tunggu += PIKIR; const p = ruteDekat(a.x, a.y); if (!kebal && p.d < 14 && (!no || d > 20) /* bantuannya menunggu pemainnya pergi dulu */ && tunggu % 1 < PIKIR && (tunggu > 14 || kosong(K, ...diRute(p.f + 9 / J.d)))) { q.f = p.f; fase = 'keliling'; } else if (!kebal && (d > 55 || !lihat && tunggu > 12)) return tidurkan(2 + acak() * 5); } }
      if (tLihat === 0) tLihat = .2;
      const x = a.x, y = a.y, t = a.t; a.satu(h, man && fase === 'kejar' && jalankanManuver(h) || o, K); K.tumbuk(a, h, K.mobil.filter(b => b !== k && (!b.lawan || unit.some(c => c.q.k === b && c.q.tampil)) && (b.x - a.x) ** 2 + (b.y - a.y) ** 2 < 64)); if (!Number.isFinite(a.x + a.y + a.t + a.v + a.w)) taruhDi(x, y, t); taruh(k); k.ax = k.vx; k.ay = k.vy; q.lalu = q.kini; q.kini = { x: a.x, y: a.y, t: a.t };
    },
  };
  // menyusul dari depan tanpa mengulang hitungan pengejarannya sendiri
  function datang2(m, K) { const n = ikut, p = nPit; if (!datang(m, K, 'samping')) return false; ikut = n; nPit = p; return true; }
  };
  for (let i = 0; i < banyak; i++) unit.push(buatUnit(i));

  // ---------- timnya
  const catatJejak = m => { const a = jejak.at(-1), d = a ? Math.hypot(m.x - a.x, m.y - a.y) : 9; if (d > 12) { jejak.length = 0; for (const b of unit) b.geserJejak(true); } if (d > RUAS && !(m.v < 0)) { jejak.push({ x: m.x, y: m.y, t: m.t, v: Math.abs(m.v) }); if (jejak.length > INGAT) { jejak.shift(); for (const b of unit) b.geserJejak(); } } };
  let tDatang = 0, minta = false, giliran = acak() < .5 ? 1 : 0;
  function mulaiKejar(sebab) { bintang = 1; lama = puncak = takLihat = isi = tDatang = 0; minta = false; kebalTabrak = 4; for (const b of unit) if (b.fase !== 'tidur') b.mulai(); kabari('kejar', sebab); }
  const ditabrak = () => { if (!kebalTabrak) { kebalTabrak = 12; minta = true; } };
  function selesai(nama) { const h = { lama, laju: puncak * 3.6, bintang }; for (const b of unit) b.sudah(); bintang = 0; isi = takLihat = 0; kebal = ATURAN.jeda; kabari(nama, h); }
  // sesudah tertangkap: patroli pertama di depan, pemainnya di belakangnya, sisanya di belakang pemain. Berangkat dari titik rute yang paling dekat, bukan di basemen
  let rombongan = null; const kawal = {
    siap() { for (const b of unit) if (b.q.tampil) b.q.strobo = true; },
    mulai(m, banyak, K) { let f = 0, d = 1e9; for (let i = 0; i < J.n; i++) { const e = (J.x[i] - m.x) ** 2 + (J.y[i] - m.y) ** 2; if (e < d && !K.gelap?.(J.x[i], J.y[i])) { d = e; f = i; } } const di = i => f + (JARAK_KAWAL - i * JARAK_KAWAL) / J.d; unit.forEach((b, i) => { if (i < banyak) b.kawal(di(i ? i + 1 : 0)); else b.pulang(); }); rombongan = { ku: { f: di(1) }, lain: unit.slice(0, banyak) }; return diRute(di(1)); },
    langkah(m, h, K) { const R = rombongan, n = J.n, jarak = (a, b) => (((a.f - b.f) % n + n * 1.5) % n - n / 2) * J.d, susul = (dia, aku, v) => jepit(v + (jarak(dia, aku) - JARAK_KAWAL) * .6, 0, LAJU_KAWAL + 2), [awal, ...lain] = R.lain, renggang = jarak(awal.q, R.ku); awal.antar(renggang > 16 ? 2 : LAJU_KAWAL, h, K); m.satu(h, iring(m, R.ku, susul(awal.q, R.ku, awal.q.m.v)), K); K.tumbuk(m, h, K.mobil.filter(b => !b.lawan)); let depan = R.ku, v = m.v; for (const b of lain) { b.antar(susul(depan, b.q, v), h, K); depan = b.q; v = b.q.m.v; } },
    // letak di rute sejauh j meter di depan mobil terdepan: untuk memilih tempat kamera
    nanti: j => diRute(rombongan.lain[0].q.f + j / J.d), selesai() { rombongan = null; for (const b of unit) b.lepas(); kebal = ATURAN.jeda; jejak.length = 0; for (const b of unit) b.geserJejak(true); },
  };
  const terdepan = () => unit.find(b => b.fase === 'kejar') || unit[0];
  return {
    unit, kawal, lawan: unit.map(b => b.q), mobil: unit[0].q, get fase() { return bintang ? 'kejar' : unit[0].fase; }, get bintang() { return bintang; }, get isi() { return isi; }, get lihat() { return lihatTim; }, get lama() { return lama; }, get pit() { return unit.reduce((a, b) => a + b.pit, 0); }, get manuver() { const o = {}; for (const b of unit) for (const [n, v] of Object.entries(b.manuver)) if (n !== 'kini') o[n] = (o[n] || 0) + v; return { ...o, kini: terdepan().manuver.kini }; }, get sisa() { return Math.max(0, ATURAN.hilang - takLihat); },
    langkah(m, h, K) {
      if (peta !== K) { peta = K; mata = buatMata(K); } umurMedan += h; catatJejak(m); kebal = Math.max(0, kebal - h); kebalTabrak = Math.max(0, kebalTabrak - h);
      for (const b of unit) b.langkah(m, h, K); vPemain = [m.v * Math.cos(m.t), m.v * Math.sin(m.t)];
      if (!bintang) return; const laju = Math.abs(m.v), kejar = unit.filter(b => b.fase === 'kejar'); lihatTim = kejar.some(b => b.lihat); lama += h; puncak = Math.max(puncak, laju); takLihat = lihatTim ? 0 : takLihat + h;
      isi = laju < 2 && kejar.some(b => b.lihat && Math.hypot(m.x - b.q.m.x, m.y - b.q.m.y) < ATURAN.dekat) ? isi + h / ATURAN.busted : Math.max(0, isi - h / 2);
      // naik bintang selama masih kelihatan dan belum hampir tertangkap, lalu bantuannya datang begitu ada tempat yang tersembunyi
      if (bintang < Math.min(3, banyak) && lihatTim && !isi && laju > 3 /* yang sudah berhenti tidak ditambah bintangnya */ && (minta || lama > ATURAN.naik[bintang + 1])) { const sebab = minta ? 'tabrak' : 'lama'; bintang++; minta = false; kebalTabrak = 15; tDatang = 0; kabari('bintang', bintang, sebab); }
      if ((tDatang -= h) <= 0) { tDatang = .4; for (let i = 1; i < bintang; i++) if (unit[i].fase === 'tidur') { const cara = i === 1 ? ['samping'] : giliran++ % 2 ? ['intai', 'blokade', 'samping'] : ['blokade', 'intai', 'samping']; for (const c of cara) if (unit[i].datang(m, K, c)) break; break; } }
      if (isi >= 1) selesai('tertangkap'); else if (takLihat >= ATURAN.hilang) selesai('lolos');
    },
  };
}
