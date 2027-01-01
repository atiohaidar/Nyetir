// Tiga latihan manuver: putar balik rem tangan, J-turn, dan menangkap buntut yang keluar. Isinya sopir contoh (masukan untuk Mobil sungguhan, bukan animasi), petunjuk selagi menyetir, dan ulasan jalurnya.
// Tidak bergantung pada Three.js atau halaman, jadi bisa diuji di Node (uji/manuver.mjs). Berkas ini sengaja tidak mengimpor latihan.js, karena latihan.js yang memakainya.
// Kerangka jalur: titik asal = tempat manuvernya mulai, x = arah hidung mobil waktu itu, y = kiri. J-turn berjalan mundur, jadi jalurnya ke x negatif
import { Mobil, LANGKAH } from './gerak.js'; import { ERTIGA, rapikanJenis, spekMobil } from './kendaraan.js';
const G = 180 / Math.PI, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), sudut = a => Math.atan2(Math.sin(a), Math.cos(a)), km = v => Math.abs(v) * 3.6;
const rangka = (ox, oy, t0) => { const c = Math.cos(t0), s = Math.sin(t0); return { t0, ke: (x, y) => [ox + x * c - y * s, oy + x * s + y * c], dari: (x, y) => [(x - ox) * c + (y - oy) * s, (y - oy) * c - (x - ox) * s] }; };
const koma = (v = 0, n = 1) => v.toFixed(n).replace('.', ','), der = v => Math.round(v) + '°', dtk = v => koma(v) + ' detik', meter = v => koma(v) + ' m', laju = v => Math.round(km(v)) + ' km/jam';
// arah luncur satu titik mobil terhadap hidung (rad), 0 kalau hampir diam. Positif = meluncur ke kiri hidungnya, jadi buntutnya keluar ke kiri. b = letaknya di depan gandar belakang (m).
// Bawaannya titik berat: itu yang kelihatan, mobilnya melintang berapa derajat. b = 0 = selip ban belakang sendiri, untuk memutuskan buntutnya sudah kembali: di titik berat mobil yang cuma menikung biasa pun terbaca 7 derajat
const luncur = (m, b = m.spek.BADAN.b) => { const y = m.vl + m.w * b; return Math.hypot(m.v, y) < 1.5 ? 0 : Math.atan2(y, m.v); }, keSetir = (d, { ATUR: A, MENTOK }) => A.putaran * Math.tan(jepit(d, -MENTOK, MENTOK)) / Math.tan(MENTOK);

// putaran setir yang sama membelokkan mobil yang radius putarnya kecil lebih tajam: ukuran di sini dibuat untuk Ertiga, mobil lain dikalikan segini
const peka = S => S.RB / ERTIGA.RB, sebagian = S => peka(S) < .93 ? 'seperlima' : 'seperempat';

// ---------- sopir contoh. Tangannya paling cepat 2,6 putaran per detik (membanting J-turn 3,5), matanya melihat mobilnya sendiri, dan masukannya sama dengan jari di HP: tidak ada bantuan apa pun
// gerak = manuvernya sudah mulai (titik asal jalurnya), tahap = langkah 1 sampai 4 seperti di kartunya, selesai = contohnya tamat
export const LAJU = { putar: 45, jturn: 40, buntut: 40 };  // km/jam waktu masuk
const sopirkan = pikir => () => { let s = 0, t0 = null; const d = { tahap: 1, gerak: false, selesai: false, lama: 0, ke(n) { d.tahap = n; d.lama = 0; }, langkah(m, h) { t0 ??= m.t; const [mau, cepat, i] = pikir(d, m, m.t - t0, h); d.lama += h; s += jepit(mau - s, -cepat * h, cepat * h); return { jari: true, setir: s, ...i }; } }; return d; };
const SOPIR = {
  putar: sopirkan((d, m, a) => {
    const sisa = Math.PI - a; if (d.tahap === 1) { if (m.v < LAJU.putar / 3.6) return [-a * 3, 2.6, { gas: 1 }]; d.ke(2); d.gerak = true; }
    if (d.tahap === 2) { if (d.lama > .3 && sisa < m.w * .33) d.ke(3); else return [.7, 2.6, { tangan: d.lama > .15 }]; }  // tuasnya dilepas sepertiga detik sebelum hidungnya sampai
    if (d.tahap === 3) { if (d.lama > .3 && (m.w < 1 || m.v < -1)) d.ke(4); return [jepit(sisa * 1.2, -1, 1), 2.6, {}]; }
    if (m.v > 5.5) d.selesai = true; return [(m.v < 0 ? -1 : 1) * jepit(sisa * 1.5 - m.w * .2, -.6, .6), 2.6, { gas: .7 }];
  }),
  jturn: sopirkan((d, m, a) => {
    const sisa = Math.PI + a; if (d.tahap === 1) { if (-m.v < LAJU.jturn / 3.6) return [a * 3, 2.6, { gas: 1 }]; d.ke(2); d.gerak = true; }  // mundur dengan setir ke kiri: hidungnya ke kanan, jadi a turun ke -180 derajat
    if (d.tahap === 2) { if (-a * G > 80) d.ke(3); else return [m.spek.ATUR.putaran, 3.5, {}]; }
    if (d.tahap === 3) { if (d.lama > .17) m.gigi = 'D'; if (d.lama > .35) d.ke(4); return [0, 2.6, {}]; }
    if (m.v > 6.5) d.selesai = true; return [m.v > 1 ? keSetir(jepit(luncur0(m) - m.w * .1 - (Math.abs(m.w) < .6 ? sisa * .5 : 0), -.6, .6), m.spek) : 0, 2.6, { gas: .7 }];
  }),
  buntut: sopirkan((d, m, a, h) => {
    const b = luncur0(m); if (d.tahap === 1) { if (m.v >= LAJU.buntut / 3.6) d.gerak = true; if (!d.gerak) return [-a * 3, 2.6, { gas: 1 }]; d.belok = (d.belok || 0) + h; if (d.belok > .8) d.ke(2); else return [.28 * peka(m.spek), .8, { gas: .35 }]; }
    if (d.tahap === 2) { if (d.lama > .4) d.ke(3); else return [.28 * peka(m.spek), .8, { tangan: true }]; }
    if (d.tahap === 3) { if (d.lama > .3 && -b * G < 5) d.ke(4); return [keSetir(jepit(b - m.w * .12, -.6, .6), m.spek), 2.6, {}]; }  // roda depan diarahkan ke mana mobilnya meluncur
    if (d.lama > 1.3) d.selesai = true; return [keSetir(jepit(b - m.w * .12, -.4, .4), m.spek), 2.6, { gas: .4 }];
  }),
};
const luncur0 = m => Math.atan2(m.vl + m.w * m.spek.BADAN.b, Math.max(1, Math.abs(m.v)) * (Math.sign(m.v) || 1));

