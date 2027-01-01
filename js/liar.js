// Sopir liar: lawan balapan tingkat Jago. Menyetirnya tetap Sopir (bot.js) dan mobilnya tetap tidak ditambah apa-apa. Yang ditambah kelakuannya, supaya jadi yang pertama dengan cara apa pun:
//   pit      = menyenggol buntut mobil di depannya dari samping supaya melintir
//   serempet = sudah bersebelahan dan di sisi sana ada pohon, tiang, atau tembok: didorong ke situ
//   seruduk  = di depan tikungan: remnya diinjak belakangan, pojok belakang korban ditabrak selagi ia mengerem
//   tutup    = ada yang mau menyalip dari belakang: jalurnya ditutup
//   jturn    = menghadap ke belakang: mundur kencang (itu arah balapannya), banting setir, langsung ke D
//   putar    = terlempar menghadap ke belakang tapi masih melaju: putar balik rem tangan
// Yang dikirim cuma setir, gas, rem, tuas, dan gigi. Yang membuat korbannya melintir cuma benturan dan ban (tabrak.js, gerak.js). Ujinya node uji/liar.mjs
import { Sopir } from './bot.js'; import { ATUR } from './gerak.js'; import { lengkung } from './patroli-mata.js';
const G = ATUR.g, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), putar = a => Math.atan2(Math.sin(a), Math.cos(a));
export const LIAR = { mulai: 90 /* m pertama (sampai keluar tikungan basemen) belum ada yang menyerang, semuanya antre: di situ cuma muat satu mobil */, laju: 6 /* m/s: yang lebih pelan dari ini tidak diserang */, jauh: 12 /* m, mulai mengincar */, ampun: 7 /* detik korban yang baru kena tidak diserang lagi, oleh siapa pun */, jeda: 2.5 /* detik antar percobaan satu sopir */, seruduk: 3 /* m/s lebih cepat dari korbannya waktu menyeruduk */ };
// tenaga hantaman, disetel di lapangan kosong: pit dan dorong = g ke arah korban, maks = g totalnya, lama = detik, buntut = letak yang dijaga selagi mendorong
export const SETEL = { pit: 1.2, dorong: .9, maks: 1.15, lama: 2.4, buntut: -3.4, ikut: 2.5 };
const DI_BUNTUT = -3.1;  // letak as belakang penyerang dari as belakang korban: bemper depannya setengah meter lewat roda belakang korban (sama dengan patroli.js)

