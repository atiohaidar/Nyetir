// Balapan melawan bot di jalan kampus. Aturannya di sini, tanpa gambar: susunan start, hitung mundur, putaran, posisi, dan hasil.
// Lintasannya sirkuit.js (alat/sirkuit.mjs), sopirnya bot.js, mobilnya Mobil yang sama dengan mobil pemain.
import { Mobil } from './gerak.js'; import { spekMobil } from './kendaraan.js'; import { Lintasan, Sopir } from './bot.js'; import { badanMobil, taruh, ambil } from './tabrak.js'; import { SIRKUIT } from './sirkuit.js';
// grip = g yang berani dipakai di tikungan (lawan paling belakang sampai paling depan), rem dalam m/s2, puncak dalam m/s, kejar = seberapa santai kalau sudah jauh di depanmu dan seberapa ngotot kalau tertinggal. Yang diubah cuma sopirnya
export const TINGKAT = { santai: { nama: 'Santai', grip: [.23, .26, .29], rem: 2.5, gas: .5, puncak: 13.5, goyah: .3, kejar: .12 }, sedang: { nama: 'Sedang', grip: [.35, .39, .43], rem: 3.6, gas: .78, puncak: 18, goyah: .22, kejar: .1 }, jago: { nama: 'Jago', grip: [.64, .68, .72], rem: 6, gas: 1, puncak: 50, goyah: .08, kejar: 0 } };
export const LAWAN = [{ nama: 'Merah', cat: [.30, .012, .016] }, { nama: 'Putih', cat: [.80, .80, .78] }, { nama: 'Hitam', cat: [.012, .013, .015] }];
// pemain memakai Avanza atau motor, dua-duanya hitam: lawan yang hitam diganti biru supaya tidak tertukar
const BIRU = { nama: 'Biru', cat: [.016, .10, .42] }, lawanUntuk = jenis => jenis !== 'ertiga' ? LAWAN.map(l => l.nama === 'Hitam' ? BIRU : l) : LAWAN;
// kendaraan ketiga lawan: Ertiga dan Avanza, yang ketiga salah satunya. Kadang (sekitar sepertiga balapan) satu di antaranya motor. acak = 0 sampai 1; di main bareng dihitung dari nomor balapannya supaya semua layar sepakat
export const PELUANG_MOTOR = 0;  // motor sedang disembunyikan (tombolnya di index.html juga). Dulu .35: sekitar sepertiga balapan ada motornya
export function acakLawan(acak) { const J = ['ertiga', 'avanza', acak() < .5 ? 'ertiga' : 'avanza']; for (let i = 2; i > 0; i--) { const k = Math.min(i, Math.floor(acak() * (i + 1))); [J[i], J[k]] = [J[k], J[i]]; } if (acak() < PELUANG_MOTOR) J[Math.min(2, Math.floor(acak() * 3))] = 'motor'; return J; }
export const lawanDariNomor = nomor => { let s = nomor * 7919 % 2147483647 || 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); r(); return acakLawan(r); };
let lawanTadi = null; export const pilihLawan = ulang => lawanTadi = ulang && lawanTadi || acakLawan(Math.random);  // diulang: lawannya sama
const HITUNG = 5, HITUNG_ULANG = 3,  /* baru main: dua detik pertama untuk kamera pembuka (pembuka.js). Diulang: langsung dari hitungan 3 */
   hidung = S => S.UKURAN.L + S.UKURAN.depan - S.TENGAH;  // dari tengah badan ke bumper depannya: garis start dan garis akhir dihitung dari bumper
export const jam = t => { const s = Math.floor(t * 10 + 1e-6); return `${Math.floor(s / 600)}:${String(Math.floor(s / 10) % 60).padStart(2, '0')},${s % 10}`; };

