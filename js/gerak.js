// Gerak Ertiga. Titik acuan = tengah gandar belakang. Satuan meter, detik, radian. Kiri positif, maju positif.
// Arah dunia: x = +X map (utara), y = -Z map. Sudut t dihitung dari +x, berlawanan jarum jam.
export const UKURAN = { L: 2.740, W: 1.695, P: 4.265, jejakDepan: 1.480, jejakBelakang: 1.490, depan: .800, belakang: .725, Rmin: 5.2, rodaR: .311 };
export const ATUR = {
  putaran: 1.75, lajuTangan: 1.0, percepatanTangan: 4,   // putaran setir ke satu sisi, putaran per detik (perkiraan)
  massa: 1260, gulir: .013, udara: .00038, tarikan: 3.05, daya: 49000, // disetel ke 0-60 dan 0-100 km/jam
  merayap: 2.08, tarikRayap: .65,                        // lepas rem di D atau R, sekitar 6 km/jam (perkiraan)
  rem: 7.15, remPelan: 3.0, remNaik: .18, remPenuhSetelah: .7, cengkeram: .8, g: 9.81,
};
const U = UKURAN, A = ATUR, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), dekati = (v, t, d) => v + Math.sign(t - v) * Math.min(Math.abs(t - v), d);
export const RB = Math.sqrt(U.Rmin ** 2 - U.L ** 2) - U.jejakDepan / 2;  // radius putar tengah gandar belakang: 3,68 m
export const MENTOK = Math.atan(U.L / RB);
export const LANGKAH = 1 / 120;

// Badan mobil: titik berat 1,55 m di depan gandar belakang dan 60 cm dari tanah (perkiraan untuk MPV sekelas ini), pegas dan peredam per roda.
export const BADAN = { b: 1.55, tinggi: .6, putar: 2050, angguk: 1950, miring: 480, pegas: 23000, redam: 2300, penstabil: 24000, mentok: .085, pegasMentok: 160000 };
const B = BADAN;
export const RODA = [[U.L, U.jejakDepan / 2], [U.L, -U.jejakDepan / 2], [0, U.jejakBelakang / 2], [0, -U.jejakBelakang / 2]];
const BEBAN = RODA.map(([f]) => A.massa * A.g * (f ? B.b : U.L - B.b) / U.L / 2);

// Keyboard dan stik, seperti GTA dan Need For Speed: W maju, S mengerem lalu mundur, giginya pindah sendiri, Spasi rem tangan.
// A dan D: ketukan pendek = koreksi kecil, ditahan = belok penuh dalam 0,7 detik waktu diam, dilepas = lurus lagi. Makin kencang makin halus (paling tajam 0,5 g).
// i.arah = -1 sampai 1 dan i.pijak = 0 sampai 1 kalau dari stik. Disetel dengan uji/pemain.mjs
export const MUNDUR = { latihan: 1, pelan: 3, cepat: 6 };  // m/s: di latihan parkir, waktu setir berbelok, dan waktu mundur lurus agak lama
const keSetir = sudut => A.putaran * Math.tan(sudut) / Math.tan(MENTOK);
export const setirMaks = v => A.putaran * Math.min(1, Math.max(.05, .5 * A.g * U.L / (v * v * Math.tan(MENTOK) + 1e-9)));
// putaran setir per detik: diam atau merayap sebatas tangan orang (2,6), makin kencang makin bebas supaya koreksinya tetap sigap
export const lajuTanganMaks = v => 2.6 + Math.max(0, Math.abs(v) - 1.5) * 2.4;
export function otomatis(m, i, h) {
  const mau = i.arah ?? (i.kiri ? 1 : 0) - (i.kanan ? 1 : 0), maks = setirMaks(m.v), o = { auto: true, tangan: !!i.diam };
  if (i.setir != null) { o.setir = i.setir; o.laju = 1.6; }
  else {
    m.tSetir = mau && mau * (m.arahSetir || 0) > 0 ? (m.tSetir || 0) + h : 0; m.arahSetir = mau;
    // buntut meluncur: ban depan ikut arah luncurnya, jadi tinggal dibalas sedikit
    const luncur = m.v > 3 && Math.abs(m.vl) > .5 ? keSetir(jepit(Math.atan2(m.vl + m.w * U.L, m.v), -.6, .6)) * .8 : 0;
    o.setir = jepit(luncur + mau * maks, -A.putaran, A.putaran);
    const balik = !mau || m.s * mau < 0; o.laju = Math.max(luncur ? 5 : 0, Math.max(maks, Math.abs(m.s)) * (i.arah != null ? 6 : balik ? 5 : 1 + 2.6 * Math.min(1, m.tSetir / .3))); if (!luncur) o.laju = Math.min(o.laju, lajuTanganMaks(m.v));
  }
  if (i.gas || i.rem || i.diam) m.jeda = 0; else if (m.v === 0) m.jeda = (m.jeda || 0) + h;
  if (!i.rem) m.tMundur = m.tDiam = 0;
  if (i.rem) {
    if (m.v > .05) { o.rem = true; m.tDiam = m.tunggu || .3; if (m.v > 1.5) m.tRem = Math.max(m.tRem, .45); if (i.pijak != null) { o.rem = false; o.tahan = i.pijak * A.rem; } }
    else if ((m.tDiam -= h) > 0) o.tahan = 3;  // baru saja mengerem: berhenti dulu sebentar, baru mundur
    else { m.gigi = 'R'; m.tMundur = Math.abs(m.s) > .4 ? 0 : m.tMundur + h; const maksR = m.batas ? m.mundurMaks || MUNDUR.latihan : MUNDUR.pelan + (MUNDUR.cepat - MUNDUR.pelan) * jepit((m.tMundur - 1.5) / 2, 0, 1), kurang = maksR + m.v; if (kurang > 0) o.gas = Math.min(1, .25 + kurang * .9) * (i.pijak ?? 1); else o.tahan = Math.min(1.2, .1 - kurang); }
  } else if (i.gas) { if (m.v < -.05) o.rem = true; else { m.gigi = 'D'; o.gas = (i.pijak ?? 1) * (m.batas ? jepit((m.batas - m.v) * 1.2, 0, .45 + m.v) : 1); } }
  else { o.tahan = m.v > 2 ? Math.max(.5, 2.4 - (m.v - 2) * .6) : 2.4; if (m.jeda > 1.2) m.gigi = 'P'; }  // pelan: langsung berhenti, kencang: meluncur
  return o;
}

