// Perekam Mode developer: letak, laju, FPS, dan beban perangkat tiap detik, ditambah tiap patah-patah dengan dugaan sebabnya. Dipakai untuk mencari penyebab patah-patah, misalnya dianalisis AI dari berkas unduhannya.
// Semuanya tinggal di browser ini (IndexedDB 'nyetir-rekaman') sampai pemainnya sendiri yang mengunduh. Nama, pelat, dan kode ruangan tidak direkam.
//   const R = buatRekaman(() => dunia); R.nyala(true); R.mulai({ kegiatan, kendaraan }); R.detik(data info.js, keadaan); R.bingkai(kerja, m); R.catat('jeda')
const DETIK_POTONG = 10, POTONG_MAKS = 1080; // disimpan tiap 10 detik, paling banyak 3 jam bermain, yang tertua dibuang
export const KOLOM = { t: 'detik sejak halaman dibuka', x: 'letak di map, meter ke utara', y: 'letak di map, meter ke barat', arah: 'arah hadap, derajat dari utara, berlawanan jarum jam (90 = barat)', laju: 'km/jam, minus = mundur', gas: '1 = diinjak', rem: '1 = diinjak', setir: 'putaran setir, plus = kiri, minus = kanan (penuh: mobil 1,75, motor 1,1, truk 2,25)', fps: 'gambar per detik', jedaMaks: 'jarak terlama antar gambar, ms', kerja: 'kerja JavaScript rata-rata per gambar, ms', kerjaMaks: 'kerja JavaScript terlama, ms', kartu: 'kerja kartu grafis rata-rata, ms (null = browsernya tidak bisa mengukur)', segitiga: 'segitiga per gambar', panggil: 'perintah gambar per gambar', tekstur: 'tekstur di memori kartu', bentuk: 'bentuk di memori kartu', heap: 'memori JavaScript, MB (null = tidak disediakan browser)', skala: 'persen titik gambar yang dipakai', tingkat: 'tingkat mutu otomatis yang sedang dipakai', kamera: 'kamera', orang: 'jumlah orang di ruangan, 0 = main sendiri', detail: 'persen detail benda jauh', fisika: 'bagian dari kerja untuk fisika, tabrakan, dan patroli, rata-rata ms per gambar', bintang: 'bintang patroli yang mengejar, 0 = tidak dikejar' };
const b1 = v => v == null || !isFinite(v) ? null : Math.round(v * 10) / 10, jml = a => a.reduce((x, y) => x + y, 0), rata = a => a?.length ? jml(a) / a.length : null, tengah = a => [...a].sort((x, y) => x - y)[a.length >> 1];
// dugaan sebab satu patah-patah, dari yang berubah di gambar itu. Browser tidak memberi tahu sebab pastinya
export function duga({ jeda, kerja, shader, tekstur, bentuk, heap, kartu }) {
  if (shader > 0) return 'shader baru disusun'; if (tekstur > 0 || bentuk > 0) return 'isi map baru dikirim ke kartu grafis'; if (heap < -3) return 'pembersihan memori JavaScript';
  if (kerja > jeda * .5) return 'prosesor: kerja JavaScript game terlalu lama'; if (kartu > jeda * .5) return 'kartu grafis: menggambar terlalu lama'; return 'di luar kode game: browser, perangkat, atau aplikasi lain';
}
// yang dibaca lebih dulu: rata-rata, sebab yang paling sering, dan tempat yang paling sering patah (kotak 25 m)
export function ringkas(sampel, patah) {
  const hitung = (D, f) => { const m = new Map(); for (const d of D) { const k = f(d); m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); }, F = sampel.map(s => s.fps).filter(v => v != null);
  return { detikDirekam: sampel.length, fpsRata: b1(rata(F)), fpsTerendah: F.length ? Math.min(...F) : null, jumlahPatah: patah.length, dugaanSebab: Object.fromEntries(hitung(patah, p => p.dugaan)), tempatTersering: hitung(patah, p => `${Math.round(p.x / 25) * 25},${Math.round(p.y / 25) * 25}`).slice(0, 8).map(([k, n]) => { const [x, y] = k.split(',').map(Number); return { x, y, patah: n }; }) };
}

