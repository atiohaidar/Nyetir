// Latihan khusus motor: gas dan rem, rem mendadak, slalom, angka 8 (seperti ujian SIM C), putar balik, dan menikung. Bentuknya sama dengan latihan mobil (latihan.js), yang dinilai yang memang penting di motor: kaki tidak turun, garisnya, dan rebahnya.
// Tidak bergantung pada Three.js, jadi bisa diuji di Node (uji/motor-latihan.mjs). Angka dalam meter di koordinat gerak.
import { spekMobil } from './kendaraan.js'; import { cm, detik, keliling, rangka, setempat } from './latihan.js';
const RAD = Math.PI / 180, km = v => Math.round(Math.abs(v) * 3.6) + ' km/jam', U = spekMobil('motor').UKURAN, TENGAH = U.L / 2, diam = m => Math.abs(m.v) < .02, MULAI = { fase: 1, teks: 'Injak rem, lalu pindah ke D', tombol: 'Tahan [S], lalu tekan [E]', papan: ['Jalan pelan', 'Tahan [W]'] };
const hint = (fase, teks, tombol) => ({ fase, teks, tombol, papan: [teks, tombol] }), derajat = v => Math.round(Math.abs(v) / RAD) + '°';

// ---------- lurus: gas dan rem, lalu rem mendadak. Lajur barat parkiran, lurus ke arah barat
const LURUS = () => rangka(-28.2, -6, 90 * RAD);
function gasRem() {
  const R = LURUS(), GARIS = 40; let f = 0, cepat = 0;
  return { tunggu: 1.5, mulai: [...R.ke(0, 0), R.t0], gigi: 'P', garis: [[R.ke(GARIS, -1.5), R.ke(GARIS, 1.5)]], kamera: 'belakang', total: 3,
    perbarui(m, t) {
      const x = setempat(R, m).x + U.L + U.depan, sisa = GARIS - x; cepat = Math.max(cepat, m.v); if (m.v > 5.4) f = Math.max(f, 1); if (f === 1 && sisa < 1.5 + m.v * .5 + m.v * m.v / 9) f = 2; if (m.gigi === 'P' && t < 3) return MULAI;
      if (diam(m) && (sisa < 0 || f === 2 && sisa < 3)) { const ok = sisa >= 0; return { fase: 3, selesai: { lulus: ok, judul: ok ? 'Berhenti pas di garis' : 'Kelewatan garis', baris: [[ok ? 'Sisa ke garis' : 'Lewat dari garis', cm(sisa)], ['Paling cepat', km(cepat)], ['Waktu', detik(t)]], saran: ok ? 'Halus. Di motor, rem depan yang paling kuat, rem belakang menjaga motornya tetap tenang.' : 'Mulai mengerem lebih awal, dan tambah remnya pelan-pelan.' } }; }
      return diam(m) && f === 2 ? hint(3, 'Maju sedikit lagi', 'Ketuk [W]') : f === 2 ? hint(3, 'Rem halus, berhenti sebelum garis', 'Tahan [S]') : f ? m.v < 4.4 ? hint(2, 'Jaga lajunya sampai dekat garis', 'Ketuk [W]') : hint(2, 'Cukup, tahan lajunya', 'Lepas [W]') : hint(1, 'Gas sampai 20 km/jam', 'Tahan [W]');
    } };
}
function remMendadak() {
  const R = LURUS(), MULAI_REM = 27, BATAS = 12; let f = 0, v0 = 0, geser = 0;
  return { tunggu: 1.5, mulai: [...R.ke(0, 0), R.t0], gigi: 'P', garis: [[R.ke(MULAI_REM, -1.5), R.ke(MULAI_REM, 1.5)], [R.ke(MULAI_REM + BATAS, -1.5), R.ke(MULAI_REM + BATAS, 1.5)]], kamera: 'belakang', total: 3,
    perbarui(m, t) {
      const q = setempat(R, m), x = q.x + U.L + U.depan; if (m.gigi === 'P' && t < 3) return MULAI; if (f === 0 && x > MULAI_REM) { f = 1; v0 = m.v; } if (f) geser = Math.max(geser, Math.abs(q.y));
      if (f && diam(m)) { const d = x - MULAI_REM, cukup = v0 * 3.6 >= 34, ok = cukup && d <= BATAS && geser < 1.3; return { fase: 3, selesai: { lulus: ok, judul: !cukup ? 'Kurang cepat' : d > BATAS ? 'Kelewatan garis kedua' : ok ? 'Berhenti pendek dan lurus' : 'Motornya melenceng', baris: [['Laju waktu mengerem', km(v0)], ['Jarak berhenti', d.toFixed(1).replace('.', ',') + ' m'], ['Melenceng', cm(geser)]], saran: !cukup ? 'Gas penuh dari awal, sampai lewat 35 km/jam.' : ok ? 'Pakai dua rem bareng, motornya tetap tegak.' : 'Rem lurus dengan [S], jangan sambil belok. Rem belakang saja (Spasi) mudah mengunci dan jauh lebih panjang.' } }; }
      return f ? hint(3, 'REM!', 'Tahan [S], setang lurus') : x > MULAI_REM - 9 ? hint(2, 'Siap mengerem di garis pertama', 'Jari sudah di [S]') : hint(1, 'Gas penuh sampai 40 km/jam', 'Tahan [W]');
    } };
}