// jalur contohnya di tanah rata, dari fisika yang sama. Sebelum titik asal cuma disimpan 8 meter terakhir ancang-ancangnya. waktu 0 = titik asal
const LANGKAH_JALUR = Math.round(.05 / LANGKAH), ANCANG = 8, simpan = {};
function hitungContoh(id, jenis) {
  const d = SOPIR[id](), m = new Mobil(0, 0, 0, id === 'jturn' ? 'R' : 'D', jenis), J = []; let o = null, n = 0, t = 0, ujung = [0, 0, 0, 0];
  for (; t < 25 && !d.selesai; t += LANGKAH) { const i = d.langkah(m, LANGKAH); if (d.gerak && !o) o = { x: m.x, y: m.y, t: m.t, waktu: t }; if (n++ % LANGKAH_JALUR === 0) J.push({ x: m.x, y: m.y, t: m.t, v: m.v, tahap: d.tahap, waktu: t }); m.satu(LANGKAH, i); }
  const R = rangka(o.x, o.y, o.t), jalur = J.map(p => { const [x, y] = R.dari(p.x, p.y); return { x, y, t: p.t - o.t, v: p.v, tahap: p.tahap, waktu: p.waktu - o.waktu }; }).filter(p => p.waktu >= 0 || Math.abs(p.x) <= ANCANG);
  return { jalur, ancang: o.x, lama: t };
}
// tiap mobil punya contohnya sendiri, dihitung sekali
const contohnya = (id, jenis) => { jenis = rapikanJenis(jenis); return simpan[id + ' ' + jenis] ||= hitungContoh(id, jenis); };
export const jalurContoh = (id, jenis) => contohnya(id, jenis).jalur;
export const ancangContoh = (id, jenis) => contohnya(id, jenis).ancang;  // meter dari diam sampai manuvernya mulai, negatif = mundur

// angka contohnya, dihitung dengan penilaian yang sama: { baris: isi kartu hasilnya, sudut dan lebar: untuk mengukur `mirip` }
const angka = {};
function acuan(id, jenis) {
  const n0 = id + ' ' + jenis; if (angka[n0]) return angka[n0]; angka[n0] = { baris: {}, sudut: 0, lebar: 99 }; const L = MANUVER[id].buat(null, false, jenis), d = L.contoh.sopir(), m = new Mobil(...L.contoh.mulai, L.contoh.gigi, jenis); let h = {};
  for (let n = 0; n < 40 / LANGKAH && !h.selesai; n++) { if (n % 2 === 0) h = L.perbarui(m, n * LANGKAH); m.satu(LANGKAH, d.langkah(m, LANGKAH)); }
  return angka[n0] = { ...L.ukur(), baris: Object.fromEntries(h.selesai?.baris || []) };
}

// ---------- tempatnya: halaman parkir di depan Gedung Serba Guna (GSG), rata dan tanpa mobil parkir di jalurnya. Letak persisnya dicari supaya sapuan mobil paling jauh dari tepi aspal, pohon, dan tiang
// habis = sejauh ini dari tempat mulai manuvernya masih muat (m)
const TEMPAT = { putar: { di: [-682, -208, 180], habis: 46 }, jturn: { di: [-726, -210, 180], habis: 37 }, buntut: { di: [-676, -208, 168], habis: 34 } };