export function buatRekaman(dunia) {
  let hidup = false, db = null, akhir = 0, jarak = [], fisika = [], lalu = null, potong = null, jam = 0, kartuTadi = null, kini = null; const sesi = new Date().toISOString();
  const janji = r => new Promise((f, g) => { r.onsuccess = () => f(r.result); r.onerror = () => g(r.error); });
  const buka = () => db ??= new Promise((f, g) => { const r = indexedDB.open('nyetir-rekaman', 1); r.onupgradeneeded = () => r.result.createObjectStore('potong', { autoIncrement: true }); r.onsuccess = () => f(r.result); r.onerror = () => g(r.error); }).catch(e => { db = null; throw e; });
  const rak = async mode => (await buka()).transaction('potong', mode).objectStore('potong'), baru = () => ({ sesi, sampel: [], patah: [], kejadian: [] }), detikKini = () => b1(performance.now() / 1000);
  async function simpan() { const p = potong; potong = baru(); jam = performance.now(); if (!p || !p.sampel.length && !p.patah.length && !p.kejadian.length) return; try { const R = await rak('readwrite'); R.add(p); const K = await janji(R.getAllKeys()); for (const k of K.slice(0, Math.max(0, K.length - POTONG_MAKS))) R.delete(k); } catch { /* penyimpanan penuh atau ditolak (mode privat): yang ini hilang, gamenya jalan terus */ } }
  const isi = async () => { await simpan(); return janji((await rak('readonly')).getAll()); }, titik = m => ({ x: b1(m.x), y: b1(m.y), laju: Math.round(m.v * 3.6) });
  addEventListener('pagehide', () => { if (hidup) simpan(); }); for (const n of ['error', 'unhandledrejection']) addEventListener(n, e => R.catat('galat', { pesan: String(e.message || e.reason?.message || e.reason).slice(0, 300) }));
  document.addEventListener('visibilitychange', () => { R.catat(document.hidden ? 'halaman disembunyikan' : 'halaman dibuka lagi'); akhir = 0; if (hidup && document.hidden) simpan(); });
  const R = {
    get hidup() { return hidup; }, nyala(v) { if (hidup === !!v) return; hidup = !!v; akhir = 0; lalu = null; if (hidup) { potong = baru(); jam = performance.now(); } else { simpan(); potong = null; } },
    catat(nama, lain) { if (hidup) potong.kejadian.push({ t: detikKini(), nama, ...lain }); }, putus() { akhir = 0; },
    // dari info.js tiap detik
    detik(d, { m, i, kamera, orang, bintang = 0 }) { if (!hidup) return; kartuTadi = rata(d.kartu); const s = i.setir ?? (i.kiri ? 1 : i.kanan ? -1 : 0);
      potong.sampel.push([detikKini(), b1(m.x), b1(m.y), Math.round(((m.t * 180 / Math.PI) % 360 + 360) % 360), Math.round(m.v * 3.6), i.gas ? 1 : 0, i.rem ? 1 : 0, b1(m.s ?? s), d.jarak.length ? b1(1000 * d.jarak.length / jml(d.jarak)) : null, d.jarak.length ? Math.round(Math.max(...d.jarak)) : null, b1(rata(d.kerja)), d.kerja.length ? b1(Math.max(...d.kerja)) : null, b1(kartuTadi), d.render?.segitiga ?? null, d.render?.panggil ?? null, d.memori?.textures ?? null, d.memori?.geometries ?? null, d.heap ? Math.round(d.heap / 1048576) : null, d.biaya ? Math.round(d.biaya.skala * 100) : null, d.tingkat?.[0] ?? null, kamera, orang, d.detail ? Math.round(d.detail * 100) : null, fisika.length ? b1(rata(fisika)) : null, bintang]); fisika.length = 0;
      if (performance.now() - jam > DETIK_POTONG * 1000) simpan(); },
    // tiap gambar. Patah = jaraknya lebih dari dua setengah kali yang biasa, dan lebih dari 50 ms
    bingkai(kerja, m, ms = 0) { if (!hidup) return; fisika.push(ms); const t = performance.now(), jeda = akhir ? t - akhir : 0, I = dunia()?.renderer.info, k = { shader: I?.programs?.length || 0, tekstur: I?.memory.textures || 0, bentuk: I?.memory.geometries || 0, heap: (performance.memory?.usedJSHeapSize || 0) / 1048576 }; akhir = t;
      if (jeda && jarak.length > 20 && jeda > Math.max(50, 2.5 * tengah(jarak))) { const u = lalu ? { shader: k.shader - lalu.shader, tekstur: k.tekstur - lalu.tekstur, bentuk: k.bentuk - lalu.bentuk, heap: b1(k.heap - lalu.heap) } : {}; potong.patah.push({ t: detikKini(), ...titik(m), jeda: Math.round(jeda), kerja: b1(kerja), ...u, dugaan: duga({ jeda, kerja, kartu: kartuTadi, ...u }) }); }
      if (jeda) { jarak.push(jeda); if (jarak.length > 60) jarak.shift(); } lalu = k; },
    async ukuran() { const P = await isi(); return { detik: P.reduce((a, p) => a + p.sampel.length, 0), patah: P.reduce((a, p) => a + p.patah.length, 0) }; },
    async berkas(alat) { const P = await isi(), nama = Object.keys(KOLOM), S = P.flatMap(p => p.sampel.map(s => Object.fromEntries(nama.map((n, i) => [n, s[i]])))), patah = P.flatMap(p => p.patah), urut = [...new Set(P.map(p => p.sesi))];
      return { tentang: 'Rekaman permainan Nyetir (game menyetir di browser, three.js) untuk mencari penyebab patah-patah. Mulai dari "ringkasan", lalu cocokkan "patah" dengan "sampel" di sekitar waktu dan tempat yang sama. "dugaan" adalah perkiraan dari yang berubah di gambar itu, bukan kepastian.', alat, ringkasan: ringkas(S, patah), kolom: KOLOM,
        kolomPatah: { jeda: 'lama gambar itu tertahan, ms', kerja: 'kerja JavaScript di gambar itu, ms', shader: 'tambahan shader', tekstur: 'tambahan tekstur', bentuk: 'tambahan bentuk', heap: 'perubahan memori JavaScript, MB' }, sesi: urut.map(q => { const D = P.filter(p => p.sesi === q); return { mulai: q, kejadian: D.flatMap(p => p.kejadian), patah: D.flatMap(p => p.patah), urutanKolom: nama, sampel: D.flatMap(p => p.sampel) }; }) }; },
    async hapus() { if (potong) potong = baru(); await janji((await rak('readwrite')).clear()); }, simpan,
  };
  return R;
}
