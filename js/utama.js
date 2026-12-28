// Menyatukan semuanya: putaran permainan, petunjuk, dan hasil. Layar depan, Belajar, dan Pengaturan ada di js/menu.js.
import { Mobil, LANGKAH, ATUR, otomatis } from './gerak.js'; import { rapikanJenis, spekMobil } from './kendaraan.js';
import { GAGAL, untukPapan, untukBebas } from './latihan.js';
import { Truk, kendaliTruk } from './truk.js';
import { GAGAL_TRUK, saranTruk } from './latihan-truk.js';
import { buatKendali, gambarSetir, gambarTuas, HP } from './kendali.js';
import { pasangRemote } from './remote.js';
import { CarSound } from './suara.js'; import { buatHentak, lunak } from './tanah.js';
import { buatPatroli } from './patroli.js'; import { buatPelatih } from './teknik.js'; import { ubah, kabari, muatUlang, namaMutu } from './pilihan.js';
import { buatInfo } from './info.js'; import { MUTU } from '../maps/tult/grafis/mutu.js';
import { BAWAAN, pasangPelat, pelatKini } from './pelat.js';
import { contoh, isiPelat, batalPelat } from './isi-pelat.js';
import { TINGKAT, jam } from './balap.js'; import { BALAPAN, berikut, buatMenu, cari, milik, namaPakai, kunciRekor, rekor, tombolTingkat, untukTruk } from './menu.js'; import { SAMPAI } from './pembuka.js'; import { arahLihat, buatDemo, kameraContoh, tapakContoh } from './demo.js'; import { buatLayarContoh, tuts } from './demo-layar.js'; import { gambarUlasan, kunciUlasan } from './ulasan.js'; import { mintaHP, niatkan } from './manuver.js';
import { buatLayarBalap } from './balap-layar.js'; import { buatBareng } from './bareng.js'; import { buatLayarTips } from './layar-tips.js';
const el = id => document.getElementById(id), aman = f => { try { return f(); } catch { return null; } };
let titip = aman(() => sessionStorage.getItem('titip')) === '1'; // pilihannya truk, tapi sedang memakai mobil karena main bareng: di simpanan tetap truk. Diingat selama tab ini terbuka, supaya halaman yang dimuat ulang tidak tiba-tiba kembali ke truk
const simpan = { baca: () => aman(() => JSON.parse(localStorage.getItem('nyetir') || '{}')) || {}, tulis: d => { aman(() => localStorage.setItem('nyetir', JSON.stringify(titip ? { ...d, kendaraan: 'truk' } : d))); aman(() => titip ? sessionStorage.setItem('titip', '1') : sessionStorage.removeItem('titip')); } }, S = { selesai: {}, suara: true, bantu: true, remDulu: false, /* pindah gigi harus injak rem */ kendaraan: 'mobil', /* atau 'truk' */ jenisMobil: 'ertiga', /* atau 'avanza': mobil yang terakhir dipakai */ tingkat: 'sedang', /* lawan balapan */ rekor: {}, ...simpan.baca() }; for (const k of ['rekor', 'selesai']) if (!S[k] || typeof S[k] !== 'object') S[k] = {};
// latihan yang dimainkan menentukan kendaraan, rumus gerak, dan teksnya. S.kendaraan pilihan di layar pertama
let pilih = BALAPAN; const truk = () => untukTruk(pilih), gagal = k => (truk() ? GAGAL_TRUK : GAGAL)[k], buatMobil = (x, y, t, gigi, bengkok = 0) => truk() ? new Truk(x, y, t, gigi, { bengkok }) : new Mobil(x, y, t, gigi, S.jenisMobil), potret = m => m.potret ? m.potret() : { x: m.x, y: m.y, t: m.t };
let dunia = null, m = new Mobil(), L = null, kamera = 'belakang', main = false, waktu = 0, sisa = 0, lalu = null, kini = null, akhir = 0, hentiDi = 0, nabrak = null, bunyi = -1, hentak = buatHentak(), lajuTadi = 0, jejak = [], macet = 0, memuat = false, bingkai = 0;
const lanjut = () => { cancelAnimationFrame(bingkai); bingkai = requestAnimationFrame(putaran); };
const suara = new CarSound(), layarBalap = buatLayarBalap(([f, lama]) => aman(() => suara.triggerSingleBeep(f, lama, .2)));
if (!TINGKAT[S.tingkat]) S.tingkat = 'sedang'; S.jenisMobil = rapikanJenis(S.jenisMobil); if (S.kendaraan !== 'truk') { S.kendaraan = 'mobil'; titip = false; } else if (titip) S.kendaraan = 'mobil';

// kartu tips (layar-tips.js). Yang sudah dilihat diingat, supaya tidak berulang
const layarTips = buatLayarTips({ dilihat: () => S.tips || [], simpan: id => { S.tips = [...(S.tips || []).filter(q => q !== id), id]; simpan.tulis(S); } }), tahap = t => { el('tahap').textContent = t; layarTips.tahap(t); };

// ---------- layar depan, Belajar, dan Pengaturan
const tandai = () => { const n = bareng.orang, A = bareng.A; el('mulai').textContent = A && !A.admin ? A.kegiatan > 0 ? 'Ikut balapan' : A.kegiatan === 0 ? 'Ikut jalan bebas' : 'Menunggu admin' : n > 1 ? 'Balapan bareng' : 'Mulai balapan'; el('bareng').textContent = bareng.A ? `Bareng (${n})` : 'Main bareng'; tulisAjak(); };
// truk belum ikut main bareng. Selama di ruangan, dari lembarnya, atau dari undangan, yang ditawarkan cuma dua mobil
const cumaMobil = () => !!bareng.A || sesudahMobil || diajak && !!bareng.undangan;
function tulisAjak() { const ya = cumaMobil(); document.querySelector('[data-m=truk]').hidden = ya; el('ajakMobil').hidden = !ya; el('ajakMobil').textContent = (bareng.undangan ? 'Temanmu mengajak main bareng. ' : '') + (S.kendaraan === 'truk' || titip ? `Truk belum bisa ikut${bareng.undangan ? '' : ' main bareng'}, jadi pilih mobil dulu.` : bareng.undangan ? 'Pilih mobilmu dulu.' : 'Pilih mobil untuk main bareng.'); }
// masuk ruangan padahal pilihannya truk (halamannya dimuat ulang dari undangan): pakai mobil yang terakhir, pilihan truknya tetap di simpanan
function pinjamMobil() { if (S.kendaraan !== 'truk') return; titip = true; S.kendaraan = 'mobil'; simpan.tulis(S); if (!el('awal').hidden) depan.tampil(); }
// pelat nomor: satu teks untuk mobil dan truk, disimpan di browser ini saja. Bawaan tidak ditulis
pasangPelat(S.pelat); async function ubahPelat(jenis = S.kendaraan) { const v = await isiPelat(pelatKini(), jenis); if (v === null) return; pasangPelat(v); if (v === BAWAAN) delete S.pelat; else S.pelat = v; simpan.tulis(S); tulisAtur(); }
el('ubahPelat').addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); }); el('ubahPelat').addEventListener('click', () => ubahPelat());
// pilihan dengan dua isi: Suara, Garis bantu, Pindah gigi. Pindah gigi cuma di HP, di laptop giginya pindah sendiri
el('aturGigi').hidden = !HP; document.querySelectorAll('[data-s]').forEach(G => G.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; S[G.dataset.s] = !!b.dataset.v; simpan.tulis(S); if (G.dataset.s === 'suara') suara.setMuted(!S.suara); if (G.dataset.s === 'info') info.nyala(S.info); tulisAtur(); }));
function tulisAtur() {
  tulisMutu(); contoh(el('pelatAwal'), pelatKini(), S.kendaraan, 124); document.querySelectorAll('[data-s]').forEach(G => G.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!b.dataset.v === !!S[G.dataset.s])));
}
function gagalMuat(e) { console.error(e); layarTips.gagal(); el('muat').hidden = false; el('muat').querySelector('h2').textContent = e.mobil ? `${truk() ? 'Truk' : 'Mobil'}nya belum bisa diunduh` : 'Map tidak bisa dibuka'; el('tahap').textContent = e.mobil ? 'Periksa internetmu, lalu coba lagi.' : 'Coba lagi. Kalau tetap gagal, pakai Chrome atau Safari terbaru.'; el('cobaMuat').focus({ preventScroll: true }); }
el('cobaMuat').addEventListener('click', () => location.reload()); // kembali ke layar yang tadi, jadi mobilnya juga bisa diganti
// berkas mobilnya saja yang gagal diunduh (ganti mobil waktu sinyalnya putus): kembali ke layar depan, dan mobil yang sudah termuat tetap bisa dipakai
function gagalMobil(e) { console.error(e); el('muat').hidden = true; keAwal(); const t = `${truk() ? 'Truk' : spekMobil(S.jenisMobil).nama} belum bisa diunduh. Periksa internetmu, lalu coba lagi.`; kabarDepan(t); }
function kabarDepan(t) { const k = el('kabarAwal'); k.textContent = t; document.querySelector('.pilih:not([hidden]) .kepala').after(k); k.hidden = false; }
const ketuk = () => { aman(() => { suara.init(); suara.setMuted(!S.suara); }); if (HP) { aman(() => document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {})); } };
async function bukaDunia() {
  if (!dunia) {
    el('muat').hidden = false; layarTips.mulai(pilih.id, motor() ? 'motor' : truk(), true); await new Promise(f => setTimeout(f, 60));
    try { const { buatDunia } = await import('./dunia.js'); G = await import('./gambar.js'); G.padaTurun((kini, lama) => kabari(kini, lama, v => { G.setMutu(v); dunia.segar(); }, G.perluRingan() && !bareng.A && pilih?.id === 'bebas' ? lanjutNanti : null)); dunia = await buatDunia({ kanvas: el('kanvas'), hp: HP, jenis: truk() ? 'truk' : S.jenisMobil, tahap }); }
    catch (e) { gagalMuat(e); return false; }
  } return true;
}
async function jalankan(l) {
  if (memuat || !el('muat').hidden || !untukTruk(l) && l.tanpa?.[S.jenisMobil]) return; el('kabarAwal').hidden = true; ketuk(); if (bukanAdmin() && (l.balap || l.id === 'bebas')) return ikuti(); if (bareng.A && l.id === 'bebas') bareng.A.menuju(0); if (bareng.A && l.balap) return bareng.A.ajak(l.balap, S.tingkat);
  if (titip && !bareng.A) { titip = false; simpan.tulis(S); } // main sendiri dengan mobil: sekarang memang itu pilihannya
  pilih = l; memuat = true; const ada = await bukaDunia(); memuat = false; if (ajakan) return ikutBalapan(); if (ada) await mulai(true);
}
// permainannya ditutup. keAwal juga menampilkan lagi layar asalnya
function tutupMain() { if (main) berhenti(); jeda = false; bareng.A?.keluar(); bareng.tag(null); dunia?.warnai(null); tutup(); demo = null; layarContoh.nyala(false); el('main').hidden = true; document.body.classList.remove('main'); }
function keAwal() { tutupMain(); if (G?.perluRingan() && !bareng.A) { aman(() => sessionStorage.setItem('lanjut', JSON.stringify({ layar: 'depan' }))); return muatUlang(); } /* tadi turun ke gambar yang lebih ringan: dimuat ulang selagi di layar depan, jadi mulai berikutnya sudah ringan penuh */ depan.pulang(); }

