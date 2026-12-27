// Lima latihan, jalan bebas, dan dua balapan (balap.js). Semua angka dalam meter di koordinat gerak (x = utara, y = -Z map). Tidak bergantung pada Three.js, jadi bisa diuji di Node.
import { buatBalapan, pilihLawan } from './balap.js';
import { ERTIGA, spekMobil } from './kendaraan.js';
// jenis = mobil yang dipakai ('ertiga' atau 'avanza'): daerah hijau, saat memutar setir, dan jarak ke garis dihitung dari ukuran mobil itu
const RUTE = [[55,30.4],[57.8,31.7],[60.6,33],[63.4,35.1],[65.8,37.4],[68,39.8],[69.9,42.2],[71.8,45],[73.3,47.8],[74.7,50.6],[75.9,53.4],[77,56.6],[77.8,59.8],[78.6,63],[78.8,66.2],[79.5,69.4],[79.8,72.6],[79.4,75.8],[78.9,79],[78.3,82.2],[77.5,85.4],[76.6,88.6],[75.5,91.8],[74.3,94.6],[72.8,97.4],[71.5,100.2],[70.9,103.4],[69.4,106.2],[67,108.6],[64.6,110.9],[61.4,111.8],[58.6,113.4],[56.2,115.4],[53,115.8],[49.8,116],[46.6,116.5],[43.4,116.9],[40.2,117],[37.1,117],[33.8,116],[30.6,114.8],[27.8,113.3],[25.5,111],[23.4,108.6],[21,106.2],[18.6,103.8],[16.2,101.4],[14.1,99.2],[11.8,96.6],[10.3,93.8],[10.2,90.6],[10.2,87.4],[9.6,84.2],[9.1,81],[8.7,77.8]];
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), RAD = Math.PI / 180, sudut = a => Math.atan2(Math.sin(a), Math.cos(a)), cm = v => Math.round(Math.abs(v) * 100) + ' cm';
// kerangka setempat: titik asal dan arah; ke() = setempat ke dunia, dari() = dunia ke setempat
const rangka = (ox, oy, t0) => { const c = Math.cos(t0), s = Math.sin(t0); return { t0, ke: (x, y) => [ox + x * c - y * s, oy + x * s + y * c], dari: (x, y) => [(x - ox) * c + (y - oy) * s, (y - oy) * c - (x - ox) * s] }; };
const setempat = (R, m) => { const [x, y] = R.dari(m.x, m.y); return { x, y, t: sudut(m.t - R.t0) }; };
const mobilParkir = (R, tipe, warna, x, y, t, lain = {}) => { const [X, Y] = R.ke(x, y), P = { hatch: [3.9, 1.69], suv: [4.32, 1.79], mpv: [4.3, 1.7], sedan: [4.43, 1.71] }[tipe]; return { tipe, warna, x: X, y: Y, t: R.t0 + t, panjang: P[0], lebar: P[1], debu: .4, ...lain }; };
const kotak = (R, x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => R.ke(...p));
const diam = m => m.v === 0;
// jarak yang masih ditempuh sesudah petunjuk berhenti muncul: orang membaca sepertiga detik lebih, lalu mobilnya melambat (keyboard: tombol dilepas, HP: rem diinjak)
const sisaJalan = (m, baca = .4) => Math.abs(m.v) * baca + m.v * m.v / (m.auto ? 2.76 : 5);

// yang mengatur laju adalah kaki pemain, bukan game: lewat dari batasnya diingatkan sampai pelan lagi
const penjagaLaju = (atas, bawah) => { let cepat = false; return (m, fase) => { cepat = m.v > (cepat ? bawah : atas); return cepat ? { fase, teks: 'Terlalu cepat, lepas gas', tombol: 'Lepas [W]', papan: ['Terlalu cepat, lepas gas', 'Lepas [W]'] } : null; }; };
// keyboard, mendekati daerah hijau: petunjuk melepas tombol datang cukup awal, dan kalau meleset tinggal maju atau mundur sedikit
// sekali muncul, "Berhenti" tetap tampil sampai mobilnya benar-benar diam
const keHijau = () => { let henti = false; return (m, x, [a, b]) => { const e = (a + b) / 2 - x; if (diam(m)) henti = false; else if (m.v > 0 ? e < sisaJalan(m) : -e < sisaJalan(m)) henti = true;
  if (henti) return { fase: 1, teks: 'Berhenti di hijau', tombol: '', papan: ['Berhenti di hijau', 'Lepas semua tombol'] }; return x > b ? { fase: 1, teks: 'Kelewatan. Mundur sedikit', tombol: '', papan: ['Kelewatan. Mundur sedikit', 'Ketuk [S]'] } : m.gigi !== 'P' && e < 2 && m.v < 1 ? { fase: 1, teks: 'Maju sedikit lagi', tombol: '', papan: ['Maju sedikit lagi', 'Ketuk [W]'] } : null; }; };