// ---------- yang sama di ketiganya: menghitung sudut dan lajunya, mencatat jalurnya, dan mengurus yang keluar aspal, berhenti di tengah, atau tidak pernah mulai
const P = (fase, teks, tombol, papan = teks) => ({ fase, teks, tombol, papan: [papan, tombol] });
const ke = arah => arah > 0 ? 'kiri' : 'kanan', tuts = arah => arah > 0 ? '[A]' : '[D]';
function latihan(id, jenis, { lebar, kerucut = [], siap, jalan, mulaiKalau, putusan, penuh, salahArah }) {
  jenis = rapikanJenis(jenis); const { UKURAN: U } = spekMobil(jenis), T = TEMPAT[id], R = rangka(T.di[0], T.di[1], T.di[2] / G), mundur = id === 'jturn', gigi = mundur ? 'R' : 'D';
  const q = { jenis, f: 1, aksi: 1, gerak: null, arah: 0, sudut: 0, puncak: 0, w: 0, geser: 0, geserMaks: 0, balik: 0, masuk: 0, setir: 0, tuas: 0, tuasLama: 0, lajuLepas: 0, selip: 0, pernahTuas: false, sejak: 0, cepat: 0, senggol: 0, habis: false }, J = []; let t0 = 0, keluar = 0, diam = 0, tSampel = -1, jalanLama = 0, bersalah = null, lurus = false;
  const cermin = () => q.arah && q.arah !== (mundur ? -1 : 1) ? -1 : 1;  // berputar ke sisi lain dari contohnya: contohnya yang dicerminkan
  const ulasan = () => {
    const contoh = jalurContoh(id, jenis).map(p => ({ x: p.x, y: p.y * cermin(), t: p.t * cermin(), tahap: p.tahap })), o = q.gerak || J[0], S = o && rangka(o.x, o.y, o.t), kamu = (S ? J : []).map(p => { const [x, y] = S.dari(p.x, p.y); return { x, y, t: p.t - o.t, tahap: p.tahap, waktu: p.waktu }; }).filter(p => !q.gerak || p.waktu >= q.gerak.waktu || Math.abs(p.x) <= ANCANG);
    const titik = [['contoh', contoh], ['kamu', kamu]].flatMap(([milik, D]) => [2, 3, 4].flatMap(n => { const p = D.find(p => p.tahap === n); return p ? [{ milik, tahap: n, x: p.x, y: p.y, t: p.t }] : []; }));
    return { contoh, kamu: kamu.map(({ x, y, t, tahap }) => ({ x, y, t, tahap })), lebar, titik, jenisMobil: jenis };
  };
  // lebar jalan yang disapu badan mobil sejak manuvernya mulai, sampai mobilnya sudah lurus lagi
  const sapuan = () => { if (!q.gerak) return 0; const S = rangka(q.gerak.x, q.gerak.y, q.gerak.t); let a = 0, b = 0; for (const p of J) if (p.waktu >= q.gerak.waktu && p.waktu <= (q.usai ?? 1e9)) { const [, y] = S.dari(p.x, p.y), r = p.t - S.t0, c = Math.cos(r), s = Math.sin(r); for (const f of [U.L + U.depan, -U.belakang]) for (const w of [U.W / 2, -U.W / 2]) { const Y = y + f * s + w * c; a = Math.min(a, Y); b = Math.max(b, Y); } } return b - a; };
  // tiap baris: namanya, angka pemain, angka contohnya
  const hasil = (lulus, judul, baris, saran) => { const A = acuan(id, jenis).baris; return { fase: 4, teks: judul, tombol: '', papan: [judul, ''], selesai: { lulus, judul, baris: [...baris, ...(q.senggol ? [['Kerucut tersenggol', q.senggol + '', '0']] : [])].map(([n, v, c = A[n]]) => c == null ? [n, v] : [n, v, c]), saran, ulasan: ulasan() } }; };
  const nilai = (judul, baris) => { const p = pilihPutusan(putusan(q, sapuan())); return hasil(!p.judul, p.judul || judul, baris, p.saran); };
  const gagal = (judul, saran) => hasil(false, judul, [['Paling cepat', laju(q.cepat)], ...(q.gerak ? [['Berputar', der(Math.max(0, q.sudut) * G)]] : [])], saran);
  // manuvernya terputus (menabrak, keluar aspal, atau berhenti di tengah): yang dibahas tetap manuvernya. Kalau manuvernya sendiri sudah benar, salahnya di sesudahnya
  const saran = () => {
    if (q.salah || salahArah && q.gerak && q.sisi < 0) return salahArah; if (!q.gerak) return q.cepat * 3.6 > LAJU[id] + 10 ? `Lajunya sampai ${laju(q.cepat)}, terlalu kencang. Cukup ${LAJU[id]} km/jam, lalu langsung kerjakan petunjuk beloknya.` : mundur ? 'Mundurnya belum lurus. Pegang setir di tengah, koreksinya sedikit saja.' : 'Jalannya belum lurus. Koreksi setir sedikit saja selagi menambah gas.';
    if (km(q.masuk) > LAJU[id] + 10) return `Masuknya ${laju(q.masuk)}, terlalu kencang. Cukup ${LAJU[id]} km/jam, supaya tempat yang dipakai lebih pendek.`;
    const s = pilihPutusan(putusan(q, sapuan())).saran; return /^Sudah mirip/.test(s) ? 'Manuvernya sudah mirip contohnya. Begitu mobilnya lurus lagi, lepas gas dan rem.' : s;
  };
  // gigiBebas = giginya harus bisa dipindah selagi jalan, juga kalau pemain memilih `Injak rem dulu` di Pengaturan
  const C = contohnya(id, jenis), L = {
    jenisMobil: jenis, mulai: [...R.ke(0, 0), R.t0], gigi: 'P', gigiBebas: mundur, kamera: 'belakang', rangka: R, total: 4, kerucut: kerucut.map(p => R.ke(...p)), senggol() { q.senggol++; }, ulasan, saran, penuh, ukur: () => ({ sudut: q.sudut * G, lebar: sapuan() }),
    contoh: { sopir: SOPIR[id], mulai: [...R.ke(0, 0), R.t0], gigi, lajuMulai: 0, pelan: id === 'buntut' ? { 2: .35, 3: .35 } : { 2: .4, 3: .4 }, lama: C.lama, asal: [...R.ke(C.ancang, 0), R.t0] },
    perbarui(m, t) {
      const dt = jepit(t - t0, 0, .1), [x0, y] = R.dari(m.x, m.y), x = mundur ? -x0 : x0, V = mundur ? -m.v : m.v, belok = sudut(m.t - R.t0); t0 = t; q.t = t; q.belok = belok; q.dt = dt; q.x = x; q.y = y; q.V = V; q.auto = m.auto; q.stik = !!m.stik;
      if (t - tSampel >= .048 || !J.length) { tSampel = t; J.push({ x: m.x, y: m.y, t: m.t, v: m.v, tahap: q.aksi, waktu: t }); } q.cepat = Math.max(q.cepat, Math.abs(m.v)); if (V > 1) jalanLama += dt;
      keluar = m.jenis && m.jenis.filter(j => j?.lunak).length > 1 ? keluar + dt : 0; diam = Math.abs(m.v) < .3 && Math.abs(m.w) < .1 ? diam + dt : 0;
      // manuvernya mulai begitu tangan bergerak. Koreksi kecil yang ternyata bukan apa-apa dibatalkan lagi
      if (!q.gerak && !q.habis && V > 5 && mulaiKalau(q, m)) { q.gerak = { x: m.x, y: m.y, t: m.t, waktu: t }; q.salah = false; q.masuk = Math.abs(m.v); q.aksi = Math.max(q.aksi, id === 'buntut' ? 1 : 2); }
      if (q.gerak) {
        q.sejak = t - q.gerak.waktu; const a = m.t - q.gerak.t; if (Math.abs(a) > .12 && !q.tarikDi && (!q.arah || q.puncak < .6)) q.arah = Math.sign(a); q.puncak = Math.max(q.puncak, Math.abs(a)); const r = salahArah && !q.tarikDi ? 1 : q.arah || Math.sign(m.s) * (mundur ? -1 : 1) || 1;
        q.sudut = a * r; q.w = m.w * r; const g = -luncur(m) * r * G, b = -luncur(m, 0) * r * G, naik = (v, lalu, laju = 0) => q.dt ? (v - lalu) / q.dt * .5 + laju * .5 : laju; q.laju = naik(g, q.geser, q.laju); q.lajuSelip = naik(b, q.selip, q.lajuSelip); q.geser = g; q.selip = b; q.sisi = r;
        q.setir = Math.max(q.setir, Math.abs(m.s)); q.tuas = m.tuas; if (m.tuas > .5) { q.pernahTuas = true; q.tuasLama += dt; q.lajuLepas = Math.hypot(m.v, m.vl); }
        if (q.sejak > 1 && !q.arah && !q.pernahTuas && !m.tuas && Math.abs(m.w) < .1 && Math.abs(m.s) < .06) { q.gerak = null; q.setir = q.sejak = q.puncak = 0; q.aksi = 1; q.f = Math.min(q.f, 1); }
      }
      if (keluar > .25 && !bersalah) bersalah = { teks: 'Keluar dari aspal, berhenti', judul: 'Keluar dari aspal', t };
      if (bersalah) return Math.abs(m.v) < .4 || t - bersalah.t > 5 ? gagal(bersalah.judul, saran()) : P(q.f, bersalah.teks, V > 0 && mundur ? 'Tahan [W]' : 'Tahan [S]');
      if (!q.gerak) {
        if (!m.auto && m.gigi !== gigi && Math.abs(m.v) < 1) return { fase: 1, teks: 'Injak rem, lalu pindah ke ' + gigi, tombol: '', papan: siap[1] };
        // hampir berhenti lagi sesudah separuh jalan, sisa ruangnya sudah tidak cukup, atau melenceng jauh dari jalurnya (lapangannya luas, jadi tidak ada tepi aspal yang menghentikan)
        if (x > T.habis || x < -24 || Math.abs(y) > 24 || jalanLama > 1 && x > 9 && V < .3 && diam > 2.5) q.habis = true;
        if (q.habis) return Math.abs(m.v) < .4 ? gagal('Belum sempat mulai', q.salah ? salahArah : q.cepat * 3.6 < LAJU[id] - 8 ? `Lajunya baru ${laju(q.cepat)}. ${ancang(m, mundur)} dari awal sampai ${LAJU[id]} km/jam.` : 'Lajunya sudah cukup. Begitu petunjuk beloknya muncul, langsung kerjakan.') : P(1, 'Ruangnya habis, berhenti', mundur ? 'Tahan [W]' : 'Tahan [S]');
        if (V < -.6) return P(1, mundur ? 'Mobilnya malah maju, pindah ke R' : 'Mobilnya malah mundur, pindah ke D', mundur ? 'Tahan [S]' : 'Tahan [W]');
        lurus = Math.abs(belok) > (lurus ? .05 : .13) || Math.abs(y) > (lurus ? 1.8 : 2.8) && Math.abs(belok) < .3 && y * belok * (mundur ? -1 : 1) > -.02 * Math.abs(y);
        if (lurus && V > 2 && q.f < 2) { const s = -Math.sign(Math.abs(belok) > .05 ? belok : y * (mundur ? -1 : 1)) * (mundur ? -1 : 1); return P(1, `Luruskan, sedikit ke ${ke(s)}`, `Ketuk ${tuts(s)}`); }
      } else if (diam > (q.f > 2 ? 6 : 4) || q.sejak > 16) return gagal('Berhenti di tengah', saran());
      return jalan(q, m, { nilai, sapuan });
    },
  };
  return L;
}
// daftar kesalahan, yang paling pokok di atas: [ada?, judul kalau karena itu belum lulus, saran]. Yang pertama ada itulah yang dibahas, jadi judul dan sarannya selalu tentang hal yang sama. Yang tidak berjudul cuma saran dan tidak menggagalkan
const pilihPutusan = D => { const [, judul, saran] = D.find(q => q[0] && q[1]) || D.find(q => q[0]); return { judul, saran }; };
// alat yang dipakai pemain: papan tik, stik (m.stik diisi js/utama.js), atau layar HP. Untuk kalimat yang menyebut tombolnya
const ancang = (m, mundur) => !mundur || !m.auto ? 'Gasnya ditahan penuh' : m.stik ? 'Stik atau picu mundurnya ditekan penuh' : 'Tahan S dan panah bawah bareng', dalamkan = q => !q.auto ? 'Putar setirnya lebih dalam' : q.stik ? 'Dorong stik setirnya sampai mentok' : 'Tekan A dan panah kiri bareng';
// stik game dan remote tidak punya tombol panah. Di latihan yang butuh nyetir niat (NIAT di gerak.js), picu atau stik yang ditekan sampai habis dianggap begitu
export const niatkan = (i, L) => L.penuh && i.arah != null ? { ...i, niat: i.niat || !!L.penuh.gas && i.pijak > .9, niatBelok: i.niatBelok || !!L.penuh.belok && Math.abs(i.arah) > .9 } : i;
// laju yang ditunggu: petunjuknya muncul sedikit lebih awal, karena orang butuh kira-kira sepertiga detik untuk membaca dan mulai bergerak
const cukup = (q, m, id, lonjak = .3) => (Math.abs(m.v) + jepit(m.a * (id === 'jturn' ? -1 : 1), 0, 4) * lonjak) * 3.6 >= LAJU[id];

