// Sutradara: menjalankan satu adegan. Tiap kendaraan punya sopir yang hanya memegang setir, gas, rem, dan rem tangan; geraknya dihitung fisika permainan yang sama (gerak.js, truk.js, tabrak.js).
// Tanpa three.js dan tanpa angka acak: naskah yang sama selalu menghasilkan gerak yang sama, jadi bisa dihitung dulu untuk diperiksa, lalu diulang persis waktu digambar.
import { Mobil, LANGKAH, TANGAN } from '../gerak.js'; import { Truk } from '../truk.js'; import { badanMobil, taruh, ambil } from '../tabrak.js'; import { setel } from '../patroli.js';
import { BADAN_TRUK, cengkeram, Jalur, rutekan, langkahkan, rapat, diJalan, putar } from './jalan.js'; import { GAYA } from './naskah.js'; import { letakkanBenda } from './benda.js';
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), G = 9.81, PIKIR = 4;  // sopirnya berpikir 30 kali per detik
export const CATAT = 30;  // rekaman letak per detik

// jejak yang ditinggalkan kendaraan: pengikutnya lewat di garis yang sama
class Jejak {
  constructor(P) { this.P = P.map(p => p.slice(0, 2)); this.S = [0]; for (let i = 1; i < P.length; i++) this.S.push(this.S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  get panjang() { return this.S.at(-1); }
  tambah(x, y) { const a = this.P.at(-1), d = Math.hypot(x - a[0], y - a[1]); if (d > .4) { this.P.push([x, y]); this.S.push(this.panjang + d); } }
  no(s) { let a = 0, b = this.S.length - 2; while (a < b) { const c = a + b + 1 >> 1; if (this.S[c] <= s) a = c; else b = c - 1; } return Math.max(0, a); }
  di(s, w = 0) { const { P, S } = this; if (P.length < 2) return [...P[0], 0]; const i = this.no(s), p = P[i], q = P[i + 1], f = (s - S[i]) / (S[i + 1] - S[i] || 1), a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 2)], t = Math.atan2(b[1] - a[1], b[0] - a[0]); return [p[0] + (q[0] - p[0]) * f - Math.sin(t) * w, p[1] + (q[1] - p[1]) * f + Math.cos(t) * w, t]; }
  cari(x, y, s0 = null, mundur = 6, maju = 15) { let a = 0, b = this.P.length - 1; if (s0 != null) { a = this.no(s0 - mundur); b = Math.min(b, this.no(s0 + maju) + 1); } let d = 1e18, n = a; for (let i = a; i <= b; i++) { const e = (this.P[i][0] - x) ** 2 + (this.P[i][1] - y) ** 2; if (e < d) { d = e; n = i; } } const [X, Y, t] = this.di(this.S[n]), f = (x - X) * Math.cos(t) + (y - Y) * Math.sin(t), w = (y - Y) * Math.cos(t) - (x - X) * Math.sin(t); return { s: jepit(this.S[n] + jepit(f, -.6, .6), 0, this.panjang), w, jauh: Math.sqrt(d) }; }
  lengkung(s) { const a = this.di(Math.max(0, s - 2.5))[2], b = this.di(Math.min(this.panjang, s + 2.5))[2]; return putar(b - a) / 5; }
}

class Aktor {
  constructor(D, g, P) {
    this.D = D; this.g = g; this.P = P; this.id = g.id; this.truk = P.jenis === 'truk'; this.motor = P.jenis === 'motor'; this.laju = g.laju; this.gaya = { ...GAYA[g.gaya] }; if (this.truk) this.gaya = { grip: Math.min(.15, this.gaya.grip), rem: 1.8, gas: 1 }; if (this.motor) this.gaya.grip = Math.min(.5, this.gaya.grip); if (P.patroli && g.cara === 'ikut') this.gaya.grip = Math.max(.75, this.gaya.grip);
    this.o = { auto: true, setir: 0, laju: TANGAN, gas: 0, rem: 1, tangan: false }; this.ruas = []; this.no = 0; this.s = 0; this.w = 0; this.tuju = 0; this.jeda = 0; this.meter = 0; this.sirine = !!g.sirine; this.aksi = g.aksi.map(a => ({ ...a, sudah: false })); this.man = null; this.klakson = 0; this.macet = 0; this.mundur = 0; this.sampai = null; this.kena = []; this.siasat = null; this.stop = 0; this.berhentiTerus = !!g.tahan; this.ikut = g.cara === 'ikut' ? g.sasaran : null; this.cara = g.cara;
  }
  get setengah() { return this.truk ? 5.6 : this.motor ? 1 : 2.2; }
  get tengah() { const { m } = this; if (this.truk) return m.tengah(); const a = m.spek.TENGAH ?? 1.37; return [m.x + a * Math.cos(m.t), m.y + a * Math.sin(m.t)]; }
  get v() { return this.m.v; }
  pasang(x, y, t, v = 0) {
    this.m = this.truk ? new Truk(x, y, t, 'D', { ekor: '20' }) : new Mobil(x, y, t, 'D', this.P.jenis); const { m } = this; if (this.P.patroli) { m.spek = setel(m.spek); } m.auto = true; m.gigi = 'D'; if (v > .3) { if (this.truk) { m.v = v; } else { m.v = v; } }
    if (this.truk) { m.tekanan = 0; m.parkir = 0; this.k = m.kotakBadan().map(b => ({ x: 0, y: 0, t: 0, c: 1, s: 0, p: (b.b - b.a) / 2, l: b.l, vx: 0, vy: 0, w: 0, M: 1, im: 0, ii: 0, bangun: false, kena: false, lawan: true, miring: 0, angguk: 0 })); } else this.k = [badanMobil(m)];
    for (const k of this.k) k.aktor = this; this.taruh(); this.x0 = [x, y]; this.lalu = this.kini = this.potret(); m.pegas(0, this.D.K);
  }
  potret() { const { m } = this; return this.truk ? m.potret() : { x: m.x, y: m.y, t: m.t }; }
  taruh() {
    if (!this.truk) { taruh(this.k[0]); this.k[0].ax = this.k[0].vx; this.k[0].ay = this.k[0].vy; return; } const { m } = this, B = m.kotakBadan(), R = [m.kepala, m.ekor];
    B.forEach((b, i) => { const k = this.k[i], c = Math.cos(b.t), s = Math.sin(b.t), f = (b.a + b.b) / 2, r = R[i]; Object.assign(k, { x: b.x + f * c, y: b.y + f * s, t: b.t, c, s, vx: r.vx - r.w * 0, vy: r.vy, w: r.w, M: r.M, im: 1 / r.M, ii: 1 / r.I, kena: false }); k.vx0 = k.vx; k.vy0 = k.vy; });
  }
  ambil() { if (!this.truk) { if (this.k[0].kena) ambil(this.k[0]); return; } const R = [this.m.kepala, this.m.ekor]; this.k.forEach((k, i) => { if (k.kena) { R[i].vx += k.vx - k.vx0; R[i].vy += k.vy - k.vy0; k.kena = false; } }); }

