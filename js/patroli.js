// Mobil patroli di jalan bebas. Ia berkeliling pelan di jalan kampus. Kalau MELIHAT pemain ngebut, atau ditabrak pemain, strobonya menyala dan ia mengejar sampai pemainnya tertangkap (busted) atau hilang dari pandangan.
// Mobil dan fisikanya sama dengan mobil pemain (gerak.js); yang berbeda cuma sopirnya. Tanpa three.js, jadi bisa diuji di Node: node uji/patroli.mjs. Gambarnya lawan.js dan strobo.js
//   const P = buatPatroli({ saat: { kejar, tertangkap, lolos } }); P.lawan = [mobilnya] untuk L.lawan; P.langkah(m, h, K) sesudah tiap langkah fisika mobil pemain
// Ke tempat yang tidak ada rutenya ia mengikuti jejak pemain: yang bisa dilewati pemain pasti bisa ia lewati juga. Begitu jalannya kosong sampai ke pemain, ia memotong lurus
import { Mobil, ATUR, TANGAN } from './gerak.js'; import { Lintasan } from './bot.js'; import { badanMobil, taruh, ambil } from './tabrak.js'; import { SIRKUIT } from './sirkuit.js'; import { LAJUR } from './rute-patroli.js';
export const ATURAN = { batas: 40 / 3.6, sabar: .7 /* detik di atas batas sebelum dikejar */, pandang: 75, keliling: 6.2, puncak: 25, hilang: 15 /* detik tidak kelihatan = lolos */, busted: 3 /* detik berhenti di dekatnya */, dekat: 9.5, jeda: 8 /* detik sesudahnya tidak langsung dikejar lagi */ };
const G = ATUR.g, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), putar = a => Math.atan2(Math.sin(a), Math.cos(a)), RUAS = 1.5, INGAT = 400, JAUH = 170;

