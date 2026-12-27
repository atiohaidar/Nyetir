// Balapan melawan bot di jalan kampus. Aturannya di sini, tanpa gambar: susunan start, hitung mundur, putaran, posisi, dan hasil.
// Lintasannya sirkuit.js (alat/sirkuit.mjs), sopirnya bot.js, mobilnya Mobil yang sama dengan mobil pemain.
import { Mobil, UKURAN as U } from './gerak.js'; import { Lintasan, Sopir } from './bot.js'; import { badanMobil, taruh, ambil } from './tabrak.js'; import { SIRKUIT } from './sirkuit.js';
// grip = g yang berani dipakai di tikungan (lawan paling belakang sampai paling depan), rem dalam m/s2, puncak dalam m/s, kejar = seberapa santai kalau sudah jauh di depanmu dan seberapa ngotot kalau tertinggal. Yang diubah cuma sopirnya
export const TINGKAT = { santai: { nama: 'Santai', grip: [.23, .26, .29], rem: 2.5, gas: .5, puncak: 13.5, goyah: .3, kejar: .12 }, sedang: { nama: 'Sedang', grip: [.35, .39, .43], rem: 3.6, gas: .78, puncak: 18, goyah: .22, kejar: .1 }, jago: { nama: 'Jago', grip: [.64, .68, .72], rem: 6, gas: 1, puncak: 50, goyah: .08, kejar: 0 } };
export const LAWAN = [{ nama: 'Merah', cat: [.30, .012, .016] }, { nama: 'Putih', cat: [.80, .80, .78] }, { nama: 'Hitam', cat: [.012, .013, .015] }];
const HITUNG = 5, HITUNG_ULANG = 3,  /* baru main: dua detik pertama untuk kamera pembuka (pembuka.js). Diulang: langsung dari hitungan 3 */
   DEPAN = (U.L + U.depan - U.belakang) / 2, HIDUNG = U.L + U.depan - DEPAN;
export const jam = t => { const s = Math.floor(t * 10 + 1e-6); return `${Math.floor(s / 600)}:${String(Math.floor(s / 10) % 60).padStart(2, '0')},${s % 10}`; };