const TAHAN = { teks: 'Injak rem, lalu pindah ke R', tombol: 'Tahan [S], lalu tekan [Q]' };
const derajat = r => (Math.abs(r) / RAD).toFixed(1).replace('.', ',') + '°', detik = t => t < 60 ? Math.round(t) + ' detik' : Math.floor(t / 60) + ' menit ' + Math.round(t % 60) + ' detik';
const pojokDi = (R, m) => m.pojok().map(p => R.dari(...p));  // depan kiri, depan kanan, belakang kanan, belakang kiri
const NAMA = ['depan kiri', 'depan kanan', 'belakang kanan', 'belakang kiri'];
// pojok yang paling jauh keluar kotak, atau null kalau semua di dalam
const keluar = (P, x0, y0, x1, y1) => { let o = null, m = .005; P.forEach(([x, y], i) => { const d = Math.max(x0 - x, x - x1, y0 - y, y - y1); if (d > m) { m = d; o = { nama: NAMA[i], d }; } }); return o; };

// ---------- 1. jalan dan berhenti: lajur barat parkiran, lurus ke arah barat
function jalan(jenis) {
  const S = spekMobil(jenis), { UKURAN: U } = S, R = rangka(-28.2, -6, 90 * RAD), GARIS = 46; let f = 0, cepat = 0, cukup = false, lagi = false;
  return { tunggu: 1.5, mulai: [...R.ke(0, 0), R.t0], gigi: 'P', garis: [[R.ke(GARIS, -1.9), R.ke(GARIS, 1.9)]], kamera: 'belakang', total: 4, jarak: m => f === 3 ? GARIS - setempat(R, m).x - U.L - U.depan : null,
    perbarui(m, t) {
      const q = setempat(R, m), hidung = q.x + U.L + U.depan; cepat = Math.max(cepat, m.v);
      if (f === 0 && m.gigi === 'D') f = 1; if (f === 1 && q.x > 4) f = 2;
      // petunjuk rem mengikuti laju: jarak selama orang membaca (sepertiga sampai setengah detik) ditambah jarak rem. Kalau datang terlalu awal, yang menurut malah berhenti jauh dari garis
      const vn = m.v + jepit(m.a, 0, 4) * .45, perlu = (m.auto ? .8 : 1.4) + (m.v + vn) * .28 + vn * vn / 9; if (f === 2 && GARIS - hidung < perlu) f = 3;
      if (f === 3 && diam(m) && hidung < GARIS - 2) lagi = true; else if (lagi && GARIS - hidung < perlu) lagi = false;
      if (m.v > 4.1) cukup = true; else if (m.v < 2.5 && !(S !== ERTIGA && m.v > 1 && GARIS - hidung < 14)) cukup = false;  // Avanza: sudah dekat garis, sisanya cukup meluncur, supaya tidak disuruh gas lalu langsung rem
      if (f === 2 && cukup) return { fase: 3, teks: 'Cukup, lepas gas', tombol: 'Lepas [W], biarkan mobil meluncur' }; if (lagi) return { fase: 4, teks: 'Maju sedikit lagi', tombol: 'Tekan [W] pelan' };
      if (f && diam(m) && (hidung > GARIS || f === 3 && hidung >= GARIS - 2)) { const s = GARIS - hidung, ok = s >= 0; return { fase: 4, selesai: { lulus: ok, judul: ok ? 'Berhenti pas di garis' : 'Kelewatan garis', baris: [[ok ? 'Sisa ke garis' : 'Lewat dari garis', cm(s)], ['Paling cepat', Math.round(cepat * 3.6) + ' km/jam'], ['Waktu', detik(t)]], saran: !ok ? 'Mulai mengerem lebih awal. Dari 15 km/jam, mobil butuh sekitar 3 meter untuk berhenti.' : s > .6 ? 'Sudah aman. Coba berhenti lebih dekat ke garisnya.' : 'Jaraknya sudah pas.' } }; }
      return [{ fase: 1, teks: 'Injak rem, lalu pindah ke D', tombol: 'Tahan [S], lalu tekan [E]' }, { fase: 2, teks: 'Lepas rem, mobil jalan sendiri', tombol: 'Lepas [S]. Mobil matic merayap tanpa gas' }, { fase: 3, teks: 'Injak gas sampai 15 km/jam', tombol: 'Tahan [W]' }, { fase: 4, teks: 'Rem, berhenti sebelum garis kuning', tombol: 'Tahan [S]' }][f];
    } };
}