  // ---------- rencana
  ganti(ruas, s = 0) { this.ruas = ruas; this.no = 0; this.s = s; this.w = 0; this.sampai = null; this.jeda = 0; for (const r of ruas) r.V = r.J.laju(this.gaya.grip, this.gaya.rem * .8, 60, 0, this.truk ? 4 : 6.2); }
  get r() { return this.ruas[this.no]; }
  kePeta(titik, lewat = []) { const P = [...lewat, { titik }].map(q => rapat(...q.titik, 40)); if (P.some(p => !p)) return false; const a = rapat(this.m.x, this.m.y, 20); if (!a) return false; const J = rutekan([a.titik, ...P.map(p => p.titik)], { arah: this.m.t, kiri: this.truk ? .35 : 1, lebar: this.truk, badan: this.truk ? BADAN_TRUK : undefined, awal: [this.m.x, this.m.y] }); if (J.salah != null) return false; this.ganti([{ J, arah: 1, diam: 0 }]); this.cara = 'rute'; this.ikut = null; return true; }

  // ---------- setir dan pedal
  // (x, y) = titik yang dituju, k = lengkung garisnya di situ, vt = laju yang diinginkan, arah = 1 maju, -1 mundur
  kemudi(x, y, vt, arah = 1) {
    const { m, o } = this, v = Math.max(0, m.v * arah), dx = x - m.x, dy = y - m.y, w = dy * Math.cos(m.t) - dx * Math.sin(m.t), f = dx * Math.cos(m.t) + dy * Math.sin(m.t), l2 = Math.max(6, f * f + w * w); let k = 2 * w / l2; if (f * arah < 0) k = Math.sign(w || 1) * .18;
    o.auto = true; o.laju = this.truk ? 1.5 : TANGAN; o.tangan = false; o.tahan = undefined; const kurang = vt - v;
    if (this.truk) { const U = m.ukuran; o.setir = jepit(m.putaran * Math.tan(jepit(Math.atan(U.L * k), -m.mentokSetir, m.mentokSetir)) / Math.tan(m.mentokSetir), -m.putaran, m.putaran); m.gigi = 'D'; if (vt < .3 && v < .3) { o.gas = 0; o.rem = .6; } else if (kurang < -.4) { o.gas = 0; o.rem = jepit(-kurang * .3, .1, vt < .3 ? .8 : .6); } else { o.rem = 0; o.gas = jepit(.25 + kurang * .6, 0, 1); } return; }
    const { UKURAN: U, MENTOK, ATUR } = m.spek, luncur = v > 5 ? Math.atan2(m.vl + m.w * m.spek.BADAN.b, v) : 0, balas = arah > 0 && Math.abs(luncur) > .12 ? luncur * .8 : 0, d = balas + Math.atan(U.L * k) + (arah > 0 ? .0028 * v * v * k + jepit((v * k - m.w) * .18, -.1, .1) * jepit((v - 2) / 4, 0, 1) : 0);
    m.gigi = arah > 0 ? 'D' : 'R'; o.setir = jepit(ATUR.putaran * Math.tan(jepit(d, -MENTOK, MENTOK)) / Math.tan(MENTOK), -ATUR.putaran, ATUR.putaran); const sibuk = jepit((Math.abs(m.aSamping || 0) / G - .4) / .4, 0, 1);
    o.gas = vt < .3 || kurang < -.25 ? 0 : jepit(.1 + kurang * .45, 0, this.gaya.gas) * (1 - .5 * sibuk); o.rem = vt < .3 ? jepit(.25 + v * .1, .25, .8) : kurang < -.7 ? jepit(-(kurang + .5) * .3, .06, 1) : 0; if (o.rem) o.gas = 0;
  }
  // kendaraan lain persis di depan: jaga jarak
  jaga(vt, kecuali) { const { m } = this, c = Math.cos(m.t), s = Math.sin(m.t), [x, y] = this.tengah, v = Math.max(0, m.v); for (const q of this.D.aktor) { if (q === this || q === kecuali) continue; const [a, b] = q.tengah, f = (a - x) * c + (b - y) * s, w = (b - y) * c - (a - x) * s, aman = this.setengah + q.setengah; if (f < 1 || f > aman + 6 + v * 1.4 || Math.abs(w) > (q.truk || this.truk ? 2.3 : 1.9) + (Math.cos(q.m.t - m.t) < .5 ? 1 : 0)) continue; const u = q.v * Math.cos(q.m.t - m.t), sisa = f - aman - 1.5; vt = Math.min(vt, Math.max(0, u + sisa * .6), u < 0 ? 0 : 1e9); } return vt; }