export class SopirLiar extends Sopir {
  constructor(...a) { super(...a); this.serang = null; this.man = null; this.jeda = 0; this.hitung = { pit: 0, serempet: 0, seruduk: 0, tutup: 0, jturn: 0, putar: 0 }; this.menutup = false; }
  // mata = buatMata(K), halang = [x, y, ...] tepi benda yang tidak ada di peta (pembatas), t = jam balapan. Diisi balap.js sebelum pikir()
  lihat(mata, halang, t) { this.mata = mata; this.halang = halang; this.t = t; }
  lepas() { this.serang = this.man = this.incar = null; this.jeda = LIAR.jeda; this.o.tangan = false; }
  pikir(m, aku, lain, h, semangat = 1) {
    const { o } = this; o.tangan = false; this.incar = null; this.jeda = Math.max(0, this.jeda - h); if (!this.mata || aku.tamat || aku.jauh || m.spek.id === 'motor' /* motor yang menyenggol jatuh sendiri */) { this.serang = this.man = null; return super.pikir(m, aku, lain, h, semangat); }
    const arah = putar(this.J.arah(aku.f) - m.t); if (this.man || this.berputar(m, arah, lain)) { const r = this.jalankan(m, h); if (r) return r; }
    // jalan menyempit sampai cuma muat satu mobil (mulut basemen): tidak menyerang, dan yang di belakang mengalah sebelum sampai di situ. Berebut masuk berarti semuanya terkunci
    const mulai = aku.f * this.J.d > LIAR.mulai, sempit = !mulai || this.menyempit(aku.f, 5 + Math.max(0, m.v) * 1.3); if (sempit && this.serang) this.lepas(); if (this.macet > .55 && !this.mundur && Math.abs(m.v) < .5) this.macet = 1.31; // lebih cepat sadar tersangkut daripada sopir biasa
    const baru = !sempit && !this.serang && !this.jeda && !this.mundur && Math.abs(arah) < .6 ? this.pilih(m, aku, lain) : null;
    if (this.serang) { if (this.hantam(m, h)) return o; } else if (baru?.dekat) { this.serang = baru; this.hitung[baru.id]++; if (this.hantam(m, h)) return o; }
    if (baru?.tubruk) { const g = baru.incar.q.m; if (this.tb !== undefined && m.tBentur > this.tb && Math.hypot(g.x - m.x, g.y - m.y) < 6) { baru.incar.q.ampunSampai = this.t + LIAR.ampun; this.jeda = LIAR.jeda; this.hitung.seruduk++; } } this.tb = m.tBentur;
    this.tadi = !!baru && !baru.tubruk; if (baru && !baru.dekat) this.incar = baru.incar; else if (sempit || this.lengkungJalan(aku.f, 2 + Math.max(0, m.v)) > .045) this.antre(m, aku, lain); /* di tikungan tajam tidak menyalip dari luar: menempel di garis balap, menunggu keluar tikungan */ else this.tutup(m, aku, lain);
    // menyalip dari luar di tikungan: lengkungnya lebih tajam dari garis balap, jadi lebih pelan secukupnya
    const luar = Math.abs(aku.w - this.J.di(this.J.garis, aku.f)) - .8, nikung = luar > 0 && this.lengkungJalan(aku.f, 3 + Math.max(0, m.v)) > .035;
    const r = super.pikir(m, aku, lain, h, semangat * (nikung ? 1 - Math.min(.18, luar * .1) : 1)); const tikung = Math.abs(m.aSamping || 0) / G; if (!this.mundur) this.hindar(m); o.rem *= 1 - .6 * jepit((tikung - .3) / .4, 0, 1); /* rem penuh sambil menikung = hidungnya melebar ke luar jalan */ return r;
  }