export class Mobil {
  constructor(x = 0, y = 0, t = 0, gigi = 'P') { Object.assign(this, { x, y, t, gigi, v: 0, vl: 0, w: 0, s: 0, vs: 0, gas: 0, rem: 0, tRem: 0, a: 0, k: 0, z: null, vz: 0, angguk: 0, vAngguk: 0, miring: 0, vMiring: 0, ban: [0, 0, 0, 0], beban: [...BEBAN], naik: 0, selip: 0, tSetir: 0, arahSetir: 0, tMundur: 0, tDiam: 0, jeda: 0, batas: 0, tunggu: 0 }); }  // batas = laju waktu W ditahan di latihan parkir, tunggu = jeda dari mengerem ke mundur
  get delta() { return Math.atan(Math.tan(MENTOK) * this.s / A.putaran); }  // setir ke sudut roda, mentok tepat di Rmin
  // i: { gas, rem, kiri, kanan, setir } ; setir = putaran yang dituju tangan. K = permukaan jalan (Tabrakan), boleh kosong untuk jalan rata
  satu(h, i, K) {
    const mau = (i.kiri ? 1 : 0) - (i.kanan ? 1 : 0);
    if (i.setir != null) { this.vs = 0; this.s = dekati(this.s, i.setir, (i.laju || A.lajuTangan * 1.6) * h); }
    else if (mau) { if (this.vs * mau < 0) this.vs = 0; this.vs = dekati(this.vs, mau * A.lajuTangan, A.percepatanTangan * h); this.s += this.vs * h; }
    else { this.vs = 0; this.s = dekati(this.s, 0, Math.min(1, Math.abs(this.v) / 4) * .9 * h); }  // mobil diam = setir diam
    this.s = jepit(this.s, -A.putaran, A.putaran);

    this.gas += (+(i.gas || 0) - this.gas) * Math.min(1, h * 5);
    if (i.rem) { this.tRem += h; this.rem = Math.min(1, this.tRem / A.remNaik) * A.remPelan + jepit((this.tRem - A.remPenuhSetelah) / .4, 0, 1) * (A.rem - A.remPelan); } else { this.tRem = 0; this.rem = i.tahan || 0; }

    // gaya dorong permukaan dari pegas dan bentuk tanah: kanstin, gundukan, dan jalan miring
    const F = K ? this.pegas(h, K) : [0, 0, 0], N = this.beban; if (this.gas > .3 && Math.abs(this.v) < 1.2 && F[0] * (this.gigi === 'R' ? -1 : 1) < 0) { F[0] *= .45; F[1] *= .45; F[2] *= .45; }  // ban yang digas ikut menarik dirinya naik ke kanstin
    const Nd = N[0] + N[1], Nb = N[2] + N[3];

    const arah = this.gigi === 'R' ? -1 : this.gigi === 'D' ? 1 : 0, u = this.v * arah; let a = 0;
    if (arah) {
      const mesin = this.gas * Math.min(A.tarikan * (arah < 0 && !i.auto ? .6 : 1), A.daya / (A.massa * Math.max(.1, Math.abs(this.v))));
      a = arah * Math.min(A.cengkeram * Nd / A.massa, Math.max(mesin, i.rem || i.tahan ? 0 : Math.max(0, A.tarikRayap * (1 - u / A.merayap))));  // penggerak roda depan
      if (this.gas < .02 && u > A.merayap) a -= arah * .35;  // rem mesin
    }
    const kunci = i.tangan ? A.cengkeram * .9 * Nb / A.massa : 0, ub = Math.hypot(this.v, this.vl), miringBan = ub > .05 ? Math.abs(this.v) / ub : 1;  // rem tangan: ban belakang terkunci dan menggesek ke arah luncurnya
    const remBan = Math.min(A.cengkeram * (Nd + Nb) / A.massa, this.rem + kunci * miringBan + (this.gigi === 'P' ? A.rem : 0));
    const tahan = A.gulir * A.g * (this.naik ? 4 : 1) + A.udara * this.v * this.v + remBan, v0 = this.v, luar = a + F[0] / A.massa;
    if (Math.abs(v0) < 1e-6 && Math.abs(luar) <= tahan) this.v = 0;
    else { this.v += (luar - (Math.sign(v0) || Math.sign(luar)) * tahan) * h; if (v0 && Math.sign(this.v) !== Math.sign(v0)) this.v = 0; }

    // gerak menyamping dan berputar: ban menahan selip samping sampai batas cengkeramnya, selebihnya mobil meluncur
    const d = this.delta, sd = Math.sin(d), cd = Math.cos(d), M = 1 / A.massa, I = 1 / B.putar, b = B.b, e = U.L - b;
    let X = this.v, Y = this.vl + this.w * b + F[1] * M * h, w = this.w + F[2] * I * h;
    { const q = w * h, c = Math.cos(q), s = Math.sin(q), x = X; X = x * c + Y * s; Y = Y * c - x * s; }
    if (this.v === 0 && Math.abs(X) < 1e-4) X = 0;
    const vb = Y - w * b, vd = -sd * X + cd * (Y + w * e), k1 = M + b * b * I, k2 = M + (e * cd) ** 2 * I, k3 = cd * M - b * e * cd * I, D = k1 * k2 - k3 * k3;
    const jatah = (n, f) => A.cengkeram * n * Math.sqrt(Math.max(.12, 1 - (f / Math.max(1, A.cengkeram * n)) ** 2)) * h, rd = jatah(Nd, A.massa * (a - Math.sign(v0) * (remBan - kunci * miringBan) * .6)), rb = kunci ? A.massa * kunci * Math.sqrt(1 - Math.min(1, miringBan * miringBan)) * h + (ub < .5 ? A.cengkeram * Nb * h : 40 * h) : jatah(Nb, A.massa * remBan * .4);
    let Jb = (-vb * k2 + vd * k3) / D, Jd = (-vd * k1 + vb * k3) / D; this.selip = 0;
    if (Math.abs(Jb) > rb || Math.abs(Jd) > rd) { for (let n = 0; n < 6; n++) { Jb = jepit((-vb - k3 * Jd) / k1, -rb, rb); Jd = jepit((-vd - k3 * Jb) / k2, -rd, rd); } }
    X -= sd * Jd * M; Y += (Jb + cd * Jd) * M; w += (-b * Jb + e * cd * Jd) * I;
    this.selip = Math.max(Math.abs(Y - w * b), Math.abs(-sd * X + cd * (Y + w * e))); if (Math.abs(X) < 1e-5 && this.v === 0) X = 0;
    if (i.auto && !i.tangan && Math.abs(X) > 3 && Math.abs(Y - w * b) > .5) w *= 1 - 2 * h;  // mobil yang meluncur dibantu berhenti berputar, seperti ESP
    this.v = X; this.vl = Y - w * b; this.w = w; if (Math.abs(this.vl) < 1e-7) this.vl = 0; if (Math.abs(this.w) < 1e-7) this.w = 0;
    this.a = (this.v - v0) / h; this.aSamping = (Jb + cd * Jd) * M / h; this.k = Math.abs(this.v) > .05 ? this.w / this.v : Math.tan(d) / U.L;

    // maju sepanjang busur yang persis
    const q = this.w * h, S = Math.abs(q) > 1e-9 ? Math.sin(q) / q : 1, C = Math.abs(q) > 1e-9 ? (1 - Math.cos(q)) / q : 0, fx = (this.v * S - this.vl * C) * h, fy = (this.v * C + this.vl * S) * h, c = Math.cos(this.t), n = Math.sin(this.t);
    this.x += fx * c - fy * n; this.y += fx * n + fy * c; this.t += q;
  }
  // empat pegas berdiri di permukaan; hasilnya gaya mendatar [maju, kiri, putar] di kerangka mobil
  pegas(h, K) {
    const c = Math.cos(this.t), s = Math.sin(this.t), Z = RODA.map(([f, w]) => K.ban(this.x + f * c - w * s, this.y + f * s + w * c, c, s)), b = B.b;
    if (this.z == null) { const d = (Z[0].z + Z[1].z) / 2, l = (Z[2].z + Z[3].z) / 2; this.angguk = (d - l) / U.L; this.miring = (Z[0].z + Z[2].z - Z[1].z - Z[3].z) / 2 / U.jejakDepan; this.z = l + b * this.angguk; }
    let fz = 0, ma = 0, mm = 0, X = 0, Y = 0, P = 0; this.naik = 0;
    RODA.forEach(([f, w], j) => {
      const g = Z[j], gx = g.x * c + g.y * s, gy = g.y * c - g.x * s, ux = this.v - this.w * w, uy = this.vl + this.w * f, laju = jepit(gx * ux + gy * uy, -2.5, 2.5);
      const tekan = g.z - (this.z + (f - b) * this.angguk + w * this.miring), vt = laju - (this.vz + (f - b) * this.vAngguk + w * this.vMiring), lebih = Math.max(0, tekan - B.mentok);
      const n = jepit(BEBAN[j] + B.pegas * tekan + B.redam * vt + B.pegasMentok * lebih, 0, 22000); this.beban[j] = n; this.ban[j] = g.z; if (g.naik) this.naik++;
      fz += n; ma += n * (f - b); mm += n * w; X -= n * gx; Y -= n * gy; P -= n * (f - b) * gy - n * w * gx;
    });
    // gaya ban bekerja di tanah, titik beratnya di atas: mengerem membuat hidung turun, belok membuat badan miring
    ma += A.massa * jepit(this.a, -9, 9) * B.tinggi; mm += A.massa * jepit(this.aSamping || 0, -9, 9) * B.tinggi - B.penstabil * (this.miring - (Z[0].z + Z[2].z - Z[1].z - Z[3].z) / 2 / U.jejakDepan);
    this.vz += (fz / A.massa - A.g) * h; this.vAngguk += ma / B.angguk * h; this.vMiring += mm / B.miring * h; this.z += this.vz * h; this.angguk += this.vAngguk * h; this.miring += this.vMiring * h;
    return [X, Y, P];
  }
  sudutRoda() { const k = Math.tan(this.delta) / U.L; if (Math.abs(k) < 1e-6) return [0, 0]; const r = 1 / k; return [Math.atan(U.L / (r - U.jejakDepan / 2)), Math.atan(U.L / (r + U.jejakDepan / 2))]; }  // roda kiri, roda kanan
  titik(f, w) { const c = Math.cos(this.t), s = Math.sin(this.t); return [this.x + f * c - w * s, this.y + f * s + w * c]; }
  pojok() { const f = U.L + U.depan, b = -U.belakang, w = U.W / 2; return [this.titik(f, w), this.titik(f, -w), this.titik(b, -w), this.titik(b, w)]; }  // depan kiri, depan kanan, belakang kanan, belakang kiri
  tempat() { return [this.x, this.y, this.t]; }
  kembali([x, y, t]) { this.x = x; this.y = y; this.t = t; this.v = this.vl = this.w = 0; }
}