  pikir(t) {
    const { m, o, g, D } = this; this.pemicu(t); if (t < g.mulai) { o.gas = 0; o.rem = 1; o.setir = m.s; o.tangan = false; return; }
    if (this.kaget > t) { o.auto = true; o.laju = TANGAN; o.gas = 0; o.rem = 0; o.tangan = !this.truk && this.kaget - t > .4; o.setir = jepit(-this.sisiKaget * 1.2, -1.5, 1.5); return; }  // ekornya baru didorong: pengemudinya panik, setirnya salah arah
    if (this.man) { this.manuver(t); if (this.man) return; }
    if (this.mundur > 0) { this.mundur -= PIKIR * LANGKAH; if (this.mundur > .3) { m.gigi = 'R'; o.gas = m.v > .5 ? 0 : .6; o.rem = m.v > .5 ? 1 : 0; o.setir = -this.setirTadi * .8; } else { o.gas = 0; o.rem = 1; } o.tangan = false; return; }
    let vt = this.stop > t || this.berhentiTerus ? 0 : this.laju, [x, y] = [0, 0], arah = 1, lihat; const v = Math.max(0, Math.abs(m.v)); lihat = (this.truk ? 5 : 3.4) + v * (this.truk ? .6 : .48);
    if (this.cara === 'kendali') { const K = g.kendali, e = t - g.mulai; let q = K[0]; for (const k of K) if (k.detik <= e) q = k; if (e < K[0].detik) q = { gas: 0, rem: 1, setir: 0 }; this.langsung(vt ? q : { gas: 0, rem: 1, setir: q.setir }); return; }
    if (this.ikut) { const r = this.kejarlah(t, lihat); if (!r) { this.kemudi(m.x + 5 * Math.cos(m.t), m.y + 5 * Math.sin(m.t), 0); return; } [x, y, vt] = [r[0], r[1], vt ? r[2] : 0]; }
    else {
      const r = this.r; if (!r) { this.kemudi(m.x + 5 * Math.cos(m.t), m.y + 5 * Math.sin(m.t), 0); return; } arah = r.arah; if (this.jeda > t) { o.gas = 0; o.rem = 1; o.setir = m.s; return; }
      this.s = r.J.cari(m.x, m.y, this.s, 3, 10).s; const sisa = r.J.panjang - this.s; if (sisa < (this.no < this.ruas.length - 1 ? .5 : 1) || r.tunggu) { if (Math.abs(m.v) < .3 || this.no < this.ruas.length - 1 && !r.diam && this.ruas[this.no + 1].arah === r.arah) { if (this.no < this.ruas.length - 1) { this.jeda = t + r.diam; this.no++; this.s = 0; return; } this.sampai ??= t; } vt = 0; }
      { let tajam = 0; for (let j = 0; j <= 4; j++) tajam = Math.max(tajam, Math.abs(r.J.lengkung(this.s + j * lihat / 4))); lihat = Math.min(lihat, Math.max(this.truk ? 5 : 3.2, .9 / (tajam + .01))); } const V = r.V, i = jepit(Math.round((this.s + v * .15) / r.J.d), 0, r.J.n - 1); let batas = V[i]; if (this.sampai != null) batas = 0; vt = Math.min(vt, arah < 0 ? 1.8 : 99, Math.max(batas, sisa > 1 ? .9 : 0)); this.w += jepit(this.tuju - this.w, -.06, .06); let w = this.w; if (w) { const c = r.J.di(this.s + lihat); while (Math.abs(w) > .2 && !diJalan(c[0] - Math.sin(c[2]) * w, c[1] + Math.cos(c[2]) * w)) w *= .7; } [x, y] = r.J.di(Math.min(this.s + lihat, r.J.panjang + 3), w); if (arah < 0) { [x, y] = r.J.di(Math.min(this.s + 2.5, r.J.panjang + 1)); } if (arah > 0) vt = this.jaga(vt);
    }
    if (this.sampai == null) { const tadi = this.macet; this.macet = vt > 1.5 && v < .4 ? this.macet + PIKIR * LANGKAH : Math.max(0, this.macet - .1); if (tadi < 1.6 && this.macet >= 1.6) { D.peristiwa(this, 'macet', `${this.P.judul} tersangkut`); if (!this.truk) { this.mundur = 1.7; this.macet = 0; this.setirTadi = o.setir || 1; } } }
    this.kemudi(x, y, vt, arah); if (this.stop > t && this.keras) { o.rem = 1; o.gas = 0; } if (this.buang > t && v > 4) { o.tangan = this.buang - t > .25; o.setir = jepit(o.setir + this.sisiBuang * .9, -m.spek.ATUR.putaran, m.spek.ATUR.putaran); }
  }
  langsung(q) { const { m, o } = this; m.gigi = q.mundur ? 'R' : 'D'; o.auto = true; o.laju = this.truk ? 1.5 : TANGAN; o.gas = q.gas; o.rem = q.rem; o.setir = -q.setir * (this.truk ? m.putaran : m.spek.ATUR.putaran); o.tangan = !!q.tangan; }