// ---------- 2. parkir mundur. Kerangka: x sepanjang baris petak, y dari kanstin ke gang (petak 2,48 x 4,95 m, gang 5,65 m)
const T3 = Math.atan2(.113, .994), petakTULT = no => rangka(-23.91 + .994 * 2.48 * (no + .5), -5.06 - -.113 * 2.48 * (no + .5), T3);
// daerah hijau = letak gandar belakang waktu setirnya diputar penuh. Yang radius putarnya lebih kecil masuk lebih tajam, jadi mulainya lebih dekat ke petak sebesar selisih radiusnya
export const MULAI_MUNDUR = [3.5, 3.92], mulaiMundur = S => MULAI_MUNDUR.map(x => x + S.RB - ERTIGA.RB);
function mundur(jenis) {
  const S = spekMobil(jenis), { UKURAN: U, ATUR: A } = S, MULAI_MUNDUR = mulaiMundur(S), R = petakTULT(4), hijau = keHijau(); let f = 0, sekali = 0, arah = '', koreksi = null, henti = false, rapikan = false;
  return { parkiran: true, mulai: [...R.ke(-6.5, 7), R.t0], gigi: 'P', kamera: 'samping', sudutKamera: { a: -90 * RAD + .28, d: 11, t: .7 }, tatap: [0, 3], rangka: R, total: 4, sisi: -1, jarak: m => f ? null : (MULAI_MUNDUR[0] + MULAI_MUNDUR[1]) / 2 - setempat(R, m).x,
    petak: kotak(R, -1.16, .3, 1.16, 4.9), zona: kotak(R, MULAI_MUNDUR[0], 5.05, MULAI_MUNDUR[1], 8.9),
    mobil: [mobilParkir(R, 'suv', 'putih', -2.48, 2.65, 90 * RAD), mobilParkir(R, 'mpv', 'abu', 2.48, 2.6, 90 * RAD), mobilParkir(R, 'hatch', 'marun', 4.96, 2.5, -90 * RAD), mobilParkir(R, 'sedan', 'hitam', 1.3, 12.95, 90 * RAD), mobilParkir(R, 'mpv', 'perak', -3.66, 12.95, -90 * RAD)],
    perbarui(m, t) {
      const q = setempat(R, m), sisa = 90 * RAD - q.t, dalam = q.y - U.belakang;
      if (m.gigi !== arah && /[RD]/.test(m.gigi)) { if (m.gigi === 'R') sekali++; arah = m.gigi; }
      const pas = q.x > MULAI_MUNDUR[0] - .02 && q.x < MULAI_MUNDUR[1] + .02;
      if (f === 0 && diam(m) && pas) f = 1; if (f === 1 && (m.gigi === 'R' || m.auto)) f = 2; else if (f === 1 && !pas && q.t < .1) f = 0;
      if (f === 2 && m.s <= -A.putaran + .06) f = 3;
      if (f === 3 && sisa <= Math.abs(m.v) * (m.auto ? .19 : .3) + .02) f = 4; if (f === 4 && Math.abs(m.s) < .2) f = 5;
      if (f === 5 && diam(m) && dalam < .8) f = 6;
      const P = pojokDi(R, m), luar = keluar(P, -1.24, 0, 1.24, 4.95);
      if (m.gigi === 'P' && diam(m) && q.y < 4 && t > 2) {
        if (luar && !(m.auto && f < 5)) return koreksi = { fase: 4, teks: `Pojok ${luar.nama} masih keluar ${cm(luar.d)}`, tombol: 'Maju sedikit, lalu rapikan' };
        if (!luar) {
        const hadap = sisa > -.3 && sisa < .3; if (!hadap) return { fase: 4, teks: 'Mobilnya terbalik, hidungnya harus ke gang', tombol: '' };
        const kiri = Math.min(...P.map(p => p[0])) + 1.24, kanan = 1.24 - Math.max(...P.map(p => p[0])), geser = (kanan - kiri) / 2, satu = sekali === 1;
        const saran = Math.abs(sisa) > 3 * RAD ? `Masih miring. Luruskan setir sedikit lebih ${sisa > 0 ? 'lambat' : 'awal'}.` : Math.abs(geser) < .12 ? 'Posisinya sudah di tengah.' : `Mobilmu terlalu ke ${geser > 0 ? 'kiri' : 'kanan'}. ` + (satu ? `Coba mulai mundur ${cm(geser)} ${geser > 0 ? 'lebih jauh ke depan' : 'lebih awal'}.` : 'Coba lagi, kali ini masuk dalam sekali mundur.');
        return { fase: 4, selesai: { lulus: true, judul: satu ? 'Masuk, sekali mundur' : `Masuk, ${sekali} kali mundur`, baris: [['Sisa kiri', cm(kiri)], ['Sisa kanan', cm(kanan)], ['Ke trotoar', cm(Math.min(...P.map(p => p[1])))], ['Miring', derajat(sisa)], ['Waktu', detik(t)]], saran, denah: { p: [-1.24, 0, 1.24, 4.95], buka: 'atas', m: [q.x, q.y, q.t] } } };
        }
      }
      if (koreksi) { if (!luar && Math.abs(sisa) < 7 * RAD) koreksi = null; else return koreksi; }
      if (diam(m)) henti = false; else if (f === 5 && m.gigi === 'R' && dalam < .3 + sisaJalan(m)) henti = true; if (f === 5 && henti) return { fase: 4, teks: 'Berhenti sebelum trotoar', tombol: 'Tahan [S]', papan: ['Berhenti sebelum trotoar', 'Lepas semua tombol'] };
      // keyboard: masih miring sesudah diluruskan, dirapikan sambil mundur dengan ketukan
      if (f === 5 && m.auto && dalam > .9) { rapikan = Math.abs(sisa) > (rapikan ? 1.5 : 3) * RAD; if (rapikan) { const kiri = sisa < 0; return { fase: 4, teks: `Sedikit ke ${kiri ? 'kiri' : 'kanan'} lagi`, tombol: '', papan: [`Sedikit ke ${kiri ? 'kiri' : 'kanan'} lagi`, `Tahan [S], ketuk [${kiri ? 'A' : 'D'}]`] }; } }
      if (f === 5 && diam(m) && (Math.abs(sisa) > 7 * RAD || luar && Math.abs(q.x) > .35) && q.y < 4.5) return { fase: 4, teks: 'Belum lurus. Maju sedikit ke D, lalu rapikan', tombol: 'Tahan [S], lalu tekan [E]' };
      if (f === 0 && m.auto) { const h = hijau(m, q.x, MULAI_MUNDUR); if (h) return h; }
      return [{ fase: 1, teks: q.x > MULAI_MUNDUR[1] ? 'Kelewatan. Mundur sedikit' : m.gigi === 'P' ? 'Injak rem, lalu pindah ke D' : 'Maju, ban belakang berhenti di hijau', tombol: m.gigi === 'P' ? 'Tahan [S], lalu tekan [E]' : 'Lepas [S] untuk jalan, tahan [S] untuk berhenti' }, { fase: 2, ...TAHAN }, { fase: 2, teks: 'Putar setir penuh ke kanan', tombol: 'Tahan [S] dan [D] bareng' }, { fase: 3, teks: 'Mundur pelan, rem dilepas sedikit-sedikit', tombol: 'Tahan [D], ketuk [S] kalau kecepatan' }, { fase: 3, teks: 'Luruskan setir sekarang', tombol: 'Tahan [S], lalu tahan [A]' }, { fase: 4, teks: 'Mundur lurus sampai dekat trotoar', tombol: 'Ketuk [S] supaya pelan' }, { fase: 4, teks: 'Pindah ke P', tombol: 'Tahan [S], lalu tekan [P]' }][f];
    } };
}

