// Menyatukan semuanya: layar awal, putaran permainan, petunjuk, dan hasil.
import { Mobil, LANGKAH, UKURAN as U, ATUR, otomatis } from './gerak.js';
import { LATIHAN, GAGAL, untukPapan, untukBebas } from './latihan.js';
import { Truk, kendaliTruk } from './truk.js';
import { LATIHAN_TRUK, GAGAL_TRUK, saranTruk } from './latihan-truk.js';
import { buatKendali, gambarSetir, gambarTuas, HP } from './kendali.js';
import { pasangRemote } from './remote.js';
import { CarSound } from './suara.js'; import { buatHentak, lunak } from './tanah.js';
import { I, ubah, kabari, muatUlang, namaMutu } from './pilihan.js';
import { BAWAAN, pasangPelat, pelatKini } from './pelat.js';
import { contoh, isiPelat, batalPelat } from './isi-pelat.js';
import { TINGKAT, jam } from './balap.js'; import { SIRKUIT } from './sirkuit.js'; import { SAMPAI } from './pembuka.js';
import { buatLayarTips } from './layar-tips.js';
import { buatLayarBalap } from './balap-layar.js'; import { buatBareng } from './bareng.js';
const el = id => document.getElementById(id), aman = f => { try { return f(); } catch { return null; } };
const simpan = { baca: () => aman(() => JSON.parse(localStorage.getItem('nyetir') || '{}')) || {}, tulis: d => aman(() => localStorage.setItem('nyetir', JSON.stringify(d))) }, S = { selesai: {}, suara: true, bantu: true, remDulu: false, /* pindah gigi harus injak rem */ kendaraan: 'mobil', tingkat: 'sedang', /* lawan balapan */ rekor: {}, ...simpan.baca() };
// kendaraan yang dipilih menentukan daftar latihan, rumus gerak, dan teksnya
const truk = () => S.kendaraan === 'truk', daftar = () => truk() ? LATIHAN_TRUK : LATIHAN, gagal = k => (truk() ? GAGAL_TRUK : GAGAL)[k], buatMobil = (x, y, t, gigi, bengkok = 0) => truk() ? new Truk(x, y, t, gigi, { bengkok }) : new Mobil(x, y, t, gigi), potret = m => m.potret ? m.potret() : { x: m.x, y: m.y, t: m.t };
// yang terpilih waktu dibuka: pilihan terakhir, kalau belum ada balapan (truk tidak punya balapan: latihan pertama yang belum selesai)
const belum = () => { const d = daftar(), t = d.findIndex(l => l.id === S.terakhir); return t >= 0 ? t : Math.max(0, d.findIndex(l => !l.balap && !S.selesai[l.id])); /* yang baru datang mulai dari latihan pemula, bukan balapan */ }; let pilih = belum(), dunia = null, m = new Mobil(), L = null, kamera = 'belakang', main = false, waktu = 0, sisa = 0, lalu = null, kini = null, akhir = 0, hentiDi = 0, nabrak = null, bunyi = -1, hentak = buatHentak(), lajuTadi = 0, jejak = [], macet = 0, memuat = false, bingkai = 0;
const lanjut = () => { cancelAnimationFrame(bingkai); bingkai = requestAnimationFrame(putaran); };
const suara = new CarSound(), layarBalap = buatLayarBalap(([f, lama]) => aman(() => suara.triggerSingleBeep(f, lama, .2)));
// pilihan lawan: di layar awal waktu balapan dipilih, dan di kartu hasilnya
const pilihTingkat = () => Object.entries(TINGKAT).map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="${k === S.tingkat}">${t.nama}</button>`).join(''), setTingkat = b => { S.tingkat = b.dataset.t; simpan.tulis(S); b.parentElement.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); }, rekor = l => S.rekor[l.id + '-' + S.tingkat];
if (!TINGKAT[S.tingkat]) S.tingkat = 'sedang';

// kartu tips (layar-tips.js). Yang sudah dilihat diingat, supaya tidak berulang
const layarTips = buatLayarTips({ dilihat: () => S.tips || [], simpan: id => { S.tips = [...(S.tips || []).filter(q => q !== id), id]; simpan.tulis(S); } }), tahap = t => { el('tahap').textContent = t; layarTips.tahap(t); };

// ---------- layar awal
const tandai = () => { document.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === pilih)); const l = daftar()[pilih]; el('tingkat').hidden = !l.balap; el('pilihTingkat').innerHTML = pilihTingkat(); el('mulai').textContent = l.balap ? bareng.orang > 1 ? 'Balapan bareng' : 'Mulai balapan' : l.id === 'bebas' && bareng.orang > 1 ? 'Jalan bebas bareng' : 'Mulai'; el('bareng').textContent = bareng.A ? `Bareng (${bareng.orang})` : 'Main bareng'; el('bareng').hidden = truk(); document.querySelector('[data-k=truk]').disabled = !!bareng.A; };
// pelat nomor: satu teks untuk mobil dan truk, disimpan di browser ini saja. Bawaan tidak ditulis
pasangPelat(S.pelat); const tulisPelat = () => { const b = el('pelatAwal'); contoh(b.querySelector('canvas'), pelatKini(), S.kendaraan === 'truk' ? 'truk' : 'mobil', 124); b.setAttribute('aria-label', `Pelat nomor ${pelatKini()}, ubah`); };
async function ubahPelat() { const v = await isiPelat(pelatKini(), truk() ? 'truk' : 'mobil'); if (v === null) return; pasangPelat(v); if (v === BAWAAN) delete S.pelat; else S.pelat = v; simpan.tulis(S); tulisPelat(); }
el('pelatAwal').addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); }); el('pelatAwal').addEventListener('click', ubahPelat);
function awal() {
  document.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.kendaraan));
  el('daftar').innerHTML = daftar().map((l, i) => `<li><button data-l="${i}"><span class="angka">${i + 1}</span><span><b>${l.nama}</b><small>${l.ket}</small></span>${l.balap ? `<i class="angka">${rekor(l) ? jam(rekor(l)) : ''}</i>` : S.selesai[l.id] ? '<i>Selesai</i>' : l.id === 'jalan' ? '<i class="pemula">Pemula</i>' : ''}</button></li>`).join(''); el('daftar').style.setProperty('--baris', Math.ceil(daftar().length / 2)); el('daftar').classList.toggle('banyak', daftar().length > 6);
  const P = el('peta'); if (!P.firstChild) P.innerHTML = '<img alt="Peta Telkom University dari atas"><svg fill="none" stroke-linejoin="round" aria-hidden="true"></svg>'; P.querySelectorAll('button').forEach(b => b.remove()); P.insertAdjacentHTML('beforeend', daftar().map((l, i) => `<button data-l="${i}" aria-label="${l.nama}"${l.balap ? ' class="mulai"' : ''}>${l.balap ? 'Start' : i + 1}</button>`).join(''));
  tandai(); letakPeta(); tulisPelat(); if (!dunia) layarTips.siapkan(daftar()[pilih].id, truk());
}
// gambar dari atas, utara di atas. ke = meter game (x utara, y barat) ke titik gambar. Latihan memakai peta TULT, balapan memakai peta kampus
const PETA = { tult: { isi: 'aset/peta.webp', w: 1200, h: 1000, ke: (x, y) => [600 + (-y - 39) * 3.75, 500 - (x + 29) * 3.75] }, kampus: { isi: 'aset/peta-kampus.webp', w: 2016, h: 1568, ke: (x, y) => [(300 - y) * 1.6, (110 - x) * 1.6] } };
function letakPeta() {
  const P = el('peta'), w = P.clientWidth, h = P.clientHeight, l = daftar()[pilih], B = l.balap ? PETA.kampus : PETA.tult, g = P.querySelector('img'), G = P.querySelector('svg'); if (!g || !w) return; if (!g.src.endsWith(B.isi)) g.src = B.isi;
  const kaki = truk() || l.balap ? el('awal').querySelector('figcaption').offsetHeight + 12 : 0, letak = (k, cx, cy) => { const geser = (v, layar, isi) => Math.min(0, Math.max(layar - isi, v)), x = geser(w / 2 - cx * k, w, B.w * k), y = geser((h - kaki) / 2 - cy * k, h, B.h * k); g.style.cssText = G.style.cssText = `width:${B.w * k}px;height:${B.h * k}px;left:${x}px;top:${y}px`; P.querySelectorAll('button').forEach(b => { const q = daftar()[+b.dataset.l]; b.hidden = l.balap ? q !== l : !!q.balap; const [u, v] = B.ke(...q.pin); b.style.left = x + u * k + 'px'; b.style.top = y + v * k + 'px'; }); };
  if (l.balap) { // seluruh lintasannya kelihatan, dengan panah ke arah jalannya
    const T = SIRKUIT.find(s => s.id === l.balap).titik, t = []; for (let i = 0; i < T.length; i += 5) t.push(B.ke(T[i] / 100, T[i + 1] / 100)); const X = t.map(p => p[0]), Y = t.map(p => p[1]), [a, b, c, d] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)], k = Math.max(w / B.w, h / B.h, Math.min((w - 60) / (b - a), (h - kaki - 48) / (d - c))), jalur = 'M' + t.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', q = (w < 420 ? 3.6 : 5) / k; G.setAttribute('viewBox', `0 0 ${B.w} ${B.h}`);
    G.innerHTML = `<path d="${jalur}" stroke="#1C1D1B" stroke-width="${2 * q}"/><path d="${jalur}" stroke="#FCFCFA" stroke-width="${1.2 * q}"/>` + [.16, .36, .56, .76, .94].map(f => { const i = Math.round(f * t.length) % t.length, p = t[i], r = t[(i + 2) % t.length]; return `<path transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(Math.atan2(r[1] - p[1], r[0] - p[0]) * 180 / Math.PI).toFixed(0)}) scale(${q.toFixed(2)})" d="M-1.6-2.2L2.2 0L-1.6 2.2Z" fill="#1C1D1B" stroke="#FCFCFA" stroke-width=".5"/>`; }).join(''); return letak(k, (a + b) / 2, (c + d) / 2);
  }
  G.innerHTML = ''; const Y = daftar().filter(q => !q.balap).map(q => B.ke(...q.pin)[1]); // pin truk memanjang dari utara ke selatan: dimuat semua di atas tulisan kaki
  letak(truk() ? Math.max(w / 1200, h / 1000, Math.min(w / 720, (h - kaki - 60) / (Math.max(...Y) - Math.min(...Y)))) : Math.max(w / 720, h / 690), 330, truk() ? (Math.max(...Y) + Math.min(...Y)) / 2 : 345);
}
addEventListener('resize', letakPeta);
el('awal').addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) { setTingkat(t); return awal(); } const b = e.target.closest('[data-l]'); if (b) { pilih = +b.dataset.l; S.terakhir = daftar()[pilih].id; simpan.tulis(S); tandai(); letakPeta(); if (!dunia) layarTips.siapkan(daftar()[pilih].id, truk()); } const k = e.target.closest('[data-k]')?.dataset.k; if (k && k !== S.kendaraan) { S.kendaraan = k; simpan.tulis(S); pilih = belum(); awal(); } });
const ketuk = () => { aman(() => { suara.init(); suara.setMuted(!S.suara); }); if (HP) { aman(() => document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {})); } };
async function bukaDunia() {
  if (!dunia) {
    el('muat').hidden = false; layarTips.mulai(daftar()[pilih].id, truk(), true); await new Promise(f => setTimeout(f, 60));
    try { const { buatDunia } = await import('./dunia.js'); G = await import('./gambar.js'); G.padaTurun((kini, lama) => kabari(kini, lama, v => { G.setMutu(v); dunia.segar(); })); dunia = await buatDunia({ kanvas: el('kanvas'), hp: HP, tahap }); }
    catch (e) { console.error(e); layarTips.gagal(); el('muat').querySelector('h2').textContent = 'Map tidak bisa dibuka'; el('tahap').textContent = 'Muat ulang halaman ini. Kalau tetap gagal, coba lewat Chrome atau Safari terbaru.'; return false; }
  } return true;
}
el('mulai').addEventListener('click', async () => {
  if (memuat || !el('muat').hidden) return; ketuk(); const l = daftar()[pilih]; if (bareng.A && l.balap) return bareng.A.ajak(l.balap, S.tingkat); memuat = true; const ada = await bukaDunia(); memuat = false; if (ajakan) return ikutBalapan(); if (ada) await mulai();
});