// ---------- 1. putar balik rem tangan
const deret = (dari, sampai, jarak, w) => { const o = []; for (let x = dari; x <= sampai; x += jarak) o.push([x, w], [x, -w]); return o; };
const putar = (tingkat, ulang, jenis) => latihan('putar', jenis, {
  lebar: 13, penuh: { belok: true }, kerucut: deret(18, 54, 12, 6.2), siap: ['Gas sampai 45 km/jam', ['Gas sampai 45 km/jam', 'Tahan [W]']],
  mulaiKalau: (q, m) => m.tuas > .15 || q.f === 2 && (Math.abs(m.s) > .12 || m.auto && !!m.arahTadi) || Math.abs(m.w) > .5,
  jalan(q, m, { nilai, sapuan }) {
    if (!q.gerak) {
      if (q.f === 1 && (cukup(q, m, 'putar') || q.x > 36 && km(m.v) > 38)) q.f = 2; if (q.f === 2 && km(m.v) < 34) q.f = 1;
      if (km(m.v) > (q.ngebut ? 50 : 57)) { q.ngebut = true; return P(1, 'Terlalu cepat, lepas gas', 'Lepas [W]'); } q.ngebut = false;
      if (q.f === 2) return P(2, 'Belok kiri sambil tarik rem tangan', 'Tahan [A] dan [Panah kiri] dan [Spasi]'); return q.x > 24 && km(m.v) < 30 ? P(1, 'Terlalu pelan, gas lebih dalam', 'Tahan [W]') : P(1, 'Gas lurus sampai 45 km/jam', 'Tahan [W]');
    }
    const r = q.sisi, sisa = Math.PI - q.sudut; q.f = Math.max(q.f, 2);
    if (q.f === 2) { if (q.pernahTuas && !m.tuas) { q.f = 4; q.lepasDi = q.sudut; } else if (q.pernahTuas && (sisa < q.w * .5 || q.sejak > .9 && q.w < .5 && Math.abs(m.v) < 2)) q.f = 3; else if (!q.pernahTuas && (q.sejak > 3 || q.sudut > 1.6)) q.f = 4; }
    if (q.f === 3 && m.tuas < .1) { q.f = 4; q.lepasDi = q.sudut; }
    if (q.f === 4) { q.aksi = Math.max(q.aksi, 3); if (m.gas > .2 && !m.tuas) q.aksi = 4; if (m.gas > .2) q.gasLama = (q.gasLama || 0) + q.dt; if (q.jadi == null && Math.abs(q.w) < .5) { q.jadi = q.sudut; q.usai = q.t; } q.lama4 = (q.lama4 || 0) + q.dt;
      if (q.jadi != null && !m.tuas && m.v > 2.8 && Math.abs(q.w) < .7 && Math.abs(sisa) < .45 || q.lama4 > 8 && q.jadi != null) return nilai('Berbalik sekali jalan', [['Kecepatan masuk', laju(q.masuk)], ['Berputar', der(q.jadi * G)], ['Lebar jalan terpakai', meter(sapuan())], ['Rem tangan ditarik', dtk(q.tuasLama)], ['Waktu', dtk(q.sejak)]]); }
    const semua = `Tahan ${tuts(r)} dan [Panah ${ke(r)}] dan [Spasi]`, lupaBelok = m.auto ? !m.arahTadi : Math.abs(m.s) < .1;  // di papan tik setirnya ikut dibantu membalas, jadi yang dilihat tombolnya
    if (q.f === 2) return !q.pernahTuas && m.tuas < .1 && q.sejak > .4 ? P(2, 'Tarik rem tangan sekarang', semua) : lupaBelok && q.w < .5 && q.sejak > .4 ? P(2, 'Belok sekarang', semua) : P(2, `Tahan, terus belok ${ke(r)}`, semua);
    if (q.f === 3) return P(3, 'Lepas rem tangan dan setir', 'Lepas semuanya');
    if (m.tuas > .1) return P(3, 'Lepas rem tangan', 'Lepas [Spasi]');
    return Math.abs(sisa) > .4 ? P(4, `Gas sambil belok ${ke(sisa > 0 ? r : -r)}`, `Tahan [W] dan ${tuts(sisa > 0 ? r : -r)}`) : P(4, 'Gas, keluar ke arah semula', 'Tahan [W]');
  },
  putusan(q, w) {
    const jadi = q.jadi ?? q.sudut, a = Math.round(jadi * G), masuk = laju(q.masuk), C = acuan('putar', q.jenis), mentok = !q.auto && q.setir > 1.1, kedalaman = `Berputar ${a} derajat. Setirnya terlalu dalam, jadi ban depannya ikut selip. Cukup setengah putaran.`; return [
      [!q.pernahTuas, 'Rem tangan belum ditarik', 'Rem tangannya belum ditarik. Tarik bersamaan dengan belok, karena rem itulah yang membuat buntutnya berputar.'],
      [km(q.masuk) < 34, 'Masuknya kurang kencang', `Masuknya baru ${masuk}, tenaganya kurang untuk berbalik. Tahan gas sampai 45 km/jam.`],
      [a < 140 && q.lepasDi * G < 130, 'Belum berbalik', `Rem tangan dilepas terlalu cepat, putarannya berhenti di ${a} derajat. Tahan sampai mobilnya hampir berbalik.`],
      [q.tuasLama < .6, 'Buntutnya belum meluncur', `Rem tangan cuma ditarik ${dtk(q.tuasLama)}, jadi mobilnya berbelok biasa. Tahan sampai mobilnya hampir berbalik.`],
      [a < 140 && q.setir < .3, 'Belum berbalik', `Setirnya kurang dalam, putarannya berhenti di ${a} derajat. ${dalamkan(q)} sambil menarik rem tangan.`],
      [a < 140 && q.tuasLama > 3.2, 'Belum berbalik', `Rem tangan ditahan ${dtk(q.tuasLama)}, mobilnya keburu berhenti di ${a} derajat. ${dalamkan(q)} dari awal, lalu lepas sebelum mobilnya diam.`],
      [a < 140, 'Belum berbalik', mentok ? kedalaman : `Putarannya berhenti di ${a} derajat. ${dalamkan(q)} sejak rem tangannya ditarik.`],
      [a > 225, 'Berputar terlalu jauh', `Berputar ${a} derajat, kelewatan. Lepas rem tangan dan setir sedikit lebih awal.`],
      [w >= 13, 'Terlalu lebar', `Memakai jalan ${meter(w)}. Tarik rem tangan bersamaan dengan belok, jangan sesudahnya.`],
      [q.tuasLama > 3.2, null, `Rem tangan ditahan ${dtk(q.tuasLama)}, mobilnya keburu berhenti di ${a} derajat. Lepas waktu hidungnya hampir menghadap ke belakang.`],
      // menahan lebih lama cuma berguna selama mobilnya masih punya laju
      [a < 160, null, mentok ? kedalaman : q.lajuLepas > 2.5 ? `Sudah berbalik ${a} derajat. Tahan rem tangan sebentar lagi supaya hidungnya pas ke belakang.` : `Sudah berbalik ${a} derajat, lalu mobilnya habis tenaga. ${dalamkan(q)} sejak awal supaya berputarnya lebih cepat.`],
      [q.tuasLama > 2.2, null, `Rem tangan ditahan ${dtk(q.tuasLama)}, mobilnya keburu berhenti. Lepas waktu hidungnya hampir menghadap ke belakang.`],
      [a > 195, null, `Berputar ${a} derajat, lewat sedikit. Lepas rem tangan dan setir sedikit lebih awal.`],
      [km(q.masuk) > 55, null, `Masuknya ${masuk}, terlalu kencang. Cukup 45 km/jam, tempat yang dipakai jadi lebih pendek.`],
      [q.senggol || w > C.lebar + 1.5, null, `${q.senggol ? 'Kerucutnya tersenggol' : `Memakai jalan ${meter(w)}, di contohnya ${meter(C.lebar)}`}. Tarik rem tangan bersamaan dengan belok supaya lebih sempit.`],
      [true, null, 'Sudah mirip contohnya. Coba langsung gas begitu rem tangannya lepas, supaya tidak sempat berhenti.']];
  },
});