// ---------- 3. parkir paralel di kiri jalan asrama. y = 0 di kanstin, jalannya di y negatif
export const CELAH = 6.6, MULAI_PARALEL = [6.45, 6.92], GESER_Y = 2.35;  // ban belakang berhenti di sini sebelum mundur; GESER_Y = jarak menyamping dari lajur ke tengah celah
// dua busur yang sama besar: makin kecil radius putarnya makin pendek jarak mundurnya. Ditambah selisih letak gandar belakang, supaya tengah badannya jatuh di tengah celah yang sama
const mundurnya = S => 2 * S.RB * Math.sin(Math.acos(1 - GESER_Y / 2 / S.RB)) - S.TENGAH;
export const mulaiParalel = S => MULAI_PARALEL.map(x => x + mundurnya(S) - mundurnya(ERTIGA));
function paralel(jenis) {
  const S = spekMobil(jenis), { UKURAN: U, ATUR: A, RB } = S, MULAI_PARALEL = mulaiParalel(S), RB2 = Math.round(RB * 100) / 100, R = rangka(-58, -10.7, 0), Y = -1.1, ZONA = MULAI_PARALEL, hijau = keHijau(); let f = 0, sekali = 0, arah = '', koreksi = null, henti = false, lagi = false, rapikan = false;
  return { parkiran: true, mulai: [...R.ke(-6, -3.45), R.t0], gigi: 'P', kamera: 'samping', sudutKamera: { a: .32, d: 9.5, t: .62 }, tatap: [3.3, -1], rangka: R, total: 4, sisi: 1, jarak: m => f ? null : (ZONA[0] + ZONA[1]) / 2 - setempat(R, m).x, petak: kotak(R, .1, -2.3, CELAH - .1, -.12), zona: kotak(R, ZONA[0], -4.6, ZONA[1], -2.3),
    mobil: [mobilParkir(R, 'hatch', 'putih', -1.95, Y, 0), mobilParkir(R, 'mpv', 'hitam', CELAH + 2.15, Y, 0), mobilParkir(R, 'suv', 'abu', CELAH + 7.6, Y, 0)],
    perbarui(m, t) {
      const q = setempat(R, m); if (m.gigi !== arah && /[RD]/.test(m.gigi)) { if (m.gigi === 'R') sekali++; arah = m.gigi; }
      const lebih = Math.max(0, Math.abs(m.v) - .5);  // HP: lajunya diatur kaki, jadi makin cepat makin awal disuruh membalas
      const pas = q.x > ZONA[0] - .02 && q.x < ZONA[1] + .02;
      if (f === 0 && diam(m) && pas) f = 1; if (f === 1 && (m.gigi === 'R' || m.auto)) f = 2; if (f === 2 && m.s >= A.putaran - .06) f = 3;
      // sisa = jarak ke samping yang belum terpakai kalau setirnya dibalas sesudah berhenti: busur pertama yang masih ditempuh, lalu busur balasannya
      const sisa = Y - q.y - RB * (1 - 2 * Math.cos(Math.abs(q.t) + sisaJalan(m, .58) / RB) + Math.cos(q.t));
      if (f === 3 && !m.auto && Y - q.y <= RB2 * (1 - Math.cos(q.t)) + .1 + Math.abs(m.v) * .35 + lebih * 1.6) f = 4;
      if (f === 3 && m.auto) { if (!henti && sisa <= .1) henti = true; if (henti && diam(m)) { henti = false; if (sisa > .15) lagi = true; else f = 4; } } if (f === 4 && m.s <= -A.putaran + .1) f = 5; if (f === 5 && (m.auto ? -q.t < sisaJalan(m, .5) / RB : Math.abs(q.t) < (4 + lebih * 14) * RAD)) f = 6;
      const P = pojokDi(R, m), luar = keluar(P, 0, -2.4, CELAH, 0);
      if (m.gigi === 'P' && diam(m) && q.x < CELAH && q.x > 0 && q.y > -3) {
        if (luar && !(m.auto && f < 6)) return koreksi = { fase: 4, teks: `Pojok ${luar.nama} masih keluar ${cm(luar.d)}`, tombol: 'Maju mundur sedikit, lalu rapikan' };
        if (!luar) {
        const tepi = -Math.max(...P.map(p => p[1])), dp = CELAH - Math.max(...P.map(p => p[0])), bl = Math.min(...P.map(p => p[0]));
        return { fase: 4, selesai: { lulus: true, judul: sekali === 1 ? 'Masuk, sekali mundur' : `Masuk, ${sekali} kali mundur`, baris: [['Ke mobil depan', cm(dp)], ['Ke mobil belakang', cm(bl)], ['Ke trotoar', cm(tepi)], ['Miring', derajat(q.t)], ['Waktu', detik(t)]], saran: Math.abs(q.t) > 3 * RAD ? 'Masih miring. Rapikan sampai sejajar trotoar.' : tepi > .35 ? 'Masih agak jauh dari trotoar. Balas setirnya sedikit lebih lambat.' : 'Jaraknya sudah pas.', denah: { p: [0, -2.4, CELAH, 0], buka: 'bawah', m: [q.x, q.y, q.t] } } };
        }
      }
      if (koreksi) { if (!luar && Math.abs(q.t) < 7 * RAD) koreksi = null; else return koreksi; }
      if (f === 0 && m.auto) { const h = hijau(m, q.x, ZONA); if (h) return h; }
      if (f === 6 && m.auto && diam(m)) rapikan = q.t < -3 * RAD && q.x - U.belakang > .35; if (f === 6 && m.auto && rapikan && -q.t > sisaJalan(m) / RB) return { fase: 4, teks: 'Masih miring, mundur sedikit', tombol: '', papan: ['Masih miring, mundur sedikit', 'Tahan [D], ketuk [S]'] };
      if (f === 3 && m.auto && (henti || lagi)) return henti && !lagi ? { fase: 3, teks: 'Berhenti dulu', tombol: '', papan: ['Berhenti dulu', 'Lepas [S], tetap tahan [A]'] } : { fase: 3, teks: 'Mundur sedikit lagi', tombol: '', papan: ['Mundur sedikit lagi', 'Tahan [A], ketuk [S]'] };
      return [{ fase: 1, teks: q.x > ZONA[1] + .02 ? 'Kelewatan. Mundur sedikit' : m.gigi === 'P' ? 'Injak rem, lalu pindah ke D' : 'Maju, ban belakang berhenti di hijau', tombol: m.gigi === 'P' ? 'Tahan [S], lalu tekan [E]' : 'Lepas [S] untuk jalan, tahan [S] untuk berhenti' }, { fase: 2, ...TAHAN }, { fase: 2, teks: 'Putar setir penuh ke kiri', tombol: 'Tahan [S] dan [A] bareng' }, { fase: 3, teks: 'Mundur pelan, buntut masuk ke celah', tombol: 'Tahan [A], ketuk [S] kalau kecepatan' }, { fase: 3, teks: 'Berhenti, balas setir penuh ke kanan', tombol: 'Tahan [S] dan [D] bareng' }, { fase: 4, teks: 'Mundur pelan sampai sejajar trotoar', tombol: 'Tahan [D], ketuk [S] kalau kecepatan' }, { fase: 4, teks: 'Luruskan setir, lalu pindah ke P', tombol: 'Tahan [S], lalu tekan [P]' }][f];
    } };
}

