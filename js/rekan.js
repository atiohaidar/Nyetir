// Mobil teman di layar ini (main bareng). Tiap perangkat menghitung mobilnya sendiri dan mengabarkan keadaannya; di sini mobil teman dijalankan dengan rumus yang sama (gerak.js), jadi ia sudah berada di waktu SEKARANG, bukan di waktu kabarnya dikirim.
// Kabar yang datang selalu tentang waktu lampau, jadi dibandingkan dengan letaknya di sini PADA WAKTU ITU, dan yang diperbaiki cuma selisihnya. Karena itu benturan yang baru dihitung di sini tidak dibatalkan oleh kabar lama yang dikirim sebelum benturan.
// Tanpa three.js dan tanpa jaringan, jadi bisa diuji di Node (uji/bareng.mjs). Waktu dalam milidetik menurut jam perangkat ini
import { Mobil, ATUR as A } from './gerak.js'; import { ERTIGA, rapikanJenis } from './kendaraan.js'; import { badanMobil, gantiBadan, taruh, ambil } from './tabrak.js';
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), putar = a => Math.atan2(Math.sin(a), Math.cos(a)), JAUH = 1e6, INGAT = 120;
export const TELAT = { lepas: 250, tembus: 450, hilang: 4000 };  // ms tanpa kabar: gasnya dilepas, tidak bisa ditabrak lagi, tidak digambar lagi
export const JENDELA = 200, BEKAS = 250;                          // ms sesudah benturan kabar dari yang belum merasakannya diabaikan, dan lama bekas sentuhan dikabarkan
export const TANDA = { tembus: 1, tangan: 2, dua: 4, niat: 8 };

// ---------- satu mobil = 30 bita
export const BITA = 30, GIGI = ['P', 'R', 'N', 'D'];
export function tulis(v, o, no, m, tanda, sentuh, f = 0) {  // f = letak di sirkuit (titik), cuma dipakai balapan
  v.setUint8(o, no); v.setUint8(o + 1, tanda); v.setUint8(o + 2, sentuh); v.setUint8(o + 3, Math.max(0, GIGI.indexOf(m.gigi)) | (m.no & 7) << 2); v.setFloat32(o + 4, m.x); v.setFloat32(o + 8, m.y); v.setFloat32(o + 12, putar(m.t));
  const k = (e, f) => v.setInt16(o + e, jepit(Math.round(f), -32767, 32767)); k(16, m.v * 400); k(18, m.vl * 400); k(20, m.w * 2000); k(22, m.s * 15000); v.setUint8(o + 24, jepit(Math.round(m.gas * 250), 0, 255)); v.setUint8(o + 25, jepit(Math.round(m.rem * 25), 0, 255)); v.setUint8(o + 26, jepit(Math.round(m.tuas * 250), 0, 255)); v.setUint8(o + 27, m.jatuh > 0 ? Math.max(1, Math.round(m.jatuh * 50)) : 0); v.setUint16(o + 28, jepit(Math.round((f + 100) * 10), 0, 65535));
}
// null = isinya tidak masuk akal, kabarnya dibuang
export function baca(v, o) {
  const q = { no: v.getUint8(o), tanda: v.getUint8(o + 1), sentuh: v.getUint8(o + 2), gigi: GIGI[v.getUint8(o + 3) & 3], gir: v.getUint8(o + 3) >> 2 & 7, x: v.getFloat32(o + 4), y: v.getFloat32(o + 8), t: v.getFloat32(o + 12), v: v.getInt16(o + 16) / 400, vl: v.getInt16(o + 18) / 400, w: v.getInt16(o + 20) / 2000, s: jepit(v.getInt16(o + 22) / 15000, -A.putaran, A.putaran), gas: Math.min(1, v.getUint8(o + 24) / 250), rem: v.getUint8(o + 25) / 25, tuas: Math.min(1, v.getUint8(o + 26) / 250), jatuh: v.getUint8(o + 27) / 50, f: v.getUint16(o + 28) / 10 - 100 };
  return Math.abs(q.x) < 5000 && Math.abs(q.y) < 5000 && Math.abs(q.t) < 4 && Math.abs(q.v) < 75 && Math.abs(q.vl) < 40 && Math.abs(q.w) < 14 ? q : null;
}
// dorongan (N s) di titik berat, arah dunia, dan putarannya (N m s)
export function dorongMobil(m, px, py, pw) { const { ATUR: A, BADAN } = m.spek || ERTIGA, c = Math.cos(m.t), s = Math.sin(m.t), b = BADAN.b, y = m.vl + m.w * b + (py * c - px * s) / A.massa; m.v += (px * c + py * s) / A.massa; m.w += pw / BADAN.putar; m.vl = y - m.w * b; m.tBentur = 1; }