// ---------- jalur dengan titik-titik yang harus dilewati berurutan. T = titiknya di kerangka R, lebar = jauh paling besar dari garisnya, kaki = turun kalau berhenti di tengah jalan, pandu(n, m) = petunjuk
function jalur({ R, T, mulai, kerucut = [], lebar, kena = 1.3, kaki = true, garis, pandu, saran, judul, syarat = () => null, tambah = () => [] }) {
  let n = 0, jatuh = 0, turun = 0, berhenti = false, rebah = 0, cepat = 0, luar = 0, t0 = null, jauh = 0, xy = null; const ukur = { get rata() { return t0 == null ? 0 : jauh / Math.max(.1, ukur.t - t0); }, t: 0, cepat: 0 }, jarak = (x, y) => { let d = 1e9; for (let i = Math.max(1, n - 2); i <= Math.min(T.length - 1, n + 1); i++) { const [a, b] = T[i - 1], [p, q] = T[i], u = p - a, v = q - b, k = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * k, y - b - v * k)); } return d; };
  const panah = []; for (let i = 1; i < T.length; i++) { const [a, b] = T[i - 1], [p, q] = T[i]; panah.push([...R.ke((a + p) / 2, (b + q) / 2), R.t0 + Math.atan2(q - b, p - a)]); }
  return { mulai: [...R.ke(mulai[0], mulai[1]), R.t0 + mulai[2]], gigi: 'P', kamera: 'belakang', rangka: R, total: 3, kerucut: kerucut.map(p => R.ke(...p)), panah, garis: garis.map(g => g.map(p => R.ke(...p))), titik: T, senggol() { jatuh++; },
    perbarui(m, t) {
      const q = setempat(R, m), x = q.x + Math.cos(q.t) * TENGAH, y = q.y + Math.sin(q.t) * TENGAH; ukur.t = t; if (m.gigi === 'P' && t < 3) return MULAI; if (t0 == null && m.v > 1) t0 = t; if (xy && t0 != null) jauh += Math.hypot(x - xy[0], y - xy[1]); xy = [x, y];
      cepat = ukur.cepat = Math.max(cepat, m.v); rebah = Math.max(rebah, Math.abs(m.rebah)); if (t0 != null && n > 0 && kaki) { if (diam(m) && !berhenti) turun++; berhenti = diam(m); } while (n < T.length && Math.hypot(T[n][0] - x, T[n][1] - y) < (n === T.length - 1 ? kena * 1.4 : kena)) n++; const d = jarak(x, y); if (n > 0) luar = Math.max(luar, d);
      if (n > 0 && n < T.length && d > lebar + 2.5 || n >= T.length) { const kurang = syarat(ukur), nyasar = n < T.length, ok = !nyasar && !jatuh && !turun && luar <= lebar && !kurang; return { fase: 3, selesai: { lulus: ok, judul: ok ? judul : jatuh ? `${jatuh} kerucut tersenggol` : nyasar || luar > lebar ? 'Keluar dari jalurnya' : turun ? 'Kakinya turun' : kurang, baris: [...tambah(ukur), ['Rebah terdalam', derajat(rebah)], ...(kerucut.length ? [['Kerucut tersenggol', String(jatuh)]] : []), ...(kaki ? [['Kaki turun', turun + ' kali']] : []), ['Paling cepat', km(cepat)], ['Waktu', detik(t - (t0 ?? t))]], saran: ok ? 'Mantap. Coba lagi sedikit lebih cepat.' : saran(turun ? 'kaki' : jatuh ? 'kerucut' : kurang ? 'pelan' : 'luar') } }; }
      return pandu(n, m);
    } };
}
// halaman perpustakaan, lapangan yang sama dengan latihan manuver mobil. Petak 25 x 24 m dan jalur 45 m-nya rata dan kosong
const LAPANG = (x, y) => rangka(x, y, 0), CEPAT = hint(2, 'Terlalu cepat, lepas gas', 'Lepas [W]'), jaga = (batas, h) => m => m.v * 3.6 > batas ? { ...CEPAT, fase: h.fase } : h;
export const SLALOM = [5, 12, 19, 26];
const slalom = () => { const T = SLALOM.flatMap((x, i) => [[x, i % 2 ? .95 : -.95], ...(i < 3 ? [[x + 3.5, 0]] : [])]); T.push([29.2, 0]); return jalur({ R: LAPANG(-272, -376), T, mulai: [0, -.3, 0], kerucut: SLALOM.map(x => [x, 0]), lebar: 1.5, kena: 1.15, garis: [[[29.6, -2], [29.6, 2]]], judul: 'Lolos semua kerucut', saran: v => v === 'kaki' ? 'Jaga motornya tetap jalan. Gas sedikit saja, sekitar 12 km/jam.' : v === 'kerucut' ? 'Belok lebih awal: mulai pindah sisi begitu roda depan lewat kerucutnya.' : 'Lihat kerucut berikutnya, bukan yang di depan roda.',
  pandu: (n, m) => { const i = Math.min(3, n / 2 | 0); return jaga(20, n >= 7 ? hint(3, 'Lurus sampai garis kuning', 'Tahan [W] sebentar') : hint(i > 1 ? 2 : 1, `Kerucut ${i + 1}, lewat ${i % 2 ? 'kiri' : 'kanan'}`, i % 2 ? 'Ketuk [A], lalu balas [D]' : 'Ketuk [D], lalu balas [A]'))(m); } }); };
