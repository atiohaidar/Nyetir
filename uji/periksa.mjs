// Keputusan pemeriksa perangkat, cara mengukurnya, dan ingatan pilihannya, dengan perangkat rekaan. Jalankan: node uji/periksa.mjs
// Angka isi (juta titik per detik) dan segitiga (juta per detik) di sini PERKIRAAN, bukan rekaman dari perangkat sungguhan.
import { nilai, deret } from '../maps/telyu/tampilan/grafis/periksa.js'; import { ingatan, kabarTurun } from '../maps/telyu/tampilan/grafis/pilihan.js';
let salah = 0; const cek = (nama, ya, isi = '') => { if (!ya) salah++; console.log(ya ? 'lulus' : 'GAGAL', nama, isi); };
const PC = { gl2: true, apung: true, sebar: .08, kasar: false, hp: false, tablet: false, memori: 8, inti: 8, jaringan: '4g', layar: { w: 1366, h: 768, dpr: 1 } }, HP = { ...PC, hp: true, layar: { w: 844, h: 390, dpr: 3 } }, FHD = { w: 1920, h: 1080, dpr: 1 };
const DAFTAR = [
  ['laptop kantor lama (HD 4000)', { ...PC, nama: 'ANGLE (Intel, Intel(R) HD Graphics 4000 Direct3D11)', isi: 280, segitiga: 180, memori: 4, inti: 4 }, 'super'],
  ['laptop kantor (UHD 620) layar penuh', { ...PC, nama: 'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x5917) Direct3D11)', isi: 650, segitiga: 400, layar: FHD }, 'ringan'],
  ['laptop tipis (Iris Xe), layar kecil', { ...PC, nama: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11)', isi: 2200, segitiga: 900 }, 'tinggi'],
  ['laptop game (RTX 3050)', { ...PC, nama: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Laptop GPU Direct3D11)', isi: 7500, segitiga: 2500, layar: FHD }, 'ultra'],
  ['laptop game lama (GTX 1050), layar penuh', { ...PC, nama: 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1050 Direct3D11)', isi: 3400, segitiga: 1400, layar: FHD }, 'tinggi'],
  ['laptop game yang masih tertidur', { ...PC, nama: 'NVIDIA GeForce RTX 3050', isi: 900, segitiga: 400, layar: FHD }, 'ringan', 'rendah'],
  ['laptop game, ukuran goyah: bukan ultra', { ...PC, nama: 'NVIDIA GeForce RTX 3050', isi: 7500, segitiga: 2500, sebar: .8, layar: FHD }, 'tinggi', 'rendah'],
  ['kartu kuat tanpa nama', { ...PC, nama: '', isi: 7500, segitiga: 2500, layar: FHD }, 'tinggi'],
  ['telepon murah', { ...HP, nama: 'Adreno (TM) 610', isi: 260, segitiga: 150, memori: 4 }, 'super'],
  ['vivo Y19s (Unisoc T612)', { ...HP, nama: 'ANGLE (ARM, Mali-G57, OpenGL ES 3.2)', isi: 420, segitiga: 200, memori: 4, layar: { w: 804, h: 360, dpr: 2 } }, 'super', 'tinggi'],
  ['kartu telepon kecil, walau ukurannya goyah', { ...HP, nama: 'Mali-G57', isi: 2500, segitiga: 900, sebar: .8 }, 'super'],
  ['telepon menengah (Adreno 619)', { ...HP, nama: 'Adreno (TM) 619', isi: 700, segitiga: 350, memori: 8 }, 'ringan'],
  ['telepon menengah (Mali-G610)', { ...HP, nama: 'Mali-G610 MC4', isi: 2600, segitiga: 900, memori: 4 }, 'ringan'],
  ['telepon lambat tanpa nama kartu', { ...HP, nama: '', isi: 230, segitiga: 150 }, 'super'],
  ['telepon kencang', { ...HP, nama: 'Adreno (TM) 750', isi: 5200, segitiga: 1500 }, 'tinggi'],
  ['iPhone (memorinya tidak disebut)', { ...HP, nama: 'Apple GPU', isi: 4500, segitiga: 1500, memori: undefined, jaringan: undefined }, 'ringan'],
  ['tablet kencang', { ...HP, tablet: true, nama: 'Apple GPU', isi: 6500, segitiga: 2200, memori: undefined, layar: { w: 1180, h: 820, dpr: 2 } }, 'tinggi'],
  ['tablet murah', { ...HP, tablet: true, nama: 'Mali-G57 MC2', isi: 420, segitiga: 200, memori: 4, layar: { w: 1280, h: 800, dpr: 1.5 } }, 'super'],
  ['tanpa kartu grafis', { ...PC, nama: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)' }, 'super', 'tinggi'],
  ['tersembunyi di tengah jalan', { ...PC, nama: 'NVIDIA GeForce GTX 1650', isi: 2400, segitiga: 900, sembunyi: true, layar: FHD }, 'ringan', 'rendah'],
  ['gambarnya terputus', { ...PC, nama: 'NVIDIA GeForce RTX 4060', hilang: true }, 'ringan', 'rendah'],
  ['jam browser kasar', { ...PC, nama: '', isi: 2500, segitiga: 900, kasar: true, layar: FHD }, 'ringan', 'rendah'],
  ['efek tidak didukung', { ...PC, nama: 'x', isi: 9000, segitiga: 3000, apung: false }, 'ringan'],
  ['internet hemat data', { ...PC, nama: 'NVIDIA GeForce RTX 4060', isi: 14000, segitiga: 4000, hematData: true }, 'ringan'],
  ['memori 4 GB', { ...PC, nama: 'NVIDIA GeForce GTX 1650', isi: 6000, segitiga: 2000, memori: 4 }, 'ringan'],
  ['laptop tipis (Iris Xe) di ambang: pilih yang ringan', { ...PC, nama: 'Intel(R) Iris(R) Xe Graphics', isi: 2200, segitiga: 900, layar: { w: 1920, h: 1200, dpr: 1.5 } }, 'ringan'],
  ['kartu lumayan, layar 4K, halaman yang membatasi titik', { ...PC, nama: 'NVIDIA GeForce RTX 3060', isi: 4600, segitiga: 2000, layar: { w: 3840, h: 2160, dpr: 1 } }, 'tinggi'],
  ['kartu lumayan, layar 4K, halaman tanpa batas titik', { ...PC, nama: 'NVIDIA GeForce RTX 3060', isi: 4600, segitiga: 2000, utuh: true, layar: { w: 3840, h: 2160, dpr: 1 } }, 'ringan', 'rendah'],
  ['tanpa WebGL2', { ...PC, gl2: false }, null],
  ['tidak ada data sama sekali', null, null],
];
for (const [nama, d, mau, yakin] of DAFTAR) { const h = nilai(d, { permainan: true }); cek(nama, h.mutu === mau && (!yakin || h.yakin === yakin) && !!h.alasan, `-> ${h.mutu} (${h.yakin}) ${h.perkiraan ? JSON.stringify(h.perkiraan) : ''} ${h.alasan}`); }
// lebih cepat tidak pernah membuat sarannya turun
{ const urut = ['super', 'ringan', 'tinggi', 'ultra']; let lalu = 0, naik = true; for (let v = 100; v < 30000; v *= 1.15) { const i = urut.indexOf(nilai({ ...PC, nama: 'Kartu X', isi: v, segitiga: v / 3, layar: FHD }, { permainan: true }).mutu); if (i < lalu) naik = false; lalu = i; } cek('makin cepat, sarannya tidak turun', naik && lalu === 3); }
{ const kata = DAFTAR.map(([, d]) => nilai(d, { permainan: true }).alasan).join(' '); cek('alasannya tanpa istilah teknis', !/fps|gpu|shader|benchmark|webgl|render/i.test(kata)); }

// ---------- cara mengukur, dengan jam tiruan
const alat = (f, langkah = .1) => { let t = 0; const jam = () => Math.floor(t / langkah) * langkah; return { o: { jam, jeda: async () => { t += 1; } }, jalan: n => { const a = jam(); t += f(n, t); return jam() - a; }, get t() { return t; } }; };
{ const a = alat(n => .4 + n * .002), r = await deret(a.jalan, { mulai: 16, ...a.o }); cek('laju tetap terbaca', Math.abs(r.per / .002 - 1) < .1 && r.sebar < .2, r.per.toFixed(5)); cek('selesai di bawah setengah detik', a.t < 500, a.t.toFixed(0) + ' ms'); }
{ const a = alat((n, t) => .4 + n * (t < 130 ? .008 : .002)), r = await deret(a.jalan, { mulai: 16, ...a.o }); cek('kartu yang baru bangun tidak dianggap lambat', r.per < .0025, r.per.toFixed(5)); }
{ const a = alat(n => .4 + n * .002, 1), r = await deret(a.jalan, { mulai: 16, ...a.o }); cek('jam 1 ms masih cukup teliti', Math.abs(r.per / .002 - 1) < .15, r.per.toFixed(5)); }
{ const a = alat(n => n * 2), r = await deret(a.jalan, { mulai: 16, ...a.o }); cek('perangkat sangat lambat berhenti cepat', a.t < 450, a.t.toFixed(0) + ' ms'); }
{ const a = alat(n => n * 40), r = await deret(a.jalan, { mulai: 16, ...a.o }); cek('satu putaran saja = belum pasti', r.sebar >= .5 && r.n < 3); }
{ let k = 0; const a = alat(n => n * .002 * (k++ % 2 ? 3 : 1)), r = await deret(a.jalan, { mulai: 16, ...a.o }); cek('hasil yang naik turun ditandai goyah', r.sebar > .35, r.sebar.toFixed(2)); }
cek('terputus di tengah = kosong', await deret(() => NaN, {}) === null);

// ---------- ingatan
const gudang = () => { const d = {}; return { d, getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = String(v); }, removeItem: k => { delete d[k]; } }; }, tutup = { getItem() { throw Error('ditutup'); }, setItem() { throw Error('ditutup'); }, removeItem() { throw Error('ditutup'); } };
{ const g = gudang(), I = ingatan('m', { gudang: g, alamat: '' }); cek('kunjungan pertama belum punya pilihan', I.mutu === null && !I.tetap); I.pilih('ultra'); cek('pilihan diingat', ingatan('m', { gudang: g, alamat: '' }).mutu === 'ultra' && !I.tetap);
  I.turunkan('tinggi'); const J = ingatan('m', { gudang: g, alamat: '' }); cek('turun diingat, pilihan aslinya tetap ada', J.mutu === 'tinggi' && J.pilihan === 'ultra' && J.diturunkan === 'tinggi'); J.turunkan('ultra'); cek('naik lagi menghapusnya', J.mutu === 'ultra' && !J.diturunkan); J.turunkan('tinggi'); J.tetapkan(); cek('diminta tetap = dikunci', J.mutu === 'ultra' && J.tetap); J.pilih('ringan'); cek('memilih lagi membuka kuncinya', J.mutu === 'ringan' && !J.tetap); }
{ const g = gudang(); g.d.m = 'sedang'; g.d['m-turun'] = 'ringan'; const I = ingatan('m', { gudang: g, alamat: '' }); cek('simpanan lama masih terbaca', I.mutu === 'tinggi' && !I.diturunkan); }
{ const g = gudang(), I = ingatan('m', { gudang: g, alamat: '?mutu=ultra&map=telyu' }); cek('?mutu= mengalahkan dan tidak disimpan', I.mutu === 'ultra' && I.tetap && !Object.keys(g.d).length); I.pilih('ringan'); cek('memilih mengalahkan ?mutu=', I.mutu === 'ringan' && I.ulang('http://x/?mutu=ultra&map=telyu') === 'http://x/?map=telyu'); }
{ const I = ingatan('m', { gudang: tutup, alamat: '?mutu=ngawur' }); cek('penyimpanan ditutup: belum ada pilihan', I.mutu === null && I.cocok === null); I.pilih('tinggi'); I.cocok = { mutu: 'tinggi', alasan: 'a' }; cek('tetap diingat selama halaman terbuka', I.mutu === 'tinggi' && I.cocok.mutu === 'tinggi'); cek('dan dibawa waktu dimuat ulang', I.ulang('http://x/?map=a') === 'http://x/?map=a&mutu=tinggi'); }
{ const g = gudang(), I = ingatan('m', { gudang: g, alamat: '' }); I.pilih('ringan'); I.turunkan('super'); const J = ingatan('m', { gudang: g, alamat: '' }); cek('ringan yang tersendat dibuka dengan super ringan berikutnya', J.mutu === 'super' && J.pilihan === 'ringan'); }
cek('kalimat pemberitahuan', kabarTurun('ringan', 'tinggi').join(' | ') === 'Gambar diturunkan ke Ringan karena tersendat. | Tetap Tinggi');
console.log(salah ? salah + ' GAGAL' : 'semua lulus'); process.exitCode = salah ? 1 : 0;
