// Sopir bot untuk balapan. Mobilnya kelas Mobil yang sama persis dengan mobil pemain (gerak.js): mesin, ban, berat, dan remnya tidak ditambah apa-apa.
// Yang membedakan lawan hanya sopirnya: seberapa dekat ke batas ban ia berani, seberapa awal ia mengerem, dan seberapa rapi garisnya. Tangannya memutar setir paling cepat TANGAN, sama dengan orang.
import { tinggiTanah } from './landai.js'; import { ATUR, TANGAN, setirMaks } from './gerak.js';
const G = ATUR.g, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), putar = a => Math.atan2(Math.sin(a), Math.cos(a)), lembut = q => { q = jepit(q, 0, 1); return q * q * (3 - 2 * q); };
const LEBAR = 1.95;  // jarak samping antar tengah mobil waktu menyalip

// ---------- lintasan dari sirkuit.js. Letak di lintasan dihitung dalam nomor titik (pecahan), w = meter ke kiri dari garis tengah
export class Lintasan {
  constructor(S) {
    const T = S.titik, n = this.n = T.length / 5, F = () => new Float32Array(n), ke = i => (i + n) % n; this.d = S.jarak; this.panjang = n * S.jarak;
    const X = this.x = F(), Y = this.y = F(), L = this.kiri = F(), R = this.kanan = F(), E = this.garis = F(), NX = this.nx = F(), NY = this.ny = F(); this.k = F(); this.ds = F();
    for (let i = 0; i < n; i++) [X[i], Y[i], L[i], R[i], E[i]] = T.slice(i * 5, i * 5 + 5).map(v => v / 100); 
    for (let i = 0; i < n; i++) { const a = ke(i - 1), b = ke(i + 1), d = Math.hypot(X[b] - X[a], Y[b] - Y[a]); NX[i] = -(Y[b] - Y[a]) / d; NY[i] = (X[b] - X[a]) / d; }
    this.z = Float32Array.from(S.tinggi, (v, i) => v / 100 + tinggiTanah(X[i] + NX[i] * E[i], Y[i] + NY[i] * E[i]));  // S.tinggi dari tanah datar
    // kelengkungan garis balap dari titik yang berjarak 5 m, dan panjang ruasnya
    const px = i => X[i] + NX[i] * E[i], py = i => Y[i] + NY[i] * E[i]; for (let i = 0; i < n; i++) { const a = ke(i - 2), b = ke(i + 2), j = ke(i + 1), ax = px(i) - px(a), ay = py(i) - py(a), bx = px(b) - px(i), by = py(b) - py(i), c = Math.hypot(bx + ax, by + ay); this.k[i] = 2 * (ax * by - ay * bx) / (Math.hypot(ax, ay) * Math.hypot(bx, by) * c); this.ds[i] = Math.hypot(px(j) - px(i), py(j) - py(i)); }
  }
  di(L, f) { const n = this.n; f = (f % n + n) % n; const i = Math.floor(f), q = f - i; return L[i] + (L[(i + 1) % n] - L[i]) * q; }
  titik(f, w) { return [this.di(this.x, f) + this.di(this.nx, f) * w, this.di(this.y, f) + this.di(this.ny, f) * w]; }
  arah(f) { return Math.atan2(-this.di(this.nx, f), this.di(this.ny, f)); }
  // titik lintasan terdekat di sekitar letak terakhirnya. Hanya sekitarnya yang dicari, jadi memotong jauh lewat lapangan tidak dihitung maju
  cari(f0, x, y) {
    const { n } = this, X = this.x, Y = this.y; let q = 1e9, f = f0, w = 0; for (let j = Math.floor(f0) - 6, akhir = j + 17; j < akhir; j++) { const a = (j % n + n) % n, b = (a + 1) % n, u = X[b] - X[a], v = Y[b] - Y[a], l = u * u + v * v, t = jepit(((x - X[a]) * u + (y - Y[a]) * v) / l, 0, 1), dx = x - X[a] - u * t, dy = y - Y[a] - v * t, d = dx * dx + dy * dy; if (d < q) { q = d; f = j + t; w = Math.sign(u * dy - v * dx) * Math.sqrt(d); } }
    return { f, w };
  }
  // laju tercepat di tiap titik garis balap kalau ban dipakai sampai grip (g) dan remnya sekian (m/s2): dihitung mundur dari tiap tikungan
  // Di tikungan patah (jari-jari di bawah 12 m) setirnya hampir mentok dan ban depan yang menyudut besar kehilangan sebagian gigitannya: yang dipakai turun sampai separuhnya di jari-jari 5 m
  laju(grip, rem, puncak = 50) {
    const { n, k, ds } = this, V = new Float32Array(n); for (let i = 0; i < n; i++) { const q = Math.abs(k[i]); V[i] = Math.min(puncak, Math.sqrt(grip * (1 - .5 * lembut((q - .08) / .12)) * G / (q + 1e-5))); }
    for (let z = 2 * n; z-- > 0;) { const i = z % n, b = V[(i + 1) % n], pakai = Math.min(1, b * b * Math.abs(k[i]) / (grip * G)); V[i] = Math.min(V[i], Math.sqrt(b * b + 2 * rem * Math.sqrt(1 - pakai * pakai) * ds[i])); } return V;
  }
}