  // ---------- memilih korban. Letak penyerang dilihat dari korbannya: depan = sejauh apa di depan as belakangnya, sisi = + kiri
  letak(m, g) { const c = Math.cos(g.t), s = Math.sin(g.t), dx = m.x - g.x, dy = m.y - g.y; return { c, s, depan: dx * c + dy * s, sisi: dy * c - dx * s, searah: Math.cos(m.t - g.t) }; }
  // ada pohon, tiang, atau tembok di samping korban, di sisi yang jauh dari penyerang (w = sisi penyerang)
  adaKeras(g, c, s, w) { return this.mata.ada(g.x, g.y, c, s, 3 + g.v * .25, 6 + g.v * 1.1, w > 0 ? -3.6 : 1, w > 0 ? -1 : 3.6, this.halang); }
  lega(g, c, s, w) { return !this.mata.ada(g.x, g.y, c, s, -6, 6, w > 0 ? 1 : -2.95, w > 0 ? 2.95 : -1, this.halang); }
  // jalan lurus selebar badan dari mobilnya ke titik itu kosong, dan 4 meter sesudahnya juga
  kosong(m, x, y) { const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy) || 1; return d < 2 || !this.mata.ada(m.x, m.y, dx / d, dy / d, 1, d + 4, -1.05, 1.05, this.halang); }
  // motor tidak pernah sengaja disenggol: sekali kena pengendaranya jatuh
  pilih(m, aku, lain) {
    let terbaik = null, jarak = 1e9; const tenang = this.lengkungJalan(aku.f, 6 + Math.max(0, m.v) * 1.8) < (this.tadi ? .055 : .035); for (const q of lain) { const g = q.m; if (!g || q.tamat || q.jauh || g.spek.id === 'motor' || g.v < LIAR.laju || (q.ampunSampai || 0) > this.t) continue; const d = Math.hypot(g.x - m.x, g.y - m.y); if (d > LIAR.jauh || d > jarak) continue;
      const L = this.letak(m, g), { c, s, depan, sisi, searah } = L; if (searah < .9 || depan > 2.2 || Math.abs(g.vl) > 2.5) continue;
      const beda = m.v - g.v, w = Math.abs(sisi) > .5 ? Math.sign(sisi) : this.lega(g, c, s, 1) ? 1 : -1, rapat = Math.abs(sisi) > 1.5 && Math.abs(sisi) < 2.9;
      if (rapat && depan > -2.4 && Math.abs(beda) < 5 && this.adaKeras(g, c, s, w)) { terbaik = { id: 'serempet', q, w, lama: 0, dekat: true }; jarak = d; continue; }
      if (rapat && depan > DI_BUNTUT - 1 && depan < DI_BUNTUT + 1.3 && beda > -1.5 && beda < 6 && searah > .96) { terbaik = { id: 'pit', q, w, lama: 0, dekat: true }; jarak = d; continue; }
      if (depan > -1.4) continue;  // sudah hampir lewat: salip saja
      // mau menikung: tidak sempat ke samping. Remnya diinjak belakangan dan pojok belakang korban diseruduk selagi ban belakangnya ringan. Lajunya tetap dibatasi tikungannya sendiri
      const seruduk = w => ({ dekat: false, tubruk: true, incar: { q, w: q.w + (Math.abs(sisi) > .3 ? Math.sign(sisi) : w) * .9, vt: g.v + LIAR.seruduk } }); if (!tenang) { if (depan > -9) { terbaik = seruduk(1); jarak = d; } continue; }
      // belum sampai: merapat ke samping buntutnya dulu, di sisi yang muat
      const muat = w => this.lega(g, c, s, w) && this.kosong(m, g.x + DI_BUNTUT * c - w * 2 * s, g.y + DI_BUNTUT * s + w * 2 * c), sini = muat(w) ? w : muat(-w) ? -w : 0; if (!sini) { if (depan > -9) { terbaik = seruduk(1); jarak = d; } continue; } const galat = DI_BUNTUT - depan; terbaik = { dekat: false, incar: { q, berani: .6, w: q.w + sini * 2, vt: depan < -5.2 && depan > -8 && sisi * sini < 1.4 ? g.v + .8 : g.v + jepit(galat * .9 + .8, 0, 9) } }; jarak = d; }
    return terbaik;
  }
  // jalan di depannya sendiri kosong sejauh itu kalau setirnya dibanting ke sana
  aman(m, k, jauh) { const S = m.spek; return lengkung(this.mata.depan(m, 14, this.halang, 6), k, 14, S.UKURAN.L + S.UKURAN.depan, S.UKURAN.W / 2 + .08) >= jauh; }
  // mata: lengkungan setir yang mau dipakai diuji dulu. Ada benda keras dalam .8 detik di depan = dipilih lengkungan lain yang paling lega dan paling dekat dengan maunya, dan remnya diinjak kalau tetap tidak cukup (cara patroli.js, disederhanakan)
  hindar(m) {
    const { o } = this, S = m.spek, U = S.UKURAN, v = m.v; if (v < 4) return; const jauh = 2 + v * .8, P = this.mata.depan(m, jauh, this.halang, 5); if (!P.length) return; const A = U.L + U.depan, b = U.W / 2 + .1, T = Math.tan(S.MENTOK), P0 = S.ATUR.putaran, selip = .003 * v * v, keK = s => Math.atan(T * s / P0) / (U.L + selip), k = keK(o.setir), kini = lengkung(P, k, jauh, A, b); if (kini > jauh - .1) return;
    const M = Math.min(.2, .7 * G / Math.max(9, v * v)), nilai = (c, z) => Math.abs(z - k) / M * .5 + (1 - c / jauh) * 3; let n = nilai(kini, k), z0 = k, lega = kini; for (let i = -6; i <= 6; i++) { const z = M * i * Math.abs(i) / 36, c = lengkung(P, z, jauh, A, b), e = nilai(c, z); if (e < n) { n = e; z0 = z; lega = c; } }
    if (z0 !== k) o.setir = jepit(P0 * Math.tan(jepit(z0 * (U.L + selip), -S.MENTOK, S.MENTOK)) / T, -P0, P0); const boleh = Math.sqrt(2 * 6 * Math.max(0, lega - .5)) + 1; if (lega < jauh - .1 && v > boleh) { o.gas = 0; o.rem = Math.max(o.rem, jepit((v - boleh) * .25, .2, 1)); } this.hitung.hindar = (this.hitung.hindar || 0) + 1;
  }
  hantam(m, h) {
    const { o, serang: a } = this, g = a.q.m, v = Math.max(1, m.v), { depan, sisi, searah } = this.letak(m, g), serempet = a.id === 'serempet'; a.lama += h;
    const batal = () => { this.serang = null; this.jeda = LIAR.jeda; return false; }, kena = Math.abs(putar(g.t - (a.t0 ??= g.t))) > .5 || Math.abs(Math.atan2(g.vl, Math.max(1, g.v))) > .35;
    if (m.tBentur > (a.bm ?? m.tBentur) || g.tBentur > (a.bg ?? g.tBentur)) a.q.ampunSampai = this.t + LIAR.ampun; a.bm = m.tBentur; a.bg = g.tBentur;  // tBentur cuma naik waktu ada benturan baru
    if (kena || a.lama > (serempet ? 1.3 : SETEL.lama) || depan < -7 || depan > 3.4 || sisi * a.w < .8 || Math.abs(sisi) > 3.6 || searah < .75 || Math.abs(m.vl) > 3 || g.v < 3) return batal();
    // korbannya sedang menikung: lengkungannya diikuti, lalu ditambah ke arahnya. Totalnya tidak lebih dari yang sanggup ditahan ban
    const V = Math.max(36, v * v), maks = SETEL.maks * G / V, k = jepit(g.w / Math.max(3, g.v) - a.w * (serempet ? SETEL.dorong : SETEL.pit) * G / V, -maks, maks); if (!this.aman(m, k, Math.min(11, v * (serempet ? .4 : .5)))) return batal();
    const S = m.spek; o.setir = jepit(S.ATUR.putaran * Math.tan(jepit(S.UKURAN.L * k + .003 * v * v * k, -S.MENTOK, S.MENTOK)) / Math.tan(S.MENTOK), -S.ATUR.putaran, S.ATUR.putaran); o.laju = 2.6; const galat = (serempet ? -.4 : SETEL.buntut) - depan, kurang = g.v + jepit(galat * SETEL.ikut, -3, 3) - v; /* lajunya disamakan: kalau kelewatan, yang terdorong tengah badannya dan ia cuma bergeser */ o.gas = jepit(.5 + kurang * .6, 0, 1); o.rem = kurang < -1 ? jepit(-kurang * .12, 0, .5) : 0; m.gigi = 'D'; return true;
  }
  // memimpin dan ada yang menempel di belakang: geser ke depan hidungnya. Cuma di jalan yang cukup lurus, dan tidak kalau ia sudah di samping
  tutup(m, aku, lain) {
    const { J } = this, n = J.n; let q = null, dekat = 14; for (const r of lain) { const d = (((aku.f - r.f) % n + n * 1.5) % n - n / 2) * J.d; if (d > 5.2 && d < dekat && r.m?.spek.id !== 'motor' && r.v > m.v - .5 && !r.tamat && !r.jauh) { dekat = d; q = r; } } let lurus = m.v > 7; for (let i = 0; lurus && i < 7; i++) if (Math.abs(J.di(J.k, aku.f + i * v2(m) / J.d)) > .02) lurus = false;
    if (q && lurus && Math.abs(q.w - aku.w) < 2.6) { if (!this.menutup) this.hitung.tutup++; this.menutup = true; this.incar = { q, w: aku.w + jepit(q.w - aku.w, -1.1, 1.1), vt: Infinity }; } else this.menutup = false;
  }

  lengkungJalan(f, jauh) { const { J } = this; let k = 0; for (let s = 0; s <= jauh; s += J.d) k = Math.max(k, Math.abs(J.di(J.k, f + s / J.d))); return k; }
  // aspalnya sempit dan di kiri kanannya benda keras. Yang pinggirnya cuma rumput tetap bisa dipakai berdua
  menyempit(f, jauh) { const { J } = this, n = J.n; for (let s = 0; s <= jauh; s += J.d) { const i = ((Math.round(f + s / J.d)) % n + n) % n; if (J.kiri[i] + J.kanan[i] < 4.9 && this.lebarBebas(i) < 4.9) return true; } return false; }
  lebarBebas(i) { const L = this.J.bebas ||= new Map(); let q = L.get(i); if (q !== undefined) return q; const [x, y] = this.J.titik(i, 0), t = this.J.arah(i), c = Math.cos(t), s = Math.sin(t); q = 0; for (const g of [-1, 1]) { let w = 1.2; while (w < 3.6 && !this.mata.ada(x, y, c, s, -1.3, 1.3, g > 0 ? w : -w - .2, g > 0 ? w + .2 : -w, this.halang)) w += .2; q += w; } L.set(i, q); return q; }
  antre(m, aku, lain) {
    const { J } = this, n = J.n, P = m.spek.UKURAN.P; let vt = Infinity; for (const r of lain) { if (Math.abs(r.v) <= 1) continue; /* yang berhenti dikitari seperti biasa */ const d = (((r.f - aku.f) % n + n * 1.5) % n - n / 2) * J.d; if (d <= .3 || d > P + 28) continue; const sela = d - P - 1; vt = Math.min(vt, sela > 0 ? Math.sqrt(Math.max(0, r.v) ** 2 + 2 * 4 * sela) : Math.max(d < P ? 1.5 : 0, r.v + sela * .9)); }
    this.incar = { q: null, w: null, vt, antre: true };  // garisnya tetap garis balap: menghindar ke samping di tikungan basemen berakhir di tembok
  }

  // ---------- menghadap ke belakang sesudah terlempar. Tempatnya harus lega dulu; kalau tidak, memutar biasa (bot.js)
  lapang(m, lain, f0, f1, w0, w1) { const c = Math.cos(m.t), s = Math.sin(m.t); for (const { m: g } of lain) { if (!g) continue; const f = (g.x - m.x) * c + (g.y - m.y) * s, w = (g.y - m.y) * c - (g.x - m.x) * s; if (f > f0 - 3 && f < f1 + 3 && w > w0 - 1.2 && w < w1 + 1.2) return false; } return !this.mata.ada(m.x, m.y, c, s, f0, f1, w0, w1, this.halang); }
  berputar(m, arah, lain) {
    if (Math.abs(arah) < 2.2 || this.mundur > 0 || this.jedaMan > this.t || Math.abs(m.w) > 1) return false; const a = Math.sign(arah), mulai = (id, w) => { this.serang = null; this.man = { id, w, tahap: 1, lama: 0, umur: 0, t0: m.t, tuju: m.t + arah }; this.hitung[id]++; return true; };
    if (m.v > 6.5) { for (const w of [a, -a]) if (this.lapang(m, lain, 2, m.v * .45 + 9, Math.min(w * 5.5, -w * 2), Math.max(w * 5.5, -w * 2))) return mulai('putar', w); }
    else if (m.v < 3) for (const w of [a, -a]) if (this.lapang(m, lain, -19, 2, -1.3, 1.3) && this.lapang(m, lain, -19, -8, Math.min(w * 2.9, -w * 1.4), Math.max(w * 2.9, -w * 1.4))) return mulai('jturn', w);
    return false;
  }
  // teknik dan waktunya sama dengan patroli.js
  jalankan(m, h) {
    const { o, man } = this, S = m.spek, w = man.w, sudah = putar(m.t - man.t0), sisa = putar(man.tuju - m.t), luncur = Math.atan2(m.vl + m.w * S.BADAN.b, Math.max(1, Math.abs(m.v)) * (Math.sign(m.v) || 1)), ke = n => { man.tahap = n; man.lama = 0; }, selesai = () => { this.man = null; this.jedaMan = this.t + 1.5; this.macet = 0; o.tangan = false; m.gigi = 'D'; return null; };
    man.lama += h; man.umur += h; this.macet = 0; Object.assign(o, { gas: 0, rem: 0, tangan: false, laju: 2.6, setir: 0 });
    if (man.id === 'putar') { m.gigi = 'D';
      if (man.tahap === 1) { if (m.v > 12.5) o.rem = .8; else ke(2); }
      if (man.tahap === 2) { o.setir = w * .8; o.tangan = man.lama > .12; if (man.lama > .3 && w * sisa < Math.abs(m.w) * .33 && w * sisa > -1.5 && Math.abs(sudah) > 1 || man.lama > 1.9) ke(3); }
      if (man.tahap === 3) { o.setir = jepit(sisa * 1.2, -1, 1); if (man.lama > .25 && (Math.abs(m.w) < 1.2 || m.v < -1)) ke(4); }
      if (man.tahap === 4) { o.setir = (m.v < 0 ? -1 : 1) * jepit(sisa * 1.5 - m.w * .2, -.7, .7); o.gas = .8; if (m.v > 4.5) return selesai(); }
    } else {
      if (man.tahap === 1) { m.gigi = m.v > .5 ? 'D' : 'R'; if (m.v > .5) o.rem = 1; else { o.gas = 1; o.setir = sudah * 3; } if (-m.v > 7.6) ke(2); else if (man.lama > 4.5) return selesai(); }
      if (man.tahap === 2) { m.gigi = 'R'; o.setir = w * S.ATUR.putaran; if (Math.abs(sudah) > 1.4) ke(3); else if (man.lama > 2) return selesai(); }
      if (man.tahap === 3) { if (man.lama > .17) m.gigi = 'D'; o.setir = w * S.ATUR.putaran * .2; if (man.lama > .35) ke(4); }
      if (man.tahap === 4) { m.gigi = 'D'; o.setir = m.v > 1 ? S.ATUR.putaran * Math.tan(jepit(luncur - m.w * .1 + (Math.abs(m.w) < .6 ? sisa * .5 : 0), -.6, .6)) / Math.tan(S.MENTOK) : 0; o.gas = .8; if (m.v > 4.5) return selesai(); }
    }
    if (man.umur > 8 || man.tahap > 1 && man.umur > 1.2 && Math.hypot(m.v, m.vl) < .3 && (man.diam = (man.diam || 0) + h) > .5) return selesai(); return o;
  }
}
const v2 = m => Math.max(2, m.v * .25);  // jarak antar titik yang dilihat waktu menutup jalur
// tepi benda padat yang tidak ada di peta (pembatas plastik) sebagai titik tiap setengah meter
export const tepiHalang = daftar => { const o = []; for (const b of daftar) { const n = Math.ceil(b.p * 4); for (let i = 0; i <= n; i++) for (const g of [-1, 1]) { const f = -b.p + 2 * b.p * i / n; o.push(b.x + f * b.c - g * b.l * b.s, b.y + f * b.s + g * b.l * b.c); } } return o; };