  // ---------- mengikuti atau mengejar
  kejarlah(t, lihat) {
    const { m, D, g } = this, q = D.cari(this.ikut), v = Math.max(0, m.v), lebih = this.P.patroli ? 1.35 : 1.15, maks = this.gaya.grip, siasat = this.siasat; let depan = -(g.jarak + this.setengah + q.setengah), sisi = 0, sabar = .7; if (siasat && this.s != null && (siasat.kena || siasat.potong || siasat.apa === 'pepet' && Math.abs(this.beda) < 2.2 && Math.abs(this.sampingan) > 1.3)) siasat.a.hasil ??= t;
    if (!siasat && g.posisi !== 'belakang') { depan = g.posisi === 'depan' ? g.jarak + this.setengah + q.setengah : 0; sisi = g.posisi === 'kiri' ? 1.25 : g.posisi === 'kanan' ? -1.25 : 0; if (q.truk || this.truk) sisi *= 1.3; }
    if (!siasat) sisi += this.tuju;
    if (siasat) { const e = t - siasat.t0, z = siasat.sisi; if (siasat.apa === 'pepet') { depan = -.3; sisi = 2.35 * z; } else if (siasat.apa === 'tabrak') { depan = 1; sabar = 1.1; if (siasat.kena) { depan = -9; if (t - siasat.kena > 2.5) this.siasat = null; } } else if (siasat.apa === 'pit') { depan = -2.9; sisi = 2.2 * z; const dekat = this.s != null && Math.abs(this.beda + 2.9) < 1.1 && Math.abs(this.sampingan - 2.2 * z) < .9; if (dekat) siasat.masuk ??= t; if (siasat.masuk) { if (siasat.kena && !siasat.panik) { siasat.panik = true; q.kaget = t + 1.3; q.sisiKaget = -z; } if (!siasat.kena || t - siasat.kena < .7) return [m.x + 5 * Math.cos(m.t - z * .55), m.y + 5 * Math.sin(m.t - z * .55), q.v + 2]; } if (siasat.kena || siasat.masuk && t - siasat.masuk > 2) { siasat.lepas ??= t; depan = -10; sisi = 0; if (t - siasat.lepas > 2) this.siasat = null; } } else if (siasat.apa === 'hadang') { depan = 13; sisi = 2.6 * z; sabar = 1.1; if (this.beda > 9.5 || siasat.potong) { siasat.potong ??= t; if (t - siasat.potong > .35) { const c = m.t - z * .9; return [m.x + 6 * Math.cos(c), m.y + 6 * Math.sin(c), Math.abs(v) < 3.5 && t - siasat.potong > 1.6 ? 0 : Math.max(0, 5 - (t - siasat.potong) * 2.4)]; } } } if (['pit', 'hadang', 'pepet'].includes(siasat.apa) && e > 6 && !siasat.masuk && !siasat.potong && this.beda < (siasat.apa === 'pepet' ? -2 : siasat.apa === 'pit' ? -4.2 : 0) && Math.abs(this.sampingan) < 1.5) { D.peristiwa(this, 'gagal', `${this.P.judul} tidak jadi ${siasat.apa}: jalannya terlalu sempit untuk menyalip ${q.P.judul}. Pakai jalan yang lebar, misalnya boulevard`); this.siasat = null; } if (e > 25) this.siasat = null; }
    // acuan = garis yang dipakai: jejak sasarannya, atau rencana jalannya kalau tempat kita di samping atau di depannya
    const jalan = (depan > -3.5) && !q.ikut && q.r?.arah === 1 && q.cara !== 'kendali' ? q.r.J : q.jejak, sq = jalan === q.jejak ? q.jejak.panjang : q.s; if (this.acuan !== jalan) { this.acuan = jalan; this.s = null; }
    const p = this.s == null ? jalan.cari(m.x, m.y) : jalan.cari(m.x, m.y, this.s), [, , arahnya] = jalan.di(p.s), dekat = p.jauh < 5 + Math.abs(sisi) && Math.abs(putar(arahnya - m.t)) < 1.2;
    if (!dekat && !this.nempel) { // belum sampai di garisnya: cari jalan ke sana
      if (!this.susul || t - this.susul.t > .9) { const a = rapat(m.x, m.y, 15), b = rapat(q.m.x, q.m.y, 15), J = a && b && rutekan([a.titik, b.titik], { arah: m.t, kiri: .6, awal: [m.x, m.y] }); this.susul = { t, J: J?.salah == null ? J : null, V: null, s: 0 }; if (this.susul.J) this.susul.V = this.susul.J.laju(maks, this.gaya.rem * .8, 60); }
      const S = this.susul; if (!S.J) { const [a, b] = q.tengah; return [a, b, this.jaga(Math.min(this.laju, 8))]; } S.s = S.J.cari(m.x, m.y, S.s, 3, 12).s; const [x, y] = S.J.di(S.s + lihat), d = Math.hypot(q.m.x - m.x, q.m.y - m.y); return [x, y, this.jaga(Math.min(this.laju * lebih, S.V[Math.round(S.s / S.J.d)] ?? 5, d < 25 ? Math.max(0, q.v) + Math.max(0, d + depan) * .5 : 99))]; }
    if (p.jauh > 14) { this.nempel = false; this.s = null; this.susul = null; return [m.x + 5 * Math.cos(m.t), m.y + 5 * Math.sin(m.t), v]; } this.nempel = true; this.s = p.s; this.beda = p.s - sq; this.sampingan = p.w; const sela = depan - this.beda;
    this.w += jepit(sisi - this.w, -.09, .09); let w = this.w; if (jalan === q.jejak && !siasat) w = this.w;
    let vt = Math.max(0, q.v) + jepit(sela * sabar, -9, 9); if (depan < 0 && sela < -1.5 && q.v < .5) vt = 0; if (siasat?.apa === 'tabrak' && !siasat.kena) vt = Math.max(vt, q.v + 4.5); if (siasat?.apa === 'pit' && siasat.masuk) vt = q.v + .8; let tajam = 0, batasnya = 99; for (let j = 0, n = 2 + v * v / 9; j <= n; j += 1.5) { const k = Math.abs(jalan.lengkung(Math.min(jalan.panjang, p.s + j))); if (j < lihat) tajam = Math.max(tajam, k); batasnya = Math.min(batasnya, Math.sqrt(cengkeram(maks, k) * G / (k + 1e-3) + 2 * 4.5 * j)); } lihat = Math.min(lihat, Math.max(3.4, 1 / (tajam + .01))); vt = Math.min(vt, Math.max(this.laju, q.v) * lebih + (this.P.patroli ? 3 : 1), batasnya);
    const s = p.s + lihat, batas = jalan.panjang; let [x, y, a] = jalan.di(Math.min(s, batas), w); if (s > batas) { const [qa, qb] = [Math.cos(q.m.t), Math.sin(q.m.t)]; x += (s - batas) * qa; y += (s - batas) * qb; }
    if (Math.abs(w) > .5 && !diJalan(x, y)) { for (let i = 0; i < 6 && !diJalan(x, y); i++) { w *= .8; [x, y] = jalan.di(Math.min(s, batas), w); } } return [x, y, this.jaga(vt, siasat || depan > -4 ? q : null)];
  }