// ---------- satu latihan
const KAMERA = { belakang: 'Belakang', depan: 'Kap mesin', dalam: 'Dalam mobil', samping: 'Samping', atas: 'Atas' };
let perluMuat = false, G = null;
// layar pilihan gambar dari layar awal atau menu. Yang lebih berat dari waktu dimuat baru lengkap sesudah dimuat ulang
async function ubahMutu() { const v = await ubah(); if (v && G) { perluMuat = G.setMutu(v); dunia?.segar(); } tulisMutu(); return v; }
const tulisMutu = () => { el('mutuAwal').textContent = namaMutu(); el('muatUlang').hidden = !perluMuat; }; el('ubahMutu').addEventListener('click', ubahMutu); el('muatUlang').addEventListener('click', muatUlang);
const namaKamera = k => truk() && k === 'depan' ? 'Kabin' : KAMERA[k], pilihanKamera = () => Object.keys(KAMERA).filter(k => k === 'dalam' ? !truk() : k !== 'samping' || L.rangka && L.sudutKamera);
async function mulai(balapan = false) {
  if (memuat) return; memuat = true; try { await siapkan(balapan); } finally { memuat = false; } if (ajakan) await ikutBalapan();
}
// ---------- main bareng (bareng.js, arena.js). jeda = kartu menu atau hasil terbuka sementara mobil teman dan balapannya jalan terus
let ajakan = false, jeda = false, hasilKini = '';
const bareng = buatBareng({ nama: () => S.nama || '', simpanNama: v => { if (v) S.nama = v; else delete S.nama; simpan.tulis(S); }, pelat: () => pelatKini(), pesan: t => { if (main) pesan(t, 2600); }, siap: () => { ketuk(); if (truk()) keMobil(); },
  tutup: () => { if ((!main || jeda) && !el('tirai').hidden) bacaStik(); }, berubah: () => { if (!el('awal').hidden) bareng.A && truk() ? keMobil() : tandai(); if (dunia && L?.bareng && !L.balap && bareng.A) { dunia.pelatLawan(L.lawan.map(q => q.pelat)); dunia.warnai(bareng.A.warna.cat); } },
  kena: laju => { if (laju > .25 && waktu - bunyi > .15) { bunyi = waktu; aman(() => suara.playCollisionSound(laju > 1.5 ? 'crash' : 'scrape')); dunia.guncangkan(laju * .025); } },
  jalan: async () => { if (memuat) return; ketuk(); if (main) berhenti(); pilih = daftar().findIndex(l => l.id === 'bebas'); S.terakhir = daftar()[pilih].id; simpan.tulis(S); memuat = true; const ada = await bukaDunia(); memuat = false; if (ajakan) return ikutBalapan(); if (ada) await mulai(); },
  balap: () => { ketuk(); bareng.A?.ajak(daftar().find(l => l.balap).balap, S.tingkat); }, ajakan: (d, dari) => { ajakan = true; layarTips.lepas(); layarTips.tutup(); if (dari) pesan(dari + ' mengajak balapan'); ikutBalapan(); },
  // keluar dari ruangan: yang sedang jalan bebas jadi sendirian, yang sedang balapan kembali ke layar awal
  putus: () => { ajakan = false; if (!el('awal').hidden) return tandai(); if (L?.bareng && (main || !el('tirai').hidden)) keAwal(); } });
