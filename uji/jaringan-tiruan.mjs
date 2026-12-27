// Beberapa perangkat tiruan di satu proses: tiap klien punya jam, laju gambar, dan peta sendiri, dan pesannya lewat jaringan yang telat, tidak rata, dan kadang hilang. Dipakai uji/bareng.mjs.
import { Mobil, LANGKAH as H } from '../js/gerak.js'; import { Tabrakan } from '../js/tabrak.js'; import { buatArena } from '../js/arena.js';
export const acakTetap = b => () => { b = b + 0x6D2B79F5 | 0; let t = Math.imul(b ^ b >>> 15, 1 | b); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export class Jagat {
  constructor({ jeda = 50, goyang = 10, hilang = 0, benih = 1 } = {}) { Object.assign(this, { T: 0, jeda, goyang, hilang, acak: acakTetap(benih), antre: [], klien: [], no: 0, paket: 0, bita: 0 }); }
  nanti(t, f) { this.antre.push({ t, n: this.no++, f }); }
  putus = false; lama() { return this.jeda + this.acak() * this.goyang * (this.acak() < .1 ? 4 : 1); }
  // jalankan sampai T; tiap = f(T) sesudah tiap milidetik
  jalan(lama, tiap) { const akhir = this.T + lama; while (this.T < akhir) { this.T++; let a; while ((a = this.antre.filter(q => q.t <= this.T)).length) { this.antre = this.antre.filter(q => q.t > this.T); a.sort((p, q) => p.t - q.t || p.n - q.n).forEach(q => q.f()); } for (const k of this.klien) k.detak(); tiap?.(this.T); } }
}
const salin = d => JSON.parse(JSON.stringify(d));
export class Klien {
  constructor(jagat, id, { K, fps = 60, geser = 0, saat = {}, warna = 0 }) {
    Object.assign(this, { jagat, id, K, fps, geserJam: geser, akhir: 0, sisa: 0, berikut: 0, m: null, L: null, masukan: () => ({}), diam: false, kena: 0, mati: false }); const dengar = new Map(), self = this;
    const J = this.J = { id, diri: { nama: id, warna, masuk: jagat.klien.length + 1, adegan: -1, lihat: true, pelat: '' }, teman: new Map(), pada(n, f) { if (!dengar.has(n)) dengar.set(n, []); dengar.get(n).push(f); return J; }, urut: () => [{ id, diri: J.diri }, ...J.teman.values()].filter(q => q.diri).sort((a, b) => a.diri.masuk - b.diri.masuk),
      ubah(d) { Object.assign(J.diri, d); self.andal(null, 'diri', salin(J.diri)); }, kirim(jenis, isi, ke) { self.andal(ke, jenis, salin(isi)); }, kirimGerak(ke, buf) { const q = self.cari(ke); if (!q || jagat.putus || jagat.acak() < jagat.hilang) return; jagat.paket++; jagat.bita += buf.byteLength; jagat.nanti(jagat.T + jagat.lama(), () => { const t = q.J.teman.get(id); if (t && !q.mati) t.dengar = q.jam(), q.tembak('gerak', t, new DataView(buf), q.jam()); }); }, tutup() { self.keluar(); } };
    this.dengar = dengar; this.akhirAndal = new Map(); jagat.klien.push(this); this.arena = buatArena(J, { jam: () => this.jam(), saat, acak: jagat.acak });
  }
  jam() { return this.jagat.T + this.geserJam; } cari(id) { return this.jagat.klien.find(k => k.id === id && !k.mati); } tembak(n, ...a) { for (const f of this.dengar.get(n) || []) f(...a); }
  andal(ke, jenis, isi) { for (const id of ke ? [ke] : [...this.J.teman.keys()]) { const q = this.cari(id); if (!q) continue; const g = this.jagat, t = Math.max(this.akhirAndal.get(id) || 0, g.T + g.lama() + (g.acak() < g.hilang ? 3 * g.jeda + 200 : 0) + (g.putus ? 4500 : 0)); this.akhirAndal.set(id, t); g.nanti(t, () => { const p = q.J.teman.get(this.id); if (!p || q.mati) return; if (jenis === 'diri') { const baru = !p.diri; p.diri = isi; q.tembak(baru ? 'masuk' : 'diri', p); } else q.tembak(jenis, p, isi); }); } }
  // galat = kesalahan taksiran beda jam (ms), seperti hasil ping sungguhan
  sambung(q, galat = 2) { for (const [a, b, e] of [[this, q, galat], [q, this, -galat]]) { a.J.teman.set(b.id, { id: b.id, diri: null, dengar: a.jam(), geser: b.geserJam - a.geserJam + e, jamSiap: true, ping: 2 * this.jagat.jeda }); } this.andal(q.id, 'diri', salin(this.J.diri)); q.andal(this.id, 'diri', salin(q.J.diri)); }
  keluar() { this.mati = true; for (const q of this.jagat.klien) { const p = q.J.teman.get(this.id); if (p) this.jagat.nanti(this.jagat.T + 300, () => { q.J.teman.delete(this.id); q.tembak('keluar', p); }); } }
  bebas(x, y, t) { this.m = new Mobil(x, y, t, 'D'); this.m.auto = true; this.L = { bebas: true, lawan: this.arena.kursi, langkah: (m, h, K) => this.arena.langkah(m, h, K) }; this.pasang(); }
  balapan() { this.L = this.arena.balapan(); this.m = new Mobil(...this.L.mulai, 'D'); this.m.auto = true; this.pasang(this.L.pembatas); }
  pasang(benda = []) { this.K.pasang(benda.map(b => ({ ...b }))); this.K.mobil.push(...this.L.lawan.map(q => q.k)); this.arena.masuk(this.m, this.L); this.akhir = this.jam(); this.sisa = 0; }
  // sama dengan putaran() di utama.js
  detak() {
    if (this.mati || !this.m || this.diam || this.jagat.T < this.berikut) return; const kini = this.jam(), fps = typeof this.fps === 'function' ? this.fps(this.jagat.T) : this.fps; this.berikut = this.jagat.T + 1000 / fps; const dt = Math.min(.1, (kini - this.akhir) / 1000); this.akhir = kini; this.sisa += dt; this.arena.bingkai(kini - this.sisa * 1000, this.K);
    while (this.sisa >= H) { const { m, K, L } = this; let i = this.masukan(m, L, this); if (L.masukan) i = L.masukan(m, i); m.satu(H, i, K); const q = K.tumbuk(m, H); if (q?.jenis === 'mobil') this.kena = Math.max(this.kena, q.laju); K.gerakkan(H); L.langkah(m, H, K); this.sisa -= H; }
    this.arena.kabar();
  }
}
export const lapangan = (n = 3000) => { const s = n * .1, isi = new Uint8Array(n * n + s * s + n * n), K = new Tabrakan({ x: -s / 2, z: -s / 2, petak: .1, lebar: n, tinggi: n }, isi); K.pasang([]); return K; };