// ---------- satu sopir. watak: grip (g yang berani dipakai), rem (m/s2), gas (0 sampai 1), sigap (detik kaget waktu mulai), goyah (m: garisnya tidak selalu tepat)
export class Sopir {
  constructor(lintasan, watak, benih = 1) { this.J = lintasan; this.watak = watak; this.V = lintasan.laju(watak.grip, watak.rem, watak.puncak); this.benih = benih; this.sisi = 0; this.macet = 0; this.mundur = 0; this.o = { auto: true, setir: 0, laju: TANGAN, gas: 0, rem: 0 }; }
  // aku = { f, w }, lain = [{ f, w, v }] mobil lain, semangat = pengali laju (sopir yang jauh di depan santai sedikit). Hasil: masukan untuk Mobil.satu
  pikir(m, aku, lain, h, semangat = 1) {
    const { J, o, watak } = this, { ATUR: A, UKURAN: U, MENTOK, TENGAH: DEPAN } = m.spek, PANJANG = U.P + .35 /* jarak depan belakang antar tengah dua mobil */, v = Math.max(0, m.v), n = J.n, beda = f => ((f - aku.f) % n + n * 1.5) % n - n / 2;
    // tersangkut: mundur sebentar sambil membalas setir, lalu coba lagi
    this.macet = Math.abs(m.v) < .5 && !this.mundur ? this.macet + h : Math.max(0, this.macet - h * 3); if (this.macet > 1.3) { this.macet = 0; this.kali = (this.kali || 0) + 1; this.mundur = 1.2 + .4 * Math.min(4, this.kali); /* belum lepas juga = mundur lebih jauh */ } if (v > 5) this.kali = 0;
    let tajam = 0, pelan = 99; for (let j = 0; j <= 6; j++) { const q = aku.f + (DEPAN + v * .11 * j) / J.d; tajam = Math.max(tajam, Math.abs(J.di(J.k, q))); if (j < 4) pelan = Math.min(pelan, J.di(this.V, q)); }
    const jauhLihat = Math.min(3.6 + .46 * v, Math.max(4.4, .9 / (tajam + .01))), ft = aku.f + (jauhLihat - DEPAN) / J.d, tepi = .95 - (this.incar?.berani || 0) /* sopir liar yang menyerang boleh menurunkan roda ke bahu jalan */, batasKiri = J.di(J.kiri, ft) - tepi, batasKanan = -(J.di(J.kanan, ft) - tepi);
    let mau = J.di(J.garis, ft) + watak.goyah * Math.sin(aku.f * .11 + this.benih * 2.1) * Math.sin(aku.f * .037 + this.benih), vt = pelan * semangat, sisi = 0;
    // ruang di satu detik ke depan: kalau menyempit sampai cuma muat satu mobil (ramp basemen), jangan menyalip, dan yang hidungnya di belakang mengalah
    let kiri = 9, kanan = 9; for (let j = 0; j <= 5; j++) { const q = aku.f + (DEPAN + (5 + v) * j / 5) / J.d; kiri = Math.min(kiri, J.di(J.kiri, q)); kanan = Math.min(kanan, J.di(J.kanan, q)); } const muatDua = kiri + kanan - 1.9 >= LEBAR;
    // mobil lain di depan atau di samping: cari sisi yang muat. Tidak muat = mengikuti dari belakang
    for (const q of lain) { if (this.incar && (q === this.incar.q || this.incar.antre && Math.abs(q.v) > 1 && q.m?.spek.id !== 'motor')) continue; const d = beda(q.f) * J.d, dekat = 6 + v * .35 + Math.max(0, v - q.v) * 1.5; if (d < -PANJANG || d > dekat) continue; if (Math.abs(mau - q.w) < LEBAR || Math.abs(aku.w - q.w) < LEBAR - .25) {
        const a = q.w + LEBAR, b = q.w - LEBAR, bisaA = muatDua && a <= batasKiri + .12, bisaB = muatDua && b >= batasKanan - .12, samping = Math.abs(d) < PANJANG; let s = this.sisi && (this.sisi > 0 ? bisaA : bisaB) ? this.sisi : samping ? Math.sign(aku.w - q.w) || 1 : bisaA && bisaB ? Math.abs(a - aku.w) + Math.abs(a - mau) * .5 < Math.abs(b - aku.w) + Math.abs(b - mau) * .5 ? 1 : -1 : bisaA ? 1 : bisaB ? -1 : 0;
        if (s) { sisi = s; mau = s > 0 ? Math.max(mau, a) : Math.min(mau, b); } if (d > 0 && Math.abs(aku.w - q.w) < LEBAR - .2) vt = Math.min(vt, Math.max(0, q.v + (d - PANJANG - .4) * (s ? 1.5 : .8))); if (samping && !muatDua && d > .4) vt = Math.min(vt, Math.max(0, q.v - 2)); } }
    if (this.incar) { vt = Math.min(vt, this.incar.vt); if (this.incar.w !== null) { mau = this.incar.w; sisi = Math.sign(aku.w - this.incar.q.w) || 1; } } /* sopir liar (liar.js) sedang mendekati atau menutup jalur mobil itu */ this.sisi = sisi; mau = jepit(mau, batasKanan, batasKiri);
    // setir: menuju titik di depan (pure pursuit), ditambah selip ban depan dan koreksi kalau mobilnya berputar kurang atau lebih dari yang diminta
    const [x, y] = J.titik(ft, mau), dx = x - m.x, dy = y - m.y, l = Math.hypot(dx, dy), a = putar(Math.atan2(dy, dx) - m.t), selisih = sisi ? 0 : J.di(J.garis, aku.f) - aku.w, k = 2 * Math.sin(a) / Math.max(2, l) + jepit(selisih * 1.1 / (jauhLihat * jauhLihat), -.05, .05), g = v * v * k / G, gesek = m.gesek ? (m.gesek[0] + m.gesek[1]) / 2 : 1;
    let d = Math.atan(U.L * k) + .03 * g + jepit((v * k - m.w) * .22, -.12, .12) * lembut((v - 2) / 4); const maks = Math.min(A.putaran, setirMaks(Math.max(v, 1), gesek, 1, 0, m.spek) * 1.2), s = jepit(A.putaran * Math.tan(jepit(d, -MENTOK, MENTOK)) / Math.tan(MENTOK), -maks, maks);
    // pedal: di atas laju garisnya = rem, di bawahnya = gas. Di tikungan gasnya ditahan supaya ban depan masih bisa berbelok, dan keluar garis = lebih pelan
    // Setengah detik lagi bakal melewati tepi = pelan dulu
    const wNanti = aku.w + (v * Math.sin(putar(m.t - J.arah(aku.f))) + m.vl) * .5, lewat = Math.max(0, wNanti - J.di(J.kiri, aku.f + v * .4 / J.d) + tepi, -wNanti - J.di(J.kanan, aku.f + v * .4 / J.d) + tepi); vt *= 1 - Math.min(.45, lewat * .22) - (sisi ? 0 : Math.min(.25, Math.max(0, Math.abs(selisih) - .6) * .12)); vt = Math.min(vt * Math.min(1, .55 + .45 * gesek), Math.sqrt((watak.grip * 1.1 + .02) * G * gesek / (Math.abs(k) + 1e-4)));  // garisnya butuh belok lebih tajam dari perkiraan = lebih pelan
    if (Math.abs(a) > 1) vt = Math.min(vt, 4); const kurang = vt - v, sibuk = lembut((Math.abs(m.aSamping || 0) / G - .35) / .4);
    o.setir = s; o.laju = TANGAN; o.gas = jepit(.12 + kurang * .7, 0, watak.gas) * (1 - .55 * sibuk); o.rem = kurang < -.7 ? jepit(-(kurang + .5) * .32, .08, 1) : 0; if (o.rem) o.gas = 0; m.gigi = 'D';
    if (this.mundur > 0) { this.mundur -= h; if (this.mundur < .25) { o.gas = 0; o.rem = 1; if (this.mundur <= 0) this.mundur = 0; } else { m.gigi = 'R'; o.gas = .7; o.rem = 0; } o.setir = -jepit(a * 1.5, -1, 1) * A.putaran * .8; }
    return o;
  }
}
