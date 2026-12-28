// Irama gambar dan penjaga kelancaran di HP. Tanpa Three.js dan tanpa layar, jadi bisa diuji dengan waktu bingkai rekaan: node uji/lancar.mjs
// HP yang tidak sanggup 60 tidak dibiarkan naik turun antara 25 dan 60, karena naik turunnya itu yang terasa tersendat. Dunianya digambar rata tiap dua gambar layar,
// dan 60 baru dicoba lagi kalau kerjanya jelas masih longgar. Percobaan yang gagal membuat percobaan berikutnya menunggu dua kali lebih lama.
//   const I = buatIrama({ tangga: tanggaHP(), i: 2 });
//   if (!I.giliran(t)) return;            // tiap gambar layar (t dari requestAnimationFrame); false = bingkai ini dilewati
//   ...menggambar...; I.selesai(kerja, kartu)   // milidetik kerja JS, dan waktu kartu grafis kalau bisa diukur. true = I.kini berubah, pasang sebelum menggambar berikutnya

// lebar = 0 selaju layar (60, atau 90), 1 separuhnya (30, atau 45), 2 paling lambat 30. skala = ketajaman, rinci = jarak detail dan kerapatan bayangan (map.longgar, kalau ada)
const LAJU = [[0, 1, 1], [0, .86, 1], [1, 1, 1], [1, .86, 1], [2, .74, .8], [2, .64, .65], [2, .56, .5]].map(([lebar, skala, rinci]) => ({ lebar, skala, rinci }));
// super ringan boleh lebih kecil lagi. Ringan yang masih tersendat di ujung tangganya pindah ke super ringan: di tengah jalan cuma titiknya yang berkurang, hitungan sederhananya baru dipakai waktu dibuka lagi
const SUPER = [...LAJU, { lebar: 2, skala: .48, rinci: .5 }].map((q, i) => ({ ...q, rinci: [1, 1, 1, .8, .62, .48, .38, .3][i] })), TURUN = [[.8, .38], [.66, .3]].map(([skala, rinci]) => ({ lebar: 2, skala, rinci }));
// mutu yang lebih tinggi menumpang ke tangga ringan sesudah dua tingkat 30 bingkai pertamanya, kecuali orangnya mengunci mutu itu
export const tanggaHP = (mutu = 'ringan', kunci = true) => { const isi = (L, m) => L.map(q => ({ ...q, mutu: m })); if (mutu === 'super') return isi(SUPER, mutu); if (kunci) return isi(LAJU, mutu); return [...(mutu === 'ringan' ? isi(LAJU, mutu) : [...isi(LAJU.slice(0, 4), mutu), ...isi(LAJU.slice(2), 'ringan')]), ...isi(TURUN, 'super')]; };
// berapa gambar layar untuk satu gambar dunia. p = jarak antar gambar layar dalam milidetik
export function langkahLayar(lebar, p) { const hz = 1000 / p, dasar = Math.max(1, Math.floor(hz / 58)), pelan = Math.max(1, Math.floor(hz / 29)); return lebar === 0 ? Math.min(dasar, pelan) : lebar === 1 ? Math.min(dasar * 2, pelan) : pelan; }
const urut = a => [...a].sort((x, y) => x - y), di = (a, u) => a.length ? urut(a)[Math.min(a.length - 1, Math.floor(a.length * u))] : 0;