// ---------- 4. zigzag melewati tiga kerucut di lajur yang kosong
export const KERUCUT = [3.5, 11.5, 19.5];
function zigzag(jenis) {
  const { UKURAN: U } = spekMobil(jenis), TENGAH = U.L / 2, R = petakTULT(0), Y = 7.8, SISI = [-1, 1, -1], laju = penjagaLaju(2.6, 2); let n = 0, salah = 0, jatuh = 0, cepat = 0;
  return { mulai: [...R.ke(-5, Y), R.t0], gigi: 'P', kamera: 'belakang', rangka: R, total: 4, kerucut: KERUCUT.map(x => R.ke(x, Y)), garis: [[R.ke(26, Y - 2.6), R.ke(26, Y + 2.6)]],
    panah: KERUCUT.map((x, i) => [...R.ke(x, Y + SISI[i] * 1.75), R.t0]),
    senggol() { jatuh++; },
    perbarui(m, t) {
      const q = setempat(R, m), tengah = q.x + Math.cos(q.t) * TENGAH, y = q.y + Math.sin(q.t) * TENGAH; cepat = Math.max(cepat, m.v);
      if (n < 3 && tengah > KERUCUT[n]) { if (Math.sign(y - Y) !== SISI[n]) salah++; n++; }
      if (n === 3 && q.x + U.L > 26) { const lulus = !salah && !jatuh; return { fase: 4, selesai: { lulus, judul: lulus ? 'Lolos semua kerucut' : jatuh ? `${jatuh} kerucut tersenggol` : 'Salah sisi', baris: [['Tersenggol', jatuh + ' dari 3'], ['Salah sisi', salah + ' kali'], ['Paling cepat', Math.round(cepat * 3.6) + ' km/jam'], ['Waktu', detik(t)]], saran: lulus ? 'Rapi. Coba lagi dengan setir yang lebih halus.' : 'Mulai belok waktu bumper depan melewati kerucut, lalu langsung balas.' } }; }
      if (n === 0 && m.gigi === 'P') return { fase: 1, teks: 'Injak rem, lalu pindah ke D', tombol: 'Tahan [S], lalu tekan [E]' };
      const h = laju(m, n + 1); if (h) return h;
      return [{ fase: 1, teks: 'Lewat kanan kerucut pertama', tombol: '[A] kiri, [D] kanan, tidak perlu gas' }, { fase: 2, teks: 'Lewat kiri kerucut kedua', tombol: '[A] kiri, [D] kanan' }, { fase: 3, teks: 'Lewat kanan kerucut ketiga', tombol: '[A] kiri, [D] kanan' }, { fase: 4, teks: 'Lurus sampai garis kuning', tombol: '' }][n];
    } };
}