const keMobil = () => { S.kendaraan = 'mobil'; simpan.tulis(S); pilih = belum(); awal(); };
async function ikutBalapan() {
  if (memuat || !ajakan) return; if (main) berhenti(); bareng.tutup(); if (truk()) keMobil(); memuat = true; batalPelat(); document.querySelector('.tanya .aksi button[type=button]')?.click(); /* lembar pelat dan pilihan gambar */ const ada = await bukaDunia(); memuat = false; if (!ada || !ajakan || !bareng.A?.lomba) { ajakan = false; if (ada) { el('muat').hidden = true; if (!main) keAwal(); } return; }
  ajakan = false; const d = bareng.A.lomba; pilih = daftar().findIndex(l => l.balap === d.id); await mulai(true);
}
function keAwal() { if (main) berhenti(); jeda = false; bareng.A?.keluar(); bareng.tag(null); dunia?.warnai(null); tutup(); el('main').hidden = true; el('awal').hidden = false; document.body.classList.remove('main'); awal(); tulisMutu(); }
// jalan bebas bareng: tiap orang mulai di tempat yang sedikit berbeda, berderet di jalan yang sama
function tempatMulai([x, y, t]) { const no = Math.max(0, bareng.A.J.urut().findIndex(q => q.id === bareng.A.J.id)); for (const k of [no, no + 4, no + 8]) { const d = [0, 7, 14, 21, -7, -14, -21, -28, 28, 35, 42, 49][k], p = [x + Math.cos(t) * d, y + Math.sin(t) * d, t]; if (!dunia.K.cek(new Mobil(...p))) return p; } return [x, y, t]; }
async function siapkan(balapan) {
  const B = bareng.A, l = daftar()[pilih]; jeda = false; hasilKini = ''; if (B && !balapan) B.keluar(); L = balapan && B?.lomba ? B.balapan() : l.buat(S.tingkat); if (B && l.id === 'bebas') Object.assign(L, { bareng: true, lawan: B.kursi, langkah: (m, h, K) => B.langkah(m, h, K), mulai: tempatMulai(L.mulai) }); m = buatMobil(...L.mulai, L.gigi, L.bengkok); suara.setVehicleType(truk() ? 'trailer' : 'mpv'); m.batas = L.batas || 0; m.parkiran = !!L.parkiran; m.tunggu = L.tunggu || 0; m.sisi = L.sisi; jejak = []; macet = 0; kamera = HP ? L.kamera : pilihanKamera().includes(S.kamera) ? S.kamera : 'belakang'; aman(() => suara.setCamera(kamera)); waktu = sisa = 0; lalu = kini = potret(m); hentiDi = lajuTadi = 0; hentak = buatHentak(); nabrak = null; bunyi = -1;
  if (el('muat').hidden) layarTips.mulai(l.id, truk(), false); tahap(L.balap ? 'Memuat sekitar garis start…' : 'Memuat sekitar tempat latihan…'); el('muat').hidden = false; el('awal').hidden = true; tutup(); await new Promise(f => setTimeout(f, 30));
  dunia.fokus(0); await dunia.kendaraan(S.kendaraan); if (L.lawan) await dunia.siapkanBalap(); dunia.warnai(L.bareng ? B.warna.cat : null); if (L.balap) { await dunia.K.luas.siap(m.x, -m.y, 130); } layarBalap.pasang(L.balap ? L : null); dunia.pasang(L); dunia.segar(); dunia.gambarMobil(m, kini, 0); await Promise.race([dunia.map.siap(m.x, -m.y), new Promise(f => setTimeout(f, 90000))]);
  if (!mulai.sudah) { dunia.kamera(kamera, m, kini, L, 0); dunia.gambar(0); dunia.pantulan(); mulai.sudah = true; await gladi(); }
  // sudut-sudut kamera pembuka digambar sekali di balik layar muat, supaya perjalanannya tidak tersendat
  if (L.balap) { for (const t of [-4.9, -3.6, -3, -2.3, -1.6]) { dunia.kamera('belakang', m, kini, L, 0); dunia.pembuka(m, kini, t); dunia.gambar(0); await new Promise(f => setTimeout(f, 0)); } dunia.segar(); }
  else if (L.lawan) await gladiTeman();
  await layarTips.siap(!L.bareng && !ajakan);
  if (L.balap && L.bareng && B !== bareng.A) { el('muat').hidden = true; return keAwal(); } // ruangannya ternyata penuh atau ditinggal selagi memuat
  el('muat').hidden = true; el('main').hidden = false; document.body.classList.add('main'); el('menu').hidden = false; terakhir = ''; kendali.nyala(true); suara.isCrashed = false; main = true; akhir = performance.now(); if (L.bareng && !ajakan) { if (B === bareng.A) B.masuk(m, L); else L.bareng = false; } if (document.hidden) saatSembunyi(); tampil(L.perbarui(m, 0, dunia.K)); lanjut();
}
// mobil teman digambar sekali di balik layar muat di tiap jaraknya, supaya waktu teman pertama muncul tidak tersendat
async function gladiTeman() { const c = Math.cos(m.t), s = Math.sin(m.t); L.lawan.forEach((q, i) => { const d = [9, 34, 75][i], g = { x: m.x + c * d, y: m.y + s * d, t: m.t }; q.lalu = q.kini = g; q.tampil = true; }); dunia.gambarMobil(m, kini, 0); dunia.kamera(kamera, m, kini, L, 0); dunia.gambar(0); L.lawan.forEach(q => { q.tampil = false; }); dunia.gambarMobil(m, kini, 0); await new Promise(f => setTimeout(f, 0)); }
// Gladi di balik layar muat. Browser baru mempercepat kode yang sudah sering dijalankan, jadi tanpa ini 10 sampai 15 detik pertama di HP murah tersendat, persis waktu balapan mulai.
// Balapan tiruan dijalankan dengan gambar kecil sampai waktu per gambarnya tidak turun lagi (sedetik di perangkat cepat, paling lama 8 detik), lalu dibuang: mobil, lawan, dan petanya dipasang lagi dari awal
async function gladi() {
  tahap('Memanaskan mesin…'); const Lg = daftar()[pilih].buat(S.tingkat), g = buatMobil(...Lg.mulai, Lg.gigi, Lg.bengkok), K = dunia.K, langkah = Math.round(1 / 30 / LANGKAH), dt = langkah * LANGKAH; g.auto = true; g.batas = Lg.batas || 0; g.parkiran = !!Lg.parkiran;
  const sopir = Lg.balap && new (await import('./bot.js')).Sopir(Lg.lintasan, { grip: .4, rem: 4, gas: 1, goyah: .2 }, 9), mulaiDi = performance.now(), piksel = new Uint8Array(4), gl = dunia.renderer.getContext(); let i = { rem: 1, setir: 0 }, jeda = mulaiDi, w = 0, lalu40 = 1e9, tetap = 0; const lama = [];
  const fisika = n => { while (n--) { if (sopir && !(n % 4)) i = sopir.pikir(g, Lg.aku, Lg.lawan, LANGKAH * 4); g.satu(LANGKAH, Lg.balap ? Lg.masukan(g, i) : i, K); K.tumbuk(g, LANGKAH); K.gerakkan(LANGKAH); if (Lg.balap) Lg.langkah(g, LANGKAH, K); w += LANGKAH; } };
  try {
    dunia.pasang(Lg); dunia.segar(); dunia.olah.kecil(true); if (Lg.balap) while (Lg.t < 0) fisika(langkah);
    for (let n = 0; n < 480 && tetap < 2 && performance.now() - mulaiDi < 8000; n++) { const a = performance.now(); fisika(langkah); const s = { a: 1, ...potret(g) }; Lg.perbarui(g, w, K); dunia.gambarMobil(g, s, dt); dunia.kamera(kamera, g, s, Lg, dt); dunia.gambar(dt); lama.push(performance.now() - a);
      if (lama.length === 40) { const t = lama.sort((a, b) => a - b)[20]; tetap = t > lalu40 * .93 ? tetap + 1 : 0; lalu40 = Math.min(lalu40, t); lama.length = 0; }
      if (n % 10 === 9) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, piksel); /* kartu grafisnya jangan sampai menumpuk */ if (performance.now() - jeda > 80) { await new Promise(f => setTimeout(f, 0)); jeda = performance.now(); } }
  } catch (e) { console.warn('gladi gagal, dilewati:', e); }
  dunia.olah.kecil(false); dunia.pasang(L); dunia.segar(); dunia.gambarMobil(m, kini, 0); for (let n = 0; n < 4; n++) { dunia.kamera(kamera, m, kini, L, 0); dunia.gambar(0); }
}
let dengar = null;  // letak mobil dari kamera pembuka balapan: untuk nama di layar dan suara mesinnya
function berhenti() { main = false; kendali.nyala(false); aman(() => suara.update(.016, { rpm: 0, idleRpm: 800, maxRpm: 5000, throttleAmount: 0, isCrashed: true, gear: 'P' }, Infinity)); aman(() => suara.stop()); }
let jamPesan = 0; const pesan = (t, lama = 1800) => { const p = el('pesan'); p.textContent = t; p.classList.add('ada'); clearTimeout(jamPesan); jamPesan = setTimeout(() => p.classList.remove('ada'), lama); };
// Bebas: tuasnya langsung pindah, juga selagi jalan, dan yang terjadi di roda urusan matic-nya (mesin() di gerak.js dan truk.js). Cuma P yang ditolak: selagi jalan gigi parkirnya cuma berderak. Injak rem dulu: seperti kunci tuas di mobil asli
function pindahGigi(g) {
  if (!main || jeda || g === m.gigi) return; const v = Math.abs(m.v), lawan = g === 'R' ? m.v : g === 'D' ? -m.v : 0;
  if (S.remDulu && g !== 'N') { if (v > .15) return pesan('Berhenti dulu, baru pindah gigi'); if (!kendali.i.rem) return pesan('Injak rem dulu'); m.v = 0; }
  if (g === 'P' && v > .6) return pesan('Berhenti dulu, baru pindah ke P');
  m.gigi = g; aman(() => suara.playGearShift()); if ((truk() ? lawan > .7 : g === 'R' && lawan > ATUR.tahanMundur)) pesan(g === 'R' ? 'Mengerem, lalu mundur' : 'Mengerem, lalu maju');  // remnya diinjak sendiri: membalik di gerak.js dan truk.js
}
// remote DJI: tombolnya di layar awal, hanya muncul di browser yang bisa membaca kabelnya
const kabarRemote = t => { el('kabarRemote').textContent = t; if (main) pesan(t, 4000); else if (!el('tirai').hidden && el('dialog').querySelector('.menu')) { isiMenu(); el('dialog').querySelector('.utama').focus({ preventScroll: true }); const q = document.createElement('p'); q.setAttribute('role', 'status'); q.textContent = t; el('dialog').querySelector('.jeda').after(q); } }, remote = pasangRemote(ada => { el('remote').hidden = ada || !remote.pilih; kabarRemote(ada ? 'Remote DJI tersambung' : 'Remote DJI terputus. Periksa kabelnya.'); }, kabarRemote);
remote.dua = !!S.duaStik; el('remote').hidden = !remote.pilih; el('remote').addEventListener('click', () => remote.pilih());
const kendali = buatKendali({ remote, mobil: () => m, pindahGigi, saatMenu: () => menu(), saatKamera: gantiKamera, saatUlang: ulangi, saatKlakson: v => aman(() => suara.klaksonkan(v)) });
// ulangi. Di jalan bebas: mobil ditaruh lagi di jalan yang baru saja dilewati, bukan ke awal
function ulangi() {
  if (memuat || jeda) return; if (main && L.balap) { if (!L.jalan || L.aku.tamat) return; L.kembali(m); lalu = kini = potret(m); lajuTadi = macet = 0; hentak = buatHentak(); dunia.segar(); return pesan('Kembali ke lintasan'); }
  if (main && L.bebas) { while (jejak.length) { const [x, y, t] = jejak.pop(); if (Math.hypot(x - m.x, y - m.y) < (truk() ? 9 : 4)) continue; const g = buatMobil(x, y, t); if (dunia.K.cek(g)) continue; g.batas = m.batas; g.parkiran = m.parkiran; m = g; if (L.bareng) bareng.A?.lepas(); lalu = kini = potret(m); lajuTadi = macet = 0; hentak = buatHentak(); dunia.segar(); return pesan('Kembali ke jalan'); } }
  if (L.bareng && L.balap) return; if (main) berhenti(); mulai();
}
function gantiKamera() { const k = pilihanKamera(); kamera = k[(k.indexOf(kamera) + 1) % k.length]; aman(() => suara.setCamera(kamera)); S.kamera = kamera; simpan.tulis(S); dunia.segar(); pesan('Kamera ' + namaKamera(kamera).toLowerCase()); }