export const DELAPAN = 5;
const angkaDelapan = () => { const r = DELAPAN, T = [[0, -3], [0, 0]], putar = (s) => { for (let a = 45; a <= 360; a += 45) T.push([s * (-r + r * Math.cos(a * RAD)), r * Math.sin(a * RAD)]); }; putar(1); putar(-1); T.push([0, 4]); const K = [[-r, 0], [r, 0]]; for (const s of [1, -1]) for (const a of [70, 125, 180, 235, 290]) K.push([s * (-r + (r + 2.6) * Math.cos(a * RAD)), (r + 2.6) * Math.sin(a * RAD)]);
  return jalur({ R: LAPANG(-287, -424), T, mulai: [0, -8.6, 90 * RAD], kerucut: K, lebar: 1.9, garis: [[[-1.5, 5.2], [1.5, 5.2]]], judul: 'Angka 8 tanpa turun kaki', saran: v => v === 'kaki' ? 'Jangan sampai berhenti. Gas tipis terus, motornya baru seimbang kalau jalan.' : 'Setangnya ditahan rata, jangan diayun. Lihat ke arah lingkaran berikutnya.',
    pandu: (n, m) => jaga(19, n < 2 ? hint(1, 'Masuk lurus ke tengah', 'Tahan [W] pelan') : n < 9 ? hint(1, 'Putari lingkaran kiri', 'Tahan [A], [W] sedikit') : n < 10 ? hint(2, 'Sekarang balik ke kanan', 'Lepas [A], tahan [D]') : n < 17 ? hint(2, 'Putari lingkaran kanan', 'Tahan [D], [W] sedikit') : hint(3, 'Luruskan, keluar lewat garis', 'Lepas [D], tahan [W]'))(m) }); };
const putarBalik = () => { const r = 4.4, T = [[4, 0], [9, 0], [13, 0]]; for (let a = -45; a <= 90; a += 45) T.push([13 + r * Math.cos(a * RAD), r + r * Math.sin(a * RAD)]); T.push([9, 2 * r], [4, 2 * r]);
  return jalur({ R: LAPANG(-267, -380), T, mulai: [-1, 0, 0], kerucut: [[13, r], [9, r], [5, r], ...[-60, -20, 20, 60].map(a => [13.4 + 6.9 * Math.cos(a * RAD), r + 6.9 * Math.sin(a * RAD)])], lebar: 1.6, garis: [[[3, 2 * r - 1.6], [3, 2 * r + 1.6]]], judul: 'Putar balik dalam sekali jalan', saran: v => v === 'kaki' ? 'Pelan boleh, berhenti jangan. Tahan gas tipis selama berputar.' : 'Masuk dari sisi paling luar, pelan, lalu belokkan setangnya penuh.',
    pandu: (n, m) => jaga(n < 3 ? 22 : 15, n < 3 ? hint(1, 'Pelan, tetap di sisi luar', 'Ketuk [W], sekitar 12 km/jam') : n < 7 ? hint(2, 'Putar balik ke kiri', 'Tahan [A], [W] sedikit') : hint(3, 'Luruskan, gas sampai garis', 'Lepas [A], tahan [W]'))(m) }); };