export function buatBalapan(id, tingkat = 'sedang', ulang = false) {
  const S = SIRKUIT.find(s => s.id === id), J = new Lintasan(S), n = J.n, W = TINGKAT[tingkat] || TINGKAT.sedang, akhir = S.putaran * n;
  // susunan start: selang-seling kiri kanan di belakang garis. Pemain paling depan, di belakangnya lawan dari yang tercepat
  const kotak = no => { const f = -(HIDUNG + 1.2 + no * 5.6) / J.d, w = no % 2 ? -1.35 : 1.35, [x, y] = J.titik(f, w), t = J.arah(f); return { f, w, tempat: [x - DEPAN * Math.cos(t), y - DEPAN * Math.sin(t), t] }; };
  const para = LAWAN.map((l, i) => { const k = kotak(i + 1), m = new Mobil(...k.tempat, 'D'); m.auto = true; const q = { ...l, no: i + 1, m, k: badanMobil(m), f: k.f, w: k.w, v: 0, tamat: 0, reaksi: .18 + .11 * i, sopir: new Sopir(J, { grip: W.grip[2 - i], rem: W.rem, gas: W.gas, puncak: W.puncak * (1 - .02 * i), goyah: W.goyah }, i + 1), kini: null, lalu: null }; taruh(q.k); q.lalu = q.kini = { x: m.x, y: m.y, t: m.t }; return q; });
  const K0 = kotak(0), aku = { nama: 'Kamu', no: 0, f: K0.f, w: K0.w, v: 0, tamat: 0, aku: true, m: null }, semua = [aku, ...para]; let t = -(ulang ? HITUNG_ULANG : HITUNG), lapTadi = 0, lapDi = 0, luar = 0, benturan = 0, balik = 0, urut = [...semua], langkahKe = 0;
  const urutkan = () => { urut = [...semua].sort((a, b) => (a.tamat || 1e9) - (b.tamat || 1e9) || b.f - a.f); }, catat = q => { const x = q.m.x + DEPAN * Math.cos(q.m.t), y = q.m.y + DEPAN * Math.sin(q.m.t), p = J.cari(q.f, x, y); q.v = q.m.v; q.jauh = Math.abs(p.w) > 10; if (q.jauh) return; q.f = p.f; q.w = p.w; if (!q.tamat && q.f + HIDUNG / J.d >= akhir) q.tamat = t; };
  const kembalikan = (q, f = q.f) => { const t = J.arah(f), [x, y] = J.titik(f, 0); q.m.kembali([x - DEPAN * Math.cos(t), y - DEPAN * Math.sin(t), t]); q.m.z = null; q.f = f; q.w = 0; };
  const L = { balap: true, bebas: true, total: 0, kamera: 'belakang', mulai: K0.tempat, gigi: 'D', sirkuit: S, lintasan: J, lawan: para, aku, pembatas: Array.from({ length: S.batas.length / 4 }, (_, i) => { const [x, y, z, t] = S.batas.slice(i * 4, i * 4 + 4); return { x: x / 100, y: y / 100, z: z / 100, t: t / 1000, panjang: 2.2, lebar: .5, tipe: 'pembatas' }; }), putaran: S.putaran, tingkat, get t() { return t; }, get urutan() { return urut; }, get posisi() { return urut.indexOf(aku) + 1; },
    get lap() { return Math.min(S.putaran, Math.max(1, Math.floor((aku.f + HIDUNG / J.d) / n) + 1)); }, get jalan() { return t >= 0; }, get hitung() { return t < 0 ? Math.ceil(-t) > 3 ? 0 : Math.ceil(-t) : t < .9 ? 'Mulai' : ''; },
    // tangan dan kaki pemain. Sebelum mulai: gasnya boleh diinjak, mobilnya ditahan rem. Sesudah garis akhir: kakinya mengerem sendiri
    masukan(m, i) { return t < 0 ? { ...i, rem: 1, dua: i.gas ? +i.gas : 0, gas: 0, tahan: 0 } : aku.tamat ? { ...i, gas: 0, dua: 0, rem: .45 } : i; },
    // satu langkah fisika untuk semua lawan, sesudah mobil pemain dihitung
    langkah(m, h, K) {
      aku.m = m; const mulai = t < 0; t += h; if (para.some(q => q.k.kena)) for (const q of para) if (q.k.kena) { ambil(q.k); benturan++; } catat(aku); const V = Math.abs(m.v), l = L.lap; if (l > lapTadi) { lapTadi = l; lapDi = t; }
      if (!mulai && !aku.tamat && V > 1) { if (m.jenis?.some(j => j.lunak)) luar += h; const s = Math.cos(m.t - J.arah(aku.f)) * Math.sign(m.v); balik = s < -.2 && !aku.jauh ? balik + h : 0; }
      // yang bisa ditabrak lawan: mobil parkir dan pembatas di sekitarnya (didaftar ulang tiap seperempat detik), lalu lawan yang belum dihitung
      if (langkahKe++ % 30 === 0) for (const q of para) q.sekitar = K.mobil.filter(k => !k.lawan && (k.x - q.k.x) ** 2 + (k.y - q.k.y) ** 2 < 1600);
      para.forEach((q, i) => { let o; if (t < q.reaksi) o = { auto: true, setir: 0, laju: 1, gas: 0, dua: t > -1.2 ? .45 : 0, rem: 1 }; else { if ((q.pikir = (q.pikir || 0) - 1) <= 0) { q.pikir = 4; const jarak = (q.f - aku.f) * J.d, s = q.tamat ? .6 : 1 - W.kejar * Math.min(1, Math.max(-1, (jarak - 15) / 60)); q.o = q.sopir.pikir(q.m, q, semua.filter(r => r !== q), h * 4, s); } o = q.o; }
        q.m.satu(h, o, K); taruh(q.k); K.tumbuk(q.m, h, [...q.sekitar, ...para.slice(i + 1).map(r => r.k)]); for (const r of para.slice(i + 1)) if (r.k.kena) ambil(r.k);
        if (!Number.isFinite(q.m.x + q.m.y + q.m.t + q.m.v + q.m.vl + q.m.w + q.m.z)) { const g = new Mobil(0, 0, 0, 'D'); g.auto = true; q.m = q.k.m = g; kembalikan(q); }
        catat(q); if ((q.jauh || q.sopir.kali > 2) && semua.every(r => r === q || Math.abs(r.f - q.f) * J.d > 9)) { q.sopir.kali = 0; q.sopir.mundur = 0; kembalikan(q); } taruh(q.k); q.lalu = q.kini; q.kini = { x: q.m.x, y: q.m.y, t: q.m.t }; });
      urutkan();
    },
    // tombol Ulangi waktu balapan jalan: ditaruh lagi di tengah lintasan, menghadap ke arah yang benar
    kembali(m) { aku.m = m; kembalikan(aku); m.gigi = 'D'; return m; },
    perbarui() {
      if (aku.tamat && t - aku.tamat > 1.6) return { fase: 0, teks: '', tombol: '', selesai: this.hasil() }; const teks = t < -3 ? 'Siap-siap' : t < 0 ? '' : aku.tamat ? 'Garis akhir!' : aku.jauh ? 'Kembali ke lintasan' : balik > 1 ? 'Arahnya kebalik' : S.putaran > 1 && lapTadi === S.putaran && t - lapDi < 2.5 ? 'Putaran terakhir' : ''; return { fase: 0, teks, tombol: aku.jauh ? '[R]' : '', papan: [teks, aku.jauh ? 'Tekan [R] untuk ditaruh lagi di jalan' : ''], sepi: !teks };
    },
    hasil() {
      const p = this.posisi, rata = aku.tamat / akhir, baris = urut.map((q, i) => [`${i + 1}. ${q.nama}`, q.tamat ? jam(q.tamat) : `+${jam((akhir - q.f) * rata).replace(/^0:0?/, '')}`]);
      return { lulus: p === 1, posisi: p, waktu: aku.tamat, judul: p === 1 ? 'Juara 1!' : `Posisi ${p} dari ${semua.length}`, baris, saran: luar > 3 ? `${Math.round(luar)} detik kamu di luar aspal, di situ bannya cuma dapat separuh gesekan. Rem sebelum belok, jangan sambil belok.` : p === 1 ? tingkat === 'jago' ? 'Lawan jago pun kalah.' : 'Mau lebih susah? Naikkan lawannya di bawah.' : benturan > 6 ? 'Banyak senggolan. Salip di jalan lurus, waktu lawan ada di pinggir.' : 'Masuk tikungan dari sisi luar, potong ke dalam, lalu gas waktu setirnya mulai lurus.' };
    } };
  return L;
}