// pengaman: kalau hitungannya sampai rusak (bukan angka), kendaraan ditaruh lagi di tempat terakhir yang masih benar, bukan jadi layar hitam. Mestinya tidak pernah kejadian, jadi dicatat
const wajar = m => Number.isFinite(m.x + m.y + m.t + m.v + m.vl + m.w + m.s + (m.z || 0) + (m.angguk || 0) + (m.miring || 0)) && dunia.K.mobil.every(k => !k.bangun || Number.isFinite(k.x + k.y + k.t));
function pulihkan() {
  console.warn('hitungan kendaraan rusak, ditaruh lagi di', kini.x, kini.y); for (const k of dunia.K.mobil) if (!Number.isFinite(k.x + k.y + k.t + k.vx + k.vy + k.w)) Object.assign(k, { x: k.x0, y: k.y0, vx: 0, vy: 0, w: 0, angguk: 0, miring: 0, vAngguk: 0, vMiring: 0, bangun: false, ...(!Number.isFinite(k.t) && { t: 0, c: 1, s: 0 }) });
  const g = buatMobil(kini.x, kini.y, kini.t); g.gigi = m.gigi; g.batas = m.batas; g.parkiran = m.parkiran; m = g; kini = potret(m); lajuTadi = macet = 0; hentak = buatHentak();
}