// ---------- 2. J-turn. Papan tik: tombol dan panahnya ditekan bareng (NIAT di gerak.js). Tanpa panah, mundurnya berhenti di 25 km/jam dan beloknya ditahan, jadi mobil tidak pernah berbalik
const jturn = (tingkat, ulang, jenis) => latihan('jturn', jenis, {
  lebar: 12, penuh: { gas: true, belok: true }, kerucut: deret(-60, -12, 12, 6), siap: ['Mundur sampai 40 km/jam', ['Mundur lurus sampai 40 km/jam', 'Tahan [S] dan [Panah bawah]']],
  mulaiKalau: (q, m) => q.f === 2 && (Math.abs(m.s) > .15 || m.auto && !!m.arahTadi) || Math.abs(m.w) > .5,
  jalan(q, m, { nilai, sapuan }) {
    if (!q.gerak) {
      if (q.f === 1 && (cukup(q, m, 'jturn') || q.x > 26 && km(m.v) > 30)) q.f = 2; if (q.f === 2 && km(m.v) < 24) q.f = 1;
      if (q.f === 2) return P(2, 'Lepas gas, putar setir penuh ke kiri', 'Lepas [S], tahan [A] dan [Panah kiri]', 'Banting setir ke kiri'); return q.x > 14 && km(m.v) < 23 ? P(1, 'Terlalu pelan, gas lebih dalam', 'Tahan [S] dan [Panah bawah]') : P(1, 'Gas, mundur lurus sampai 40 km/jam', 'Tahan [S] dan [Panah bawah]', 'Mundur lurus sampai 40 km/jam');
    }
    const r = q.sisi, sisa = Math.PI - q.sudut, D = m.gigi === 'D', s0 = -r; q.f = Math.max(q.f, 2);  // s0 = arah setir yang memulai: waktu mundur, setir ke kiri membawa hidung ke kanan
    if (q.f === 2 && (q.sudut + q.w * (q.auto ? .15 : .4) > 1.5 || q.sejak > 2.2 && q.w < .6)) q.f = 3; if (D && q.diD == null) { q.diD = q.sudut; q.lajuD = Math.max(0, -m.v); q.aksi = 3; } if (!D) { q.henti = Math.hypot(m.v, m.vl) < .4 && Math.abs(m.w) < .2 ? (q.henti || 0) + q.dt : 0; q.sempatDiam ||= q.henti > .5; }
    if (D && q.f < 4 && q.sudut > 2.3) q.f = 4; if (D && q.f < 4 && q.w < .5 && q.sejak > .8) q.f = 4;
    if (D && m.gas > .2 && q.sudut > 1.9) q.aksi = 4; if (D && q.jadi == null && Math.abs(q.w) < .5) { q.jadi = q.sudut; q.usai = q.t; }
    if (q.f >= 3) { q.lama4 = (q.lama4 || 0) + q.dt; if (q.jadi != null && m.v > 2.8 && Math.abs(q.w) < .6 && Math.abs(sisa) < .45 || q.lama4 > 9) return nilai('Berbalik tanpa berhenti', [['Kecepatan mundur', laju(q.masuk)], ['Berputar', der((q.jadi ?? q.sudut) * G)], ['Lebar jalan terpakai', meter(sapuan())], ['Pindah ke D di', q.diD == null ? 'belum' : der(q.diD * G)], ['Laju mundur waktu itu', q.diD == null ? '-' : laju(q.lajuD)]]); }
    if (q.f === 2) return P(2, `Tahan setir penuh ke ${ke(s0)}`, `Tahan ${tuts(s0)} dan [Panah ${ke(s0)}]`);
    if (!D) return P(3, 'Pindah ke D sekarang', 'Tahan [W] dan [Panah atas]', 'Lepas setir, langsung gas maju');
    if (q.f === 3) return P(3, 'Luruskan setir, lalu gas', 'Tahan [W] dan [Panah atas]', 'Lepas setir, langsung gas maju');
    return Math.abs(sisa) > .4 && q.w < .8 ? P(4, `Gas sambil belok ${ke(sisa > 0 ? r : -r)}`, `Tahan [W] dan ${tuts(sisa > 0 ? r : -r)}`) : P(4, 'Gas, lanjut ke arah yang sama', 'Tahan [W]');
  },
  putusan(q, w) {
    const a = Math.round((q.jadi ?? q.sudut) * G), D = q.diD * G, C = acuan('jturn', q.jenis), sempit = `${q.auto ? dalamkan(q) + ' begitu gasnya dilepas' : 'Putar setir lebih cepat sampai mentok'}, supaya lebih sempit.`; return [
      [km(q.masuk) < 28, 'Mundurnya kurang kencang', `Mundurnya baru ${laju(q.masuk)}, tenaganya kurang untuk berbalik. ${ancang(q, true)} sampai 40 km/jam.`],
      [q.setir < 1 && !(a >= 150 && w < 12 && km(q.lajuD) <= 15), 'Belum berbalik', `Setirnya kurang dalam. ${q.auto ? dalamkan(q) : 'Putar cepat sampai mentok'}, supaya hidungnya terlempar ke samping.`],
      [q.diD == null, 'Belum pindah ke D', 'Giginya masih di R. Pindah ke D waktu mobilnya melintang, lalu gas.'],
      // inti tekniknya: waktu mobil melintang ia meluncur ke samping, jadi rodanya hampir tidak menggelinding dan giginya aman dipindah
      [D < 45 || km(q.lajuD) > 15, 'Pindah ke D terlalu cepat', `Waktu pindah ke D mobilnya masih mundur ${laju(q.lajuD)}, di mobil asli transmisinya bisa rusak. Tunggu sampai melintang, waktu rodanya hampir diam.`],
      [q.sempatDiam, 'Berhenti dulu di tengah', 'Mobilnya sempat berhenti sebelum pindah ke D. Pindahkan selagi hidungnya masih berputar, waktu mobilnya melintang.'],
      [a < 150, 'Belum berbalik', `Putarannya berhenti di ${a} derajat. Banting setirnya lebih cepat dan tahan sampai mobilnya melintang.`],
      [a > 212, 'Berputar terlalu jauh', `Berputar ${a} derajat, kelewatan. Luruskan setir sedikit lebih awal.`],
      [w >= 12, 'Terlalu lebar', `Memakai jalan ${meter(w)}. ${sempit}`],
      [km(q.lajuD) > 8, null, `Waktu pindah ke D mobilnya masih mundur ${laju(q.lajuD)}. Tunggu sedikit lagi, sampai rodanya hampir berhenti menggelinding.`],
      [D > 150, null, `Pindah ke D baru di ${der(D)}. Coba lebih awal, waktu mobilnya melintang.`],
      [q.senggol || w > C.lebar + 1.5, null, `${q.senggol ? 'Kerucutnya tersenggol' : `Memakai jalan ${meter(w)}, di contohnya ${meter(C.lebar)}`}. ${sempit}`],
      [a < 165, null, `Berputar ${a} derajat, kurang sedikit. Tahan setirnya sebentar lagi sebelum diluruskan.`],
      [a > 197, null, `Berputar ${a} derajat, lewat sedikit. Luruskan setir sedikit lebih awal.`],
      [km(q.masuk) > 48, null, `Mundurnya ${laju(q.masuk)}, lebih dari yang perlu. Cukup 40 km/jam.`],
      [true, null, 'Sudah mirip contohnya. Coba lagi sampai mobilnya langsung lurus waktu digas.']];
  },
});