export function buatPatroli({ saat = {}, acak = Math.random, jenis = 'ertiga' } = {}) {
  const J = new Lintasan(SIRKUIT[0]), lajur = Float32Array.from(LAJUR, v => v / 100), jejak = [], kabari = (n, ...a) => saat[n]?.(...a);
  // baling-baling keadaan: tidur (belum ada di dunia), keliling, kejar, diam (sesudah pengejaran, menunggu pemainnya pergi)
  let fase = 'tidur', tunggu = 1, putarBalik = false, kebal = 0, ngebut = 0, takLihat = 0, isi = 0, lihat = false, lama = 0, puncak = 0, bintang = 0, tPikir = 0, tLihat = 0, tSekitar = 0, parkir = [], u = 0, vPemain = [0, 0], potong = false;
  const q = { patroli: true, nama: 'Patroli', pelat: 'PATROLI', jenisMobil: jenis, cat: [2, 0, 0] /* tanda untuk shader cat: strobo.js */, m: null, k: null, kini: null, lalu: null, tampil: false, strobo: false, f: 0, w: 0 }, o = { auto: true, setir: 0, laju: TANGAN, gas: 0, rem: 1 };
  q.m = new Mobil(0, 0, 0, 'D', jenis); q.m.auto = true; q.k = badanMobil(q.m); q.lalu = q.kini = { x: 0, y: 0, t: 0 };
  const jauhkan = () => { q.tampil = false; q.k.x = q.k.x0 = q.k.y = q.k.y0 = 1e6; q.k.vx = q.k.vy = q.k.w = 0; q.k.kena = false; }; jauhkan();
  const taruhDi = (x, y, t, v = 0) => { q.m.kembali([x, y, t]); q.m.z = null; q.m.gigi = 'D'; q.m.v = v; q.lalu = q.kini = { x, y, t }; q.tampil = true; taruh(q.k); macet = mundur = kali = 0; };
  let macet = 0, mundur = 0, kali = 0;

  // ---------- melihat: tembok dan pohon di petak menutupi, kanstin dan rumput tidak. Dua garis sejajar, supaya satu tiang lampu tidak menyembunyikan mobil
  const tertutup = (K, ax, ay, bx, by) => { const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / .4); for (let i = 3; i < n - 3; i++) if (K.petak(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) === 2) return true; return false; };
  const kelihatan = (K, m, a = q.m) => { const dx = m.x - a.x, dy = m.y - a.y, d = Math.hypot(dx, dy); if (d > ATURAN.pandang) return false; if (d < 6) return true; const nx = -dy / d * .8, ny = dx / d * .8; return !tertutup(K, a.x + nx, a.y + ny, m.x + nx, m.y + ny) || !tertutup(K, a.x - nx, a.y - ny, m.x - nx, m.y - ny); };
  // jalan selebar mobil dari patroli ke titik itu kosong: aspal rata, tanpa mobil parkir
  const kosong = (K, bx, by, sisa = 0) => { const { x: ax, y: ay } = q.m, d = Math.hypot(bx - ax, by - ay), n = Math.ceil((d - sisa) / .5), nx = -(by - ay) / d, ny = (bx - ax) / d; for (let i = 2; i < n; i++) { const s = i * .5 / d, x = ax + (bx - ax) * s, y = ay + (by - ay) * s; for (const w of [-1.15, -.4, .4, 1.15]) { const X = x + nx * w, Y = y + ny * w; if (K.petak(X, Y) !== 0) return false; for (const k of parkir) { const u = X - k.x, v = Y - k.y; if (Math.abs(u * k.c + v * k.s) < k.p && Math.abs(v * k.c - u * k.s) < k.l) return false; } } } return true; };

  // ---------- menyetir ke satu titik dengan laju vt
  function setir(x, y, vt) {
    const { m } = q, { UKURAN: U, MENTOK } = m.spek, dx = x - m.x, dy = y - m.y, l = Math.max(2.5, Math.hypot(dx, dy)), a = putar(Math.atan2(dy, dx) - m.t), v = Math.max(0, m.v), k = Math.abs(a) > 1.4 ? Math.sign(a) * .19 : 2 * Math.sin(a) / l;
    vt = Math.min(vt, Math.sqrt(.55 * G / (Math.abs(k) + 1e-3))); if (Math.abs(a) > 1) vt = Math.min(vt, 4.5);
    const d = Math.atan(U.L * k) + .003 * v * v * k + jepit((v * k - m.w) * .2, -.1, .1) * jepit((v - 2) / 4, 0, 1), kurang = vt - v;
    o.setir = jepit(m.spek.ATUR.putaran * Math.tan(jepit(d, -MENTOK, MENTOK)) / Math.tan(MENTOK), -m.spek.ATUR.putaran, m.spek.ATUR.putaran); o.gas = vt < .3 ? 0 : jepit(.1 + kurang * .5, 0, 1); o.rem = vt < .3 ? 1 : kurang < -.7 ? jepit(-(kurang + .5) * .3, .08, 1) : 0; if (o.rem) o.gas = 0; m.gigi = 'D';
    // tersangkut: mundur sebentar sambil membalas setir
    if (mundur > 0) { mundur -= PIKIR; m.gigi = 'R'; o.gas = mundur < .3 ? 0 : .7; o.rem = mundur < .3 ? 1 : 0; o.setir *= -.8; } else { macet = v < .5 && vt > 1.5 ? macet + PIKIR : Math.max(0, macet - PIKIR * 3); if (macet > 1.2) { macet = 0; mundur = 1.7; kali++; } if (v > 5) kali = 0; }
  }
  const PIKIR = 1 / 30;

  // ---------- keliling
  const ruteDekat = (x, y) => { let d = 1e9, f = 0; for (let i = 0; i < J.n; i++) { const e = (J.x[i] - x) ** 2 + (J.y[i] - y) ** 2; if (e < d) { d = e; f = i; } } return { f, d: Math.sqrt(d) }; }, diRute = f => { const [x, y] = J.titik(f, J.di(lajur, f)), t = J.arah(f); return [x, y, t]; };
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

  // ---------- mengejar
  const catatJejak = m => { const a = jejak.at(-1), d = a ? Math.hypot(m.x - a.x, m.y - a.y) : 9; if (d > 12) { jejak.length = 0; u = 0; } if (d > RUAS && !(m.v < 0)) { jejak.push({ x: m.x, y: m.y, t: m.t, v: Math.abs(m.v) }); if (jejak.length > INGAT) { jejak.shift(); u = Math.max(0, u - 1); } } };
  function kejar(m, K) {
    const { m: a } = q, d = Math.hypot(m.x - a.x, m.y - a.y), v = Math.max(0, a.v), n = jejak.length, laju = Math.abs(m.v);
    if (tLihat === 0) { potong = d < 60 && kosong(K, m.x, m.y, 4); if (potong) u = Math.max(0, n - 1); else { const uji = [30, 20, 12, 8, 5, 3, 1].map(i => u + i), semua = !(jejak[u] && Math.hypot(jejak[u].x - a.x, jejak[u].y - a.y) < 25); if (semua) for (let i = n - 1; i >= 0; i -= 6) uji.push(i); for (const i of uji) if (i < n && Math.hypot(jejak[i].x - a.x, jejak[i].y - a.y) < 45 && kosong(K, jejak[i].x, jejak[i].y)) { u = i; break; } } }
    if (potong) { const c = Math.cos(m.t), s = Math.sin(m.t), depan = Math.min(.5, d / 40) * laju, ikut = Math.max(0, m.v); /* membidik sedikit di belakang bempernya, bukan titik tengahnya */ return setir(m.x + c * (depan - 1), m.y + s * (depan - 1), Math.min(ATURAN.puncak, Math.max(0, ikut + (d - (laju < 2 ? 6.8 : 6)) * .55))); }
    while (u < n - 1 && Math.hypot(jejak[u].x - a.x, jejak[u].y - a.y) < 3.5 + v * .4) u++; if (!n) return setir(m.x, m.y, 5);
    // lajunya di jejak: secepat pemainnya waktu lewat situ, ditambah sedikit. Tikungannya jadi ikut terhitung
    let vt = ATURAN.puncak; for (let i = Math.max(0, u - 2); i < Math.min(n, u + 3 + v * .8); i++) vt = Math.min(vt, Math.max(5, jejak[i].v * 1.1 + 1.5)); setir(jejak[u].x, jejak[u].y, vt);
  }
  // tersangkut (kalau cuma ketinggalan tidak dibantu: itu berarti pemainnya memang berhasil lari), dan sekali di awal: berpapasan lalu berputar balik di jalan sempit makan 8 detik, padahal pemainnya sudah hilang duluan. Jadi muncul lagi di jejak pemain, di belakangnya dan di luar pandangan
  function susul(m, K) { let jauh = 0; for (let i = jejak.length - 1; i > 0; i--) { jauh += Math.hypot(jejak[i].x - jejak[i - 1].x, jejak[i].y - jejak[i - 1].y); const j = jejak[i], depan = (j.x - m.x) * Math.cos(m.t) + (j.y - m.y) * Math.sin(m.t); if (jauh < 45 || depan > -25) continue; const b = new Mobil(j.x, j.y, j.t, 'D', jenis); if (K.cek(b)) continue; taruhDi(j.x, j.y, j.t, Math.min(12, j.v)); u = i; return true; } return false; }

  function mulaiKejar(sebab) { fase = 'kejar'; q.strobo = true; bintang = 1; putarBalik = false; lama = puncak = takLihat = isi = 0; tLihat = 0; u = Math.max(0, jejak.length - 1); potong = false; kabari('kejar', sebab); }
  function selesai(nama) { const h = { lama, laju: puncak * 3.6, bintang }; fase = 'diam'; q.strobo = false; bintang = 0; isi = ngebut = takLihat = 0; kebal = ATURAN.jeda; tunggu = 0; kabari(nama, h); }

  return {
    lawan: [q], mobil: q, get fase() { return fase; }, get bintang() { return bintang; }, get isi() { return isi; }, get lihat() { return lihat; }, get lama() { return lama; }, get sisa() { return Math.max(0, ATURAN.hilang - takLihat); },
    langkah(m, h, K) {
      const { m: a, k } = q, laju = Math.abs(m.v); catatJejak(m); kebal = Math.max(0, kebal - h);
      if (fase === 'tidur') { if ((tunggu -= h) <= 0 && !munculkan(m, K)) tunggu = 2; vPemain = [m.v * Math.cos(m.t), m.v * Math.sin(m.t)]; return; }
      // ditabrak pemain: yang salah yang sedang melaju ke arahnya
      if (k.kena) { const dx = k.x - m.x, dy = k.y - m.y, d = Math.hypot(dx, dy) || 1, keras = Math.hypot(k.vx - k.ax, k.vy - k.ay), arah = (vPemain[0] * dx + vPemain[1] * dy) / d; ambil(k); if (fase === 'keliling' && !kebal && keras > .5 && arah > 1.2) mulaiKejar('tabrak'); }
      vPemain = [m.v * Math.cos(m.t), m.v * Math.sin(m.t)];
      if ((tSekitar -= h) <= 0) { tSekitar = .25; parkir = K.mobil.filter(b => !b.lawan && (b.x - a.x) ** 2 + (b.y - a.y) ** 2 < 2500); }
      if ((tLihat -= h) <= 0) { tLihat = 0; lihat = kelihatan(K, m); } const d = Math.hypot(m.x - a.x, m.y - a.y);
      if (fase === 'keliling') { ngebut = laju > ATURAN.batas && lihat && !kebal ? ngebut + h : Math.max(0, ngebut - h); if (ngebut > ATURAN.sabar) mulaiKejar('ngebut'); }
      if ((tPikir -= h) <= 0) { tPikir += PIKIR;
        if (fase === 'keliling') { if (!keliling(m) || kali > 2 || d > JAUH || d > 95 && !lihat && Math.abs(m.v) > 3 && (a.x - m.x) * vPemain[0] + (a.y - m.y) * vPemain[1] < 0) { if (d > 45 || !lihat) { fase = 'tidur'; tunggu = 1 + acak() * 4; jauhkan(); return; } } }
        else if (fase === 'kejar') { kejar(m, K); if (!lihat && (kali > 2 || !putarBalik && lama > 4 && lama < 16 && d > 60) && susul(m, K)) { kali = 0; putarBalik = true; } }
        else { o.gas = 0; o.rem = 1; tunggu += PIKIR; const p = ruteDekat(a.x, a.y); if (!kebal && p.d < 14 && tunggu % 1 < PIKIR && (tunggu > 14 || kosong(K, ...diRute(p.f + 9 / J.d)))) { q.f = p.f; fase = 'keliling'; } else if (!kebal && (d > 55 || !lihat && tunggu > 12)) { fase = 'tidur'; tunggu = 2 + acak() * 5; jauhkan(); return; } } }
      if (tLihat === 0) tLihat = .2;
      if (fase === 'kejar') { lama += h; puncak = Math.max(puncak, laju); takLihat = lihat ? 0 : takLihat + h; isi = laju < 1.2 && d < ATURAN.dekat && lihat ? isi + h / ATURAN.busted : Math.max(0, isi - h / 2); }
      const x = a.x, y = a.y, t = a.t; a.satu(h, o, K); K.tumbuk(a, h, K.mobil.filter(b => b !== k && !b.lawan && (b.x - a.x) ** 2 + (b.y - a.y) ** 2 < 64)); if (!Number.isFinite(a.x + a.y + a.t + a.v + a.w)) taruhDi(x, y, t); taruh(k); k.ax = k.vx; k.ay = k.vy; q.lalu = q.kini; q.kini = { x: a.x, y: a.y, t: a.t };
      if (fase === 'kejar') { if (isi >= 1) selesai('tertangkap'); else if (takLihat >= ATURAN.hilang) selesai('lolos'); }
    },
  };
}