function putaran(kiniMs) {
  if (!main) return; if (!dunia.giliran(kiniMs)) return lanjut(); const mulaiKerja = performance.now(); // HP: dunianya digambar dengan irama rata, gambar setir tetap ikut jari di tiap gambar layar
  if (!jeda) kendali.baca(); if (!main) return; const dt = Math.min(.1, Math.max(0, (kiniMs - akhir) / 1000)); akhir = kiniMs; sisa += dt; let h = null; const Br = L.bareng ? bareng.A : null; Br?.bingkai(kiniMs - sisa * 1000, dunia.K);
  while (sisa >= LANGKAH && main) {
    const g0 = m.gigi, K = dunia.K; m.auto = kendali.i.auto;
    // sesudah tabrakan kaki langsung ke rem, dan hukum fisika yang menyelesaikan sisanya
    let i = nabrak ? { rem: waktu - nabrak.t > .25, setir: kendali.i.jari ? kendali.i.setir : m.s, jari: kendali.i.jari } : truk() ? kendaliTruk(m, kendali.i, LANGKAH) : m.auto ? otomatis(m, kendali.i, LANGKAH) : kendali.i; if (jeda && !L.aku?.tamat) i = { auto: m.auto, rem: .6, setir: 0, laju: 1 }; if (L.balap) i = L.masukan(m, i);
    m.satu(LANGKAH, i, K); if (m.auto && g0 !== m.gigi && g0 !== 'P' && (kendali.i.gas || kendali.i.rem)) aman(() => suara.playGearShift());
    let kena = K.tumbuk(m, LANGKAH); K.gerakkan(LANGKAH); L.langkah?.(m, LANGKAH, K); if (!wajar(m)) { kena = null; pulihkan(); }
    if (kena && (kena.laju > .25 || !nabrak && !L.bebas)) { if (waktu - bunyi > .15) { bunyi = waktu; aman(() => suara.playCollisionSound(kena.laju > 1.5 ? 'crash' : 'scrape')); dunia.guncangkan(kena.laju * .025); } if (!nabrak && !L.bebas) { nabrak = { t: waktu, jenis: kena.jenis, laju: Math.abs(lajuTadi), mundur: lajuTadi < 0, bagian: kena.bagian, benda: kena.benda }; pesan(gagal(kena.jenis)[0]); } }
    if (kena && kena.bagian) m.sentuhan = { bagian: kena.bagian, t: waktu };
    if (m.terguling && !nabrak) { nabrak = { t: waktu, jenis: 'terguling', laju: Math.abs(lajuTadi) }; pesan(gagal('terguling')[0]); aman(() => suara.playCollisionSound('crash')); }
    const naik = hentak(m, LANGKAH); if (naik) { if (!L.bebas) pesan('Ban naik trotoar'); aman(() => suara.playCurbBump()); } else if (!m.naik && Math.abs(m.v) < .3 && Math.abs(lajuTadi) > .5 && !truk() && Math.max(...m.ban) - Math.min(...m.ban) > .015 && waktu - hentiDi > 1.5) { if (!L.bebas) pesan('Ban kena trotoar'); aman(() => suara.playCurbBump()); hentiDi = waktu; }
    lajuTadi += (m.v - lajuTadi) * Math.min(1, LANGKAH * 12);
    for (const _ of K.senggol(m)) { L.senggol?.(); aman(() => suara.playConeKnock()); L.utuh ? pesan(kendali.i.dji ? 'Kerucut kena. Tekan tombol pulang untuk ulang' : HP ? 'Kerucut kena. Buka Menu untuk ulang' : 'Kerucut kena. Tekan R untuk ulang', 5000) : pesan('Kerucut tersenggol'); }
    if (L.bebas && !(L.balap && (!L.jalan || L.aku.tamat))) { const u = jejak.at(-1), i = kendali.i; if (Math.abs(m.v) > 1 && !m.naik && !kena && (!u || Math.hypot(u[0] - m.x, u[1] - m.y) > 3)) { jejak.push([m.x, m.y, m.t]); if (jejak.length > 60) jejak.shift(); } macet = (i.gas || i.rem) && !i.dua && !i.diam && Math.abs(m.v) < .15 ? macet + LANGKAH : 0; if (macet > 2.5) { macet = -4; pesan(kendali.i.dji ? 'Nyangkut? Tekan tombol pulang' : HP ? 'Nyangkut? Buka menu, lalu Ulangi' : 'Nyangkut? Tekan R'); } }
    lalu = kini; kini = potret(m); waktu += LANGKAH; sisa -= LANGKAH;
  }
  Br?.kabar();
  const a = sisa / LANGKAH, s = { a, x: lalu.x + (kini.x - lalu.x) * a, y: lalu.y + (kini.y - lalu.y) * a, t: lalu.t + (kini.t - lalu.t) * a, ...(truk() && { te: lalu.te + (kini.te - lalu.te) * a }) };
  h = nabrak ? { fase: 0, teks: gagal(nabrak.jenis)[0], tombol: '' } : L.perbarui(m, waktu, dunia.K); dunia.gambarMobil(m, s, dt); dunia.bantu(S.bantu); if (S.bantu && !L.balap) dunia.gambarJalur(m); dunia.hemat(dt); { const t = L.balap ? L.t + sisa : 0, buka = t < SAMPAI; dunia.kamera(buka && kamera === 'dalam' ? 'belakang' : kamera, m, s, L, dt, !buka && kendali.i.belakang, buka ? 0 : kendali.i.tengok); dengar = buka ? dunia.pembuka(m, s, t) : null; if (L.balap) layarBalap.nama(dengar, t); if (Br) bareng.tag(dengar || jeda ? null : dunia.namaTeman()); } dunia.gambar(dt);
  if (truk()) aman(() => suara.angin(m.desis)); if (L.lawan) { let d = 1e9, r = null, sisi = 0; const D = dengar, k = D?.sisa ?? 0; /* selama kamera pembuka, telinganya di kamera itu */ L.lawan.forEach((q, i) => { if (q.tampil === false) return; let e = Math.hypot(q.m.x - m.x, q.m.y - m.y); if (D) e += (D[i + 1].jauh - e) * k; if (e < d) { d = e; r = q.m; sisi = D ? D[i + 1].sisi * k : 0; } }); aman(() => suara.lawan(d, r?.rpm, sisi)); } aman(() => suara.jarak(dengar ? dengar[0].jauh : 1, dengar?.biasa, dengar ? dengar[0].sisi * dengar.sisa : 0)); aman(() => suara.setBasement(dunia.K.gelap(m.x, m.y))); aman(() => suara.update(dt, { ...(truk() ? { rpm: m.rpm, idleRpm: 650, maxRpm: 2300, shifting: m.jedaGigi > 0 } : { rpm: m.rpm, idleRpm: 780, maxRpm: 6000, shifting: m.tPindah > 0 }), throttleAmount: m.gas, speed: Math.abs(m.v), gearIndex: m.no, niat: m.niat || 0, isCrashed: false, gear: m.gigi }, m.gigi === 'R' && !truk() ? dunia.K.belakang(m) : Infinity)); aman(() => suara.jalan(Math.abs(m.v), Math.max(m.selip, kendali.i.diam ? Math.abs(m.v) : 0), lunak(m)));
  if (nabrak && (waktu - nabrak.t > 1.3 && m.v === 0 && !dunia.K.mobil.some(k => k.bangun) || waktu - nabrak.t > 3.5)) { const b = nabrak.benda, d = b ? Math.hypot(b.x - b.x0, b.y - b.y0) : 0, [judul, umum] = gagal(nabrak.jenis), saran = truk() ? saranTruk(nabrak) : umum; return tunjukkan({ lulus: false, judul, baris: [[nabrak.jenis === 'terguling' ? 'Kecepatan waktu terguling' : 'Kecepatan waktu kena', (nabrak.laju * 3.6).toFixed(0) + ' km/jam'], ...(d > .01 ? [['Mobil itu terdorong', Math.round(d * 100) + ' cm']] : [])], saran }); }
  if (h.selesai) { if (!L.bareng) return tunjukkan(h.selesai); hasilBareng(h.selesai); } if (!jeda) tampil(h); dunia.catat(performance.now() - mulaiKerja); lanjut();
}