// menikung di jalan yang memutari menara. Titiknya dari rute Keliling menara
const menikung = () => { const J = keliling('motor').rute.slice(2, 41), R = rangka(0, 0, 0), [a, b] = J, t0 = Math.atan2(b[1] - a[1], b[0] - a[0]), z = J.at(-1), y = J.at(-2), t1 = Math.atan2(z[1] - y[1], z[0] - y[0]), sisi = w => [z[0] - Math.sin(t1) * w, z[1] + Math.cos(t1) * w], N = J.length;
  const L = jalur({ R, T: J, mulai: [a[0] - 1.5 * Math.cos(t0), a[1] - 1.5 * Math.sin(t0), t0], lebar: 2.4, kena: 2.6, garis: [[sisi(1.9), sisi(-1.9)]], judul: 'Tikungannya rapi', syarat: q => q.rata * 3.6 < 24 ? 'Rapi, tapi terlalu pelan' : null, tambah: q => [['Laju rata-rata', km(q.rata)]], saran: v => v === 'pelan' ? 'Gasnya ditahan terus di sepanjang tikungan, sekitar 30 km/jam.' : v === 'kaki' ? 'Jangan berhenti di tengah jalan.' : 'Pelankan sebelum tikungan, bukan di tengahnya. Lalu rebahkan dan tahan gasnya.',
    pandu: (n, m) => { const v = m.v * 3.6, q = n / N; return v > 40 ? hint(q < .4 ? 1 : 2, 'Pelan dulu, tikungannya panjang', 'Lepas [W]') : q < .15 ? hint(1, 'Gas sampai 30 km/jam', 'Tahan [W]') : q < .72 ? hint(2, v < 25 ? 'Tambah gas, jaga rebahnya' : 'Rebah ke kiri, gas ditahan', '[W] gas, ketuk [A]') : hint(3, 'Tikungan terakhir, lihat ke ujungnya', '[W] gas, ketuk [A]'); } }); L.panah = L.panah.filter((_, i) => i % 2); return L; };

// kata-kata latihan mobil yang dipakai ulang di motor
const KATA = [[/\bSetir\b/g, 'Setang'], [/\bsetir(nya)?\b/g, 'setang$1'], [/\bMobil(mu|nya)?\b/g, 'Motor$1'], [/\bmobil(mu|nya)?\b/g, 'motor$1']], ganti = v => typeof v === 'string' ? KATA.reduce((s, [a, b]) => s.replace(a, b), v) : Array.isArray(v) ? v.map(ganti) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, ganti(q)])) : v;
const untuk = (f, kata) => () => { const L = Object.assign(f('motor'), { jenisMobil: 'motor' }); if (kata) { const p = L.perbarui.bind(L); L.perbarui = (...a) => ganti(p(...a)); } return L; };
export const LATIHAN_MOTOR = [
  { id: 'motor-gas', kelompok: 'dasar', nama: 'Gas dan rem', tempat: 'Jalan, lalu berhenti di garis', pin: [-28, 30], buat: untuk(gasRem) },
  { id: 'motor-rem', kelompok: 'dasar', nama: 'Rem mendadak', tempat: 'Berhenti sependek mungkin dari 40', pin: [-28, 24], buat: untuk(remMendadak) },
  { id: 'motor-keliling', kelompok: 'dasar', nama: 'Keliling menara', tempat: 'Satu putaran, lalu berhenti', pin: [70, 42], buat: untuk(keliling, true) },
  { id: 'motor-slalom', kelompok: 'tikungan', nama: 'Slalom', tempat: 'Selang-seling empat kerucut', pin: [-259, -376], buat: untuk(slalom) },
  { id: 'motor-delapan', kelompok: 'tikungan', nama: 'Angka 8', tempat: 'Seperti ujian SIM C, kaki tidak turun', pin: [-287, -424], buat: untuk(angkaDelapan) },
  { id: 'motor-balik', kelompok: 'tikungan', nama: 'Putar balik', tempat: 'Berputar sempit dalam sekali jalan', pin: [-255, -398], buat: untuk(putarBalik) },
  { id: 'motor-tikung', kelompok: 'tikungan', nama: 'Menikung', tempat: 'Rebah di tikungan panjang, 30 km/jam', pin: [72, 60], buat: untuk(menikung) },
];