export const panjangRute = J => Math.round(J.reduce((t, q, i) => i ? t + Math.hypot(q[0] - J[i - 1][0], q[1] - J[i - 1][1]) : 0, 0)) + ' m';
// ---------- 5. keliling TULT: dari depan ramp naik basemen di timur, memutari menara, berhenti di depan tangga
function keliling(jenis) {
  const { UKURAN: U } = spekMobil(jenis), n = RUTE.length, a = RUTE[n - 2], b = RUTE[n - 1], t1 = Math.atan2(b[1] - a[1], b[0] - a[0]), R = rangka(...b, t1), laju = penjagaLaju(6.4, 4.6), tikung = penjagaLaju(4.6, 3.2); let i = 0, cepat = 0, rem = false;
  return { tunggu: 1.5, mulai: [...RUTE[1], Math.atan2(RUTE[2][1] - RUTE[1][1], RUTE[2][0] - RUTE[1][0])], gigi: 'P', kamera: 'belakang', total: 4, rute: RUTE, garis: [[R.ke(0, -1.9), R.ke(0, 1.9)]],
    perbarui(m, t) {
      const [x, y] = m.titik(U.L, 0); cepat = Math.max(cepat, m.v); while (i < n - 1 && Math.hypot(RUTE[i][0] - x, RUTE[i][1] - y) < 6) i++;
      const [d] = R.dari(...m.titik(U.L + U.depan, 0));
      if (i === n - 1 && diam(m) && d > -2.5) return { fase: 4, selesai: { lulus: d <= 0, judul: d <= 0 ? 'Sampai di depan tangga' : 'Kelewatan garis', baris: [['Jarak', panjangRute(RUTE.slice(1))], ['Paling cepat', Math.round(cepat * 3.6) + ' km/jam'], ['Waktu', detik(t)]], saran: d > 0 ? 'Mulai mengerem lebih awal sebelum garis.' : cepat * 3.6 > 25 ? 'Di kampus cukup 20 km/jam. Coba lebih pelan.' : 'Kecepatannya sudah aman.' } };
      if (m.gigi === 'P') return { fase: 1, teks: 'Injak rem, lalu pindah ke D', tombol: 'Tahan [S], lalu tekan [E]' };
      const vn = m.v + jepit(m.a, 0, 4) * .45; rem = i > n * .8 && (d > -(1.2 + (m.v + vn) * .28 + vn * vn / 9) || rem && !diam(m));  // sekali muncul, "Berhenti" tetap sampai mobilnya diam
      const h = !rem && (i < n * .58 ? laju : tikung)(m, i < n * .38 ? 1 : i < n * .62 ? 2 : i < n * .8 ? 3 : 4); if (h) return h;
      return i < n * .38 ? { fase: 1, teks: 'Ikuti panah, belok pelan ke kiri', tombol: '[W] gas, [A] kiri, [D] kanan' } : i < n * .62 ? { fase: 2, teks: 'Terus memutari menara', tombol: '[W] gas, [A] kiri, [D] kanan' } : i < n * .8 ? { fase: 3, teks: 'Pelan, jalannya menikung ke kiri', tombol: 'Lepas [W] sebelum belok, [A] kiri' } : rem ? { fase: 4, teks: 'Berhenti di garis kuning', tombol: 'Tahan [S]' } : { fase: 4, teks: 'Lurus sampai garis kuning', tombol: '[W] gas' };
    } };
}