const JENDELA = 45, CEPAT = 10;                       // bingkai sebelum diputuskan; CEPAT = kalau jelas-jelas tidak kuat
const TUNGGU = 4, PALING_LAMA = 240, UJI = 30;        // detik tenang sebelum naik, dan masa percobaan sesudahnya
export function buatIrama({ tangga = tanggaHP(), i = 2, tunggu = TUNGGU } = {}) {
  let p = 1000 / 60, layar = null, dunia = null, lewat = false, n = 0, tahan = 20, atas = 0, detik = 0, tenang = 0, kotor = 0, naikPada = -1e9, asal = -1, tepat = 0, semuaLewat = 0; i = Math.min(tangga.length - 1, Math.max(0, i));
  const kunci = tangga.findIndex(q => q.lebar > 0), jarak = [], kerja = [], kartu = [], sela = [], kosong = [];
  const kejar = q => langkahLayar(q.lebar, p) * p, teratas = () => langkahLayar(1, p) === langkahLayar(0, p) ? Math.max(kunci, atas) : atas;
  const bersihkan = (t = 6) => { jarak.length = kerja.length = kartu.length = 0; tahan = t; kotor = tepat = semuaLewat = 0; }, atur = () => { n = langkahLayar(tangga[i].lebar, p); };
  // jarak antar gambar layar: paling jujur sesudah bingkai yang dilewati, karena waktu itu tidak ada pekerjaan yang menundanya
  function ukurLayar(d) {
    if (lewat) { kosong.push(d); if (kosong.length > 12) kosong.shift(); if (kosong.length >= 8) { const m = di(kosong, .5); if (Math.abs(m / p - 1) > .08 && kosong.filter(q => Math.abs(q / m - 1) < .1).length >= kosong.length * .75) { p = m; kosong.length = sela.length = 0; atur(); bersihkan(); } } }
    sela.push(d); if (sela.length < 30) return; const m = urut(sela)[4]; sela.length = 0; if (m > 4 && m < p * .9) { p = m; kosong.length = 0; atur(); bersihkan(); }
  }
  function pindah(j, naik = false) {
    if (j === i) return false; if (naik) { asal = i; naikPada = detik; } else if (detik - naikPada < UJI) { tunggu = Math.min(PALING_LAMA, tunggu * 2); if (asal > j) j = asal; naikPada = -1e9; }
    if (tangga[j].mutu !== tangga[i].mutu) atas = tangga.findIndex(q => q.mutu === tangga[j].mutu); // bahannya harus disusun ulang, jadi tidak bolak-balik mutu di tengah jalan
    i = j; tenang = 0; atur(); bersihkan(naik ? 3 : 6); return true;
  }
  // parah = jauh dari sanggup. Kalau prosesornya yang penuh, ketajaman tidak menolong: langsung ke irama 30
  function turun(parah) { const t = kejar(tangga[i]); let j = i + 1; if (tangga[i].lebar === 0 && (parah || di(kerja, .5) > .65 * t)) j = kunci; else if (parah) j = i + 2; j = Math.max(Math.min(j, tangga.length - 1), teratas()); return pindah(j); }
  function selesai(ms, kg = null) {
    if (dunia === null) return false; if (tahan > 0) { tahan--; return false; } kerja.push(ms); if (kg !== null) kartu.push(kg); if (kerja.length < 2) { jarak.length = 0; return false; }
    const q = tangga[i], t = kejar(q), telat = a => a.filter(d => d > (n + .5) * p).length; if (kerja.length > JENDELA) kerja.shift(); if (kartu.length > JENDELA) kartu.shift();
    const cepat = detik - naikPada < 3 ? 6 : CEPAT, baru = jarak.slice(-cepat); if (baru.length === cepat && telat(baru) >= cepat * .8) return turun(di(baru, .5) > 1.45 * t);
    if (jarak.length < JENDELA && !(jarak.length >= 25 && jarak.reduce((a, b) => a + b, 0) > 1500)) return false;
    // sendatan dihitung dari bagian yang terlambat (lebih dari 5% = persentil 95-nya sudah patah), bukan dari nilai tengah. Kerja yang hampir memenuhi waktunya juga dianggap berat, sebelum terasa
    const r = telat(jarak) / jarak.length, lama = jarak.reduce((a, b) => a + b, 0) / 1000, k5 = di(kerja, .5), k9 = di(kerja, .9), g5 = kartu.length >= 8 ? di(kartu, .5) : null, penuh = k5 > .88 * t || g5 > .92 * t, longgar = !semuaLewat || tepat / semuaLewat > .93; jarak.length = tepat = semuaLewat = 0;
    if (r > .2 || penuh) return turun(false); if (r > .06) { if (++kotor > 1) return turun(false); tenang = 0; return false; } kotor = 0;
    if (detik - naikPada > 90 && naikPada > 0) { tunggu = Math.max(TUNGGU, tunggu / 2); naikPada = -1e9; }
    // naik: dari 30 langsung mencoba selaju layar dengan ketajaman yang sama, jadi percobaan yang gagal tidak mengubah gambarnya
    const j = tangga[i].lebar === 1 && i === kunci || i > 0 && tangga[i - 1].lebar === 0 ? Math.max(0, i === kunci ? 0 : i - 1) : i - 1; if (j < teratas() || r > .03 || !longgar) { tenang = 0; return false; }
    const T = kejar(tangga[j]), batas = T < t * .9 ? .6 : .72; if (k9 > batas * T || g5 !== null && g5 * (tangga[j].skala / q.skala) ** 2 > batas * T) { tenang = 0; return false; }
    if ((tenang += lama) < tunggu * (T < t * .9 ? 1 : 2)) return false; /* ketajaman yang berganti-ganti kelihatan, jadi lebih sabar */ return pindah(j, true);
  }
  atur();
  return {
    giliran(t) {
      if (layar === null || t - layar > 400 || t < layar) { layar = dunia = t; lewat = false; bersihkan(12); return true; } // baru mulai, atau kembali dari menu
      const d = t - layar; if (d <= 0) return false; layar = t; detik += d / 1000; if (lewat) { semuaLewat++; if (d < 1.5 * p) tepat++; } ukurLayar(d);
      if (t - dunia < (n - .5) * p) { lewat = true; return false; } jarak.push(t - dunia); if (jarak.length > JENDELA) jarak.shift(); dunia = t; lewat = false; return true;
    },
    selesai, get kini() { return tangga[i]; }, get i() { return i; }, get banyak() { return tangga.length; }, get tunggu() { return tunggu; }, get hz() { return 1000 / p; }, get langkah() { return n; }, get mantap() { return tahan === 0 && detik - naikPada > UJI; },
  };
}