export class Rekan {
  constructor(isi = {}, jenis = 'ertiga') { const m = new Mobil(0, 0, 0, 'D', jenis); m.auto = m.tiruan = true; Object.assign(this, { m, k: badanMobil(m), ada: false, dengar: -1e9, waktuKabar: -1e9, tembus: true, baru: true, geser: [0, 0, 0], masukan: { auto: true, setir: 0, laju: 9, gas: 0, tahan: 0 }, sentuh: new Map(), lalu: { x: 0, y: 0, t: 0 }, kini: { x: 0, y: 0, t: 0 }, ingat: new Float64Array(INGAT * 7), n: 0, dinding: 0, kenaDinding: -1e9 }, isi); this.jauhkan(); }
  // temannya memakai mobil lain: rumusnya diteruskan dari tempat yang sama dengan angka mobil barunya. Kotak benturannya tetap benda yang sama (tabrak.js memegangnya)
  gantiMobil(jenis) { jenis = rapikanJenis(jenis); const a = this.m; if (a.spek.id === jenis) return false; const m = new Mobil(a.x, a.y, a.t, a.gigi, jenis); m.auto = m.tiruan = true; for (const n of ['v', 'vl', 'w', 's', 'gas', 'rem', 'tuas']) m[n] = a[n]; m.no = Math.min(a.no, m.spek.MESIN.gigi.length - 1); this.m = m; gantiBadan(this.k, m); if (this.ada && this.k.x < JAUH / 2) this.pasang(); return true; }
  jauhkan() { const { k } = this; k.x = k.x0 = k.y = k.y0 = JAUH; k.vx = k.vy = k.w = 0; k.kena = false; }
  // ditaruh di tempat yang pasti (susunan start, atau kabar pertama), tanpa dihaluskan
  taruhDi(x, y, t) { const { m } = this; m.kembali([x, y, t]); m.z = null; this.geser.fill(0); this.n = 0; this.lalu = this.kini = { x, y, t }; }
  letak() { const { m, geser: g } = this; return { x: m.x + g[0], y: m.y + g[1], t: m.t + g[2], spek: m.spek }; }
  // kotak benturan ditaruh persis di tempat gambarnya, jadi yang ditabrak selalu yang tampak
  pasang(padat = true) { const { m, k, geser: g } = this; if (!padat) return this.jauhkan(); m.x += g[0]; m.y += g[1]; m.t += g[2]; taruh(k); m.x -= g[0]; m.y -= g[1]; m.t -= g[2]; k.ax = k.vx; k.ay = k.vy; k.aw = k.w; }
  ambil() { const { m, k, geser: g } = this; ambil(k); m.x -= g[0]; m.y -= g[1]; m.t -= g[2]; }
  // letak pada waktu ts dari ingatan 1 detik terakhir. Lebih baru dari yang terakhir: diteruskan dengan laju sekarang
  pada(ts) {
    const { ingat: I, m } = this, N = Math.min(this.n, INGAT); if (!N) return null; const di = i => ((this.n - 1 - i) % INGAT) * 7, ambil7 = a => [I[a + 1], I[a + 2], I[a + 3], I[a + 4], I[a + 5], I[a + 6]]; let a = di(0);
    if (ts >= I[a]) { const h = Math.min(.1, (ts - I[a]) / 1000), c = Math.cos(m.t), s = Math.sin(m.t); return [m.x + (m.v * c - m.vl * s) * h, m.y + (m.v * s + m.vl * c) * h, m.t + m.w * h, m.v, m.vl, m.w]; }
    for (let i = 1; i < N; i++) { const b = di(i); if (I[b] <= ts) { const p = ambil7(b), q = ambil7(a), u = (ts - I[b]) / Math.max(1e-6, I[a] - I[b]); return p.map((v, j) => v + (q[j] - v) * u); } a = b; } return null;
  }
  // kabar q tentang waktu ts (jam sini). bit(no) = tanda sentuhan di kabar itu untuk mobilku nomor no
  terima(q, ts, kini, bit = no => 1 << no) {
    this.dengar = kini; if (ts <= this.waktuKabar) return; const { m, geser: g } = this; ts = Math.min(ts, kini + 30); this.waktuKabar = ts; this.tembus = !!(q.tanda & TANDA.tembus);
    // baru saja bersenggolan denganku, tapi waktu kabar ini dikirim ia belum merasakannya: tunggu kabar berikutnya
    if (this.ada) for (const [no, s] of this.sentuh) if (ts > s.mulai - 20 && ts < s.mulai + JENDELA && !(q.sentuh & bit(no))) return;
    Object.assign(this.masukan, { setir: q.s, gas: q.gas, tahan: q.rem, tangan: !!(q.tanda & TANDA.tangan), niat: !!(q.tanda & TANDA.niat), dua: q.tanda & TANDA.dua ? 1 : 0 }); m.gigi = q.gigi; m.gas = q.gas; m.rem = q.rem; m.tuas = q.tuas; if (q.jatuh && !m.jatuh && m.spek.REBAH) { m.jatuhkan(); if (m.jatuh) m.jatuh = q.jatuh; } const gir = Math.min(q.gir, m.spek.MESIN.gigi.length - 1); if (m.no !== gir && m.tPindah <= 0) m.no = gir;
    // ingatannya belum sampai ke waktu itu (baru muncul): kabarnya diteruskan dulu ke waktu sekarang, lalu dibandingkan dengan letaknya sekarang
    const p = this.ada ? this.pada(ts) : null, h = p ? 0 : jepit((kini - ts) / 1000, 0, .4), a = q.t + q.w * h / 2, X = q.x + (q.v * Math.cos(a) - q.vl * Math.sin(a)) * h, Y = q.y + (q.v * Math.sin(a) + q.vl * Math.cos(a)) * h, T = q.t + q.w * h, P = p || [m.x, m.y, m.t, m.v, m.vl, m.w], e = [X - P[0], Y - P[1], putar(T - P[2]), q.v - P[3], q.vl - P[4], q.w - P[5]];
    if (!this.ada || Math.hypot(e[0], e[1]) > 5 || Math.abs(e[2]) > 1.2) { this.taruhDi(X, Y, T); m.v = q.v; m.vl = q.vl; m.w = q.w; m.s = q.s; this.ada = this.baru = true; this.galat = 0; return; }
    m.x += e[0]; m.y += e[1]; m.t += e[2]; m.v += e[3]; m.vl += e[4]; m.w += e[5]; for (let i = 0; i < 3; i++) g[i] -= e[i]; this.galat = Math.hypot(e[0], e[1]); const I = this.ingat, N = Math.min(this.n, INGAT); for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) I[i * 7 + 1 + j] += e[j];
    // peta HP dan laptop berbeda sedikit (alat/hp.mjs): menabrak sesuatu yang di sana tidak ada = temboknya diabaikan sebentar
    if (kini - this.kenaDinding < 500 && (this.galat > .5 || Math.abs(e[3]) > 2)) this.dinding = kini + 3000;
  }
  // satu langkah hitungan sampai waktu jam. dekat = cukup dekat untuk diperiksa temboknya
  langkah(h, K, jam, dekat = true) {
    if (!this.ada) { this.jauhkan(); return; } const { m, geser: g, masukan: o } = this, diam = jam - this.dengar;
    if (diam > TELAT.lepas) { o.gas = 0; o.dua = 0; o.tahan = 4; }
    const x = m.x, y = m.y, t = m.t; m.satu(h, o, K); if (dekat && jam > this.dinding) { const b = K.tumbuk(m, h, K.mobil.filter(k => !k.lawan && (k.x - m.x) ** 2 + (k.y - m.y) ** 2 < 64)); if (b && !b.benda) this.kenaDinding = jam; }
    if (!Number.isFinite(m.x + m.y + m.t + m.v + m.vl + m.w + m.s + m.z)) { const b = new Mobil(x, y, t, 'D', m.spek.id); b.auto = b.tiruan = true; this.m = this.k.m = b; this.n = 0; }
    this.simpan(jam); const r = Math.exp(-h / .1); for (let i = 0; i < 3; i++) g[i] *= r; if (this.tembus || diam >= TELAT.tembus) this.baru = true; this.pasang(!this.baru); this.catat();
  }
  simpan(jam) { const { m, ingat: I } = this, a = this.n++ % INGAT * 7; I[a] = jam; I[a + 1] = m.x; I[a + 2] = m.y; I[a + 3] = m.t; I[a + 4] = m.v; I[a + 5] = m.vl; I[a + 6] = m.w; }
  catat() { this.lalu = this.kini; this.kini = this.letak(); }
  // kotaknya terdorong mobilku nomor no: dorongannya dicatat supaya pemiliknya bisa diberi tahu
  kena(no, jam) {
    const { k } = this, s0 = this.sentuh.get(no), s = s0 && jam - s0.akhir < 300 ? s0 : { mulai: jam, J: [0, 0, 0], kirim: false }; if (s !== s0) this.sentuh.set(no, s); s.akhir = jam;
    if (!s.kirim) { s.J[0] += (k.vx - k.ax) * k.M; s.J[1] += (k.vy - k.ay) * k.M; s.J[2] += (k.w - k.aw) / k.ii; } this.ambil(); this.pasang();
  }
  baruKena(no, jam) { const s = this.sentuh.get(no); return !!s && jam - s.akhir < BEKAS; }
  // benturan yang sudah 60 ms: f(no, waktu mulainya, dorongan ke mobil ini)
  kabarkan(jam, f) { for (const [no, s] of this.sentuh) { if (!s.kirim && jam - s.mulai > 60) { s.kirim = true; if (Math.hypot(s.J[0], s.J[1]) > 250) f(no, s.mulai, s.J); } if (jam - s.akhir > 1500) this.sentuh.delete(no); } }
  // pemilik mobil ini merasakan benturan dengan mobilku m nomor no pada waktu ts. Kalau di sini tidak terasa, dorongannya baru dipakai sekarang; jadi satu senggolan selalu terasa di kedua layar, dan tidak pernah dua kali
  didorong(no, ts, J, m, jam) {
    const s = this.sentuh.get(no); if (s && ts > s.mulai - 300 && ts < s.akhir + 300) return false; if (!J.every(Number.isFinite) || Math.abs(ts - jam) > 1500) return false;
    const { ATUR: A, BADAN } = m.spek || ERTIGA, besar = Math.hypot(J[0], J[1]), k = Math.min(1, A.massa * 14 / Math.max(1, besar)); dorongMobil(m, J[0] * k, J[1] * k, jepit(J[2] * k, -BADAN.putar * 4, BADAN.putar * 4)); this.sentuh.set(no, { mulai: ts, akhir: jam, J: [0, 0, 0], kirim: true }); return true;
  }
}
// kotak dua mobil saling tumpang atau hampir (yang baru ditaruh menunggu keluar dulu dari mobil lain sebelum bisa ditabrak)
// a dan b = Mobil atau letak(); masing-masing seukuran mobilnya sendiri
const pisah = (a, b, sela) => { const p = a.spek || ERTIGA, q = b.spek || ERTIGA, U = p.UKURAN, V = q.UKURAN, c = Math.cos(a.t), s = Math.sin(a.t), dx = b.x + q.TENGAH * Math.cos(b.t) - a.x - p.TENGAH * c, dy = b.y + q.TENGAH * Math.sin(b.t) - a.y - p.TENGAH * s, C = Math.abs(Math.cos(b.t - a.t)), S = Math.abs(Math.sin(b.t - a.t)); return Math.abs(dx * c + dy * s) > (U.P + V.P * C + V.W * S) / 2 + sela || Math.abs(dy * c - dx * s) > (U.W + V.W * C + V.P * S) / 2 + sela; };
export const rapat = (a, b, sela = .25) => !pisah(a, b, sela) && !pisah(b, a, sela);