// B = sudut pandang main bareng (arena.js), atau null: sendirian lawan bot. Bareng: tiap kursi punya Rekan, dan yang dihitung penuh di sini cuma mobilku dan bot kalau akulah pengurusnya.
// jenis = kendaraan pemain di sini ('ertiga', 'avanza', atau 'motor'), lawan = kendaraan ketiga bot (acakLawan; kosong = semuanya Ertiga). Di main bareng semuanya menurut kursi.jenisMobil
export function buatBalapan(id, tingkat = 'sedang', B = null, ulang = false, jenis = 'ertiga', lawan = null) {
  const spekKu = spekMobil(jenis), HIDUNG = hidung(spekKu), S = SIRKUIT.find(s => s.id === id), J = new Lintasan(S), n = J.n, W = TINGKAT[tingkat] || TINGKAT.sedang, akhir = S.putaran * n;
  // susunan start: selang-seling kiri kanan di belakang garis. Pemain paling depan, di belakangnya lawan dari yang tercepat
  const kotak = (no, spek) => { const DEPAN = spek.TENGAH, f = -(hidung(spek) + 1.2 + no * 5.6) / J.d, w = no % 2 ? -1.35 : 1.35, [x, y] = J.titik(f, w), t = J.arah(f); return { f, w, tempat: [x - DEPAN * Math.cos(t), y - DEPAN * Math.sin(t), t] }; };
  const para = (B ? B.kursi.map((l, no) => ({ ...l, no })).filter(l => l.no !== B.no) : lawanUntuk(jenis).map((l, i) => ({ ...l, no: i + 1, jenisMobil: lawan?.[i] || 'ertiga' }))).map((l, i) => { const k = kotak(l.no, spekMobil(l.jenisMobil)), rekan = B?.buat({}, l.jenisMobil), m = rekan?.m || new Mobil(...k.tempat, 'D', l.jenisMobil); m.auto = true; if (rekan) { rekan.taruhDi(...k.tempat); rekan.ada = true; rekan.dengar = rekan.waktuKabar = -1e9; } const q = { ...l, m, k: rekan?.k || badanMobil(m), rekan, milik: !B, tampil: true, f: k.f, w: k.w, v: 0, tamat: 0, reaksi: .18 + .11 * i, sopir: new Sopir(J, { grip: W.grip[2 - i], rem: W.rem, gas: W.gas, puncak: W.puncak * (1 - .02 * i), goyah: W.goyah }, i + 1), kini: null, lalu: null }; taruh(q.k); q.lalu = q.kini = { x: m.x, y: m.y, t: m.t }; if (rekan) rekan.lalu = rekan.kini = q.kini; return q; });
  const K0 = kotak(B?.no || 0, spekKu), aku = { nama: 'Kamu', no: B?.no || 0, f: K0.f, w: K0.w, v: 0, tamat: 0, aku: true, m: null }, semua = [aku, ...para]; let t = -(ulang ? HITUNG_ULANG : HITUNG), lapTadi = 0, lapDi = 0, luar = 0, benturan = 0, balik = 0, urut = [...semua], langkahKe = 0;
  const urutkan = () => { urut = [...semua].sort((a, b) => !!a.keluar - !!b.keluar || (a.tamat || 1e9) - (b.tamat || 1e9) || b.f - a.f); }, catat = q => { const DEPAN = q.m.spek.TENGAH, x = q.m.x + DEPAN * Math.cos(q.m.t), y = q.m.y + DEPAN * Math.sin(q.m.t), p = J.cari(q.f, x, y); q.v = q.m.v; q.jauh = Math.abs(p.w) > 10; if (q.jauh) return; q.f = p.f; q.w = p.w; if (!q.tamat && q.f + hidung(q.m.spek) / J.d >= akhir && t > 0 && (q.aku || q.milik)) { q.tamat = t; B?.finis(q.no, t); } };
  const kembalikan = (q, f = q.f) => { const t = J.arah(f), [x, y] = J.titik(f, 0), DEPAN = q.m.spek.TENGAH; q.m.kembali([x - DEPAN * Math.cos(t), y - DEPAN * Math.sin(t), t]); q.m.z = null; q.f = f; q.w = 0; };
  const lainnya = q => semua.filter(r => r !== q && !r.keluar && r.tampil !== false);
  // mobil pemain lain dan bot yang diurus pemain lain: dijalankan rekan.js. Pengurusnya pindah ke sini = botnya diteruskan dari tempatnya sekarang
  function serahkan(m, h, K) {
    for (const q of para) { const r = q.rekan, milik = !q.id && B.punyaku; if (milik && !q.milik) { const g = r.letak(); r.m.x = g.x; r.m.y = g.y; r.m.t = g.t; r.geser.fill(0); r.sentuh.clear(); r.ada = true; r.m.gigi = 'D'; q.o = null; q.pikir = 0; } q.milik = milik; q.tamat ||= B.tamat(q.no); q.keluar = !!q.id && !B.ada(q.id); q.tampil = milik || B.tampil(q); if (milik) { r.dengar = B.jam; continue; }
      if (q.keluar || !q.tampil && q.id && t > 0) r.jauhkan(); else r.langkah(h, K, B.jam, Math.hypot(r.m.x - m.x, r.m.y - m.y) < 150 || B.punyaku); q.m = r.m; q.lalu = r.lalu; q.kini = r.kini; if (q.fKabar !== undefined && Math.abs(q.fKabar - q.f) > 4) q.f = q.fKabar; catat(q); }
  }
  const L = { balap: true, jenisMobil: spekKu.id, bareng: B, hexKu: B?.kursi[B.no].hex, bebas: true, total: 0, kamera: 'belakang', mulai: K0.tempat, gigi: 'D', sirkuit: S, lintasan: J, lawan: para, aku, pembatas: Array.from({ length: S.batas.length / 4 }, (_, i) => { const [x, y, z, t] = S.batas.slice(i * 4, i * 4 + 4); return { x: x / 100, y: y / 100, z: z / 100, t: t / 1000, panjang: 2.2, lebar: .5, tipe: 'pembatas' }; }), putaran: S.putaran, tingkat, get t() { return t; }, get urutan() { return urut; }, get posisi() { return urut.indexOf(aku) + 1; },
    get lap() { return Math.min(S.putaran, Math.max(1, Math.floor((aku.f + HIDUNG / J.d) / n) + 1)); }, get jalan() { return t >= 0; }, get hitung() { return t < 0 ? Math.ceil(-t) > 3 ? 0 : Math.ceil(-t) : t < .9 ? 'Mulai' : ''; },
    // tangan dan kaki pemain. Sebelum mulai: gasnya boleh diinjak, mobilnya ditahan rem. Sesudah garis akhir: kakinya mengerem sendiri
    masukan(m, i) { return t < 0 ? { ...i, rem: 1, dua: i.gas ? +i.gas : 0, gas: 0, tahan: 0 } : aku.tamat ? { ...i, gas: 0, dua: 0, rem: .45 } : i; },
    // satu langkah fisika untuk semua lawan, sesudah mobil pemain dihitung
    langkah(m, h, K) {
      aku.m = m; const mulai = t < 0; if (B) { B.maju(h, m); t = Math.max(t, B.waktu(h, -HITUNG)); } else t += h; if (para.some(q => q.k.kena)) for (const q of para) if (q.k.kena) { if (q.milik) ambil(q.k); else q.rekan.kena(aku.no, B.jam); benturan++; } catat(aku); if (B) serahkan(m, h, K); const V = Math.abs(m.v), l = L.lap; if (l > lapTadi) { lapTadi = l; lapDi = t; }
      if (!mulai && !aku.tamat && V > 1) { if (m.jenis?.some(j => j.lunak)) luar += h; const s = Math.cos(m.t - J.arah(aku.f)) * Math.sign(m.v); balik = s < -.2 && !aku.jauh ? balik + h : 0; }
      // yang bisa ditabrak lawan: mobil parkir dan pembatas di sekitarnya (didaftar ulang tiap seperempat detik), lalu lawan yang belum dihitung
      if (langkahKe++ % 30 === 0) for (const q of para) q.sekitar = K.mobil.filter(k => !k.lawan && (k.x - q.k.x) ** 2 + (k.y - q.k.y) ** 2 < 1600);
      para.forEach((q, i) => { if (!q.milik) return; const lagi = para.slice(i + 1).filter(r => r.milik), jauh = para.filter(r => !r.milik); let o; if (t < q.reaksi) o = { auto: true, setir: 0, laju: 1, gas: 0, dua: t > -1.2 ? .45 : 0, rem: 1 }; else { if ((q.pikir = (q.pikir || 0) - 1) <= 0) { q.pikir = 4; const jarak = (q.f - aku.f) * J.d, s = q.tamat ? .6 : 1 - W.kejar * Math.min(1, Math.max(-1, (jarak - 15) / 60)); q.o = q.sopir.pikir(q.m, q, lainnya(q), h * 4, s); } o = q.o; }
        q.m.satu(h, o, K); taruh(q.k); K.tumbuk(q.m, h, [...q.sekitar, ...lagi.map(r => r.k), ...jauh.map(r => r.k)]); for (const r of lagi) if (r.k.kena) ambil(r.k); for (const r of jauh) if (r.k.kena) r.rekan.kena(q.no, B.jam);
        if (!Number.isFinite(q.m.x + q.m.y + q.m.t + q.m.v + q.m.vl + q.m.w + q.m.z)) { const g = new Mobil(0, 0, 0, 'D', q.m.spek.id); g.auto = true; q.m = q.k.m = g; if (q.rekan) q.rekan.m = g; kembalikan(q); }
        catat(q); if ((q.jauh || q.sopir.kali > 2) && lainnya(q).every(r => Math.abs(r.f - q.f) * J.d > 9)) { q.sopir.kali = 0; q.sopir.mundur = 0; kembalikan(q); } taruh(q.k); q.lalu = q.kini; q.kini = { x: q.m.x, y: q.m.y, t: q.m.t }; if (q.rekan) { q.rekan.simpan(B.jam); q.rekan.lalu = q.lalu; q.rekan.kini = q.kini; } });
      B?.sesudah(m, h, para); urutkan();
    },
    // tombol Ulangi waktu balapan jalan: ditaruh lagi di tengah lintasan, menghadap ke arah yang benar
    kembali(m) { aku.m = m; kembalikan(aku); m.gigi = 'D'; B?.lepas(); return m; },
    perbarui() {
      if (aku.tamat && t - aku.tamat > 1.6) return { fase: 0, teks: '', tombol: '', selesai: this.hasil() }; const teks = B?.menunggu ? 'Menunggu teman' : t < -3 ? 'Siap-siap' : t < 0 ? '' : aku.tamat ? 'Garis akhir!' : aku.jauh ? 'Kembali ke lintasan' : balik > 1 ? 'Arahnya kebalik' : S.putaran > 1 && lapTadi === S.putaran && t - lapDi < 2.5 ? 'Putaran terakhir' : ''; return { fase: 0, teks, tombol: aku.jauh ? '[R]' : '', papan: [teks, aku.jauh ? 'Tekan [R] untuk ditaruh lagi di jalan' : ''], sepi: !teks };
    },
    hasil() {
      const p = this.posisi, rata = aku.tamat / akhir, baris = urut.map((q, i) => [`${i + 1}. ${q.nama}`, q.tamat ? jam(q.tamat) : q.keluar ? 'keluar' : `+${jam(Math.max(0, akhir - q.f) * rata).replace(/^0:0?/, '')}`]);
      return { lulus: p === 1, posisi: p, waktu: aku.tamat, judul: p === 1 ? 'Juara 1!' : `Posisi ${p} dari ${semua.length}`, baris, saran: luar > 3 ? `${Math.round(luar)} detik kamu di luar aspal, di situ bannya cuma dapat separuh gesekan. Rem sebelum belok, jangan sambil belok.` : p === 1 ? tingkat === 'jago' ? 'Lawan jago pun kalah.' : 'Mau lebih susah? Naikkan lawannya di bawah.' : benturan > 6 ? 'Banyak senggolan. Salip di jalan lurus, waktu lawan ada di pinggir.' : 'Masuk tikungan dari sisi luar, potong ke dalam, lalu gas waktu setirnya mulai lurus.' };
    } };
  return L;
}