// ---------- jalan bebas: tidak ada nilai, tabrakan tidak menghentikan permainan
function bebas() {
  let jauh = 0, x = null, y = 0;
  return { mulai: [-28.2, 2, 90 * RAD], gigi: 'P', kamera: 'belakang', total: 0, bebas: true, perbarui(m) { if (x !== null) jauh += Math.min(1, Math.hypot(m.x - x, m.y - y)); x = m.x; y = m.y; if (m.gigi === 'P' && jauh < 1) return { fase: 0, teks: 'Injak rem, lalu pindah ke D', tombol: '' }; return { fase: 0, sepi: jauh > 40, teks: 'Jalan bebas', tombol: 'Pilih gigi D, lalu gas' }; } };
}

export { rangka, setempat, kotak, cm, detik, derajat, keliling };  // dipakai latihan-truk.js dan latihan-motor.js
// petunjuk untuk keyboard, dicari dari perintah aslinya
const PAPAN = [
  [/terbalik/, null, '[W] keluar dulu, lalu masuk mundur'], [/^Cukup/, null, 'Lepas [W], biarkan mobil meluncur'],
  [/^Jalan bebas/, null, '[W] maju, [S] mundur, [A] [D] setir'],
  [/^Injak rem, lalu pindah ke D/, 'Maju pelan', 'Tahan [W]'], [/^Lepas rem, mobil/, 'Maju pelan', 'Tahan [W]'], [/^Injak gas/, null, 'Tahan [W]'], [/^Rem, ber|^Berhenti di/, null, 'Tahan [S]'],
  [/^Maju, ban/, null, '[W] maju, lepas untuk berhenti'], [/^Kelewatan/, null, 'Tahan [S]'], [/^Berhenti, balas/, 'Balas setir penuh ke kanan', 'Tahan [D]'], [/penuh ke kanan$/, null, 'Tahan [D]'], [/penuh ke kiri$/, null, 'Tahan [A]'],
  [/^Mundur pelan, rem/, 'Mundur, setir tetap penuh ke kanan', 'Tahan [D] dan [S]'], [/^Mundur pelan, buntut/, null, 'Tahan [A] dan [S]'], [/^Luruskan setir sekarang/, null, 'Lepas [D], tetap tahan [S]'],
  [/^Mundur lurus/, null, 'Tahan [S], lepas untuk berhenti'], [/^Mundur pelan sampai/, null, 'Tahan [D] dan [S]'], [/^Luruskan setir, lalu/, 'Luruskan, lalu berhenti', 'Lepas semua tombol'], [/^Pindah ke P/, 'Berhenti sebentar', 'Lepas semua tombol'],
  [/^Belum lurus/, 'Belum lurus. Maju sedikit, lalu rapikan', '[W] maju, [S] mundur'], [/^Pojok/, null, '[W] maju, [S] mundur, lalu rapikan'], [/^Lewat/, null, '[W] maju, [A] kiri, [D] kanan'], [/^Lurus sampai/, null, 'Tahan [W]'], [/^Pelan/, null, '[W] pelan, [A] kiri'],
];
// HP, pindah gigi bebas: tidak perlu injak rem dulu. Mobil matic merayap begitu tuasnya masuk, jadi waktu setirnya harus diputar sambil diam, remnya yang disebut. Dipakai latihan mobil dan truk
const BEBAS = [[/^Injak rem, lalu pindah ke/, 'Pindah ke'], [/^Lepas rem, mobil jalan sendiri/, 'Mobil jalan sendiri, tanpa gas'], [/^Putar setir penuh/, 'Tahan rem, putar setir penuh']];
export const untukBebas = h => { const p = BEBAS.find(([r]) => r.test(h.teks)); return p ? { ...h, teks: h.teks.replace(...p), tombol: '' } : h; };
export const untukPapan = h => { if (h.papan) return { ...h, teks: h.papan[0], tombol: h.papan[1] }; const p = PAPAN.find(([r]) => r.test(h.teks)); return p ? { ...h, teks: p[1] || h.teks, tombol: p[2] } : h; };