// ---------- satu latihan
const KAMERA = { belakang: 'Belakang', depan: 'Kap mesin', dalam: 'Dalam mobil', samping: 'Samping', atas: 'Atas' };
let perluMuat = false, G = null;
// layar pilihan gambar dari Pengaturan atau menu. Yang lebih berat dari waktu dimuat baru lengkap sesudah dimuat ulang
async function ubahMutu() { const v = await ubah(); if (v && G) { perluMuat = G.setMutu(v); dunia?.segar(); } tulisMutu(); if (perluMuat && !bareng.A) { lanjutNanti(); return new Promise(() => {}); } return v; }
// dimuat ulang sendiri lalu diteruskan: latihan atau balapan yang sama dari awal, jalan bebas di tempat yang tadi. Di ruangan main bareng tidak, karena ruangannya ikut putus: di sana tombolnya ditekan sendiri
function lanjutNanti() { const di = el('awal').hidden && pilih; aman(() => sessionStorage.setItem('lanjut', JSON.stringify(di ? { id: pilih.id, di: pilih.id === 'bebas' && m ? [m.x, m.y, m.t] : null } : { layar: 'pengaturan' }))); el('muat').hidden = false; tahap('Memuat gambar ' + namaMutu() + '…'); muatUlang(); }
let tempatLanjut = null; function lanjutkanTadi() { const q = aman(() => JSON.parse(sessionStorage.getItem('lanjut'))); aman(() => sessionStorage.removeItem('lanjut')); if (!q || bareng.undangan) return; if (q.layar) return depan.buka(q.layar); const l = cari(q.id); if (!l) return; if (Array.isArray(q.di) && q.di.every(Number.isFinite)) tempatLanjut = q.di; jalankan(l); }
const info = buatInfo(el('info'), () => dunia, m => MUTU[m]?.nama || m); info.nyala(S.info);
const tulisMutu = () => { el('mutuAwal').textContent = namaMutu(); el('muatUlang').hidden = !perluMuat; }; el('ubahMutu').addEventListener('click', ubahMutu); el('muatUlang').lastElementChild.addEventListener('click', muatUlang);
const motor = () => !truk() && S.jenisMobil === 'motor', KAMERA_MOTOR = { ...KAMERA, depan: 'Depan setang', dalam: 'Mata pengendara' }, namaKamera = k => truk() && k === 'depan' ? 'Kabin' : (motor() ? KAMERA_MOTOR : KAMERA)[k], pilihanKamera = () => Object.keys(KAMERA).filter(k => k === 'dalam' ? !truk() : k !== 'samping' || L.contoh || L.rangka && L.sudutKamera);
// contoh = latihan manuver diawali contoh sungguhannya. Yang belum pernah melihat peringatannya selalu lewat situ dulu. balapan = ajakan balapan di ruangan main bareng
async function mulai(contoh = false, balapan = false) {
  if (memuat) return; if (main) berhenti(); memuat = true; try { await siapkan(contoh, balapan); } catch (e) { if (e.mobil) gagalMobil(e); else gagalMuat(e); } finally { memuat = false; } if (ajakan) await ikutBalapan();
}
// ---------- main bareng (bareng.js, arena.js). jeda = kartu menu atau hasil terbuka sementara mobil teman dan balapannya jalan terus
let sesudahMobil = false, /* lembar Main bareng dibuka lagi sesudah mobilnya dipilih */ ajakan = false, jeda = false, diajak = true, /* lembar undangan terbuka sendiri cukup sekali */ hasilKini = '';
const bareng = buatBareng({ nama: () => S.nama || '', jenis: () => S.jenisMobil, mobil: () => spekMobil(S.jenisMobil).nama, gantiMobil: () => el('awal').hidden ? null : () => { sesudahMobil = true; bareng.tutup(); depan.ganti(); }, simpanNama: v => { if (v) S.nama = v; else delete S.nama; simpan.tulis(S); }, pelat: () => pelatKini(), pesan: (t, lama = 2600) => { if (main) pesan(t, lama); }, siap: () => { ketuk(); pinjamMobil(); },
  tutup: () => { if ((!main || jeda) && !el('tirai').hidden) bacaStik(); }, berubah: () => { if (!el('awal').hidden) tandai(); if (dunia && L?.bareng && !L.balap && bareng.A) { dunia.pelatLawan(L.lawan); dunia.warnai(bareng.A.warna.cat); } },
  kena: laju => { if (laju > .25 && waktu - bunyi > .15) { bunyi = waktu; aman(() => suara.playCollisionSound(laju > 1.5 ? 'crash' : 'scrape', laju)); dunia.guncangkan(laju * .025); } },
  jalan: () => { if (memuat || bukanAdmin()) return; ketuk(); return bebasBareng(); },
  // admin memilih jalan bebas, atau aku baru masuk ruangan yang sedang jalan bebas
  ikut: () => { if (memuat || !el('muat').hidden) return false; layarTips.lepas(); layarTips.tutup(); tutupLembaran(); bebasBareng(); return true; }, kursi: () => { if (L?.balap && L.bareng) dunia?.pelatLawan(L.lawan); },
  balap: () => { ketuk(); bareng.A?.ajak(BALAPAN.balap, S.tingkat); }, ajakan: (d, dari) => { ajakan = true; layarTips.lepas(); layarTips.tutup(); if (dari) pesan(dari + ' mengajak balapan'); ikutBalapan(); },
  // keluar dari ruangan: yang sedang jalan bebas jadi sendirian, yang sedang balapan kembali ke layar awal
  putus: () => { ajakan = false; if (!el('awal').hidden) return tandai(); if (L?.bareng && (main || !el('tirai').hidden)) keAwal(); } });
