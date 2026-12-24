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

export class Mobil {
  constructor(x = 0, y = 0, t = 0, gigi = 'P') { Object.assign(this, { x, y, t, gigi, v: 0, s: 0, vs: 0, gas: 0, rem: 0, tRem: 0, a: 0, k: 0 }); }
  get delta() { return Math.atan(Math.tan(MENTOK) * this.s / A.putaran); }  // setir ke sudut roda, mentok tepat di Rmin
  // i: { gas, rem, kiri, kanan, setir } ; setir = putaran yang dituju tangan (layar sentuh)
  satu(h, i) {
    const mau = (i.kiri ? 1 : 0) - (i.kanan ? 1 : 0);
    if (i.setir != null) { this.vs = 0; this.s = dekati(this.s, i.setir, A.lajuTangan * 1.6 * h); }
    else if (mau) { this.vs = dekati(this.vs, mau * A.lajuTangan, A.percepatanTangan * h); this.s += this.vs * h; }
    else { this.vs = 0; this.s = dekati(this.s, 0, Math.min(1, Math.abs(this.v) / 4) * .9 * h); }  // mobil diam = setir diam
    this.s = jepit(this.s, -A.putaran, A.putaran);

    this.gas += ((i.gas ? 1 : 0) - this.gas) * Math.min(1, h * 5);
    if (i.rem) { this.tRem += h; this.rem = Math.min(1, this.tRem / A.remNaik) * A.remPelan + jepit((this.tRem - A.remPenuhSetelah) / .4, 0, 1) * (A.rem - A.remPelan); } else this.tRem = this.rem = 0;

    const arah = this.gigi === 'R' ? -1 : this.gigi === 'D' ? 1 : 0, u = this.v * arah; let a = 0;
    if (arah) {
      const mesin = this.gas * Math.min(A.tarikan * (arah < 0 ? .6 : 1), A.daya / (A.massa * Math.max(.1, Math.abs(this.v))));
      a = arah * Math.max(mesin, i.rem ? 0 : Math.max(0, A.tarikRayap * (1 - u / A.merayap)));
      if (this.gas < .02 && u > A.merayap) a -= arah * .35;  // rem mesin
    }
    const tahan = A.gulir * A.g + A.udara * this.v * this.v + this.rem + (this.gigi === 'P' ? A.rem : 0), v0 = this.v;
    if (Math.abs(v0) < 1e-6 && Math.abs(a) <= tahan) this.v = 0;
    else { this.v += (a - (Math.sign(v0) || Math.sign(a)) * tahan) * h; if (v0 && Math.sign(this.v) !== Math.sign(v0)) this.v = 0; }
    this.a = (this.v - v0) / h;

    // lengkung jalannya dibatasi cengkeram ban, lalu maju sepanjang busur lingkaran yang persis
    let k = Math.tan(this.delta) / U.L; const batas = A.cengkeram * A.g / Math.max(1e-6, this.v * this.v); if (Math.abs(k) > batas) k = Math.sign(k) * batas;
    const d = this.v * h, dt = d * k, t = this.t + dt;
    if (Math.abs(dt) > 1e-9) { this.x += (Math.sin(t) - Math.sin(this.t)) / k; this.y -= (Math.cos(t) - Math.cos(this.t)) / k; } else { this.x += d * Math.cos(this.t); this.y += d * Math.sin(this.t); }
    this.t = t; this.k = k;
  }
  sudutRoda() { const k = Math.tan(this.delta) / U.L; if (Math.abs(k) < 1e-6) return [0, 0]; const r = 1 / k; return [Math.atan(U.L / (r - U.jejakDepan / 2)), Math.atan(U.L / (r + U.jejakDepan / 2))]; }  // roda kiri, roda kanan
  titik(f, w) { const c = Math.cos(this.t), s = Math.sin(this.t); return [this.x + f * c - w * s, this.y + f * s + w * c]; }
  pojok() { const f = U.L + U.depan, b = -U.belakang, w = U.W / 2; return [this.titik(f, w), this.titik(f, -w), this.titik(b, -w), this.titik(b, w)]; }  // depan kiri, depan kanan, belakang kanan, belakang kiri
  tempat() { return [this.x, this.y, this.t]; }
  kembali([x, y, t]) { this.x = x; this.y = y; this.t = t; this.v = 0; }
}