// ---------- 3. menangkap buntut. Mobil berpenggerak depan jarang membuang buntutnya sendiri, jadi dipancing dengan rem tangan sebentar di belokan landai. Yang dilatih balasannya: setir ke arah buntutnya keluar
const buntut = (tingkat, ulang, jenis) => latihan('buntut', jenis, {
  lebar: 36, siap: ['Gas sampai 40 km/jam', ['Gas sampai 40 km/jam', 'Tahan [W]']],
  salahArah: 'Beloknya ke kanan, padahal di sana ruangnya sempit. Mulai lagi dengan belok ke kiri.',
  mulaiKalau: (q, m) => m.tuas > .15 || q.f === 2 && (m.s > .1 || m.auto && m.arahTadi > 0) || m.w > .4,
  jalan(q, m, { nilai }) {
    if (!q.gerak) {
      if (q.f === 1 && (cukup(q, m, 'buntut') || q.x > 27 && km(m.v) > 34)) q.f = 2; if (q.f === 2 && km(m.v) < 30) q.f = 1;
      if (km(m.v) > (q.ngebut ? 44 : 50)) { q.ngebut = true; return P(1, 'Terlalu cepat, lepas gas', 'Lepas [W]'); } q.ngebut = false;
      // ruangnya cuma ada di kiri, jadi yang ke kanan diluruskan dulu
      if (q.f === 2) { const kanan = m.auto ? m.arahTadi < 0 : m.s < -.1; if (kanan && (q.kanan = (q.kanan || 0) + q.dt) > .7) q.salah = true; if (kanan && q.kanan > .2 || q.belok < -.13) return P(1, 'Ke kiri, di kanan ruangnya sempit', 'Tahan [A]'); }
      if (q.f === 2) return P(1, `Belok kiri sedikit, ${sebagian(m.spek)} putaran`, 'Lepas [W], tahan [A]', 'Belok kiri pelan'); return q.x > 20 && km(m.v) < 27 ? P(1, 'Terlalu pelan, gas lebih dalam', 'Tahan [W]') : P(1, 'Gas lurus sampai 40 km/jam', 'Tahan [W]');
    }
    const kartu = () => nilai('Buntut tertangkap', [['Kecepatan masuk', laju(q.masuk)], ['Buntut keluar', der(q.geserMaks)], ['Setir dibalas sesudah', q.balasDi == null ? 'belum' : dtk(q.balasDi)], ['Ayunan balik', der(Math.max(0, q.balik))], ['Rem tangan ditarik', dtk(q.tuasLama)]]), r = q.sisi, g = q.geser, cepat = Math.hypot(m.v, m.vl); q.f = Math.max(q.f, 2); if (g > q.geserMaks && cepat > 2) q.geserMaks = g;
    if (m.tuas > .5 && !q.tarikDi) { q.tarikDi = q.t; q.setirTarik = Math.abs(m.s); q.aksi = 2; q.arah = Math.abs(m.w) > .05 ? Math.sign(m.w) : r; /* arah belokannya dikunci di sini: ayunan balik sesudahnya bukan belokan ke sisi lain */ } if (q.tarikDi) q.balik = Math.max(q.balik, cepat > 2 ? -q.selip : 0); if (q.tarikDi && m.tuas < .1) q.sejakLepas = (q.sejakLepas || 0) + q.dt;
    if (q.f === 2 && q.tarikDi && (g + jepit(q.laju, 0, 200) * .22 > 7 || q.tuasLama > .12)) q.f = 3;
    // tangan sopir sendiri yang membalas, bukan bantuan setir di laptop (arahTadi = tombol atau stik yang sedang ditekan)
    if (q.tarikDi && g > 4 && q.balasDi == null) { if (m.auto ? m.arahTadi * r < 0 || m.s * r < -.05 && (q.dibantu = true, false) : m.s * r < -.06) { q.balasDi = q.t - q.tarikDi; q.aksi = 3; } }
    // buntutnya sudah kembali, atau tidak jadi keluar: jangan disuruh membalas terus. Kalau ragu, dibatasi waktunya, dan hidung yang sudah berputar ke arah balasan berarti balasannya sudah cukup
    if (q.f === 3 && m.tuas < .1 && !q.pintir) { const b = q.selip; if (q.geserMaks > 6 && (b < 5 || b + jepit(q.lajuSelip, -300, 0) * .3 < 2) || q.t - q.tarikDi > .7 && b < 2 || q.sejakLepas > 1.2 && b < 12 || q.w < -.35 && b < 9) q.f = 4; }
    if (q.f === 4) { q.aksi = 4; if (q.sudut < q.sudutBalas - .5) q.kebablasan = true; else q.sudutBalas = Math.max(q.sudutBalas ?? -9, q.sudut); }  // buntutnya sudah kembali, tetapi mobilnya terus berbelok ke arah balasannya
    const melintir = q.tarikDi && (g > 65 && cepat > 1 || q.sudut > 2.3); if (melintir) q.pintir = true;
    q.tenang = q.f === 4 && Math.abs(g) < 4 && Math.abs(q.w) < .3 && m.v > 2 ? (q.tenang || 0) + q.dt : 0; if (q.pintir ? cepat < .6 || Math.abs(q.w) < .2 && cepat > 2 && Math.abs(g) < 5 : q.tenang > .6) return kartu();
    if (!q.tarikDi && (q.sudut > 1.5 || q.sejak > 4)) q.lupa = true; if (q.lupa) return cepat < .5 ? kartu() : P(2, 'Belum ditarik. Berhenti dulu', 'Tahan [S]');
    if (q.pintir) return m.tuas > .1 ? P(3, 'Melintir. Lepas rem tangan', 'Lepas [Spasi]') : P(3, 'Melintir, injak rem', 'Tahan [S]');
    if (q.f === 2 && !q.tarikDi && q.w < -.1) return P(1, 'Ke kiri, di kanan ruangnya sempit', 'Tahan [A]');
    if (q.f === 2 && !q.tarikDi && !m.auto && (q.dalam = m.s > (q.dalam ? .33 : q.siap ? .46 : .39) * peka(m.spek))) return P(1, 'Terlalu dalam, kurangi setirnya', '');  // dari sini rem tangannya membuat mobil melintir, secepat apa pun dibalas
    if (q.f === 2) return q.sejak < .55 || q.w < .22 && q.sejak < 1.1 ? P(1, `Belok ${ke(r)} sedikit, tahan`, `Tahan ${tuts(r)}`, `Belok ${ke(r)} pelan, tahan`) : (q.siap = true, P(2, 'Tahan setir, tarik rem tangan sebentar', `Tahan ${tuts(r)} dan [Spasi]`));
    if (q.f === 3) return m.tuas < .3 && g > 14 && g + jepit(q.laju, -300, 300) * .15 > 14 ? P(3, `Setir lebih dalam ke ${ke(-r)}`, `Tahan ${tuts(-r)}`) : m.tuas > .3 || q.t - q.tarikDi < .8 ? P(3, `Lepas rem tangan, setir ke ${ke(-r)}`, `Lepas [Spasi], tahan ${tuts(-r)}`) : P(3, `Tahan setir ke ${ke(-r)}`, `Tahan ${tuts(-r)}`);
    return q.selip < -6 ? P(4, `Berayun balik, setir ke ${ke(r)}`, `Ketuk ${tuts(r)}`) : P(4, 'Luruskan setir, gas pelan', m.auto && m.arahTadi * r < 0 ? `Lepas ${tuts(-r)}, tahan [W]` : 'Tahan [W]');
  },
  putusan(q) {
    const arah = ke(-(q.sisi || 1)), belok = q.sudut * G - acuan('buntut', q.jenis).sudut, S = spekMobil(q.jenis), dalam = !q.auto && q.setirTarik > .39 * peka(S); return [
      [!q.tarikDi, 'Rem tangan belum ditarik', 'Rem tangannya belum ditarik. Tarik sebentar selagi mobilnya sedang berbelok.'],
      [q.pintir && q.tuasLama > 1.1, 'Mobilnya melintir', `Rem tangan ditahan ${dtk(q.tuasLama)}, terlalu lama. Tarik sebentar saja, kira-kira setengah detik.`],
      [q.pintir && dalam, 'Mobilnya melintir', `Setirnya ${koma(q.setirTarik)} putaran waktu rem tangan ditarik, terlalu dalam. Cukup kira-kira ${sebagian(S)} putaran.`],
      [q.pintir && q.balasDi == null, 'Mobilnya melintir', 'Setirnya belum dibalas. Begitu buntut keluar, putar setir ke arah buntutnya.'],
      [q.pintir && q.balasDi > .5, 'Mobilnya melintir', `Setir dibalas ${dtk(q.balasDi)} sesudah rem tangan ditarik, terlambat. Balas begitu buntutnya mulai keluar.`],
      [q.pintir, 'Mobilnya melintir', 'Balasannya kurang dalam. Putar setir lebih jauh ke arah buntutnya, lalu lepas rem tangannya.'],
      [q.kebablasan && q.geserMaks < 9, 'Terlalu lama membalas', `Setir ke ${arah} ditahan terlalu lama, mobilnya jadi berbelok ke sana. Luruskan setir begitu buntutnya mulai kembali.`],
      [q.geserMaks < 9, 'Buntutnya belum keluar', km(q.masuk) < 30 ? `Masuknya baru ${laju(q.masuk)}. Tahan gas sampai 40 km/jam supaya buntutnya mau keluar.` : `Buntutnya baru keluar ${der(q.geserMaks)}. Tarik rem tangan sedikit lebih lama selagi setirnya masih berbelok.`],
      [q.balik > 12, 'Berayun ke sisi lain', `Buntutnya berayun ${der(q.balik)} ke sisi lain. Luruskan setir begitu buntutnya mulai kembali.`],
      // yang dilatih balasannya, jadi yang cuma ditolong bantuan setir papan tik belum lulus
      [q.balasDi == null, 'Setir belum dibalas', q.auto && q.dibantu ? `Buntutnya pulih karena bantuan setir, bukan karena tanganmu. Coba ${q.stik ? 'dorong stik' : `tekan ${arah === 'kanan' ? 'D' : 'A'}`} sendiri begitu buntutnya keluar.` : 'Setirnya belum dibalas. Begitu buntut keluar, putar setir ke arah buntutnya.'],
      [q.kebablasan || belok < -20, null, `Setir ke ${arah} ditahan terlalu lama, mobilnya jadi berbelok ke sana. Luruskan setir begitu buntutnya mulai kembali.`],
      [q.tuasLama > 1.1, null, `Rem tangan ditahan ${dtk(q.tuasLama)}, terlalu lama. Tarik sebentar saja, kira-kira setengah detik.`],
      [dalam, null, `Setirnya ${koma(q.setirTarik)} putaran waktu rem tangan ditarik. Cukup ${sebagian(S)} putaran, supaya buntutnya lebih mudah ditangkap.`],
      [q.balasDi > .75, null, `Setir dibalas ${dtk(q.balasDi)} sesudah rem tangan ditarik. Coba lebih awal, begitu buntutnya mulai keluar.`],
      [q.geserMaks > 26, null, `Buntutnya keluar ${der(q.geserMaks)}, di contohnya ${acuan('buntut', q.jenis).baris['Buntut keluar']}. Lepas rem tangan lebih cepat, supaya lebih mudah ditangkap.`],
      [q.geserMaks < 12, null, `Sudah tertangkap, tapi buntutnya baru keluar ${der(q.geserMaks)}. Tarik rem tangan sedikit lebih lama supaya lebih terasa.`],
      [belok > 20, null, `Buntutnya tertangkap, tapi mobilnya berbelok ${der(belok)} lebih jauh dari contohnya. Balas setir sedikit lebih awal.`],
      [true, null, 'Sudah mirip contohnya. Lihat ke arah yang dituju, tanganmu akan ikut ke sana.']];
  },
});