const bukanAdmin = () => !!bareng.A && !bareng.A.admin, tutupLembaran = () => { bareng.tutup(); batalPelat(); document.querySelector('.tanya .aksi button[type=button]')?.click(); /* lembar pelat dan pilihan gambar */ };
function ikuti() { if (bareng.A.kegiatan >= 0) bareng.A.ikut(true); else kabarDepan(`Yang memilih balapan atau jalan bebas ${bareng.A.namaAdmin}, admin ruangannya. Begitu dimulai, kamu ikut otomatis.`); }
async function bebasBareng() { bareng.A?.menuju(0); if (main) berhenti(); pilih = cari('bebas'); memuat = true; const ada = await bukaDunia(); memuat = false; if (ajakan) return ikutBalapan(); if (ada) await mulai(true); }
async function ikutBalapan() {
  if (memuat || !ajakan) return; if (main) berhenti(); memuat = true; tutupLembaran(); const ada = await bukaDunia(); memuat = false; if (!ada || !ajakan || !bareng.A?.lomba) { ajakan = false; if (ada) { el('muat').hidden = true; if (!main) keAwal(); } return; }
  ajakan = false; pilih = BALAPAN; await mulai(true, true);
}
// jalan bebas bareng: tiap orang mulai di tempat yang sedikit berbeda, berderet di jalan yang sama
function tempatMulai([x, y, t]) { const q = bukanAdmin() && bareng.A.tempat; if (q) for (const [d, w] of [[-8, 0], [-14, 0], [8, 0], [14, 0], [-8, 3], [-8, -3], [0, 3.2], [0, -3.2], [-20, 0], [20, 0]]) { const p = [q.x + Math.cos(q.t) * d - Math.sin(q.t) * w, q.y + Math.sin(q.t) * d + Math.cos(q.t) * w, q.t]; if (!dunia.K.cek(buatMobil(...p))) return p; } /* menyusul: di dekat temannya, di mana pun ia sekarang */ const no = Math.max(0, bareng.A.J.urut().findIndex(q => q.id === bareng.A.J.id)); for (const k of [no, no + 4, no + 8]) { const d = [0, 7, 14, 21, -7, -14, -21, -28, 28, 35, 42, 49][k], p = [x + Math.cos(t) * d, y + Math.sin(t) * d, t]; if (!dunia.K.cek(buatMobil(...p))) return p; } return [x, y, t]; }
async function siapkan(contoh, balapan) {
  const B = bareng.A; jeda = false; hasilKini = ''; if (B && !balapan) B.keluar(pilih.id === 'bebas' ? 0 : null); L = balapan && B?.lomba ? B.balapan(S.jenisMobil) : pilih.buat(S.tingkat, !!pilih.balap && !contoh, S.jenisMobil); /* balapan yang diulang hitungannya pendek */ if (B && pilih.id === 'bebas') Object.assign(L, { bareng: true, lawan: B.kursi, langkah: (m, h, K) => B.langkah(m, h, K), mulai: tempatMulai(L.mulai) }); if (tempatLanjut) { if (!B && pilih.id === 'bebas') L.mulai = tempatLanjut; tempatLanjut = null; }
  patroli = null; if (pilih.id === 'bebas' && !L.bareng) { const P = patroli = buatPatroli({ jenis: Math.random() < .3 ? 'ertiga' : 'avanza', saat: { kejar: sebab => pesan(sebab === 'tabrak' ? 'Kamu menabrak mobil patroli. Menepi dan berhenti!' : `Patroli melihatmu ngebut ${Math.round(Math.abs(m.v) * 3.6)} km/jam. Menepi dan berhenti!`, 3800), lolos: h => pesan(`Patroli kehilangan jejakmu. Pengejaran ${lamaKejar(h.lama)}, laju tertinggi ${Math.round(h.laju)} km/jam. Lain kali pelan-pelan, ya.`, 5200), tertangkap: h => { tertangkap = h; } } }); Object.assign(L, { lawan: P.lawan, langkah: P.langkah }); } tertangkap = null;
  contoh = !!L.contoh && (contoh || !S.hati?.[pilih.id]); if (L.contoh) { L.tapak = tapakContoh(pilih, L); L.tapak.lihat = arahLihat(pilih, L); } const diSitu = L.contoh && tempatTadi === tempatKini(); tempatTadi = null; // mengulang di tempat yang sama tidak perlu layar muat lagi
  m = contoh ? buatMobil(...L.contoh.mulai, L.contoh.gigi) : buatMobil(...L.mulai, L.gigi, L.bengkok); suara.setVehicleType(truk() ? 'trailer' : S.jenisMobil === 'ertiga' ? 'mpv' : S.jenisMobil); m.batas = L.batas || 0; m.parkiran = !!L.parkiran; m.tunggu = L.tunggu || 0; m.sisi = L.sisi; jejak = []; macet = 0; kamera = L.contoh ? S.kameraContoh?.[pilih.id] || L.kamera : HP ? L.kamera : pilihanKamera().includes(S.kamera) ? S.kamera : 'belakang'; demo = contoh ? buatDemo(pilih, L) : null; pandang = L.contoh ? kameraContoh(pilih, L, dunia.K, { tenang: TENANG, hp: HP }) : null; aman(() => suara.setCamera(kameraKini())); waktu = sisa = 0; lalu = kini = potret(m); hentiDi = lajuTadi = 0; hentak = buatHentak(); nabrak = null; bunyi = -1;
  if (el('muat').hidden && !diSitu) layarTips.mulai(pilih.id, motor() ? 'motor' : truk(), false); tahap(L.balap ? 'Memuat sekitar garis start…' : 'Memuat sekitar tempat latihan…'); el('muat').hidden = diSitu; depan.masuk(); tutup(); await new Promise(f => setTimeout(f, 30));
  dunia.fokus(0); await dunia.kendaraan(truk() ? 'truk' : S.jenisMobil); if (L.lawan) await dunia.siapkanBalap(L); dunia.warnai(L.bareng ? B.warna.cat : null); if (L.balap) { await dunia.K.luas.siap(m.x, -m.y, 130); } layarBalap.pasang(L.balap ? L : null); el('remtangan').setAttribute('aria-label', motor() ? 'Rem belakang' : 'Rem tangan'); el('remtangan').querySelector('.pc').textContent = motor() ? 'Rem belakang' : 'Rem tangan'; dunia.pasang(L); dunia.segar(); dunia.gambarMobil(m, kini, 0); if (!diSitu) await Promise.race([dunia.map.siap(m.x, -m.y), new Promise(f => setTimeout(f, 90000))]);
  if (!mulai.sudah) { dunia.kamera(kamera, m, kini, L, 0); dunia.gambar(0); dunia.pantulan(); mulai.sudah = true; await gladi(); }
  else if (!truk() && !pernah.has(S.jenisMobil)) for (const k of ['dalam', kamera]) { dunia.kamera(k, m, kini, L, 0); dunia.gambar(0); await new Promise(f => setTimeout(f, 0)); } // mobil yang baru dimuat digambar dulu di balik layar muat
  if (!truk()) { pernah.add(S.jenisMobil); dunia.segar(); }
  // sudut-sudut kamera pembuka digambar sekali di balik layar muat, supaya perjalanannya tidak tersendat
  if (L.balap) { for (const t of [-4.9, -3.6, -3, -2.3, -1.6]) { dunia.kamera('belakang', m, kini, L, 0); dunia.pembuka(m, kini, t); dunia.gambar(0); await new Promise(f => setTimeout(f, 0)); } dunia.segar(); }
  else if (L.lawan) await gladiTeman();
  await layarTips.siap(!L.bareng && !ajakan);
  if (L.balap && L.bareng && B !== bareng.A) { el('muat').hidden = true; return keAwal(); } // ruangannya ternyata penuh atau ditinggal selagi memuat
  depan.masuk(); el('muat').hidden = true; el('main').hidden = false; document.body.classList.add('main'); el('menu').hidden = false; terakhir = ''; for (const k in papan) delete papan[k]; kendali.nyala(!demo); layarContoh.nyala(!!demo); tempatTadi = tempatKini(); suara.isCrashed = false; main = true; akhir = performance.now(); if (L.bareng && !ajakan) { if (B === bareng.A) B.masuk(m, L); else L.bareng = false; } if (document.hidden) saatSembunyi(); if (demo) { dunia.panduan.awal(); tampilContoh(); } else { tampil(L.perbarui(m, 0, dunia.K)); if (!diSitu && (!L.balap || L.t < -4)) aman(() => suara.stater()); /* cuma berbunyi di mobil yang punya rekamannya */ } lanjut();
}
// ---------- mobil patroli di jalan bebas (patroli.js): bintang dan garis busted di layar, lalu kartu catatannya
let patroli = null, tertangkap = null; const lamaKejar = d => { d = Math.round(d); return d < 60 ? `${d} detik` : `${Math.floor(d / 60)} menit${d % 60 ? ` ${d % 60} detik` : ''}`; };
const PERINGATAN = ['Jangan ngebut di jalan umum. Makin kencang, makin jauh jarak berhentinya: di 60 km/jam butuh kira-kira dua kali jarak di 40.', 'Jalan dipakai bersama. Kebut-kebutan dan menabrak kendaraan lain membahayakan orang yang tidak ikut apa-apa.', 'Kalau diminta berhenti petugas: kurangi laju, nyalakan sein, lalu menepi di tempat yang aman. Lari cuma menambah masalah.', 'Di dalam kampus banyak orang menyeberang. Pelan di bawah 40 km/jam memberi waktu untuk mengerem.'];
function gambarKejaran() { const P = patroli, ya = P?.fase === 'kejar'; kalauBeda('kejar', ya, v => { el('kejaran').hidden = !v; }); if (!ya) return; kalauBeda('kataKejar', P.isi > 0 ? 'Hampir tertangkap!' : P.lihat ? 'Dikejar patroli' : `Kehilangan jejak ${Math.ceil(P.sisa)}`, v => { el('kataKejar').textContent = v; }); kalauBeda('busted', Math.round(P.isi * 40), v => { el('barBusted').classList.toggle('ada', v > 0); el('barBusted').firstElementChild.style.transform = `scaleX(${v / 40})`; }); }
function busted() {
  const h = tertangkap; tertangkap = null; berhenti(); m.v = m.vl = m.w = 0; dunia.fokus(1); el('menu').hidden = true; el('main').hidden = true; el('kejaran').hidden = true; delete papan.kejar; aman(() => suara.stop()); S.busted = (S.busted || 0) + 1; simpan.tulis(S); el('tirai').className = 'busted';
  el('dialog').innerHTML = `<small>Tertangkap patroli</small><h2>BUSTED</h2><div class="hasil"><dl>${[['Lama pengejaran', lamaKejar(h.lama)], ['Laju tertinggi', Math.round(h.laju) + ' km/jam'], ['Bintang', h.bintang]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div><p><b>Peringatan.</b> ${PERINGATAN[(S.busted - 1) % PERINGATAN.length]}</p><div class="baris"><button class="tombol utama" data-a="terus">Lanjut</button></div>`;
  el('tirai').hidden = false; tungguLepas(); bacaStik();
}
const pernah = new Set();  // mobil yang sudah pernah digambar
// mobil teman digambar sekali di balik layar muat di tiap jaraknya, supaya waktu teman pertama muncul tidak tersendat
async function gladiTeman() { const c = Math.cos(m.t), s = Math.sin(m.t); L.lawan.forEach((q, i) => { const d = [9, 34, 75][i], g = { x: m.x + c * d, y: m.y + s * d, t: m.t }; q.lalu = q.kini = g; q.tampil = true; if (q.patroli) q.strobo = true; }); dunia.gambarMobil(m, kini, 0); dunia.kamera(kamera, m, kini, L, 0); dunia.gambar(0); L.lawan.forEach(q => { q.tampil = false; if (q.patroli) q.strobo = false; }); dunia.gambarMobil(m, kini, 0); await new Promise(f => setTimeout(f, 0)); }
// Gladi di balik layar muat. Browser baru mempercepat kode yang sudah sering dijalankan, jadi tanpa ini 10 sampai 15 detik pertama di HP murah tersendat, persis waktu balapan mulai.
// Balapan tiruan dijalankan dengan gambar kecil sampai waktu per gambarnya tidak turun lagi (sedetik di perangkat cepat, paling lama 8 detik), lalu dibuang: mobil, lawan, dan petanya dipasang lagi dari awal
async function gladi() {
  tahap('Memanaskan mesin…'); const Lg = pilih.buat(S.tingkat, false, S.jenisMobil); Lg.tapak = L.tapak; const g = buatMobil(...Lg.mulai, Lg.gigi, Lg.bengkok), K = dunia.K, langkah = Math.round(1 / 30 / LANGKAH), dt = langkah * LANGKAH; g.auto = true; g.batas = Lg.batas || 0; g.parkiran = !!Lg.parkiran;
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
// ---------- contoh sebelum latihan manuver (js/demo.js): mobil, tempat, dan fisikanya sama, yang menyetir sopir contoh. Sesudahnya kartu peringatan, lalu giliran pemain
const TENANG = matchMedia('(prefers-reduced-motion: reduce)').matches; let demo = null, pandang = null, tempatTadi = null; const tempatKini = () => pilih.id + (truk() ? '' : S.jenisMobil), kameraKini = () => demo ? demo.kamera : kamera, telinga = Object.assign([{ jauh: 1, sisi: 0 }], { biasa: 7.2, sisa: 1 });  // biasa = jarak kamera belakang, patokan suaranya
const layarContoh = buatLayarContoh({ sorot: (B, a) => nyalakan(B.map(n => n.length > 1 ? el(n) : document.querySelector(`[data-g=${n}]`)), a), tarikan: v => aman(() => suara.tuas(v)), lewati: () => lewati() });
function tampilContoh() { layarContoh.langkah(demo, m); kalauBeda('bengkok', false, () => { Papan.bengkok.hidden = true; }); kalauBeda('laju', Math.round(Math.abs(m.v) * 3.6), v => { Papan.laju.textContent = v; }); if (!HP) denah(); }
function lewati() { if (!demo || memuat) return; if (main) berhenti(); if (S.hati?.[pilih.id]) return void mulai(); for (let n = 0; n < 4000 && !demo.usai; n++) m.satu(LANGKAH, demo.langkah(m, LANGKAH), dunia.K); lalu = kini = potret(m); dunia.gambarMobil(m, kini, 0); peringatan(); }  // sisanya dijalankan sekejap, jadi di balik kartunya mobilnya sudah di ujung contohnya, sama seperti yang menonton sampai habis
const ruangKartu = () => 1 - 2 * Math.min(innerWidth * .62, (innerHeight <= 520 ? 372 : 470) + 58) / innerWidth;  // tepi kiri kartunya, dari -1 sampai 1 di layar
function peringatan() {
  demo = null; layarContoh.nyala(false); dunia.panduan.utuh(); dunia.bantu(true, true); pandang.akhir(ruangKartu(), true); dunia.pandang(pandang(kini, 0, dunia.kam.aspect)); dunia.gambar(0); (S.hati ||= {})[pilih.id] = 1; simpan.tulis(S);
  el('tirai').className = 'hatihati'; el('dialog').innerHTML = `<small>${pilih.nama}</small><h2>Sebelum mencoba</h2><p>${pilih.hati}</p><div class="baris"><button class="tombol utama" data-a="coba">Coba sendiri</button><button class="tombol" data-a="contoh">Lihat lagi</button></div><button class="kembali" data-a="awal">Pilih latihan</button>`;
  el('tirai').hidden = false; el('main').hidden = true; tungguLepas(); bacaStik();
}
addEventListener('keydown', e => { if (!demo || !main || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const f = { Enter: lewati, Space: lewati, NumpadEnter: lewati, Escape: menu, KeyM: menu, KeyV: gantiKamera, KeyR: ulangi }[e.code]; if (f) { e.preventDefault(); f(); } });

const PUTARAN = { ertiga: { idleRpm: 780, maxRpm: 6000 }, avanza: { idleRpm: 750, maxRpm: 6500 }, motor: { idleRpm: 1500, maxRpm: 12500 } }; let dengar = null;  // letak mobil dari kamera pembuka balapan: untuk nama di layar dan suara mesinnya
function berhenti() { main = false; kendali.nyala(false); aman(() => suara.update(.016, { rpm: 0, idleRpm: 800, maxRpm: 5000, throttleAmount: 0, isCrashed: true, gear: 'P' }, Infinity)); aman(() => suara.stop()); }
const pelatih = buatPelatih(); let jamPesan = 0, ingatJungkit = -9; const pesan = (t, lama = 1800) => { const p = el('pesan'); p.textContent = t; p.classList.add('ada'); clearTimeout(jamPesan); jamPesan = setTimeout(() => p.classList.remove('ada'), lama); };
// Bebas: tuasnya langsung pindah, juga selagi jalan, dan yang terjadi di roda urusan matic-nya (mesin() di gerak.js dan truk.js). Cuma P yang ditolak: selagi jalan gigi parkirnya cuma berderak. Injak rem dulu: seperti kunci tuas di mobil asli
function pindahGigi(g) {
  if (!main || jeda || g === m.gigi) return; const v = Math.abs(m.v), lawan = g === 'R' ? m.v : g === 'D' ? -m.v : 0;
  if (S.remDulu && !motor() && g !== 'N' && !L.gigiBebas /* J-turn: memindah gigi selagi jalan itu latihannya */) { if (v > .15) return pesan('Berhenti dulu, baru pindah gigi'); if (!kendali.i.rem) return pesan('Injak rem dulu'); m.v = 0; }
  if (g === 'P' && v > .6) return pesan('Berhenti dulu, baru pindah ke P');
  m.gigi = g; aman(() => suara.playGearShift()); if ((truk() ? lawan > .7 : g === 'R' && lawan > ATUR.tahanMundur)) pesan(g === 'R' ? 'Mengerem, lalu mundur' : 'Mengerem, lalu maju');  // remnya diinjak sendiri: membalik di gerak.js dan truk.js
}
// remote DJI: tombolnya di Pengaturan, hanya muncul di browser yang bisa membaca kabelnya
const kabarRemote = t => { el('kabarRemote').textContent = t; if (main) pesan(t, 4000); else if (!el('tirai').hidden && el('dialog').querySelector('.menu')) { isiMenu(); el('dialog').querySelector('.utama').focus({ preventScroll: true }); const q = document.createElement('p'); q.setAttribute('role', 'status'); q.textContent = t; el('dialog').querySelector('.jeda').after(q); } }, remote = pasangRemote(ada => { tulisRemote(); kabarRemote(ada ? 'Remote DJI tersambung' : 'Remote DJI terputus. Periksa kabelnya.'); }, kabarRemote);
const tulisRemote = () => { el('aturRemote').hidden = !remote.pilih && !remote.hidup; el('remote').hidden = remote.hidup || !remote.pilih; }; remote.dua = !!S.duaStik; tulisRemote(); el('remote').addEventListener('click', () => remote.pilih());
const kendali = buatKendali({ remote, mobil: () => m, pindahGigi, saatMenu: () => menu(), saatKamera: gantiKamera, saatUlang: ulangi, saatKlakson: v => aman(() => suara.klaksonkan(v)) });
// ulangi. Di jalan bebas: mobil ditaruh lagi di jalan yang baru saja dilewati, bukan ke awal
function ulangi() {
  if (memuat || jeda) return; if (main && L.balap) { if (!L.jalan || L.aku.tamat) return; L.kembali(m); lalu = kini = potret(m); lajuTadi = macet = 0; hentak = buatHentak(); dunia.segar(); return pesan('Kembali ke lintasan'); }
  if (main && L.bebas) { while (jejak.length) { const [x, y, t] = jejak.pop(); if (Math.hypot(x - m.x, y - m.y) < (truk() ? 9 : 4)) continue; const g = buatMobil(x, y, t); if (dunia.K.cek(g)) continue; g.batas = m.batas; g.parkiran = m.parkiran; m = g; if (L.bareng) bareng.A?.lepas(); lalu = kini = potret(m); lajuTadi = macet = 0; hentak = buatHentak(); dunia.segar(); return pesan('Kembali ke jalan'); } }
  if (L.bareng && L.balap) return; if (main) berhenti(); mulai(!!demo);
}
function gantiKamera() { const k = pilihanKamera(), baru = k[(k.indexOf(kameraKini()) + 1) % k.length]; if (demo) demo.kamera = baru; else { kamera = baru; if (L.contoh) (S.kameraContoh ||= {})[pilih.id] = baru; else S.kamera = baru; simpan.tulis(S); } aman(() => suara.setCamera(baru)); dunia.segar(); pesan('Kamera ' + namaKamera(baru).toLowerCase()); }

// pengaman: kalau hitungannya sampai rusak (bukan angka), kendaraan ditaruh lagi di tempat terakhir yang masih benar, bukan jadi layar hitam. Mestinya tidak pernah kejadian, jadi dicatat
const wajar = m => Number.isFinite(m.x + m.y + m.t + m.v + m.vl + m.w + m.s + (m.z || 0) + (m.angguk || 0) + (m.miring || 0)) && dunia.K.mobil.every(k => !k.bangun || Number.isFinite(k.x + k.y + k.t));
function pulihkan() {
  console.warn('hitungan kendaraan rusak, ditaruh lagi di', kini.x, kini.y); for (const k of dunia.K.mobil) if (!Number.isFinite(k.x + k.y + k.t + k.vx + k.vy + k.w)) Object.assign(k, { x: k.x0, y: k.y0, vx: 0, vy: 0, w: 0, angguk: 0, miring: 0, vAngguk: 0, vMiring: 0, bangun: false, ...(!Number.isFinite(k.t) && { t: 0, c: 1, s: 0 }) });
  const g = buatMobil(kini.x, kini.y, kini.t); g.gigi = m.gigi; g.batas = m.batas; g.parkiran = m.parkiran; m = g; kini = potret(m); lajuTadi = macet = 0; hentak = buatHentak();
}

const catatKerja = ms => { dunia.catat(ms); info.bingkai(ms); };
function putaran(kiniMs) {
  if (!main) return; if (!dunia.giliran(kiniMs)) return lanjut(); const mulaiKerja = performance.now(); // HP: dunianya digambar dengan irama rata, gambar setir tetap ikut jari di tiap gambar layar
  const stik = jeda ? null : kendali.baca(); if (demo && stik) ({ pilih: lewati, batal: menu, ulang: ulangi })[stik]?.(); if (!main) return; const dt = Math.min(.1, Math.max(0, (kiniMs - akhir) / 1000)); akhir = kiniMs; sisa += demo ? demo.waktu(dt) : dt; let h = null; const Br = L.bareng ? bareng.A : null; Br?.bingkai(kiniMs - sisa * 1000, dunia.K);
  while (sisa >= LANGKAH && main) {
    if (motor() && !demo && !L.balap && !L.bareng && !jeda) { const t = pelatih(m, LANGKAH); if (t) pesan(t, 4200); } const g0 = m.gigi, K = dunia.K; m.auto = !demo && kendali.i.auto; m.stik = kendali.i.arah != null;
    // sesudah tabrakan kaki langsung ke rem, dan hukum fisika yang menyelesaikan sisanya
    let i = demo ? demo.langkah(m, LANGKAH) : nabrak ? { rem: waktu - nabrak.t > .25, setir: kendali.i.jari ? kendali.i.setir : m.s, jari: kendali.i.jari } : truk() ? kendaliTruk(m, kendali.i, LANGKAH) : m.auto ? otomatis(m, niatkan(kendali.i, L), LANGKAH) : kendali.i; if (jeda && !L.aku?.tamat) i = { auto: m.auto, rem: .6, setir: 0, laju: 1 }; if (L.balap) i = L.masukan(m, i);
    m.satu(LANGKAH, i, K); if (m.jungkit > .42 && !demo && waktu - ingatJungkit > 6) { ingatJungkit = waktu; pesan(HP || remote.hidup ? 'Hampir terjengkang! Lepas gas atau rem belakang' : 'Hampir terjengkang! Lepas gas atau tekan Spasi', 1600); } if (g0 !== m.gigi && g0 !== 'P' && (demo || m.auto && (kendali.i.gas || kendali.i.rem))) aman(() => suara.playGearShift());
    let kena = K.tumbuk(m, LANGKAH); K.gerakkan(LANGKAH); L.langkah?.(m, LANGKAH, K); if (!wajar(m)) { kena = null; pulihkan(); } if (demo) kena = null;
    if (kena && (kena.laju > .25 || !nabrak && !L.bebas)) { if (waktu - bunyi > .15) { bunyi = waktu; aman(() => suara.playCollisionSound(kena.laju > 1.5 ? 'crash' : 'scrape', kena.laju)); dunia.guncangkan(kena.laju * .025); } if (!nabrak && !L.bebas) { nabrak = { t: waktu, jenis: kena.jenis, laju: Math.abs(lajuTadi), mundur: lajuTadi < 0, bagian: kena.bagian, benda: kena.benda }; pesan(gagal(kena.jenis)[0]); } }
    if (kena && kena.bagian) m.sentuhan = { bagian: kena.bagian, t: waktu };
    if (m.terguling && !nabrak && !demo) { nabrak = { t: waktu, jenis: 'terguling', laju: Math.abs(lajuTadi) }; pesan(gagal('terguling')[0]); aman(() => suara.playCollisionSound('crash')); }
    const naik = hentak(m, LANGKAH); if (naik) { if (!L.bebas) pesan('Ban naik kanstin'); aman(() => suara.playCurbBump()); } else if (!m.naik && Math.abs(m.v) < .3 && Math.abs(lajuTadi) > .5 && !truk() && Math.max(...m.ban) - Math.min(...m.ban) > .015 && waktu - hentiDi > 1.5) { if (!L.bebas) pesan('Ban kena kanstin'); aman(() => suara.playCurbBump()); hentiDi = waktu; }
    lajuTadi += (m.v - lajuTadi) * Math.min(1, LANGKAH * 12);
    for (const _ of K.senggol(m)) { L.senggol?.(); aman(() => suara.playConeKnock()); L.utuh ? pesan(kendali.i.dji ? 'Kerucut kena. Tekan tombol pulang untuk ulang' : HP ? 'Kerucut kena. Buka Menu untuk ulang' : 'Kerucut kena. Tekan R untuk ulang', 5000) : pesan('Kerucut tersenggol'); }
    if (L.bebas && !(L.balap && (!L.jalan || L.aku.tamat))) { const u = jejak.at(-1), i = kendali.i; if (Math.abs(m.v) > 1 && !m.naik && !kena && (!u || Math.hypot(u[0] - m.x, u[1] - m.y) > 3)) { jejak.push([m.x, m.y, m.t]); if (jejak.length > 60) jejak.shift(); } macet = (i.gas || i.rem) && !i.dua && !i.diam && Math.abs(m.v) < .15 ? macet + LANGKAH : 0; if (macet > 2.5) { macet = -4; pesan(kendali.i.dji ? 'Nyangkut? Tekan tombol pulang' : HP ? 'Nyangkut? Buka menu, lalu Ulangi' : 'Nyangkut? Tekan R'); } }
    lalu = kini; kini = potret(m); waktu += LANGKAH; sisa -= LANGKAH;
  }
  if (L.loncat) { L.loncat = false; lalu = kini; lajuTadi = macet = 0; hentak = buatHentak(); dunia.segar(); } Br?.kabar();
  const a = sisa / LANGKAH, s = { a, x: lalu.x + (kini.x - lalu.x) * a, y: lalu.y + (kini.y - lalu.y) * a, t: lalu.t + (kini.t - lalu.t) * a, ...(truk() && { te: lalu.te + (kini.te - lalu.te) * a }) };
  h = demo ? null : nabrak ? { fase: 0, teks: gagal(nabrak.jenis)[0], tombol: '' } : L.perbarui(m, waktu, dunia.K); dunia.gambarMobil(m, s, demo ? dt * demo.kala : dt); dunia.bantu(S.bantu || !!demo, !!demo); if (S.bantu && !L.balap && !demo) dunia.gambarJalur(m); dunia.hemat(dt); if (demo) dunia.panduan.ikut(s.x + 1.39 * Math.cos(s.t), s.y + 1.39 * Math.sin(s.t), demo.tahap); else if (L.contoh) dunia.panduan.tahap(h.fase);
  if (demo?.tamat) pandang.akhir(ruangKartu()); if (pandang && kameraKini() === 'samping' && (demo || !kendali.i.belakang)) { const p = pandang(s, dt, dunia.kam.aspect); dunia.pandang(p, !demo, dt, kendali.i.tengok || 0); telinga[0].jauh = p.jauh; telinga[0].sisi = p.sisi; dengar = telinga; } else { const t = L.balap ? L.t + sisa : 0, buka = t < SAMPAI; dunia.kamera(buka && kamera === 'dalam' ? 'belakang' : kameraKini(), m, s, L, dt, !buka && kendali.i.belakang, buka ? 0 : kendali.i.tengok); dengar = buka ? dunia.pembuka(m, s, t) : null; if (L.balap) layarBalap.nama(dengar, t); if (Br) bareng.tag(dengar || jeda ? null : dunia.namaTeman()); } dunia.gambar(dt);
  if (truk()) aman(() => suara.angin(m.desis)); if (L.lawan) { let d = 1e9, r = null, sisi = 0; const D = dengar, k = D?.sisa ?? 0; /* selama kamera pembuka, telinganya di kamera itu */ L.lawan.forEach((q, i) => { if (q.tampil === false) return; let e = Math.hypot(q.m.x - m.x, q.m.y - m.y); if (D) e += (D[i + 1].jauh - e) * k; if (e < d) { d = e; r = q.m; sisi = D ? D[i + 1].sisi * k : 0; } }); aman(() => suara.lawan(d, r?.rpm, sisi)); } aman(() => suara.jarak(dengar ? dengar[0].jauh : 1, dengar?.biasa, dengar ? dengar[0].sisi * dengar.sisa : 0)); aman(() => suara.setBasement(dunia.K.gelap(m.x, m.y))); aman(() => suara.update(dt, { ...(truk() ? { rpm: m.rpm, idleRpm: 650, maxRpm: 2300, shifting: m.jedaGigi > 0 } : { rpm: m.rpm, ...PUTARAN[m.jenisMobil], shifting: m.tPindah > 0 }), throttleAmount: m.gas, speed: Math.abs(m.v), gearIndex: m.no, niat: m.niat || 0, isCrashed: false, gear: m.gigi }, m.gigi === 'R' && !truk() ? dunia.K.belakang(m) : Infinity)); aman(() => suara.jalan(Math.abs(m.v), Math.max(m.selip, kendali.i.diam ? Math.abs(m.v) : 0), lunak(m)));
  if (nabrak && (waktu - nabrak.t > 1.3 && m.v === 0 && !dunia.K.mobil.some(k => k.bangun) || waktu - nabrak.t > 3.5)) { const b = nabrak.benda, d = b ? Math.hypot(b.x - b.x0, b.y - b.y0) : 0, [judul, umum] = gagal(nabrak.jenis), saran = truk() ? saranTruk(nabrak) : L.saran && nabrak.jenis !== 'terguling' ? L.saran() : umum; return tunjukkan({ lulus: false, judul, baris: [[nabrak.jenis === 'terguling' ? 'Kecepatan waktu terguling' : 'Kecepatan waktu kena', (nabrak.laju * 3.6).toFixed(0) + ' km/jam'], ...(d > .01 ? [['Mobil itu terdorong', Math.round(d * 100) + ' cm']] : [])], saran, ulasan: L.ulasan?.() }); }
  if (demo) { if (demo.usai) { berhenti(); return peringatan(); } tampilContoh(); catatKerja(performance.now() - mulaiKerja); return lanjut(); }
  gambarKejaran(); if (tertangkap) return busted();
  if (h.selesai) { if (!L.bareng) return tunjukkan(h.selesai); hasilBareng(h.selesai); } if (!jeda) tampil(h); catatKerja(performance.now() - mulaiKerja); lanjut();
}

// ---------- panel
let terakhir = ''; el('fase').innerHTML = '<i></i>'.repeat(4);
// DOM hanya disentuh kalau isinya berubah: menulis angka yang sama pun membuat browser menghitung letak dan melukis ulang, tiap bingkai
const papan = {}, kalauBeda = (n, v, f) => { if (papan[n] !== v) { papan[n] = v; f(v); } }, Papan = { laju: el('laju'), bengkok: el('bengkok'), derajat: el('derajat'), ekor: el('ekor'), fase: el('fase'), perintah: document.querySelector('.perintah') };
function tampil(h) {
  h = kendali.i.auto ? untukPapan(h) : S.remDulu && !L.gigiBebas && !motor() ? h : untukBebas(h);
  if (L.contoh && kendali.i.arah != null && h.tombol) h = { ...h, tombol: h.tombol.replace(/ dan \[Panah \w+\]/g, L.penuh ? ' penuh' : '').replace('[Spasi]', kendali.i.dji ? '[Foto]' : '[Tombol A]') };  // stik dan remote tidak punya panah: di latihan yang butuh tenaga penuh, didorong sampai habis
  // dari kursi sopir garis dan tanda hijaunya tertutup kap mesin, jadi jaraknya ditulis
  if (kamera === 'dalam' && L.jarak && /^Maju, ban|^Rem, ber/.test(h.teks)) { const d = L.jarak(m), j = d < 3 ? (Math.round(d * 2) / 2).toString().replace('.', ',') : Math.round(d); if (d > -.3 && d < 15) h = { ...h, teks: d < .4 ? 'Berhenti sekarang' : /^Rem/.test(h.teks) ? `Rem, garisnya ${j} m lagi` : `Maju ${j} m lagi, lalu berhenti` }; }
  if (kendali.i.langsung && h.tombol) h = { ...h, tombol: h.tombol.replace(/\[A\] \[D\]/g, '[Stik]').replace(/\[(\w)\]/g, (a, k) => ({ W: '[Stik naik]', S: '[Stik turun]', A: '[Stik ke kiri]', D: '[Stik ke kanan]' })[k] || a) };
  else if (kendali.i.dji && h.tombol) h = { ...h, tombol: h.tombol.replace(/\[A\] \[D\]/g, '[Stik kanan]').replace(/\[(\w)\]/g, (a, k) => ({ W: '[Stik kiri naik]', S: '[Stik kiri turun]', A: '[Stik kanan ke kiri]', D: '[Stik kanan ke kanan]' })[k] || a) };
  else if (kendali.i.arah != null && h.tombol) h = { ...h, tombol: h.tombol.replace(/\[A\] \[D\]/g, '[Stik]').replace(/\[(\w)\]/g, (a, k) => ({ W: '[RT]', S: '[LT]', A: '[Stik kiri]', D: '[Stik kanan]' })[k] || a) };
  gambarTuas(kendali.i.diam, v => aman(() => truk() || suara.tuas(v)));
  kalauBeda('laju', Math.round(Math.abs(m.v) * 3.6), v => { Papan.laju.textContent = v; }); gambarSetir(kendali.i.jari ? kendali.i.setir : m.s);
  { const b = truk() && m.gigi === 'R'; kalauBeda('bengkok', b, v => { Papan.bengkok.hidden = !v; }); if (b) { const d = m.bengkok * 180 / Math.PI, r = Math.round(Math.abs(d)); kalauBeda('derajat', r, v => { Papan.derajat.textContent = v + '°'; Papan.bengkok.classList.toggle('awas', v > 48); }); kalauBeda('ekor', Math.round(d * 5) / 5, v => { Papan.ekor.setAttribute('transform', `rotate(${v.toFixed(1)} 22 15)`); }); } }
  const k = h.fase + h.teks + h.tombol + m.gigi; if (k !== terakhir) { terakhir = k; el('teks').textContent = h.teks; el('tombolan').innerHTML = (h.tombol || '').replace(/\[([\w ]+)\]/g, (_, k) => tuts(k)); [...el('fase').children].forEach((q, i) => q.classList.toggle('sudah', i < h.fase)); document.querySelectorAll('#gigi button').forEach(b => { b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.dataset.g === m.gigi); }); kendali.tuas(); }
  kalauBeda('sepi', !!h.sepi, v => Papan.perintah.classList.toggle('sepi', v)); kalauBeda('fase', !L.total, v => { Papan.fase.hidden = v; }); kalauBeda('sorot', h.teks + '|' + (h.tombol || '') + '|' + !!kendali.i.rem + kendali.i.auto + truk(), () => sorot(h)); if (L.balap) layarBalap.langkah(L, m, 1 / 60); else if (!HP) denah();
}
// tombol yang diminta perintah menyala kuning. Pindah gigi: giginya, atau remnya dulu kalau pindahnya masih akan ditolak
let nyala = [];
function sorot({ teks: t, tombol = '' }) {
  let B = []; const g = t.match(/pindah ke ([PRD])/i)?.[1];
  if (kendali.i.auto) { const u = tombol.replace(/[Ll]epas \[[^,]*/g, '').replace(/(\[[\w ]+\] )+(maju|mundur|kiri|kanan|gas|rem|setir)[^,]*/g, ''); B = [[/\[(W|RT|Stik( kiri)? naik)\]/, 'gas'], [/\[(S|LT|Stik( kiri)? turun)\]/, 'rem'], [kendali.i.dji ? /\[Stik( kanan)?( ke kiri)?\]/ : /\[(A|Stik kiri)\]/, 'kiri'], [kendali.i.dji ? /\[Stik( kanan)?( ke kanan)?\]/ : /\[(D|Stik kanan)\]/, 'kanan'], [/\[(Spasi|Foto|Tombol A)\]/, 'remtangan']].filter(([r]) => r.test(u)).map(([, n]) => el(n)); }
  else if (L.contoh && (!g || L.gigiBebas || !S.remDulu)) B = mintaHP(t).map(n => n.length > 1 ? el(n) : document.querySelector(`[data-g=${n}]`));
  else B = [g ? (kendali.i.rem || (!S.remDulu || motor()) && (g !== 'P' || Math.abs(m.v) < .6) ? document.querySelector(`[data-g=${g}]`) : el('rem')) : /setir|putar ke|[Bb]elok k|^Ambil|^Ke k/i.test(t) && !/^Pas|^Lurus lagi/.test(t) ? el('setir') : (truk() ? /^Injak gas|^Maju|injak gas|, maju dulu|^Mundur|^Pas/ : /^Injak gas|^Maju/).test(t) ? el('gas') : (truk() ? /^Rem|^Berhenti|cepat, rem/ : /^Rem|^Berhenti|^Mundur|cepat, rem/).test(t) ? el('rem') : null].filter(Boolean);
  // setir: panahnya ke arah yang diminta. Meluruskan = berlawanan dengan putaran yang sekarang
  nyalakan(B, !B.includes(el('setir')) ? 0 : /[Ll]uruskan/.test(t) && !(L.contoh && / ke k/.test(t)) ? Math.abs(m.s) > .06 && -Math.sign(m.s) : { kiri: 1, kanan: -1 }[t.match(/kiri|kanan/g)?.at(-1)]);
}
function nyalakan(B, a) {
  const S = el('setir'); S.classList.toggle('kekiri', a > 0); S.classList.toggle('kekanan', a < 0);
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
  const [ka, kb] = KACA[m.jenisMobil]; const kl = m.spek.UKURAN.W * .366; poligon(m.pojok(), '#FCFCFA'); poligon([m.titik(ka, kl), m.titik(ka, -kl), m.titik(kb, -kl * .89), m.titik(kb, kl * .89)], '#3A3B37');
}
const KACA = { ertiga: [2.2, 2.9], avanza: [1.8, 2.4], motor: [.5, 1] };  // letak kaca depan di gambar dari atas, meter dari gandar belakang

// ---------- hasil dan menu
// kartu hasil muncul waktu tombol masih ditahan: Spasi atau Enter lama tidak boleh ikut menekan tombolnya
let kunciTombol = 0; const tungguLepas = (q = '.utama') => { kunciTombol = performance.now() + 450; setTimeout(() => { if (!el('tirai').hidden) el('dialog').querySelector(q)?.focus({ preventScroll: true }); }, 450); };
for (const t of ['keydown', 'keyup']) addEventListener(t, e => { if ((!main || jeda) && !el('tirai').hidden && el('lembarBareng').hidden && /^(Space|Enter)$/.test(e.code)) { if (t === 'keydown') e.repeat || performance.now() < kunciTombol ? e.preventDefault() : segarTombol = true; else { if (!segarTombol) e.preventDefault(); segarTombol = false; } } }, true); let segarTombol = false;
// stik game di menu dan kartu hasil
// lembar pelat atau pilihan gambar ditutup, tapi sementara itu balapan bareng sudah mulai atau sudah selesai: menunya tidak dibuka lagi
const basi = L0 => { if (L === L0 && !memuat && !hasilKini && el('awal').hidden) return false; if (hasilKini && L === L0) bacaStik(); return true; };
function bacaStik() { if (main && !jeda || el('tirai').hidden || !el('lembarBareng').hidden) return; const k = kendali.baca(), B = [...el('dialog').querySelectorAll('button')], n = B.indexOf(document.activeElement); if (k === 'pilih' && performance.now() > kunciTombol) document.activeElement?.closest?.('#dialog') && document.activeElement.click(); else if (k === 'bawah') B[(n + 1) % B.length]?.focus(); else if (k === 'atas') B[(n - 1 + B.length) % B.length]?.focus(); else if (k === 'ulang') ulangi(); else if (k === 'batal' && !el('main').hidden) lanjutkan(); requestAnimationFrame(bacaStik); }
const tutup = () => { el('tirai').hidden = true; };
function gambarHasil(d) { if (!d) return ''; const U = m.spek?.UKURAN, kaca = (KACA[m.jenisMobil] || KACA.ertiga)[0] - .05, [x0, y0, x1, y1] = d.p, lebar = x1 - x0, tinggi = y1 - y0, tegak = tinggi > lebar, k = d.k || (tegak ? 40 : 26), p = 12, W = lebar * k + 2 * p, H = tinggi * k + 2 * p, X = x => p + (x - x0) * k, Y = y => H - p - (y - y0) * k, b = d.buka === 'atas' ? [[x0, y1], [x0, y0], [x1, y0], [x1, y1]] : [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Posisi ${truk() ? 'truk' : motor() ? 'motor' : 'mobil'} di petak"><path d="M${b.map(v => X(v[0]) + ' ' + Y(v[1])).join('L')}" fill="#DFE8E3" stroke="#2E5A4C" stroke-width="3"/>${d.badan ? d.badan.map((B, i) => `<path d="M${B.map(v => X(v[0]).toFixed(1) + ' ' + Y(v[1]).toFixed(1)).join('L')}Z" fill="${i ? '#292925' : '#6B6B64'}" stroke="#FCFCFA"/>`).join('') + '</svg>' : `<g transform="translate(${X(d.m[0])} ${Y(d.m[1])}) rotate(${-d.m[2] * 180 / Math.PI})"><rect x="${-U.belakang * k}" y="${-U.W / 2 * k}" width="${U.P * k}" height="${U.W * k}" rx="${.32 * k}" fill="#292925"/><rect x="${kaca * k}" y="${-.64 * k}" width="${.7 * k}" height="${1.28 * k}" rx="3" fill="#9A988F"/></g></svg>`}`; }
function tunjukkan(h) {
  berhenti(); dunia.fokus(1); el('menu').hidden = true; if (h.lulus && !L.bebas) { S.selesai[pilih.id] = 1; simpan.tulis(S); } const l = pilih, lanjut = h.lulus && berikut(l), KE = l.kelompok ? 'Pilih latihan' : 'Menu depan';
  // waktu terbaik per lintasan dan per lawan, disimpan di browser ini saja
  if (L.balap) { const lama = rekor(S, l), baru = !lama || h.waktu < lama - .04; if (baru) { S.rekor[kunciRekor(S, l)] = h.waktu; simpan.tulis(S); } h.baris.push([baru ? lama ? 'Waktu terbaikmu, baru' : 'Waktu pertamamu' : 'Waktu terbaikmu', jam(baru ? h.waktu : lama)]); }
  const u = h.ulasan, banding = h.baris.some(q => q[2] != null), kecil = innerHeight <= 520; el('tirai').className = L.balap ? 'balapan' : u ? 'berulasan' : ''; el('dialog').innerHTML = `${u ? `<div class="kiri">${gambarUlasan(u, kecil ? 330 : 420, kecil ? 236 : 330)}<div class="bawahnya">${kunciUlasan(u)}<button class="tautan" data-a="contoh">Lihat contoh</button></div></div><div class="kanan">` : ''}<small>${l.nama}${L.balap || L.bebas ? '' : `<span class="lulus ${h.lulus ? 'ya' : ''}">${h.lulus ? '✓ Berhasil' : '✕ Belum berhasil'}</span>`}</small><h2>${h.judul}</h2><div class="hasil">${gambarHasil(h.denah)}<dl${banding ? ' class="banding"><div class="atasnya"><dt></dt><dd>Kamu</dd><dd>Contoh</dd></div>' : '>'}${h.baris.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}</dd>${c == null ? banding ? '<dd></dd>' : '' : `<dd>${c}</dd>`}</div>`).join('')}</dl></div><p>${h.saran}</p>${L.balap ? `<div class="lawan"><span>Lawan</span><div class="pilah" role="group" aria-label="Lawan">${tombolTingkat(S)}</div></div>` : ''}<div class="baris"><button class="tombol ${lanjut ? '' : 'utama'}" data-a="ulang">${L.balap ? 'Balapan lagi' : 'Ulangi'}</button><button class="tombol ${lanjut ? 'utama' : ''}" data-a="${lanjut ? 'lanjut' : 'awal'}">${lanjut ? 'Latihan berikutnya' : KE}</button></div>${lanjut ? `<button class="kembali" data-a="awal">${KE}</button>` : ''}${u ? '</div>' : ''}`;
  el('tirai').hidden = false; el('main').hidden = true; tungguLepas(); bacaStik();
}
// balapan bareng: kartunya muncul sesudah aku finis, balapannya jalan terus di belakangnya, dan barisnya ikut berubah waktu yang lain finis
function hasilBareng(h) {
  const nunggu = L.lawan.filter(q => q.id && !q.keluar && !q.tamat), ikut = bukanAdmin(), isi = JSON.stringify(h.baris) + nunggu.map(q => q.nama) + ikut; if (isi === hasilKini) return; const baru = !hasilKini; hasilKini = isi;
  if (!baru && el('tirai').hidden) return; if (baru) { jeda = true; kendali.nyala(false); el('main').hidden = true; el('tirai').className = 'balapan'; bareng.tutup(); el('tirai').hidden = false; el('dialog').innerHTML = `<small>Balapan bareng</small><h2></h2><div class="hasil"><dl></dl></div><p></p><div class="baris"><button class="tombol utama" data-a="lagi"></button><button class="tombol" data-a="jalan">Jalan bebas</button></div><button class="kembali" data-a="awal">Menu depan</button>`; tungguLepas(); bacaStik(); }
  const D = el('dialog'); D.querySelector('h2').textContent = h.judul; D.querySelector('dl').replaceChildren(...h.baris.map(([a, b]) => { const d = document.createElement('div'), t = document.createElement('dt'), w = document.createElement('dd'); t.textContent = a; w.textContent = b; d.append(t, w); return d; })); D.querySelector('p').textContent = nunggu.length ? `Menunggu ${nunggu.map(q => q.nama).join(' dan ')} sampai garis akhir.` : 'Semua sudah sampai.' + (ikut ? ` Menunggu ${bareng.A.namaAdmin} memilih balapan lagi atau jalan bebas.` : ''); D.querySelector('.baris').hidden = ikut; const b = D.querySelector('[data-a=lagi]'); b.textContent = nunggu.length ? 'Tunggu yang lain' : 'Balapan lagi'; b.disabled = !!nunggu.length;
}
function menu() {
  if (el('main').hidden) return; if (!el('tirai').hidden) return lanjutkan(); if (L.bareng) { jeda = true; kendali.nyala(false); } else berhenti(); el('tirai').className = 'tengah'; isiMenu(); el('tirai').hidden = false; el('dialog').querySelector('.utama').focus({ preventScroll: true }); bacaStik();
}
const TUTS_REMOTE = () => [...(S.duaStik ? [['Stik ↑ ↓', 'Gas, rem dan mundur'], ['Stik ← →', 'Setir, persis letak stiknya'], ['Dua stik ↑', 'Ngebut']] : [['Stik kiri', 'Atas gas, bawah rem dan mundur'], ['Stik kanan', 'Setir']]), ['Roda', 'Menoleh'], ['Foto', motor() ? 'Rem belakang' : 'Rem tangan'], ['Rekam', 'Ganti kamera'], ['Pulang', 'Ulangi'], ['Jeda', 'Menu'], ['C N S', 'Pelan, biasa, ngebut']];
// menu jeda: kiri yang mau dilakukan, kanan setelan yang bisa diubah sambil jalan. Urutan tombolnya dipakai stik remote
function isiMenu() {
  const atur = (a, nama, isi, ket = '') => `<button data-a="${a}"><span>${nama}${ket ? `<small>${ket}</small>` : ''}</span><b>${isi}</b></button>`, saklar = (a, nama, nyala, ket) => `<button data-a="${a}" role="switch" aria-checked="${!!nyala}"><span>${nama}${ket ? `<small>${ket}</small>` : ''}</span><b>${nyala ? 'Nyala' : 'Mati'}</b><i aria-hidden="true"></i></button>`;
  const tombol = remote.hidup ? TUTS_REMOTE() : HP ? null : [['W', 'Gas'], ['S', 'Rem, lalu mundur'], ['A D', 'Belok kiri, kanan'], ['Spasi', motor() ? 'Rem belakang' : 'Rem tangan'], ['V', 'Ganti kamera'], ['E', 'Klakson'], ['C', truk() && kamera === 'depan' ? 'Menoleh ke kanan' : 'Lihat belakang'], ['R', L.balap || L.bebas ? 'Kembali ke jalan' : 'Ulangi'], ['W + ↑', 'Lebih ngebut']];
  el('dialog').innerHTML = `<div class="jeda"><div class="menu"><small>Dijeda</small><h2>${pilih.nama}</h2><button class="tombol utama" data-a="terus">Lanjutkan</button><button class="tombol" data-a="ulang">${L.balap || L.bebas ? `Kembalikan ${truk() ? 'truk' : motor() ? 'motor' : 'mobil'} ke jalan` : demo ? 'Ulangi contoh' : 'Ulangi dari awal'}</button>${demo ? '<button class="tombol" data-a="lewati">Lewati contoh</button>' : L.contoh ? '<button class="tombol" data-a="contoh">Lihat contoh</button>' : ''}${L.balap && !(L.bareng && bukanAdmin()) ? '<button class="tombol" data-a="lagi">Mulai balapan lagi</button>' : ''}${truk() ? '' : `<button class="tombol" data-a="bareng">Main bareng teman${bareng.A ? ` (${bareng.orang})` : ''}</button>`}<button class="tombol" data-a="awal">${pilih.kelompok ? 'Pilih latihan lain' : 'Menu depan'}</button></div>
<div class="setelan"><h3>Setelan</h3><div class="baris2">${atur('mobil', 'Ganti mobil', namaPakai(S))}${atur('kamera', 'Kamera', namaKamera(kameraKini()))}${saklar('suara', 'Suara', S.suara)}${saklar('bantu', 'Garis bantu', S.bantu, 'Garis arah roda di jalan')}${kendali.i.auto || motor() ? '' : saklar('remDulu', 'Pindah gigi harus injak rem', S.remDulu, 'Seperti mobil matic sungguhan')}${atur('mutu', 'Kualitas gambar', namaMutu())}${atur('pelat', 'Pelat nomor', '')}${saklar('info', 'Info kinerja', S.info, 'FPS dan beban perangkat')}${remote.hidup ? atur('duaStik', 'Setir remote', S.duaStik ? 'Dua stik' : 'Stik kanan') : !remote.pilih ? '' : atur('remote', 'Remote drone DJI', 'Sambungkan', 'Kalau punya, bisa jadi setir')}</div>
<div class="tambah"><button class="tautan" data-a="tips">Tips nyetir</button></div></div></div>${perluMuat ? '<p>Gambarnya baru lengkap sesudah halaman dimuat ulang, dan kamu keluar dulu dari ruangan ini. <button class="tautan" data-a="muatUlang">Muat ulang</button></p>' : ''}${tombol ? `<dl class="tuts">${tombol.map(([a, b]) => `<div><dt>${(remote.hidup ? [a] : a.split(' ')).map(k => k === '+' ? '+' : `<kbd>${k}</kbd>`).join('')}</dt><dd>${b}</dd></div>`).join('')}</dl>` : ''}`; el('dialog').querySelector('[data-a=pelat] b').textContent = pelatKini();
}
// ganti mobil menutup yang sedang dimainkan, jadi ditanya dulu
function tanyaMobil() {
  const lain = L.balap ? 'Balapanmu' : pilih.kelompok ? 'Latihanmu' : 'Perjalananmu'; el('dialog').innerHTML = `<small>Sekarang pakai ${namaPakai(S)}</small><h2>Ganti mobil?</h2><p>${lain} yang sekarang berhenti di sini.${bareng.A ? ' Kamu tetap di ruangan.' : ''}</p><div class="baris"><button class="tombol" data-a="batalMobil">Batal</button><button class="tombol utama" data-a="gantiMobil">Pilih mobil</button></div>`; tungguLepas(); bacaStik();
}
function lanjutkan() { tutup(); el('main').hidden = el('menu').hidden = false; info.jeda(); kendali.nyala(!demo); if (demo) layarContoh.nyala(true); if (jeda) { jeda = false; return; } main = true; akhir = performance.now(); lanjut(); }
el('menu').addEventListener('click', menu);
// jari lain masih memegang setir atau pedal: browser tidak mengirim click untuk jari kedua, jadi Menu dan isi kartunya ditekan dari sini
if (HP) { let jam = -999; addEventListener('pointerup', e => { const b = !e.isPrimary && e.target.closest?.('#menu,#lewati,#tirai button'); if (b && b.contains(document.elementFromPoint(e.clientX, e.clientY))) { b.click(); jam = performance.now(); } }); addEventListener('click', e => { if (e.isTrusted && performance.now() - jam < 500) { e.stopPropagation(); e.preventDefault(); } }, true); }
addEventListener('keydown', e => { if (!el('lembarBareng').hidden || !el('lembarTips').hidden) return; if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && (!main || jeda) && !el('tirai').hidden && el('awal').hidden) { e.stopImmediatePropagation(); if (!jeda) mulai(!!demo); else if (!el('main').hidden) { lanjutkan(); ulangi(); } } if (e.code === 'Escape' && !e.repeat && (!main || jeda) && !memuat && !el('tirai').hidden) { e.stopImmediatePropagation(); const batal = el('dialog').querySelector('[data-a=batalMobil]'); if (batal) batal.click(); else if (el('main').hidden) el('dialog').querySelector('[data-a=awal]')?.click(); else lanjutkan(); } }, true);
el('dialog').addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) { S.tingkat = t.dataset.t; simpan.tulis(S); t.parentElement.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === t)); return; } const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
  if (a === 'terus') lanjutkan(); else if (a === 'ulang') { if (L.bebas && !el('main').hidden) { lanjutkan(); ulangi(); } else mulai(!!demo); } else if (a === 'lagi') { if (L.bareng && bareng.A) bareng.A.ajak(L.sirkuit.id, S.tingkat); else mulai(); } else if (a === 'coba') mulai(); else if (a === 'contoh') mulai(true); else if (a === 'lewati') lewati(); else if (a === 'bareng') bareng.buka(); else if (a === 'jalan') { if (bukanAdmin()) return; bareng.A?.menuju(0); berhenti(); tutup(); pilih = cari('bebas'); mulai(true); } else if (a === 'lanjut') { pilih = berikut(pilih); depan.pilih(pilih); mulai(true); }
  else if (a === 'awal') keAwal();
  else if (a === 'mobil') tanyaMobil(); else if (a === 'gantiMobil') { tutupMain(); depan.ganti(); } else if (a === 'batalMobil') { isiMenu(); el('dialog').querySelector('[data-a=mobil]').focus(); }
  else if (a === 'tips') { el('tirai').hidden = true; const L0 = L; layarTips.buka(() => { if (basi(L0)) return; isiMenu(); el('tirai').hidden = false; el('dialog').querySelector('[data-a=tips]').focus(); bacaStik(); }); }
  else if (a === 'remote') remote.pilih(); else { if (a === 'kamera') gantiKamera(); else if (a === 'muatUlang') return muatUlang(); else if (a === 'mutu') { el('tirai').hidden = true; const L0 = L; ubahMutu().then(() => { if (basi(L0)) return; isiMenu(); el('tirai').hidden = false; el('dialog').querySelector('[data-a=mutu]').focus(); bacaStik(); }); return; } else if (a === 'pelat') { el('tirai').hidden = true; const L0 = L; ubahPelat(truk() ? 'truk' : 'mobil').then(() => { if (basi(L0)) return; isiMenu(); el('tirai').hidden = false; tungguLepas('[data-a=pelat]'); el('dialog').querySelector('[data-a=pelat]').focus(); bacaStik(); }); return; } else { S[a] = !S[a]; simpan.tulis(S); remote.dua = !!S.duaStik; if (a === 'suara') suara.setMuted(!S.suara); if (a === 'info') info.nyala(S.info); } isiMenu(); el('dialog').querySelector(`[data-a=${a}]`).focus(); } });
// aplikasi lain dibuka: mobilku disembunyikan dari teman, dan balapannya jalan terus tanpa aku sampai aku kembali
function saatSembunyi() { bareng.A?.lihat(!document.hidden); if (L?.bareng && main) { if (document.hidden) kendali.nyala(false); else { akhir = performance.now(); if (!jeda) kendali.nyala(true); } } else if (document.hidden && main) menu(); }
document.addEventListener('visibilitychange', saatSembunyi); el('bareng').addEventListener('click', () => bareng.buka()); el('bukaTips').addEventListener('click', () => layarTips.buka(() => el('bukaTips').focus({ preventScroll: true })));
// tombol kembali di browser: selagi menyetir membuka Menu dulu, dari Menu atau kartu hasil baru keluar
const depan = buatMenu({ S, simpan, jalankan, sibuk: () => el('awal').hidden || !el('muat').hidden, keluar: () => { if (memuat || !el('muat').hidden) return 'muat'; if (main && !jeda) { menu(); return 'tetap'; } tutupMain(); return 'keluar'; }, tutupLembar: () => { if (!el('lembarTips').hidden) { layarTips.tutup(); return true; } if (!el('lembarBareng').hidden) { bareng.tutup(true); return true; } const b = !el('tirai').hidden && el('dialog').querySelector('[data-a=batalMobil]') || document.querySelector('.tanya .aksi [type=button]') || !el('lembarPelat').hidden && el('batalPelat'); b && b.click(); return !!b; }, saatMobil: dulu => { titip = cumaMobil() && (titip || dulu === 'truk'); bareng.A?.ubah({ jenisMobil: S.jenisMobil }); return (sesudahMobil || diajak && bareng.undangan) && bareng.buka; }, saatTampil: l => { el('kabarAwal').hidden = true; if (l !== 'mobil') sesudahMobil = diajak = false; if (l === 'mobil') tulisAjak(); else if (l === 'pengaturan') tulisAtur(); else if (l === 'depan') { tandai(); if (!dunia) layarTips.siapkan(...(S.kendaraan === 'truk' ? ['truk-bebas', true] : [BALAPAN.id, false])); } } });
if (bareng.undangan && depan.layar !== 'mobil' && S.kendaraan !== 'truk') bareng.buka(); // yang diundang memilih mobilnya dulu, lembarnya terbuka sesudah itu. Yang sesudah diundang malah memilih truk tidak ditawari lagi
lanjutkanTadi();
if (new URLSearchParams(location.search).has('uji')) window.UJI = { remote, get demo() { return demo; }, get m() { return m; }, get L() { return L; }, kendali, get dunia() { return dunia; }, pindahGigi, get main() { return main; }, get jeda() { return jeda; }, bareng, // memulai latihan apa pun langsung dari namanya, seperti ditekan di layarnya
  mulai: id => { const l = cari(id); S.kendaraan = untukTruk(l) ? 'truk' : 'mobil'; if (milik(l) === 'motor') S.jenisMobil = 'motor'; if (l.kelompok) { depan.pilih(l); depan.buka('belajar'); } return jalankan(l); } };