// buat(tingkat, ulang, jenisMobil): tingkat dan ulang cuma dipakai balapan. L.jenisMobil = mobil yang dipakai menghitung petunjuknya
const untuk = f => (tingkat, ulang, jenis) => Object.assign(f(jenis), { jenisMobil: spekMobil(jenis).id });
// kelompok = tab-nya di layar Belajar (js/menu.js). Balapan dan jalan bebas tidak punya: tombolnya di layar depan
export const LATIHAN = [
  { id: 'balap-keliling', nama: 'Balapan kampus', tempat: 'Lawan 3 mobil, satu putaran kampus', pin: [-3, 22], balap: 'kampus', buat: (tingkat, ulang, jenis) => buatBalapan('kampus', tingkat, null, ulang, jenis, pilihLawan(ulang)) },
  { id: 'jalan', kelompok: 'dasar', nama: 'Jalan dan berhenti', tempat: 'Gas, rem, dan berhenti di garis', pin: [-28, 30], buat: untuk(jalan) },
  { id: 'mundur', kelompok: 'parkir', nama: 'Parkir mundur', tempat: 'Masuk petak parkir dengan mundur', pin: [-6, -.5], buat: untuk(mundur) },
  { id: 'paralel', kelompok: 'parkir', nama: 'Parkir paralel', tempat: 'Parkir di antara dua mobil', pin: [-46, -13], buat: untuk(paralel) },
  { id: 'zigzag', kelompok: 'dasar', nama: 'Zigzag', tempat: 'Lewati tiga kerucut tanpa kena', pin: [-16, 15.5], buat: untuk(zigzag) },
  { id: 'keliling', kelompok: 'dasar', nama: 'Keliling menara', tempat: 'Satu putaran, lalu berhenti', pin: [70, 42], buat: untuk(keliling) },
  { id: 'bebas', nama: 'Jalan bebas', tempat: 'Ke mana saja, tanpa nilai', pin: [-28, 8], buat: untuk(bebas) },
];
export const GAGAL = { mobil: ['Kena mobil lain', 'Berhenti dulu waktu ragu. Setir boleh diputar sambil diam.'], benda: ['Kena benda di pinggir', 'Beri jarak lebih dari pinggir, dan berhenti dulu waktu ragu.'] };
