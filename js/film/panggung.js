// Panggung: menggambar satu film dengan mesin gambar permainan. Waktu di film tidak mengikuti jam: tiap gambar dihitung persis di detiknya, secepat atau selambat apa pun komputernya.
import * as T from 'three';
import { buatDunia } from '../dunia.js'; import { pakaiUkuran } from '../gambar.js'; import { buatAsap } from '../asap.js'; import { buatTruk } from '../truk-dunia.js'; import { LANGKAH } from '../gerak.js';
import { siapkanJalan } from './jalan.js'; import { Adegan } from './sutradara.js'; import { letakDi, diLayar } from './kamera.js'; import { titipkan, buatCahaya } from './cahaya.js'; import { buatBenda } from './benda-gambar.js'; import { MUTU } from '../../maps/telyu/index.js';
const BANYAK = 12, jamAsli = performance.now.bind(performance), acakAsli = Math.random;
// selama menggambar, jam dan angka acaknya ikut film: angin di daun dan asap ban sama tiap kali diekspor
function denganJam(ms, f) { performance.now = () => ms; try { return f(); } finally { delete performance.now; if (performance.now() === ms) performance.now = jamAsli; } }
const benih = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export async function buatPanggung({ kanvas, tahap, mutu }) {
  for (const id of ['spionkiri', 'spionkanan', 'main']) if (!document.getElementById(id)) { const e = document.createElement('div'); e.id = id; e.hidden = true; document.body.append(e); }  // dicari pembuat spion truk; di film spionnya tidak dipakai
  pakaiUkuran({ w: 270, h: 480, mutu }); titipkan(); const dunia = await buatDunia({ kanvas, hp: false, tahap, jenis: 'film' }), { K, map, film: F, kam, scene, renderer: r } = dunia; tahap('Memuat seluruh jalan kampus'); await F.luas.siap(-400, 220, 1000); K.pasang(F.parkir); siapkanJalan(K); const cahaya = buatCahaya({ scene, map, K, mutu: MUTU[mutu] }), benda = buatBenda({ scene, map, K, F, kam }), pandang = h => { dunia.pandang(h); if (h.miring) { kam.rotateZ(-h.miring * Math.PI / 180); kam.updateMatrixWorld(); } };
  const truk = [], asap = []; let lawan = null, kini = null, sudahPantul = false;
  // peta bayangan benda berjalan berpusat di benda yang pertama didaftarkan: di permainan mobil pemain, di film titik kecil tak terlihat yang selalu ada di mobil yang disorot
  const pusat = new T.Group(); { const m = new T.Mesh(new T.BoxGeometry(.01, .01, .01), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.layers.set(9); pusat.add(m); scene.add(pusat); map.bayangan.bergerak(pusat, true); }
  async function siapkanPemain(naskah) {
    if (!lawan) { dunia.pasang({}); await dunia.siapkanBalap({ banyak: BANYAK, lawan: [] }); lawan = F.lawan; } const P = Object.values(naskah.pemain); await lawan.siapkan({ lawan: P.filter(p => p.jenis !== 'truk').map(p => ({ jenisMobil: p.jenis })) });
    for (let n = P.filter(p => p.jenis === 'truk').length; truk.length < n;) { tahap('Menyiapkan truk'); const t = await buatTruk({ renderer: r, scene, map, K, kam, hp: false, ambil: F.ambil, lapis: F.lapis, putih: F.PUTIH, hijau: F.HIJAU, geser: F.geser, tenang: true, disentuh: () => false, guncangan: () => 0 }); F.tersembunyi.push(t.akar); for (const b of t.bahan) { F.bahan.add(b); if (F.cermin?.peta) { b.envMap = F.cermin.peta; b.needsUpdate = true; } } t.nyala(false); truk.push(t); }
  }
  let daerah = [1e9, 0]; const dekatkan = async (x, y) => { if (Math.hypot(x - daerah[0], y - daerah[1]) < 25) return; daerah = [x, y]; const batas = new Promise(f => setTimeout(f, 25000)); await Promise.race([sudahPantul ? F.siapDaerah(x, -y, 170) : map.siap(x, -y), batas]); sudahPantul = true; };

  // mulai satu adegan dari awal. A = hasil hitungAdegan
  async function mulai(naskah, i, A) {
    Math.random = benih(77 + i); const D = new Adegan({ K, parkir: F.parkir, naskah, adegan: naskah.adegan[i], pasang: (kotak, aktor, kerucut) => {
      const M = aktor.filter(q => !q.truk), L = { kerucut, lawan: M.map(q => ({ get m() { return q.m; }, k: q.k[0], get kini() { return q.kini; }, get lalu() { return q.lalu; }, cat: q.P.cat, pelat: q.P.pelat, get strobo() { return q.sirine && q.P.patroli; }, jenisMobil: q.P.jenis })) }; dunia.pasang(L); for (const q of aktor) if (q.truk) K.mobil.push(...q.k); kini = { L, aktor };
    } }); if (D.salah.length) throw Error(D.salah[0].pesan); const B = D.aktor.filter(q => q.truk); truk.forEach((t, j) => { t.nyala(!!B[j]); t.segar(); if (B[j]) { t.M.bahan.cat?.color.setRGB(...B[j].P.cat); t.M.bahan.trailer?.color.setRGB(...B[j].P.peti.map(v => v * 1.34)); } }); asap.forEach(a => { a.bersih(); a.O.visible = false; }); Object.assign(kini, { D, A, B, naskah, i, tadi: 0 }); cahaya.pilih(naskah.adegan[i].waktu, naskah.adegan[i]); await benda.pasang(D.benda); if (D.benda.some(o => o.b.salin)) daerah = [1e9, 0]; return D;
  }
  // majukan fisikanya sampai detik t, lalu letakkan semua kendaraan
  function sampai(t) { const { D } = kini; while (D.t < t - 1e-9) D.langkah(); kini.a = Math.min(1, Math.max(0, 1 - (D.t - t) / LANGKAH)); }
  function susun(h, W, H) {
    const { D, B, L, a } = kini, dt = Math.min(.1, Math.max(0, h.t - kini.tadi)); kini.tadi = h.t; pandang(h); kam.updateMatrixWorld(); const id = kini.subjek, q = D.cari(id), [fx, fy] = q.tengah; dunia.mobil.position.set(fx, K.tinggi(fx, fy), -fy); dunia.mobil.rotation.set(0, q.m.t, 0); pusat.position.copy(dunia.mobil.position);
    lawan.langkah(L, a, dt, kam, null, H); B.forEach((b, j) => { const u = b.lalu, v = b.kini, s = {}; for (const k in v) s[k] = k === 't' || k === 'te' ? u[k] + Math.atan2(Math.sin(v[k] - u[k]), Math.cos(v[k] - u[k])) * a : u[k] + (v[k] - u[k]) * a; truk[j].gambarMobil(b.m, s, dt); });
    if (dt > 0 && !kini.contoh) D.aktor.filter(b => !b.truk).forEach((b, j) => { if (!asap[j] && b.m.selip > 1.5) { asap[j] = buatAsap(scene, r, !map.cahaya.pasca); F.tersembunyi.push(asap[j].O); cahaya.warnaiAsap(asap[j].O); } asap[j]?.langkah(b.m, dt); }); { const semua = K.mobil; K.mobil = semua.filter(k => !k.film); try { F.sekitar(dt); } finally { K.mobil = semua; } } benda.langkah(h.t); cahaya.tambahan = benda.lampu; cahaya.susun(h, kini.A.rekaman.R, D.aktor, H); return dt;
  }
  function gambar(h, dt, geser = 0, mati = false) { denganJam(10000 + h.t * 1000 + geser, () => { cahaya.dengan(() => { map.ikut(kam, dt, dunia.mobil.position, null); F.batas.langkah(kam.position.x, kam.position.z); F.G.gambar(dt); }, { mati }); }); }
  const ukuran = (w, h) => { pakaiUkuran({ w, h }); };
  // seberapa banyak mobil yang disorot benar-benar kelihatan: digambar dengan dan tanpa kendaraan, lalu dibandingkan. Hasil 0 (kelihatan semua) sampai 1 (tertutup), null kalau memang di luar layar
  const uji = document.createElement('canvas'), ug = uji.getContext('2d', { willReadFrequently: true }); uji.width = uji.height = 96; const baca = () => { ug.drawImage(kanvas, 0, 0, 96, 96); return ug.getImageData(0, 0, 96, 96).data; };
  function tertutup(h, S) { const aspek = kanvas.width / kanvas.height, id = S.lihat?.[0], P = kini.naskah.pemain[id]; if (!id || S.lihatTitik && ['diam', 'pinggir', 'orang'].includes(S.jenis)) return null; const q = diLayar(h, letakDi(kini.A.rekaman.R, id, h.t), aspek, P.jenis === 'truk' ? 3.8 : 1.5); if (!q.ada || q.lebar * q.tinggi < .002 || q.penuh < .3) return null;
    const gelap = !cahaya.asli; if (gelap) gambar(h, 0, 0, true); /* dinilai di cahaya terang: di malam hari mobil gelap sulit dibedakan */ const a = baca(), semua = [lawan.akar, ...truk.map(t => t.akar)], lihat = semua.map(o => o.visible); semua.forEach(o => { o.visible = false; }); gambar(h, 0, 0, gelap); const b = baca(); semua.forEach((o, i) => { o.visible = lihat[i]; }); const x0 = Math.max(0, Math.floor((q.x - q.lebar + 1) * 48)), x1 = Math.min(95, Math.ceil((q.x + q.lebar + 1) * 48)), y0 = Math.max(0, Math.floor((1 - q.y - q.tinggi) * 48)), y1 = Math.min(95, Math.ceil((1 - q.y + q.tinggi) * 48)); let n = 0, m = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * 96 + x) * 4; m++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 18) n++; } return m ? Math.max(0, 1 - n / m / .5) : null; }
  return { dunia, K, parkir: F.parkir, kanvas, ukuran, siapkanPemain, mulai, tertutup, gl: r.getContext(),
    // pindah ke shot baru: daerah di sekitar kamera dimuat dulu
    async shot(s, contoh = false) { kini.subjek = s.S.lihat?.[0] && kini.D.cari(s.S.lihat[0]) ? s.S.lihat[0] : kini.D.aktor[0].id; kini.contoh = contoh; const h = s.H[0]; await dekatkan(h.mata[0], h.mata[1]); },
    async gambar(h) { sampai(h.t); if (Math.hypot(h.mata[0] - daerah[0], h.mata[1] - daerah[1]) > 40) await dekatkan(h.mata[0], h.mata[1]); const dt = denganJam(10000 + h.t * 1000, () => susun(h, kanvas.width, kanvas.height)); F.cermin?.langkah(dunia.mobil.position); gambar(h, dt); },
    // mutu Tinggi dan Ultra: matanya menyesuaikan terang pelan-pelan. Waktu kameranya pindah, selesaikan dulu di gambar kecil, supaya awal shot tidak kesilauan atau gelap
    sesuaikan(h) { if (!map.cahaya.pasca) return; const { width: w, height: t } = kanvas, k = 96 / Math.max(w, t); pakaiUkuran({ w: Math.max(2, Math.round(w * k)), h: Math.max(2, Math.round(t * k)) }); for (let i = 12; i >= 0; i--) gambar(h, .2, -200 * i); pakaiUkuran({ w, h: t }); pandang(h); },
    pantulkan() { dunia.pandang({ mata: [dunia.mobil.position.x, -dunia.mobil.position.z, 3], lihat: [dunia.mobil.position.x + 5, -dunia.mobil.position.z, 1], fov: 50 }); F.cermin?.penuh(dunia.mobil.position); },
    selesai() { Math.random = acakAsli; } };
}