// ---------- panel
let terakhir = ''; el('fase').innerHTML = '<i></i>'.repeat(4);
// DOM hanya disentuh kalau isinya berubah: menulis angka yang sama pun membuat browser menghitung letak dan melukis ulang, tiap bingkai
const papan = {}, kalauBeda = (n, v, f) => { if (papan[n] !== v) { papan[n] = v; f(v); } }, Papan = { laju: el('laju'), bengkok: el('bengkok'), derajat: el('derajat'), ekor: el('ekor'), fase: el('fase'), perintah: document.querySelector('.perintah') };
function tampil(h) {
  h = kendali.i.auto ? untukPapan(h) : S.remDulu ? h : untukBebas(h);
  // dari kursi sopir garis dan tanda hijaunya tertutup kap mesin, jadi jaraknya ditulis
  if (kamera === 'dalam' && L.jarak && /^Maju, ban|^Rem, ber/.test(h.teks)) { const d = L.jarak(m), j = d < 3 ? (Math.round(d * 2) / 2).toString().replace('.', ',') : Math.round(d); if (d > -.3 && d < 15) h = { ...h, teks: d < .4 ? 'Berhenti sekarang' : /^Rem/.test(h.teks) ? `Rem, garisnya ${j} m lagi` : `Maju ${j} m lagi, lalu berhenti` }; }
  if (kendali.i.langsung && h.tombol) h = { ...h, tombol: h.tombol.replace(/\[A\] \[D\]/g, '[Stik]').replace(/\[(\w)\]/g, (a, k) => ({ W: '[Stik naik]', S: '[Stik turun]', A: '[Stik ke kiri]', D: '[Stik ke kanan]' })[k] || a) };
  else if (kendali.i.dji && h.tombol) h = { ...h, tombol: h.tombol.replace(/\[A\] \[D\]/g, '[Stik kanan]').replace(/\[(\w)\]/g, (a, k) => ({ W: '[Stik kiri naik]', S: '[Stik kiri turun]', A: '[Stik kanan ke kiri]', D: '[Stik kanan ke kanan]' })[k] || a) };
  else if (kendali.i.arah != null && h.tombol) h = { ...h, tombol: h.tombol.replace(/\[A\] \[D\]/g, '[Stik]').replace(/\[(\w)\]/g, (a, k) => ({ W: '[RT]', S: '[LT]', A: '[Stik kiri]', D: '[Stik kanan]' })[k] || a) };
  gambarTuas(kendali.i.diam, v => aman(() => truk() || suara.tuas(v)));
  kalauBeda('laju', Math.round(Math.abs(m.v) * 3.6), v => { Papan.laju.textContent = v; }); gambarSetir(kendali.i.jari ? kendali.i.setir : m.s);
  { const b = truk() && m.gigi === 'R'; kalauBeda('bengkok', b, v => { Papan.bengkok.hidden = !v; }); if (b) { const d = m.bengkok * 180 / Math.PI, r = Math.round(Math.abs(d)); kalauBeda('derajat', r, v => { Papan.derajat.textContent = v + '°'; Papan.bengkok.classList.toggle('awas', v > 48); }); kalauBeda('ekor', Math.round(d * 5) / 5, v => { Papan.ekor.setAttribute('transform', `rotate(${v.toFixed(1)} 22 15)`); }); } }
  const k = h.fase + h.teks + h.tombol + m.gigi; if (k !== terakhir) { terakhir = k; el('teks').textContent = h.teks; el('tombolan').innerHTML = (h.tombol || '').replace(/\[([\w ]+)\]/g, '<kbd>$1</kbd>'); [...el('fase').children].forEach((q, i) => q.classList.toggle('sudah', i < h.fase)); document.querySelectorAll('#gigi button').forEach(b => { b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.dataset.g === m.gigi); }); kendali.tuas(); }
  kalauBeda('sepi', !!h.sepi, v => Papan.perintah.classList.toggle('sepi', v)); kalauBeda('fase', !L.total, v => { Papan.fase.hidden = v; }); kalauBeda('sorot', h.teks + '|' + (h.tombol || '') + '|' + !!kendali.i.rem + kendali.i.auto + truk(), () => sorot(h)); if (L.balap) layarBalap.langkah(L, m, 1 / 60); else if (!HP) denah();
}
// tombol yang diminta perintah menyala kuning. Pindah gigi: giginya, atau remnya dulu kalau pindahnya masih akan ditolak
let nyala = [];
function sorot({ teks: t, tombol = '' }) {
  let B = []; const g = t.match(/pindah ke ([PRD])/i)?.[1];
  if (kendali.i.auto) { const u = tombol.replace(/[Ll]epas \[[^\]]+\]/g, '').replace(/(\[[\w ]+\] )+(maju|mundur|kiri|kanan|gas|rem|setir)[^,]*/g, ''); B = [[/\[(W|RT|Stik( kiri)? naik)\]/, 'gas'], [/\[(S|LT|Stik( kiri)? turun)\]/, 'rem'], [kendali.i.dji ? /\[Stik( kanan)?( ke kiri)?\]/ : /\[(A|Stik kiri)\]/, 'kiri'], [kendali.i.dji ? /\[Stik( kanan)?( ke kanan)?\]/ : /\[(D|Stik kanan)\]/, 'kanan']].filter(([r]) => r.test(u)).map(([, n]) => el(n)); }
  else B = [g ? (kendali.i.rem || !S.remDulu && (g !== 'P' || Math.abs(m.v) < .6) ? document.querySelector(`[data-g=${g}]`) : el('rem')) : /setir|putar ke|[Bb]elok k|^Ambil|^Ke k/i.test(t) && !/^Pas|^Lurus lagi/.test(t) ? el('setir') : (truk() ? /^Injak gas|^Maju|injak gas|, maju dulu|^Mundur|^Pas/ : /^Injak gas|^Maju/).test(t) ? el('gas') : (truk() ? /^Rem|^Berhenti|cepat, rem/ : /^Rem|^Berhenti|^Mundur|cepat, rem/).test(t) ? el('rem') : null].filter(Boolean);
  // setir: panahnya ke arah yang diminta. Meluruskan = berlawanan dengan putaran yang sekarang
  { const S = el('setir'), a = B[0] !== S ? 0 : /[Ll]uruskan/.test(t) ? Math.abs(m.s) > .06 && -Math.sign(m.s) : { kiri: 1, kanan: -1 }[t.match(/kiri|kanan/g)?.at(-1)]; S.classList.toggle('kekiri', a > 0); S.classList.toggle('kekanan', a < 0); }
  if (B.length === nyala.length && B.every((b, i) => b === nyala[i])) return; nyala.forEach(b => b.classList.remove('sorot')); B.forEach(b => b.classList.add('sorot')); nyala = B;
}
// denah kecil dari atas, dari data tabrakan yang sama dengan yang dipakai game
const D = el('denah'), WARNA = ['#4B4D48', '#8C8674', '#232421', '#2B2C29'];
const WARNA32 = new Uint32Array(WARNA.map(h => (255 << 24 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0));
const DN = 3, DW = 208, DH = 174, DGW = Math.ceil(DW / DN), DGH = Math.ceil(DH / DN);
const denahBuf = document.createElement('canvas'); denahBuf.width = DGW; denahBuf.height = DGH;
const denahBufCtx = denahBuf.getContext('2d'), denahImg = denahBufCtx.createImageData(DGW, DGH), denahPix = new Uint32Array(denahImg.data.buffer);
let denahCache = { cx: 1e9, cy: 1e9, t0: 1e9, k: 0, P: null, age: 99 };
function denah() {
  const w = DW, h = DH, q = 2, k = truk() ? 6.4 : 9, g = D.getContext('2d'); if (D.width !== w * q) { D.width = w * q; D.height = h * q; }
  const e = dunia.kam.matrixWorld.elements, t0 = kamera === 'dalam' || kamera === 'depan' ? m.t : Math.atan2(e[10], -e[8]), /* atasnya denah = depannya layar */ c = Math.cos(t0), s = Math.sin(t0), [cx, cy] = truk() ? m.tengah() : m.titik(1.4, 0), P = dunia.K, ke = (x, y) => { const a = x - cx, b = y - cy; return [w / 2 + (a * s - b * c) * k, h / 2 - (a * c + b * s) * k]; };
  if (denahCache.P !== P || denahCache.k !== k || Math.hypot(cx - denahCache.cx, cy - denahCache.cy) > .08 || Math.abs(Math.atan2(Math.sin(t0 - denahCache.t0), Math.cos(t0 - denahCache.t0))) > .005 || ++denahCache.age >= 15) {
    denahCache = { cx, cy, t0, k, P, age: 0 };
    const invK = 1 / k, ac = c * invK, as = s * invK, halfW = w / 2, halfH = h / 2;
    for (let gy = 0, idx = 0; gy < DGH; gy++) {
      const a = -(gy * DN + DN / 2 - halfH) * invK, ox = cx + a * c, oy = cy + a * s;
      for (let gx = 0; gx < DGW; gx++, idx++) {
        const b = gx * DN + DN / 2 - halfW;
        denahPix[idx] = WARNA32[P.petak(ox + b * as, oy - b * ac)];
      }
    }
    denahBufCtx.putImageData(denahImg, 0, 0);
  }
  g.setTransform(q, 0, 0, q, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(denahBuf, 0, 0, DGW * DN, DGH * DN);
  const poligon = (p, isi, garis, tebal = 2) => { g.beginPath(); p.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](...ke(...v))); g.closePath(); if (isi) { g.fillStyle = isi; g.fill(); } if (garis) { g.strokeStyle = garis; g.lineWidth = tebal; g.stroke(); } };
  if (L.zona) poligon(L.zona, '#7FB5A380'); if (L.petak) poligon(L.petak, '#7FB5A366', '#A9D3C4', 2.5); for (const [a, b] of L.garis || []) poligon([a, b], null, '#F5C518', 4);
  for (const o of P.mobil) if (Math.hypot(o.x - cx, o.y - cy) < 26) poligon([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [o.x + a * o.p * o.c - b * o.l * o.s, o.y + a * o.p * o.s + b * o.l * o.c]), '#9A988F');
  for (const o of P.kerucut) { g.beginPath(); g.arc(...ke(o.x, o.y), 4, 0, 7); g.fillStyle = '#E07A5F'; g.fill(); }
  if (truk()) { poligon(m.pojokEkor(), '#B8B8AE', '#1C1D1B', 1); poligon(m.pojok(), '#FCFCFA'); poligon([m.titik(4.2, 1), m.titik(4.2, -1), m.titik(4.7, -.95), m.titik(4.7, .95)], '#3A3B37'); return; }
  poligon(m.pojok(), '#FCFCFA'); poligon([m.titik(2.2, .62), m.titik(2.2, -.62), m.titik(2.9, -.55), m.titik(2.9, .55)], '#3A3B37');
}