// kendali di layar HP yang diminta petunjuknya: gas, rem, setir, remtangan, atau gigi R dan D. Yang disuruh lepas tidak ikut. Di laptop tombolnya sudah tertulis di petunjuknya
export function mintaHP(teks) {
  const t = teks.replace(/[Ll]epas (rem tangan dan setir|rem tangan|setir|gas)/g, ''), g = t.match(/[Pp]indah ke ([PRD])/)?.[1], B = []; if (g) return [g]; if (/berhenti$|dulu$|injak rem$/i.test(t) && !/tahan rem tangan/i.test(t)) return ['rem'];
  if (/[Gg]as(nya)?\b/.test(t)) B.push('gas'); if (/[Bb]elok|setir|[Ll]uruskan|^Ke k/i.test(t)) B.push('setir'); if (/[Tt](arik|ahan) rem tangan|^Tahan, terus/.test(t)) B.push('remtangan'); return B;
}

// ---------- daftarnya. langkah = isi kartu contoh, tuts = tombol papan tiknya. pin = letak di peta
const pin = id => { const [x, y, a] = TEMPAT[id].di, d = { putar: 26, jturn: -24, buntut: 0 }[id]; return [Math.round(x + d * Math.cos(a / G)), Math.round(y + d * Math.sin(a / G))]; };  // tempat manuvernya, digeser supaya ketiga tandanya tidak bertumpuk
export const MANUVER = {
  putar: { id: 'putar', nama: 'Putar balik rem tangan', tempat: 'Halaman GSG', kelompok: 'manuver', pin: pin('putar'), masuk: 'Masuk 45 km/jam, jalan 7 meter cukup',
    langkah: [{ teks: 'Lurus sampai 45 km/jam', tuts: ['W'] }, { teks: 'Belok kiri sambil tarik rem tangan', tuts: ['A', '+', 'Panah kiri', '+', 'Spasi'] }, { teks: 'Hampir berbalik: lepas rem tangan dan setir', tuts: ['Lepas semuanya'] }, { teks: 'Gas, keluar ke arah semula', tuts: ['W'] }],
    hati: 'Jangan pernah dicoba di jalan umum, buntutnya menyapu seluruh lebar jalan. Mobil tinggi bisa terguling kalau bannya kena kanstin waktu melintang. Rem tangan yang berupa tombol tidak bisa dipakai untuk ini. Belajarnya di lahan kosong yang luas bersama pelatih.', buat: putar },
  jturn: { id: 'jturn', nama: 'J-turn', tempat: 'Halaman GSG', kelompok: 'manuver', pin: pin('jturn'), masuk: 'Mundur 40 km/jam, jalan 6 meter cukup',
    langkah: [{ teks: 'Mundur lurus sampai 40 km/jam', tuts: ['S', '+', 'Panah bawah'] }, { teks: 'Lepas gas, banting setir ke kiri', tuts: ['A', '+', 'Panah kiri'] }, { teks: 'Melintang, roda hampir diam: ke D, luruskan', tuts: ['W', '+', 'Panah atas'] }, { teks: 'Gas, lanjut ke arah yang sama', tuts: ['W'] }],
    hati: 'Pindah ke D hanya waktu mobilnya melintang, karena saat itu rodanya hampir diam. Kalau masih menggelinding mundur, transmisinya bisa rusak. Mobil tinggi juga bisa terguling. Jangan dicoba di jalan umum, belajarnya di lahan kosong bersama pelatih.', buat: jturn },
  buntut: { id: 'buntut', nama: 'Tangkap buntut', tempat: 'Halaman GSG', kelompok: 'kendali', pin: pin('buntut'), masuk: 'Masuk 40 km/jam, belok landai',
    langkah: [{ teks: 'Gas sampai 40 km/jam, belok kiri sedikit', tuts: ['W', 'lalu', 'A'] }, { teks: 'Tahan setir, tarik rem tangan sebentar', tuts: ['A', '+', 'Spasi'] }, { teks: 'Lepas, setir ke arah buntutnya', tuts: ['Lepas', 'Spasi', 'tahan', 'D'] }, { teks: 'Luruskan setir, gas pelan', tuts: ['W'] }],
    hati: 'Jangan sengaja membuang buntut di jalan umum. Cara menangkapnya memang berguna waktu jalan licin, tapi berlatihnya di lahan kosong yang luas bersama pelatih.', buat: buntut },
};