  // ---------- aksi
  pemicu(t) {
    const { m, D } = this; for (const a of this.aksi) { if (a.sudah) continue; let ya = false; if (a.dekat) { const q = D.cari(a.dekat); ya = q && Math.hypot(q.tengah[0] - this.tengah[0], q.tengah[1] - this.tengah[1]) <= a.jarak; } else if (a.di) { const d = Math.hypot(a.di[0] - m.x, a.di[1] - m.y); ya = d < Math.max(4, Math.abs(m.v) * .3) || a.d != null && a.d < 14 && d > a.d; a.d = d; } else if (a.meter != null) ya = this.meter >= a.meter; else ya = t >= a.detik; if (!ya) continue; a.sudah = true; a.pada = t; this.lakukan(a, t); }
  }
  lakukan(a, t) {
    const { m, D } = this, z = a.arah === 'kanan' ? -1 : 1, gagal = p => D.peristiwa(this, 'gagal', `${this.P.judul}: ${p}`), catat = () => D.peristiwa(this, 'aksi', `${this.P.judul} ${a.lakukan.replace('_', ' ')}${a.arah ? ' ' + a.arah : ''}`); if ((a.lakukan !== 'belok' || a.ke) && (this.r || this.ikut || this.cara === 'kendali' || !['jalan', 'laju', 'geser', 'drift'].includes(a.lakukan))) catat(); // belok dicatat kalau jalannya memang ada
    const lepas = () => { this.stop = 0; this.berhentiTerus = this.keras = false; }; // perintah untuk bergerak membatalkan berhenti yang tadi
    if (['jalan', 'laju', 'geser', 'drift'].includes(a.lakukan) && !this.r && !this.ikut && this.cara !== 'kendali') { gagal(`tidak bisa ${a.lakukan}, karena tidak punya tujuan. Saran: pakai "lakukan": "ke" dengan tujuannya, atau tulis "ke" bersama "diam": true di geraknya`); return; }
    if (['jalan', 'laju', 'ke', 'langkah', 'putar_balik', 'donat', 'pepet', 'tabrak', 'pit', 'hadang'].includes(a.lakukan)) lepas();
    switch (a.lakukan) {
      case 'laju': this.laju = this.truk ? Math.min(a.laju, 16.7) : a.laju; this.berhentiTerus = false; if (a.laju > 62 / 3.6 && this.gaya.grip < .68 && !this.truk && !this.motor) { this.gaya = { ...GAYA.ngebut }; for (const r of this.ruas) r.V = r.J.laju(this.gaya.grip, this.gaya.rem * .8, 60, 0, this.truk ? 4 : 6.2); } break;
      case 'berhenti': case 'rem_mendadak': this.keras = a.lakukan === 'rem_mendadak'; if (a.selama) this.stop = t + a.selama; else { this.berhentiTerus = true; this.stop = this.keras ? 1e9 : t; } break;
      case 'jalan': this.stop = 0; this.berhentiTerus = false; if (a.laju) this.laju = a.laju; break;
      case 'ke': if (!this.kePeta(a.ke.titik)) gagal('tidak menemukan jalan ke sana'); break;
      case 'belok': { if (a.ke) { const r = this.cariBelok(z); if (!this.kePeta(a.ke.titik, r ? [{ titik: r }] : [])) gagal('tidak menemukan jalan ke sana'); } else { const r = this.cariBelok(z, true); if (r) { catat(); lepas(); } else { const j = this.r?.arah > 0 && this.cariBelok(z, false, 66), l = this.cariBelok(-z); gagal(`tidak jadi belok, tidak ada jalan ke ${a.arah} dalam 60 m di depannya${j ? `. Yang terdekat ${Math.round(j.f)} m di depan. Saran: tambah "maju": ${Math.round((this.g.maju || 0) + j.f - Math.max(28, m.v * 1.5))} di gerak ${this.id}, atau ganti pemicunya jadi "di": [${j.titik}] (baru sampai di situ sekitar detik ${Math.ceil(t + (j.f - 22) / Math.max(4, m.v))})` : l ? `. Yang ada di dekat situ jalan ke ${a.arah === 'kiri' ? 'kanan' : 'kiri'}` : '; pindahkan ke tempat lain, atau pakai "ke" dengan tujuan baru'}`); } } break; }
      case 'geser': this.tuju += z * a.sejauh; break;
      case 'langkah': this.ganti(langkahkan([m.x, m.y, m.t], a.langkah)); this.cara = 'langkah'; this.ikut = null; break;
      case 'klakson': this.klakson = t + (a.selama ?? .6); break;
      case 'sirine': this.sirine = a.nyala; break;
      case 'drift': this.buang = t + (a.selama ?? .9); this.sisiBuang = a.arah ? z : Math.sign(m.s) || 1; break;
      case 'kendali': this.man = { apa: 'kendali', sampai: t + (a.selama ?? 1), q: a }; break;
      case 'donat': this.man = { apa: 'donat', sampai: t + (a.selama ?? 4), z }; break;
      case 'putar_balik': if (this.truk) { gagal('truk gandeng tidak muat putar balik di jalan kampus'); break; } this.man = { apa: this.motor || this.sisiLega(true) < 8 ? 'tiga' : 'balik', tahap: 0, t0: t, z: a.arah ? z : this.sisiLega(), ke: a.ke }; break;
      default: { const s = a.siapa || this.ikut || this.g.sasaran || D.aktor.find(q => q !== this)?.id; if (!s) { gagal(`${a.lakukan} perlu sasaran`); break; } if (this.ikut !== s) { this.ikut = s; this.s = null; this.g = { ...this.g, sasaran: s, jarak: this.g.jarak ?? 6, posisi: 'belakang' }; } this.siasat = { apa: a.lakukan, t0: t, sisi: a.arah ? z : D.cari(s).sisiLega(), a }; a.sasaran = s; }
    }
  }
  sisiLega(jumlah) { const { m } = this; let a = 0, b = 0; while (a < 20 && diJalan(m.x - Math.sin(m.t) * (a + 1), m.y + Math.cos(m.t) * (a + 1))) a++; while (b < 20 && diJalan(m.x + Math.sin(m.t) * (b + 1), m.y - Math.cos(m.t) * (b + 1))) b++; return jumlah ? a + b : a >= b ? 1 : -1; }
  // simpang berikutnya ke sisi z (1 kiri, -1 kanan). pakai = langsung dijalani; kalau tidak, hanya titik sesudah beloknya
  cariBelok(z, pakai, dari = 0) {
    const { m } = this, a = rapat(m.x, m.y, 12); if (!a) return null; const acuan = this.r?.J, s0 = this.s || 0;
    const ujung = dari ? Math.min(260, (acuan?.panjang || 0) - s0) : 64; for (let f = dari || Math.max(4, m.v * .6); f <= ujung; f += 4) { const [x, y, t] = acuan && this.r.arah > 0 && s0 + f < acuan.panjang ? acuan.di(s0 + f) : [m.x + f * Math.cos(m.t), m.y + f * Math.sin(m.t), m.t], h = t + z * Math.PI / 2; for (const d of [60, 40, 26]) for (const miring of [0, -.45, .45]) { const c = h + miring; let ada = true; for (let i = 6; i <= Math.min(d, 24); i += 3) if (!rapat(x + Math.cos(c) * i, y + Math.sin(c) * i, 4)) { ada = false; break; } if (!ada) continue; const p = rapat(x + Math.cos(c) * d, y + Math.sin(c) * d, 7); if (!p) continue; const J = rutekan([a.titik, p.titik], { arah: m.t, kiri: this.truk ? .35 : 1, lebar: this.truk, badan: this.truk ? BADAN_TRUK : undefined, awal: [m.x, m.y] }); if (J.salah != null || J.panjang > (f + d) * 1.25 + 8 && !dari || Math.abs(putar(J.di(J.panjang - 2)[2] - h)) > 1) continue; if (pakai) { this.ganti([{ J, arah: 1, diam: 0 }]); this.cara = 'rute'; this.ikut = null; } if (dari) { const w = acuan.di(Math.max(s0 + 4, s0 + f - 22)); return { f, titik: [Math.round(w[0]), Math.round(w[1])] }; } return J.di(Math.min(J.panjang, f + 20)).slice(0, 2); } }
    return null;
  }
  manuver(t) {
    const { m, o, man: M, D } = this, maks = this.truk ? m.putaran : m.spek.ATUR.putaran; if (M.sampai && t > M.sampai) { this.man = null; if (this.cara === 'rute' && M.apa === 'donat') this.kePeta(this.r.J.di(this.r.J.panjang).slice(0, 2)); return; } o.auto = true; o.laju = 3.4; m.gigi = 'D';
    if (M.apa === 'kendali') return this.langsung(M.q); if (M.apa === 'donat') { const v = Math.hypot(m.v, m.vl); o.setir = M.z * maks; M.fase = v > 7 ? 1 : v < 4 ? 0 : M.fase; o.gas = M.fase ? .25 : 1; o.rem = 0; o.tangan = !!M.fase && Math.abs(m.w) < 1.9; return; }
    if (M.apa === 'tiga') { // jalannya sempit: maju-mundur sampai berbalik
      const L = m.spek.UKURAN.L, buntu = f => [-.75, 0, .75].some(w => { const x = m.x + f * Math.cos(m.t) - w * Math.sin(m.t), y = m.y + f * Math.sin(m.t) + w * Math.cos(m.t), p = D.K.petak(x, y); return p === 2 || p === 1 && D.K.padat(x, y, D.K.tinggiDasar(m.x, m.y)); }); o.laju = TANGAN; o.tangan = false; M.a ??= m.t; M.arah ??= 1; M.t1 ??= t; if (!M.pelan) { o.setir = m.s * .9; o.gas = 0; o.rem = .5; if (m.v < .4) M.pelan = true; return; }
      const putaran = Math.abs(putar(m.t - M.a)), v = m.v * M.arah; if (putaran > 2.5 || t - M.t0 > 22) { if (Math.abs(m.v) > .3 && M.arah < 0) { o.gas = 0; o.rem = 1; return; } this.man = null; if (!this.kePeta(M.ke?.titik || this.x0)) D.peristiwa(this, 'gagal', `${this.P.judul}: sesudah putar balik tidak menemukan jalan`); return; }
      if (M.ganti) { o.gas = 0; o.rem = 1; o.setir = -M.z * M.arah * maks; if (Math.abs(m.v) < .15 && Math.abs(m.s - o.setir) < .5) { M.ganti = false; M.arah *= -1; M.t1 = t; } return; } if (t - M.t1 > .5 && (buntu(M.arah > 0 ? L + 1.25 + v * .35 : -1.3 - v * .35) || t - M.t1 > 1.6 && Math.abs(m.v) < .2)) { M.ganti = true; }
      m.gigi = M.arah > 0 ? 'D' : 'R'; o.setir = M.z * M.arah * maks; o.gas = v < 1.8 ? .4 : 0; o.rem = v > 2.6 ? .3 : 0; return;
    }
    // putar balik: ambil laju, banting setir, tarik rem tangan sampai hampir berbalik, lalu balas
    const putaran = Math.abs(m.t - (M.a ?? m.t)), v = Math.max(0, m.v); if (M.tahap === 0) { if (v > 8.2 && v < 14 || t - M.t0 > 3) { M.tahap = 1; M.a = m.t; M.t1 = t; } else { const [x, y] = this.r ? this.r.J.di(this.s + 6) : [m.x + 6 * Math.cos(m.t), m.y + 6 * Math.sin(m.t)]; this.kemudi(x, y, 9.5); return; } }
    if (M.tahap === 1) { o.setir = M.z * maks; o.gas = 0; o.rem = 0; o.tangan = t - M.t1 > .18; if (putaran > 2.35 || t - M.t1 > 3 || v < .6 && t - M.t1 > .8) { M.tahap = 2; M.t2 = t; } return; }
    o.tangan = false; const sisa = Math.PI - putaran; o.setir = sisa > .25 && Math.abs(m.w) < 1 ? M.z * maks * .8 : 0; o.gas = Math.abs(m.w) > 1.6 ? 0 : .5; o.rem = 0; if (sisa < .3 && Math.abs(m.w) < .6 || t - M.t2 > 2.5) { this.man = null; const ke = M.ke?.titik || this.x0; if (!this.kePeta(ke)) D.peristiwa(this, 'gagal', `${this.P.judul}: sesudah putar balik tidak menemukan jalan`); }
  }
}