// ---------- hasil dan menu
// kartu hasil muncul waktu tombol masih ditahan: Spasi atau Enter lama tidak boleh ikut menekan tombolnya
let kunciTombol = 0; const tungguLepas = (q = '.utama') => { kunciTombol = performance.now() + 450; setTimeout(() => { if (!el('tirai').hidden) el('dialog').querySelector(q)?.focus({ preventScroll: true }); }, 450); };
for (const t of ['keydown', 'keyup']) addEventListener(t, e => { if ((!main || jeda) && !el('tirai').hidden && el('lembarBareng').hidden && /^(Space|Enter)$/.test(e.code)) { if (t === 'keydown') e.repeat || performance.now() < kunciTombol ? e.preventDefault() : segarTombol = true; else { if (!segarTombol) e.preventDefault(); segarTombol = false; } } }, true); let segarTombol = false;
// stik game di menu dan kartu hasil
// lembar pelat atau pilihan gambar ditutup, tapi sementara itu balapan bareng sudah mulai atau sudah selesai: menunya tidak dibuka lagi
const basi = L0 => { if (L === L0 && !memuat && !hasilKini && el('awal').hidden) return false; if (hasilKini && L === L0) bacaStik(); return true; };
function bacaStik() { if (main && !jeda || el('tirai').hidden || !el('lembarBareng').hidden) return; const k = kendali.baca(), B = [...el('dialog').querySelectorAll('button')], n = B.indexOf(document.activeElement); if (k === 'pilih' && performance.now() > kunciTombol) document.activeElement?.closest?.('#dialog') && document.activeElement.click(); else if (k === 'bawah') B[(n + 1) % B.length]?.focus(); else if (k === 'atas') B[(n - 1 + B.length) % B.length]?.focus(); else if (k === 'ulang') ulangi(); else if (k === 'batal' && !el('main').hidden) lanjutkan(); requestAnimationFrame(bacaStik); }
const tutup = () => { el('tirai').hidden = true; };
function gambarHasil(d) { if (!d) return ''; const [x0, y0, x1, y1] = d.p, lebar = x1 - x0, tinggi = y1 - y0, tegak = tinggi > lebar, k = d.k || (tegak ? 40 : 26), p = 12, W = lebar * k + 2 * p, H = tinggi * k + 2 * p, X = x => p + (x - x0) * k, Y = y => H - p - (y - y0) * k, b = d.buka === 'atas' ? [[x0, y1], [x0, y0], [x1, y0], [x1, y1]] : [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Posisi ${truk() ? 'truk' : 'mobil'} di petak"><path d="M${b.map(v => X(v[0]) + ' ' + Y(v[1])).join('L')}" fill="#DFE8E3" stroke="#2E5A4C" stroke-width="3"/>${d.badan ? d.badan.map((B, i) => `<path d="M${B.map(v => X(v[0]).toFixed(1) + ' ' + Y(v[1]).toFixed(1)).join('L')}Z" fill="${i ? '#292925' : '#6B6B64'}" stroke="#FCFCFA"/>`).join('') + '</svg>' : `<g transform="translate(${X(d.m[0])} ${Y(d.m[1])}) rotate(${-d.m[2] * 180 / Math.PI})"><rect x="${-U.belakang * k}" y="${-U.W / 2 * k}" width="${U.P * k}" height="${U.W * k}" rx="${.32 * k}" fill="#292925"/><rect x="${2.15 * k}" y="${-.64 * k}" width="${.7 * k}" height="${1.28 * k}" rx="3" fill="#9A988F"/></g></svg>`}`; }
function tunjukkan(h) {
  berhenti(); dunia.fokus(1); el('menu').hidden = true; if (h.lulus && !L.bebas) { S.selesai[daftar()[pilih].id] = 1; simpan.tulis(S); } const ada = !!daftar()[pilih + 1] && !!daftar()[pilih + 1].balap === !!L.balap, l = daftar()[pilih];
  // waktu terbaik per lintasan dan per lawan, disimpan di browser ini saja
  if (L.balap) { const lama = rekor(l), baru = !lama || h.waktu < lama - .04; if (baru) { S.rekor[l.id + '-' + S.tingkat] = h.waktu; simpan.tulis(S); } h.baris.push([baru ? lama ? 'Waktu terbaikmu, baru' : 'Waktu pertamamu' : 'Waktu terbaikmu', jam(baru ? h.waktu : lama)]); }
  el('tirai').className = L.balap ? 'balapan' : ''; el('dialog').innerHTML = `<small>${daftar()[pilih].nama}${L.balap || L.bebas ? '' : `<span class="lulus ${h.lulus ? 'ya' : ''}">${h.lulus ? '✓ Berhasil' : '✕ Belum berhasil'}</span>`}</small><h2>${h.judul}</h2><div class="hasil">${gambarHasil(h.denah)}<dl>${h.baris.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div><p>${h.saran}</p>${L.balap ? `<div class="lawan"><span>Lawan</span><div class="kendaraan" role="group" aria-label="Lawan">${pilihTingkat()}</div></div>` : ''}<div class="baris"><button class="tombol ${h.lulus && ada ? '' : 'utama'}" data-a="ulang">${L.balap ? 'Balapan lagi' : 'Ulangi'}</button><button class="tombol ${h.lulus && ada ? 'utama' : ''}" data-a="${h.lulus && ada ? 'lanjut' : 'awal'}">${h.lulus && ada ? L.balap ? 'Lintasan berikutnya' : 'Latihan berikutnya' : 'Pilih latihan'}</button></div>${h.lulus && ada ? '<button class="kembali" data-a="awal">Pilih latihan</button>' : ''}`;
  el('tirai').hidden = false; el('main').hidden = true; tungguLepas(); bacaStik();
}
// balapan bareng: kartunya muncul sesudah aku finis, balapannya jalan terus di belakangnya, dan barisnya ikut berubah waktu yang lain finis
function hasilBareng(h) {
  const nunggu = L.lawan.filter(q => q.id && !q.keluar && !q.tamat), isi = JSON.stringify(h.baris) + nunggu.map(q => q.nama); if (isi === hasilKini) return; const baru = !hasilKini; hasilKini = isi;
  if (!baru && el('tirai').hidden) return; if (baru) { jeda = true; kendali.nyala(false); el('main').hidden = true; el('tirai').className = 'balapan'; bareng.tutup(); el('tirai').hidden = false; el('dialog').innerHTML = `<small>Balapan bareng</small><h2></h2><div class="hasil"><dl></dl></div><p></p><div class="baris"><button class="tombol utama" data-a="lagi"></button><button class="tombol" data-a="jalan">Jalan bebas</button></div><button class="kembali" data-a="awal">Pilih latihan</button>`; tungguLepas(); bacaStik(); }
  const D = el('dialog'); D.querySelector('h2').textContent = h.judul; D.querySelector('dl').replaceChildren(...h.baris.map(([a, b]) => { const d = document.createElement('div'), t = document.createElement('dt'), w = document.createElement('dd'); t.textContent = a; w.textContent = b; d.append(t, w); return d; })); D.querySelector('p').textContent = nunggu.length ? `Menunggu ${nunggu.map(q => q.nama).join(' dan ')} sampai garis akhir.` : 'Semua sudah sampai.'; const b = D.querySelector('[data-a=lagi]'); b.textContent = nunggu.length ? 'Tunggu yang lain' : 'Balapan lagi'; b.disabled = !!nunggu.length;
}
function menu() {
  if (el('main').hidden) return; if (!el('tirai').hidden) return lanjutkan(); if (L.bareng) { jeda = true; kendali.nyala(false); } else berhenti(); el('tirai').className = 'tengah'; isiMenu(); el('tirai').hidden = false; el('dialog').querySelector('.utama').focus({ preventScroll: true }); bacaStik();
}
const TUTS_REMOTE = () => [...(S.duaStik ? [['Stik ↑ ↓', 'Gas, rem dan mundur'], ['Stik ← →', 'Setir, persis letak stiknya'], ['Dua stik ↑', 'Ngebut']] : [['Stik kiri', 'Atas gas, bawah rem dan mundur'], ['Stik kanan', 'Setir']]), ['Roda', 'Menoleh'], ['Foto', 'Rem tangan'], ['Rekam', 'Ganti kamera'], ['Pulang', 'Ulangi'], ['Jeda', 'Menu'], ['C N S', 'Pelan, biasa, ngebut']];
// menu jeda: kiri yang mau dilakukan, kanan setelan yang bisa diubah sambil jalan. Urutan tombolnya dipakai stik remote
function isiMenu() {
  const atur = (a, nama, isi, ket = '') => `<button data-a="${a}"><span>${nama}${ket ? `<small>${ket}</small>` : ''}</span><b>${isi}</b></button>`, saklar = (a, nama, nyala, ket) => `<button data-a="${a}" role="switch" aria-checked="${!!nyala}"><span>${nama}${ket ? `<small>${ket}</small>` : ''}</span><b>${nyala ? 'Nyala' : 'Mati'}</b><i aria-hidden="true"></i></button>`;
  const tombol = remote.hidup ? TUTS_REMOTE() : HP ? null : [['W', 'Gas'], ['S', 'Rem, lalu mundur'], ['A D', 'Belok kiri, kanan'], ['Spasi', 'Rem tangan'], ['V', 'Ganti kamera'], ['C', truk() && kamera === 'depan' ? 'Menoleh ke kanan' : 'Lihat belakang'], ['R', L.balap || L.bebas ? 'Kembali ke jalan' : 'Ulangi'], ['W + ↑', 'Lebih ngebut']];
  el('dialog').innerHTML = `<div class="jeda"><div class="menu"><small>Dijeda</small><h2>${daftar()[pilih].nama}</h2><button class="tombol utama" data-a="terus">Lanjutkan</button><button class="tombol" data-a="ulang">${L.balap || L.bebas ? 'Kembalikan mobil ke jalan' : 'Ulangi dari awal'}</button>${L.balap ? '<button class="tombol" data-a="lagi">Mulai balapan lagi</button>' : ''}${truk() ? '' : `<button class="tombol" data-a="bareng">Main bareng teman${bareng.A ? ` (${bareng.orang})` : ''}</button>`}<button class="tombol" data-a="awal">Pilih latihan lain</button></div>
<div class="setelan"><h3>Setelan</h3><div class="baris2">${atur('kamera', 'Kamera', namaKamera(kamera))}${saklar('suara', 'Suara', S.suara)}${saklar('bantu', 'Garis bantu', S.bantu, 'Garis arah roda di jalan')}${kendali.i.auto ? '' : saklar('remDulu', 'Pindah gigi harus injak rem', S.remDulu, 'Seperti mobil matic sungguhan')}${atur('mutu', 'Kualitas gambar', namaMutu())}${atur('pelat', 'Pelat nomor', '')}${remote.hidup ? atur('duaStik', 'Setir remote', S.duaStik ? 'Dua stik' : 'Stik kanan') : !remote.pilih ? '' : atur('remote', 'Remote drone DJI', 'Sambungkan', 'Kalau punya, bisa jadi setir')}</div>
<div class="lain"><button class="tautan" data-a="tips">Tips nyetir</button></div></div></div>${perluMuat ? '<p>Gambarnya baru lengkap sesudah halaman dimuat ulang. Latihannya mulai lagi dari awal. <button class="tautan" data-a="muatUlang">Muat ulang</button></p>' : ''}${tombol ? `<dl class="tuts">${tombol.map(([a, b]) => `<div><dt>${(remote.hidup ? [a] : a.split(' ')).map(k => k === '+' ? '+' : `<kbd>${k}</kbd>`).join('')}</dt><dd>${b}</dd></div>`).join('')}</dl>` : ''}`; el('dialog').querySelector('[data-a=pelat] b').textContent = pelatKini();
}
function lanjutkan() { tutup(); kendali.nyala(true); if (jeda) { jeda = false; return; } main = true; akhir = performance.now(); lanjut(); }
el('menu').addEventListener('click', menu);
// jari lain masih memegang setir atau pedal: browser tidak mengirim click untuk jari kedua, jadi Menu dan isi kartunya ditekan dari sini
if (HP) { let jam = -999; addEventListener('pointerup', e => { const b = !e.isPrimary && e.target.closest?.('#menu,#tirai button'); if (b && b.contains(document.elementFromPoint(e.clientX, e.clientY))) { b.click(); jam = performance.now(); } }); addEventListener('click', e => { if (e.isTrusted && performance.now() - jam < 500) { e.stopPropagation(); e.preventDefault(); } }, true); }
addEventListener('keydown', e => { if (!el('lembarBareng').hidden || !el('lembarTips').hidden) return; if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && (!main || jeda) && !el('tirai').hidden && el('awal').hidden) { e.stopImmediatePropagation(); if (!jeda) mulai(); else if (!el('main').hidden) { lanjutkan(); ulangi(); } } if (e.code === 'Escape' && !e.repeat && (!main || jeda) && !memuat && !el('tirai').hidden) { e.stopImmediatePropagation(); if (el('main').hidden) el('dialog').querySelector('[data-a=awal]')?.click(); else lanjutkan(); } }, true);
el('dialog').addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) return setTingkat(t); const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
  if (a === 'terus') lanjutkan(); else if (a === 'ulang') { if (L.bebas && !el('main').hidden) { lanjutkan(); ulangi(); } else mulai(); } else if (a === 'lagi') { if (L.bareng && bareng.A) bareng.A.ajak(L.sirkuit.id, S.tingkat); else mulai(); } else if (a === 'bareng') bareng.buka(); else if (a === 'jalan') { berhenti(); tutup(); pilih = daftar().findIndex(l => l.id === 'bebas'); mulai(); } else if (a === 'lanjut') { pilih++; mulai(); }
  else if (a === 'awal') keAwal();
  else if (a === 'tips') { el('tirai').hidden = true; const L0 = L; layarTips.buka(() => { if (basi(L0)) return; isiMenu(); el('tirai').hidden = false; el('dialog').querySelector('[data-a=tips]').focus(); bacaStik(); }); }
  else if (a === 'remote') remote.pilih(); else { if (a === 'kamera') gantiKamera(); else if (a === 'muatUlang') return muatUlang(); else if (a === 'mutu') { el('tirai').hidden = true; const L0 = L; ubahMutu().then(() => { if (basi(L0)) return; isiMenu(); el('tirai').hidden = false; el('dialog').querySelector('[data-a=mutu]').focus(); bacaStik(); }); return; } else if (a === 'pelat') { el('tirai').hidden = true; const L0 = L; ubahPelat().then(() => { if (basi(L0)) return; isiMenu(); el('tirai').hidden = false; tungguLepas('[data-a=pelat]'); el('dialog').querySelector('[data-a=pelat]').focus(); bacaStik(); }); return; } else { S[a] = !S[a]; simpan.tulis(S); remote.dua = !!S.duaStik; if (a === 'suara') suara.setMuted(!S.suara); } isiMenu(); el('dialog').querySelector(`[data-a=${a}]`).focus(); } });
// aplikasi lain dibuka: mobilku disembunyikan dari teman, dan balapannya jalan terus tanpa aku sampai aku kembali
function saatSembunyi() { bareng.A?.lihat(!document.hidden); if (L?.bareng && main) { if (document.hidden) kendali.nyala(false); else { akhir = performance.now(); if (!jeda) kendali.nyala(true); } } else if (document.hidden && main) menu(); }
document.addEventListener('visibilitychange', saatSembunyi); el('bareng').addEventListener('click', () => bareng.buka()); el('bukaTips').addEventListener('click', () => layarTips.buka(() => el('bukaTips').focus({ preventScroll: true })));
awal(); tulisMutu(); if (bareng.undangan) bareng.buka();
if (new URLSearchParams(location.search).has('uji')) window.UJI = { remote, get m() { return m; }, get L() { return L; }, kendali, get dunia() { return dunia; }, pindahGigi, get main() { return main; }, get jeda() { return jeda; }, bareng };