export class Adegan {
  // K = Tabrakan yang sudah memuat seluruh petanya, parkir = mobil parkir, pasang(daftar kotak) = cara memasang semuanya (dunia.js memakai caranya sendiri)
  constructor({ K, parkir = [], naskah, adegan, pasang = null }) {
    this.K = K; this.naskah = naskah; this.A = adegan; this.t = 0; this.n = 0; this.catatan = []; this.salah = []; this.aktor = Object.values(adegan.gerak).map(g => new Aktor(this, g, naskah.pemain[g.id])); this.rencanakan(); if (this.salah.length) return;
    for (const q of this.aktor) q.kini ||= { x: 0, y: 0, t: 0 }; this.benda = letakkanBenda(this); (pasang || (k => { K.pasang(parkir, this.kerucut); K.benda?.ulang(); K.mobil.push(...k); }))(this.aktor.flatMap(q => q.k), this.aktor, this.kerucut); K.mobil.push(...this.benda.flatMap(o => o.kotak || [])); K.basah = this.basah; for (const q of this.aktor) q.m.pegas(0, K);
  }
  cari(id) { return this.aktor.find(q => q.id === id); }
  peristiwa(q, jenis, teks, isi) { this.catatan.push({ t: this.t, siapa: q.id, jenis, teks, ...isi }); }
  rencanakan() {
    const salah = (q, pesan, saran) => this.salah.push({ di: `adegan[${this.A.no}].gerak.${q.id}`, pesan, ...(saran && { saran }) }), siap = new Set(), anak = q => this.aktor.filter(a => a.g.cara === 'ikut' && a.g.sasaran === q.id), panjang = q => Math.max(0, ...anak(q).filter(a => !a.g.dari && a.g.posisi === 'belakang').map(a => a.g.jarak + a.setengah + q.setengah + panjang(a)));
    const taruhlah = (q, J, s, v) => { const [x, y, t] = J.di(s); q.s = s; const h = q.g.hadap; let a = t; if (h && (q.cara === 'diam' || q.cara === 'kendali' || q.cara === 'langkah')) a = h.sudut ?? Math.atan2(h.titik[1] - y, h.titik[0] - x); q.pasang(x, y, a, q.g.diamDulu ? 0 : v); };
    const satu = q => {
      if (siap.has(q)) return; siap.add(q); const { g } = q; let P = g.dari && rapat(...g.dari.titik, 40); if (g.dari && !P) return salah(q, `titik ${JSON.stringify(g.dari.titik)} terlalu jauh dari jalan`, 'pilih titik di jalan, atau nama tempat');
      if (g.cara === 'rute') {
        const T = [P, ...g.lewat.map(l => rapat(...l.titik, 40)), rapat(...g.ke.titik, 40)]; if (T.some(p => !p)) return salah(q, 'salah satu tujuannya terlalu jauh dari jalan'); const J = rutekan(T.map(p => p.titik), { kiri: q.truk ? .35 : 1, lebar: q.truk, badan: q.truk ? BADAN_TRUK : undefined }); if (J.salah != null) return salah(q, `tidak ada jalan yang menyambung di ruas ke-${J.salah + 1}`); if (J.panjang < 5) return salah(q, 'tempat mulai dan tujuannya sama'); const maju = jepit(Math.max(g.maju, panjang(q)), 0, Math.max(0, J.panjang - 10)); if (maju > g.maju + .5) this.catatan.push({ t: 0, siapa: q.id, jenis: 'info', teks: `${q.P.judul} mulai ${Math.round(maju)} m lebih maju supaya pengikutnya muat di belakangnya` }); q.ganti([{ J, arah: 1, diam: 0 }], maju); taruhlah(q, J, maju, Math.min(q.laju, q.r.V[Math.round(maju / J.d)])); q.jejak = new Jejak(potong(J, 0, maju));
      } else if (g.cara === 'jalur') { const J = new Jalur(halus(g.jalur)); q.ganti([{ J, arah: 1, diam: 0 }]); taruhlah(q, J, 0, Math.min(q.laju, q.r.V[0])); }
      else if (g.cara === 'ikut') {
        const s = this.cari(g.sasaran); satu(s); if (!s.m) return; const f = -(g.jarak + q.setengah + s.setengah); if (P) { const b = rapat(s.m.x, s.m.y, 30), J = b && rutekan([P.titik, b.titik], { kiri: .6 }), t = g.hadap?.sudut ?? (g.hadap?.titik ? Math.atan2(g.hadap.titik[1] - P.titik[1], g.hadap.titik[0] - P.titik[0]) : J?.salah == null ? J.di(1)[2] : 0), v = g.diamDulu ? 0 : Math.min(q.laju, 8); q.pasang(...(J?.salah == null ? J.di(0).slice(0, 2) : P.titik), t, v); }
        else if (g.posisi === 'belakang') { const [x, y, t] = s.jejak.di(s.jejak.panjang + f); let v = s.v; for (let j = 0; j < 14; j++) v = Math.min(v, Math.sqrt(cengkeram(q.gaya.grip, s.jejak.lengkung(s.jejak.panjang + f + j)) * G / (Math.abs(s.jejak.lengkung(s.jejak.panjang + f + j)) + 1e-3) + 7 * j)); q.pasang(x, y, t, g.diamDulu ? 0 : v); q.nempel = true; } else { /* berdampingan: yang dipimpin dan yang mendampingi sama-sama minggir sedikit dari tengah */ const w = g.posisi === 'kiri' ? 1.25 : g.posisi === 'kanan' ? -1.25 : 0; if (w && !s.minggir) { s.minggir = true; s.tuju = s.w = -w; if (s.r) { const [x, y, t] = s.r.J.di(s.s, -w); s.pasang(x, y, t, s.v); } } const d = g.posisi === 'depan' ? -f : 0, J = s.r?.J, [x, y, t] = J ? J.di(s.s + d, w) : [s.m.x + d * Math.cos(s.m.t) - w * Math.sin(s.m.t), s.m.y + d * Math.sin(s.m.t) + w * Math.cos(s.m.t), s.m.t]; q.pasang(x, y, t, g.diamDulu ? 0 : s.v); q.w = w; } q.s = null;
      } else {
        let t = g.hadap?.sudut; const a = P.jauh > 6 ? P.titik : g.dari.titik; if (g.hadap?.titik) t = Math.atan2(g.hadap.titik[1] - a[1], g.hadap.titik[0] - a[0]); if (t == null) { /* menurut arah jalannya */ let d = 0; t = 0; for (let i = 0; i < 24; i++) { const h = i * Math.PI / 12; let n = 0; while (n < 30 && diJalan(a[0] + Math.cos(h) * n, a[1] + Math.sin(h) * n)) n++; if (n > d + .5) { d = n; t = h; } } } let [x, y] = a; if (g.maju) { x += Math.cos(t) * g.maju; y += Math.sin(t) * g.maju; }
        if (g.cara === 'langkah') q.ganti(langkahkan([x, y, t], g.langkah)); q.pasang(x, y, t, g.cara === 'diam' || g.diamDulu || g.cara === 'langkah' && q.r?.arah < 0 || q.r?.tunggu ? 0 : g.cara === 'kendali' ? 0 : Math.min(q.laju, q.r?.V[0] ?? 0));
      }
      if (q.m) q.jejak ||= new Jejak([[q.m.x - 40 * Math.cos(q.m.t), q.m.y - 40 * Math.sin(q.m.t)], [q.m.x, q.m.y]]);
    };
    for (const q of this.aktor) satu(q); if (this.salah.length) return;
    // hadap ke pemain lain baru bisa dihitung sesudah semuanya punya tempat
    for (const q of this.aktor) if (q.g.hadap?.pemain && q.cara === 'diam') { const s = this.cari(q.g.hadap.pemain); if (s) q.pasang(q.m.x, q.m.y, Math.atan2(s.m.y - q.m.y, s.m.x - q.m.x)); }
    // dua kendaraan di tempat yang sama: yang belakangan digeser sepanjang jalannya
    this.aktor.forEach((q, i) => { for (let n = 0; n < 12; n++) { const tindih = this.aktor.slice(0, i).find(b => { const [ax, ay] = q.tengah, [bx, by] = b.tengah, d = Math.hypot(ax - bx, ay - by), samping = Math.abs((by - ay) * Math.cos(q.m.t) - (bx - ax) * Math.sin(q.m.t)), aman = q.setengah + b.setengah + .6; return d < aman && samping < 2.2; }); if (!tindih) return; if (q.cara === 'rute' && q.s + 6 < q.r.J.panjang - 10) { taruhlah(q, q.r.J, q.s + 4, Math.min(q.laju, q.r.V[0])); q.jejak = new Jejak(potong(q.r.J, 0, q.s)); } else if (q.cara === 'diam') { const c = q.m.t; let x = q.m.x - 3 * Math.cos(c), y = q.m.y - 3 * Math.sin(c); q.pasang(x, y, c, 0); } else { this.catatan.push({ t: 0, siapa: q.id, jenis: 'tindih', teks: `${q.P.judul} dan ${tindih.P.judul} mulai di tempat yang sama` }); return; } if (!n) this.catatan.push({ t: 0, siapa: q.id, jenis: 'info', teks: `${q.P.judul} digeser sedikit supaya tidak menumpuk dengan ${tindih.P.judul}` }); } });
  }
  // satu langkah fisika
  langkah() {
    const { K, aktor } = this, h = LANGKAH; for (const [i, q] of aktor.entries()) {
      q.ambil(); if (this.n % PIKIR === 0) q.pikir(this.t); const { m } = q, x = m.x, y = m.y; m.satu(h, q.o, K); let b; const lain = K.mobil.filter(k => k.aktor !== q);
      if (q.truk) { const semua = K.mobil; K.mobil = lain; try { b = K.tumbuk(m, h); } finally { K.mobil = semua; } } else b = K.tumbuk(m, h, lain, i === 0); q.taruh(); q.meter += Math.hypot(m.x - x, m.y - y); q.jejak.tambah(m.x, m.y); if (K.kerucut.length) K.senggol(m);
      if (b && b.laju > .6 && this.t - (q.kenaTadi ?? -9) > .7) { q.kenaTadi = this.t; const s = b.benda?.aktor, sengaja = [q, s].some(a => a?.siasat); this.peristiwa(q, 'tabrakan', `${q.P.judul} ${s ? 'menabrak ' + s.P.judul : b.benda?.film ? 'menabrak ' + b.benda.film : b.jenis === 'mobil' ? 'menabrak mobil parkir' : 'menabrak benda di pinggir jalan'} (${Math.round(b.laju * 3.6)} km/jam)`, { dengan: s?.id || b.jenis, laju: b.laju, hentak: b.hentak, sengaja }); } if (b?.benda?.aktor && q.siasat && b.benda.aktor.id === q.ikut && (q.siasat.apa !== 'pit' || q.siasat.masuk)) q.siasat.kena ??= this.t;
      if (b?.benda?.aktor?.siasat && b.benda.aktor.ikut === q.id) b.benda.aktor.siasat.kena ??= this.t;
      if (!Number.isFinite(m.x + m.y + m.t)) throw Error(`hitungan gerak ${q.P.judul} rusak`); if ((m.terguling || m.jatuh) && !q.roboh) { q.roboh = true; this.peristiwa(q, 'jatuh', `${q.P.judul} ${q.truk ? 'terguling' : 'jatuh'}`); } q.lalu = q.kini; q.kini = q.potret();
    }
    K.gerakkan(h); this.n++; this.t = this.n * h;
  }
  // keadaan semua kendaraan sekarang, untuk kamera dan pemeriksaan
  potret() { const o = {}; for (const q of this.aktor) { const { m } = q, [cx, cy] = q.tengah; o[q.id] = { x: cx, y: cy, z: q.truk ? m.z ?? 0 : (m.ban[0] + m.ban[1] + m.ban[2] + m.ban[3]) / 4, t: q.truk ? m.t - m.bengkok / 2 : m.t, v: m.v, vl: m.vl, rem: m.rem > .1, panjang: q.setengah * 2, rpm: m.rpm, gas: m.gas, no: m.no, pindah: q.truk ? m.jedaGigi > 0 : m.tPindah > 0, niat: m.niat || 0, gigi: m.gigi, selip: m.selip || 0, lunak: m.jenis?.length ? m.jenis.reduce((a, j) => a + (j?.lunak || 0), 0) / m.jenis.length : 0, sirine: q.sirine && q.P.patroli, klakson: q.klakson > this.t }; } return o; }
}
const potong = (J, a, b) => { const o = []; if (b - a < 40) { const [x, y, t] = J.di(a), d = 40 - (b - a); for (let i = d; i > 0; i -= 2) o.push([x - i * Math.cos(t), y - i * Math.sin(t)]); } for (let s = a; s < b; s += .5) o.push(J.di(s).slice(0, 2)); o.push(J.di(b).slice(0, 2)); return o; };
// titik buatan tangan jadi lengkungan halus yang melewatinya (Catmull-Rom)
const halus = T => { const o = [], p = i => T[jepit(i, 0, T.length - 1)]; for (let i = 0; i < T.length - 1; i++) { const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1)); for (let j = 0; j < n; j++) { const q = j / n; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * q + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * q * q + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * q ** 3))); } } o.push(T.at(-1).slice(0, 2)); return o; };
// jalankan seluruh adegan tanpa gambar. Hasil: letak tiap kendaraan CATAT kali per detik, dan peristiwanya
export function rekamAdegan(D, lama = D.A.lama) { const R = [D.potret()], tiap = Math.round(1 / LANGKAH / CATAT), n = Math.ceil(lama / LANGKAH); for (let i = 1; i <= n + tiap * 2; i++) { D.langkah(); if (i % tiap === 0) R.push(D.potret()); } return { R, catatan: D.catatan, lama, aktor: Object.fromEntries(D.aktor.map(q => [q.id, { sampai: q.sampai, meter: q.meter, aksi: q.aksi.map(a => ({ lakukan: a.lakukan, pada: a.pada ?? null, hasil: a.hasil ?? null, sasaran: a.sasaran ?? null })) }])) }; }
