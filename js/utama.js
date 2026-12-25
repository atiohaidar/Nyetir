// Menyatukan semuanya: layar awal, putaran permainan, petunjuk, dan hasil.
import { Mobil, LANGKAH, UKURAN as U, ATUR, otomatis } from './gerak.js';
import { LATIHAN, GAGAL, untukPapan, untukBebas } from './latihan.js';
import { Truk, kendaliTruk } from './truk.js';
import { LATIHAN_TRUK, GAGAL_TRUK, saranTruk } from './latihan-truk.js';
import { buatKendali, gambarSetir, gambarTuas, HP } from './kendali.js';
import { CarSound } from './suara.js'; import { buatHentak, lunak } from './tanah.js';
import { I, ubah, kabari, muatUlang, namaMutu } from './pilihan.js';
import { BAWAAN, pasangPelat, pelatKini } from './pelat.js';
import { contoh, isiPelat } from './isi-pelat.js';
const el = id => document.getElementById(id), aman = f => { try { return f(); } catch { return null; } };
const simpan = { baca: () => aman(() => JSON.parse(localStorage.getItem('nyetir') || '{}')) || {}, tulis: d => aman(() => localStorage.setItem('nyetir', JSON.stringify(d))) }, S = { selesai: {}, suara: true, bantu: true, remDulu: false, /* pindah gigi harus injak rem */ kendaraan: 'mobil', ...simpan.baca() };
// kendaraan yang dipilih menentukan daftar latihan, rumus gerak, dan teksnya
const truk = () => S.kendaraan === 'truk', daftar = () => truk() ? LATIHAN_TRUK : LATIHAN, gagal = k => (truk() ? GAGAL_TRUK : GAGAL)[k], buatMobil = (x, y, t, gigi, bengkok = 0) => truk() ? new Truk(x, y, t, gigi, { bengkok }) : new Mobil(x, y, t, gigi), potret = m => m.potret ? m.potret() : { x: m.x, y: m.y, t: m.t };
const belum = () => Math.max(0, daftar().findIndex(l => !S.selesai[l.id])); let pilih = belum(), dunia = null, m = new Mobil(), L = null, kamera = 'belakang', main = false, waktu = 0, sisa = 0, lalu = null, kini = null, akhir = 0, hentiDi = 0, nabrak = null, bunyi = -1, hentak = buatHentak(), lajuTadi = 0, jejak = [], macet = 0, memuat = false, bingkai = 0;
const lanjut = () => { cancelAnimationFrame(bingkai); bingkai = requestAnimationFrame(putaran); };
const suara = new CarSound();

// ---------- layar awal
const tandai = () => { document.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === pilih)); };
// pelat nomor: satu teks untuk mobil dan truk, disimpan di browser ini saja. Bawaan tidak ditulis
pasangPelat(S.pelat); const tulisPelat = () => { const b = el('pelatAwal'); contoh(b.querySelector('canvas'), pelatKini(), S.kendaraan === 'truk' ? 'truk' : 'mobil', 124); b.setAttribute('aria-label', `Pelat nomor ${pelatKini()}, ubah`); };
async function ubahPelat() { const v = await isiPelat(pelatKini(), truk() ? 'truk' : 'mobil'); if (v === null) return; pasangPelat(v); if (v === BAWAAN) delete S.pelat; else S.pelat = v; simpan.tulis(S); tulisPelat(); }
el('pelatAwal').addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); }); el('pelatAwal').addEventListener('click', ubahPelat);
function awal() {
  document.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.kendaraan));
  el('daftar').innerHTML = daftar().map((l, i) => `<li><button data-l="${i}"><span class="angka">${i + 1}</span><span><b>${l.nama}</b><small>${l.tempat}</small></span>${S.selesai[l.id] ? '<i>Selesai</i>' : ''}</button></li>`).join('');
  const P = el('peta'); if (!P.firstChild) P.innerHTML = '<img src="aset/peta.webp" alt="Peta Telkom University dari atas">'; P.querySelectorAll('button').forEach(b => b.remove()); P.insertAdjacentHTML('beforeend', daftar().map((l, i) => `<button data-l="${i}" aria-label="${l.nama}">${i + 1}</button>`).join(''));
  tandai(); letakPeta(); tulisPelat();
}
// peta.webp: 1200 x 1000 titik, 3,75 titik per meter, utara di atas, tengahnya di x = -29, z = 39
function letakPeta() { const P = el('peta'), w = P.clientWidth, h = P.clientHeight, titik = daftar().map(l => [600 + (-l.pin[1] - 39) * 3.75, 500 - (l.pin[0] + 29) * 3.75]), Y = titik.map(t => t[1]), kaki = truk() ? el('awal').querySelector('figcaption').offsetHeight + 12 : 0, /* pin truk memanjang dari utara ke selatan: dimuat semua di atas tulisan kaki */ k = truk() ? Math.max(w / 1200, h / 1000, Math.min(w / 720, (h - kaki - 60) / (Math.max(...Y) - Math.min(...Y)))) : Math.max(w / 720, h / 690), geser = (v, layar, isi) => Math.min(0, Math.max(layar - isi, v)), x = geser(w / 2 - 330 * k, w, 1200 * k), y = geser(truk() ? (h - kaki) / 2 - (Math.max(...Y) + Math.min(...Y)) / 2 * k : h / 2 - 345 * k, h, 1000 * k), g = P.querySelector('img'); if (!g) return; g.style.cssText = `width:${1200 * k}px;left:${x}px;top:${y}px`; P.querySelectorAll('button').forEach((b, i) => { b.style.left = x + titik[i][0] * k + 'px'; b.style.top = y + titik[i][1] * k + 'px'; }); }
addEventListener('resize', letakPeta);
el('awal').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { pilih = +b.dataset.l; tandai(); } const k = e.target.closest('[data-k]')?.dataset.k; if (k && k !== S.kendaraan) { S.kendaraan = k; simpan.tulis(S); pilih = belum(); awal(); } });
el('mulai').addEventListener('click', async () => {
  if (memuat || !el('muat').hidden) return;
  suara.init(); suara.setMuted(!S.suara);
  if (HP) { aman(() => document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {})); }
  if (!dunia) {
    el('muat').hidden = false; await new Promise(f => setTimeout(f, 60));
    try { const { buatDunia } = await import('./dunia.js'); G = await import('./gambar.js'); G.padaTurun((kini, lama) => kabari(kini, lama, v => { G.setMutu(v); dunia.segar(); })); dunia = await buatDunia({ kanvas: el('kanvas'), hp: HP, tahap: t => { el('tahap').textContent = t; } }); }
    catch (e) { console.error(e); el('muat').querySelector('h2').textContent = 'Map tidak bisa dibuka'; el('tahap').textContent = 'Muat ulang halaman ini. Kalau tetap gagal, coba lewat Chrome atau Safari terbaru.'; return; }
  }
  await mulai();
});

// ---------- satu latihan
const KAMERA = { belakang: 'Belakang', depan: 'Kap mesin', dalam: 'Dalam mobil', samping: 'Samping', atas: 'Atas' };
let perluMuat = false, G = null;
// layar pilihan gambar dari layar awal atau menu. Yang lebih berat dari waktu dimuat baru lengkap sesudah dimuat ulang
async function ubahMutu() { const v = await ubah(); if (v && G) { perluMuat = G.setMutu(v); dunia?.segar(); } tulisMutu(); return v; }
const tulisMutu = () => { el('mutuAwal').textContent = namaMutu(); el('muatUlang').hidden = !perluMuat; }; el('ubahMutu').addEventListener('click', ubahMutu); el('muatUlang').addEventListener('click', muatUlang);
const namaKamera = k => truk() && k === 'depan' ? 'Kabin' : KAMERA[k], pilihanKamera = () => Object.keys(KAMERA).filter(k => k === 'dalam' ? !truk() : k !== 'samping' || L.rangka && L.sudutKamera);
async function mulai() {
  if (memuat) return; memuat = true; try { await siapkan(); } finally { memuat = false; }
}
async function siapkan() {
  L = daftar()[pilih].buat(); m = buatMobil(...L.mulai, L.gigi, L.bengkok); suara.setVehicleType(truk() ? 'trailer' : 'mpv'); m.batas = L.batas || 0; m.parkiran = !!L.parkiran; m.tunggu = L.tunggu || 0; m.sisi = L.sisi; jejak = []; macet = 0; kamera = HP ? L.kamera : pilihanKamera().includes(S.kamera) ? S.kamera : 'belakang'; waktu = sisa = 0; lalu = kini = potret(m); hentiDi = lajuTadi = 0; hentak = buatHentak(); nabrak = null; bunyi = -1;
  el('tahap').textContent = 'Memuat sekitar tempat latihan…'; el('muat').hidden = false; el('awal').hidden = true; tutup(); await new Promise(f => setTimeout(f, 30));
  dunia.fokus(0); await dunia.kendaraan(S.kendaraan); dunia.pasang(L); dunia.segar(); dunia.gambarMobil(m, kini, 0); await Promise.race([dunia.map.siap(m.x, -m.y), new Promise(f => setTimeout(f, 90000))]);
  if (!mulai.sudah) { dunia.kamera(kamera, m, kini, L, 0); dunia.gambar(0); dunia.pantulan(); mulai.sudah = true; }
  el('muat').hidden = true; el('main').hidden = false; document.body.classList.add('main'); el('menu').hidden = false; terakhir = ''; kendali.nyala(true); suara.isCrashed = false; main = true; akhir = performance.now(); tampil(L.perbarui(m, 0, dunia.K)); lanjut();
}
function berhenti() { main = false; kendali.nyala(false); aman(() => suara.update(.016, { rpm: 0, idleRpm: 800, maxRpm: 5000, throttleAmount: 0, isCrashed: true, gear: 'P' }, Infinity)); aman(() => suara.stop()); }
let jamPesan = 0; const pesan = (t, lama = 1800) => { const p = el('pesan'); p.textContent = t; p.classList.add('ada'); clearTimeout(jamPesan); jamPesan = setTimeout(() => p.classList.remove('ada'), lama); };
// Bebas: tuasnya langsung pindah, juga selagi jalan, dan yang terjadi di roda urusan matic-nya (mesin() di gerak.js dan truk.js). Cuma P yang ditolak: selagi jalan gigi parkirnya cuma berderak. Injak rem dulu: seperti kunci tuas di mobil asli
function pindahGigi(g) {
  if (!main || g === m.gigi) return; const v = Math.abs(m.v), lawan = g === 'R' ? m.v : g === 'D' ? -m.v : 0;
  if (S.remDulu && g !== 'N') { if (v > .15) return pesan('Berhenti dulu, baru pindah gigi'); if (!kendali.i.rem) return pesan('Injak rem dulu'); m.v = 0; }
  if (g === 'P' && v > .6) return pesan('Berhenti dulu, baru pindah ke P');
  m.gigi = g; aman(() => suara.playGearShift()); if ((truk() ? lawan > .7 : g === 'R' && lawan > ATUR.tahanMundur)) pesan(g === 'R' ? 'Mengerem, lalu mundur' : 'Mengerem, lalu maju');  // remnya diinjak sendiri: membalik di gerak.js dan truk.js
}
const kendali = buatKendali({ mobil: () => m, pindahGigi, saatMenu: () => menu(), saatKamera: gantiKamera, saatUlang: ulangi, saatKlakson: v => aman(() => suara.klaksonkan(v)) });
// ulangi. Di jalan bebas: mobil ditaruh lagi di jalan yang baru saja dilewati, bukan ke awal
function ulangi() {
  if (memuat) return; if (main && L.bebas) { while (jejak.length) { const [x, y, t] = jejak.pop(); if (Math.hypot(x - m.x, y - m.y) < (truk() ? 9 : 4)) continue; const g = buatMobil(x, y, t); if (dunia.K.cek(g)) continue; g.batas = m.batas; g.parkiran = m.parkiran; m = g; lalu = kini = potret(m); lajuTadi = macet = 0; hentak = buatHentak(); dunia.segar(); return pesan('Kembali ke jalan'); } }
  if (main) berhenti(); mulai();
}
function gantiKamera() { const k = pilihanKamera(); kamera = k[(k.indexOf(kamera) + 1) % k.length]; S.kamera = kamera; simpan.tulis(S); dunia.segar(); pesan('Kamera ' + namaKamera(kamera).toLowerCase()); }

// pengaman: kalau hitungannya sampai rusak (bukan angka), kendaraan ditaruh lagi di tempat terakhir yang masih benar, bukan jadi layar hitam. Mestinya tidak pernah kejadian, jadi dicatat
const wajar = m => Number.isFinite(m.x + m.y + m.t + m.v + m.vl + m.w + m.s + (m.z || 0) + (m.angguk || 0) + (m.miring || 0)) && dunia.K.mobil.every(k => !k.bangun || Number.isFinite(k.x + k.y + k.t));
function pulihkan() {
  console.warn('hitungan kendaraan rusak, ditaruh lagi di', kini.x, kini.y); for (const k of dunia.K.mobil) if (!Number.isFinite(k.x + k.y + k.t + k.vx + k.vy + k.w)) Object.assign(k, { x: k.x0, y: k.y0, vx: 0, vy: 0, w: 0, angguk: 0, miring: 0, vAngguk: 0, vMiring: 0, bangun: false, ...(!Number.isFinite(k.t) && { t: 0, c: 1, s: 0 }) });
  const g = buatMobil(kini.x, kini.y, kini.t); g.gigi = m.gigi; g.batas = m.batas; g.parkiran = m.parkiran; m = g; kini = potret(m); lajuTadi = macet = 0; hentak = buatHentak();
}

function putaran(kiniMs) {
  if (!main) return; if (!dunia.giliran(kiniMs)) return lanjut(); const mulaiKerja = performance.now(); // HP: dunianya digambar dengan irama rata, gambar setir tetap ikut jari di tiap gambar layar
  kendali.baca(); if (!main) return; const dt = Math.min(.1, Math.max(0, (kiniMs - akhir) / 1000)); akhir = kiniMs; sisa += dt; let h = null;
  while (sisa >= LANGKAH && main) {
    const g0 = m.gigi, K = dunia.K; m.auto = kendali.i.auto;
    // sesudah tabrakan kaki langsung ke rem, dan hukum fisika yang menyelesaikan sisanya
    m.satu(LANGKAH, nabrak ? { rem: waktu - nabrak.t > .25, setir: kendali.i.jari ? kendali.i.setir : m.s, jari: kendali.i.jari } : truk() ? kendaliTruk(m, kendali.i, LANGKAH) : m.auto ? otomatis(m, kendali.i, LANGKAH) : kendali.i, K); if (m.auto && g0 !== m.gigi && g0 !== 'P' && (kendali.i.gas || kendali.i.rem)) aman(() => suara.playGearShift());
    let kena = K.tumbuk(m, LANGKAH); K.gerakkan(LANGKAH); if (!wajar(m)) { kena = null; pulihkan(); }
    if (kena && (kena.laju > .25 || !nabrak && !L.bebas)) { if (waktu - bunyi > .15) { bunyi = waktu; aman(() => suara.playCollisionSound(kena.laju > 1.5 ? 'crash' : 'scrape')); dunia.guncangkan(kena.laju * .025); } if (!nabrak && !L.bebas) { nabrak = { t: waktu, jenis: kena.jenis, laju: Math.abs(lajuTadi), mundur: lajuTadi < 0, bagian: kena.bagian, benda: kena.benda }; pesan(gagal(kena.jenis)[0]); } }
    if (kena && kena.bagian) m.sentuhan = { bagian: kena.bagian, t: waktu };
    if (m.terguling && !nabrak) { nabrak = { t: waktu, jenis: 'terguling', laju: Math.abs(lajuTadi) }; pesan(gagal('terguling')[0]); aman(() => suara.playCollisionSound('crash')); }
    const naik = hentak(m, LANGKAH); if (naik) { if (!L.bebas) pesan('Ban naik kanstin'); aman(() => suara.playCurbBump()); } else if (!m.naik && Math.abs(m.v) < .3 && Math.abs(lajuTadi) > .5 && !truk() && Math.max(...m.ban) - Math.min(...m.ban) > .015 && waktu - hentiDi > 1.5) { if (!L.bebas) pesan('Ban kena kanstin'); aman(() => suara.playCurbBump()); hentiDi = waktu; }
    lajuTadi += (m.v - lajuTadi) * Math.min(1, LANGKAH * 12);
    for (const _ of K.senggol(m)) { L.senggol?.(); aman(() => suara.playConeKnock()); L.utuh ? pesan(HP ? 'Kerucut kena. Buka Menu untuk ulang' : 'Kerucut kena. Tekan R untuk ulang', 5000) : pesan('Kerucut tersenggol'); }
    if (L.bebas) { const u = jejak.at(-1), i = kendali.i; if (Math.abs(m.v) > 1 && !m.naik && !kena && (!u || Math.hypot(u[0] - m.x, u[1] - m.y) > 3)) { jejak.push([m.x, m.y, m.t]); if (jejak.length > 60) jejak.shift(); } macet = (i.gas || i.rem) && !i.dua && !i.diam && Math.abs(m.v) < .15 ? macet + LANGKAH : 0; if (macet > 2.5) { macet = -4; pesan(HP ? 'Nyangkut? Buka menu, lalu Ulangi' : 'Nyangkut? Tekan R'); } }
    lalu = kini; kini = potret(m); waktu += LANGKAH; sisa -= LANGKAH;
  }
  const a = sisa / LANGKAH, s = { x: lalu.x + (kini.x - lalu.x) * a, y: lalu.y + (kini.y - lalu.y) * a, t: lalu.t + (kini.t - lalu.t) * a, ...(truk() && { te: lalu.te + (kini.te - lalu.te) * a }) };
  h = nabrak ? { fase: 0, teks: gagal(nabrak.jenis)[0], tombol: '' } : L.perbarui(m, waktu, dunia.K); dunia.gambarMobil(m, s, dt); dunia.bantu(S.bantu); if (S.bantu) dunia.gambarJalur(m); dunia.hemat(dt); dunia.kamera(kamera, m, s, L, dt, kendali.i.belakang); dunia.gambar(dt);
  if (truk()) aman(() => suara.angin(m.desis)); aman(() => suara.update(dt, { ...(truk() ? { rpm: m.rpm, idleRpm: 650, maxRpm: 2300 } : { rpm: m.rpm, idleRpm: 780, maxRpm: 6000 }), throttleAmount: m.gas, isCrashed: false, gear: m.gigi }, m.gigi === 'R' && !truk() ? dunia.K.belakang(m) : Infinity)); aman(() => suara.jalan(Math.abs(m.v), Math.max(m.selip, kendali.i.diam ? Math.abs(m.v) : 0), lunak(m)));
  if (nabrak && (waktu - nabrak.t > 1.3 && m.v === 0 && !dunia.K.mobil.some(k => k.bangun) || waktu - nabrak.t > 3.5)) { const b = nabrak.benda, d = b ? Math.hypot(b.x - b.x0, b.y - b.y0) : 0, [judul, umum] = gagal(nabrak.jenis), saran = truk() ? saranTruk(nabrak) : umum; return tunjukkan({ lulus: false, judul, baris: [[nabrak.jenis === 'terguling' ? 'Kecepatan waktu terguling' : 'Kecepatan waktu kena', (nabrak.laju * 3.6).toFixed(0) + ' km/jam'], ...(d > .01 ? [['Mobil itu terdorong', Math.round(d * 100) + ' cm']] : [])], saran }); }
  if (h.selesai) return tunjukkan(h.selesai); tampil(h); dunia.catat(performance.now() - mulaiKerja); lanjut();
}

// ---------- panel
let terakhir = ''; el('fase').innerHTML = '<i></i>'.repeat(4);
// DOM hanya disentuh kalau isinya berubah: menulis angka yang sama pun membuat browser menghitung letak dan melukis ulang, tiap bingkai
const papan = {}, kalauBeda = (n, v, f) => { if (papan[n] !== v) { papan[n] = v; f(v); } }, Papan = { laju: el('laju'), bengkok: el('bengkok'), derajat: el('derajat'), ekor: el('ekor'), fase: el('fase'), perintah: document.querySelector('.perintah') };
function tampil(h) {
  h = kendali.i.auto ? untukPapan(h) : S.remDulu ? h : untukBebas(h);
  // dari kursi sopir garis dan tanda hijaunya tertutup kap mesin, jadi jaraknya ditulis
  if (kamera === 'dalam' && L.jarak && /^Maju, ban|^Rem, ber/.test(h.teks)) { const d = L.jarak(m), j = d < 3 ? (Math.round(d * 2) / 2).toString().replace('.', ',') : Math.round(d); if (d > -.3 && d < 15) h = { ...h, teks: d < .4 ? 'Berhenti sekarang' : /^Rem/.test(h.teks) ? `Rem, garisnya ${j} m lagi` : `Maju ${j} m lagi, lalu berhenti` }; }
  if (kendali.i.arah != null && h.tombol) h = { ...h, tombol: h.tombol.replace(/\[A\] \[D\]/g, '[Stik]').replace(/\[(\w)\]/g, (a, k) => ({ W: '[RT]', S: '[LT]', A: '[Stik kiri]', D: '[Stik kanan]' })[k] || a) };
  gambarTuas(kendali.i.diam, v => aman(() => truk() || suara.tuas(v)));
  kalauBeda('laju', Math.round(Math.abs(m.v) * 3.6), v => { Papan.laju.textContent = v; }); gambarSetir(kendali.i.jari ? kendali.i.setir : m.s);
  { const b = truk() && m.gigi === 'R'; kalauBeda('bengkok', b, v => { Papan.bengkok.hidden = !v; }); if (b) { const d = m.bengkok * 180 / Math.PI, r = Math.round(Math.abs(d)); kalauBeda('derajat', r, v => { Papan.derajat.textContent = v + '°'; Papan.bengkok.classList.toggle('awas', v > 48); }); kalauBeda('ekor', Math.round(d * 5) / 5, v => { Papan.ekor.setAttribute('transform', `rotate(${v.toFixed(1)} 22 15)`); }); } }
  const k = h.fase + h.teks + h.tombol + m.gigi; if (k !== terakhir) { terakhir = k; el('teks').textContent = h.teks; el('tombolan').innerHTML = (h.tombol || '').replace(/\[([\w ]+)\]/g, '<kbd>$1</kbd>'); [...el('fase').children].forEach((q, i) => q.classList.toggle('sudah', i < h.fase)); document.querySelectorAll('#gigi button').forEach(b => { b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.dataset.g === m.gigi); }); kendali.tuas(); }
  kalauBeda('sepi', !!h.sepi, v => Papan.perintah.classList.toggle('sepi', v)); kalauBeda('fase', !L.total, v => { Papan.fase.hidden = v; }); kalauBeda('sorot', h.teks + '|' + (h.tombol || '') + '|' + !!kendali.i.rem + kendali.i.auto + truk(), () => sorot(h)); if (!HP) denah();
}
// tombol yang diminta perintah menyala kuning. Pindah gigi: giginya, atau remnya dulu kalau pindahnya masih akan ditolak
let nyala = [];
function sorot({ teks: t, tombol = '' }) {
  let B = []; const g = t.match(/pindah ke ([PRD])/i)?.[1];
  if (kendali.i.auto) { const u = tombol.replace(/[Ll]epas \[[^\]]+\]/g, '').replace(/(\[[\w ]+\] )+(maju|mundur|kiri|kanan|gas|rem|setir)[^,]*/g, ''); B = [[/\[(W|RT)\]/, 'gas'], [/\[(S|LT)\]/, 'rem'], [/\[(A|Stik kiri)\]/, 'kiri'], [/\[(D|Stik kanan)\]/, 'kanan']].filter(([r]) => r.test(u)).map(([, n]) => el(n)); }
  else B = [g ? (kendali.i.rem || !S.remDulu && (g !== 'P' || Math.abs(m.v) < .6) ? document.querySelector(`[data-g=${g}]`) : el('rem')) : /setir|putar ke|[Bb]elok k|^Ambil|^Ke k/i.test(t) && !/^Pas|^Lurus lagi/.test(t) ? el('setir') : (truk() ? /^Injak gas|^Maju|injak gas|, maju dulu|^Mundur|^Pas/ : /^Injak gas|^Maju/).test(t) ? el('gas') : (truk() ? /^Rem|^Berhenti|cepat, rem/ : /^Rem|^Berhenti|^Mundur|cepat, rem/).test(t) ? el('rem') : null].filter(Boolean);
  // setir: panahnya ke arah yang diminta. Meluruskan = berlawanan dengan putaran yang sekarang
  { const S = el('setir'), a = B[0] !== S ? 0 : /[Ll]uruskan/.test(t) ? Math.abs(m.s) > .06 && -Math.sign(m.s) : { kiri: 1, kanan: -1 }[t.match(/kiri|kanan/g)?.at(-1)]; S.classList.toggle('kekiri', a > 0); S.classList.toggle('kekanan', a < 0); }
  if (B.length === nyala.length && B.every((b, i) => b === nyala[i])) return; nyala.forEach(b => b.classList.remove('sorot')); B.forEach(b => b.classList.add('sorot')); nyala = B;
}
// denah kecil dari atas, dari data tabrakan yang sama dengan yang dipakai game
const D = el('denah'), WARNA = ['#4B4D48', '#8C8674', '#232421', '#2B2C29'];
function denah() {
  const w = 208, h = 174, q = 2, k = truk() ? 6.4 : 9, g = D.getContext('2d'); if (D.width !== w * q) { D.width = w * q; D.height = h * q; }
  const e = dunia.kam.matrixWorld.elements, t0 = kamera === 'dalam' || kamera === 'depan' ? m.t : Math.atan2(e[10], -e[8]), /* atasnya denah = depannya layar */ c = Math.cos(t0), s = Math.sin(t0), [cx, cy] = truk() ? m.tengah() : m.titik(1.4, 0), P = dunia.K, ke = (x, y) => { const a = x - cx, b = y - cy; return [w / 2 + (a * s - b * c) * k, h / 2 - (a * c + b * s) * k]; };
  g.setTransform(q, 0, 0, q, 0, 0); const n = 3; for (let j = 0; j < h; j += n) for (let i = 0; i < w; i += n) { const a = -(j + n / 2 - h / 2) / k, b = (i + n / 2 - w / 2) / k; g.fillStyle = WARNA[P.petak(cx + a * c + b * s, cy + a * s - b * c)]; g.fillRect(i, j, n, n); }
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
for (const t of ['keydown', 'keyup']) addEventListener(t, e => { if (!main && !el('tirai').hidden && /^(Space|Enter)$/.test(e.code)) { if (t === 'keydown') e.repeat || performance.now() < kunciTombol ? e.preventDefault() : segarTombol = true; else { if (!segarTombol) e.preventDefault(); segarTombol = false; } } }, true); let segarTombol = false;
// stik game di menu dan kartu hasil
function bacaStik() { if (main || el('tirai').hidden) return; const k = kendali.baca(), B = [...el('dialog').querySelectorAll('button')], n = B.indexOf(document.activeElement); if (k === 'pilih' && performance.now() > kunciTombol) document.activeElement?.closest?.('#dialog') && document.activeElement.click(); else if (k === 'bawah') B[(n + 1) % B.length]?.focus(); else if (k === 'atas') B[(n - 1 + B.length) % B.length]?.focus(); else if (k === 'ulang') ulangi(); else if (k === 'batal' && !el('main').hidden) lanjutkan(); requestAnimationFrame(bacaStik); }
const tutup = () => { el('tirai').hidden = true; };
function gambarHasil(d) { if (!d) return ''; const [x0, y0, x1, y1] = d.p, lebar = x1 - x0, tinggi = y1 - y0, tegak = tinggi > lebar, k = d.k || (tegak ? 40 : 26), p = 12, W = lebar * k + 2 * p, H = tinggi * k + 2 * p, X = x => p + (x - x0) * k, Y = y => H - p - (y - y0) * k, b = d.buka === 'atas' ? [[x0, y1], [x0, y0], [x1, y0], [x1, y1]] : [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Posisi ${truk() ? 'truk' : 'mobil'} di petak"><path d="M${b.map(v => X(v[0]) + ' ' + Y(v[1])).join('L')}" fill="#DFE8E3" stroke="#2E5A4C" stroke-width="3"/>${d.badan ? d.badan.map((B, i) => `<path d="M${B.map(v => X(v[0]).toFixed(1) + ' ' + Y(v[1]).toFixed(1)).join('L')}Z" fill="${i ? '#292925' : '#6B6B64'}" stroke="#FCFCFA"/>`).join('') + '</svg>' : `<g transform="translate(${X(d.m[0])} ${Y(d.m[1])}) rotate(${-d.m[2] * 180 / Math.PI})"><rect x="${-U.belakang * k}" y="${-U.W / 2 * k}" width="${U.P * k}" height="${U.W * k}" rx="${.32 * k}" fill="#292925"/><rect x="${2.15 * k}" y="${-.64 * k}" width="${.7 * k}" height="${1.28 * k}" rx="3" fill="#9A988F"/></g></svg>`}`; }
function tunjukkan(h) {
  berhenti(); dunia.fokus(1); el('menu').hidden = true; if (h.lulus && !L.bebas) { S.selesai[daftar()[pilih].id] = 1; simpan.tulis(S); } const ada = pilih + 1 < daftar().length;
  el('tirai').className = ''; el('dialog').innerHTML = `<small>${daftar()[pilih].nama}</small><h2>${h.judul}</h2><div class="hasil">${gambarHasil(h.denah)}<dl>${h.baris.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div><p>${h.saran}</p><div class="baris"><button class="tombol ${h.lulus && ada ? '' : 'utama'}" data-a="ulang">Ulangi</button><button class="tombol ${h.lulus && ada ? 'utama' : ''}" data-a="${h.lulus && ada ? 'lanjut' : 'awal'}">${h.lulus && ada ? 'Latihan berikutnya' : 'Pilih latihan'}</button></div>${h.lulus && ada ? '<button class="kembali" data-a="awal">Pilih latihan</button>' : ''}`;
  el('tirai').hidden = false; el('main').hidden = true; tungguLepas(); bacaStik();
}
function menu() {
  if (el('main').hidden) return; if (!el('tirai').hidden) return lanjutkan(); berhenti(); el('tirai').className = 'tengah'; isiMenu(); el('tirai').hidden = false; el('dialog').querySelector('.utama').focus({ preventScroll: true }); bacaStik();
}
function isiMenu() { el('dialog').innerHTML = `<h2>${daftar()[pilih].nama}</h2><div class="menu"><button class="tombol utama" data-a="terus">Lanjutkan</button><button class="tombol" data-a="ulang">${L.bebas ? 'Taruh lagi di jalan' : 'Ulangi dari awal'}</button><button class="tombol" data-a="kamera">Kamera <span>${namaKamera(kamera)}</span></button><button class="tombol" data-a="bantu">Garis bantu <span>${S.bantu ? 'Nyala' : 'Mati'}</span></button>${kendali.i.auto ? '' : `<button class="tombol" data-a="remDulu">Pindah gigi <span>${S.remDulu ? 'Injak rem dulu' : 'Bebas'}</span></button>`}<button class="tombol" data-a="mutu">Ubah gambar <span>${namaMutu()}</span></button><button class="tombol" data-a="pelat">Pelat <span class="utuh"></span></button><button class="tombol" data-a="suara">Suara <span>${S.suara ? 'Nyala' : 'Mati'}</span></button><button class="tombol" data-a="awal">Pilih latihan</button></div>${perluMuat ? '<p>Gambarnya baru lengkap sesudah halaman dimuat ulang. Latihannya mulai lagi dari awal. <button class="tautan" data-a="muatUlang">Muat ulang</button></p>' : ''}${HP ? '' : `<dl class="tuts">${[['W S', 'Maju, rem dan mundur'], ['A D', 'Setir'], ['Spasi', 'Rem tangan'], ['V', 'Ganti kamera'], ['C', truk() && kamera === 'depan' ? 'Menoleh ke kanan' : 'Lihat belakang'], ['E', 'Klakson'], ['R', 'Ulangi']].map(([a, b]) => `<div><dt>${a.split(' ').map(k => `<kbd>${k}</kbd>`).join('')}</dt><dd>${b}</dd></div>`).join('')}</dl>`}`; el('dialog').querySelector('[data-a=pelat] span').textContent = pelatKini(); }
function lanjutkan() { tutup(); kendali.nyala(true); main = true; akhir = performance.now(); lanjut(); }
el('menu').addEventListener('click', menu);
// jari lain masih memegang setir atau pedal: browser tidak mengirim click untuk jari kedua, jadi Menu dan isi kartunya ditekan dari sini
if (HP) { let jam = -999; addEventListener('pointerup', e => { const b = !e.isPrimary && e.target.closest?.('#menu,#tirai button'); if (b && b.contains(document.elementFromPoint(e.clientX, e.clientY))) { b.click(); jam = performance.now(); } }); addEventListener('click', e => { if (e.isTrusted && performance.now() - jam < 500) { e.stopPropagation(); e.preventDefault(); } }, true); }
addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && !main && !el('tirai').hidden && el('awal').hidden) { e.stopImmediatePropagation(); mulai(); } if (e.code === 'Escape' && !e.repeat && !main && !memuat && !el('tirai').hidden) { e.stopImmediatePropagation(); if (el('main').hidden) el('dialog').querySelector('[data-a=awal]')?.click(); else lanjutkan(); } }, true);
el('dialog').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
  if (a === 'terus') lanjutkan(); else if (a === 'ulang') { if (L.bebas && !el('main').hidden) { lanjutkan(); ulangi(); } else mulai(); } else if (a === 'lanjut') { pilih++; mulai(); }
  else if (a === 'awal') { tutup(); el('main').hidden = true; el('awal').hidden = false; document.body.classList.remove('main'); awal(); tulisMutu(); }
  else { if (a === 'kamera') gantiKamera(); else if (a === 'muatUlang') return muatUlang(); else if (a === 'mutu') { el('tirai').hidden = true; ubahMutu().then(() => { isiMenu(); el('tirai').hidden = false; el('dialog').querySelector('[data-a=mutu]').focus(); bacaStik(); }); return; } else if (a === 'pelat') { el('tirai').hidden = true; ubahPelat().then(() => { isiMenu(); el('tirai').hidden = false; tungguLepas('[data-a=pelat]'); el('dialog').querySelector('[data-a=pelat]').focus(); bacaStik(); }); return; } else { S[a] = !S[a]; simpan.tulis(S); if (a === 'suara') suara.setMuted(!S.suara); } isiMenu(); el('dialog').querySelector(`[data-a=${a}]`).focus(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && main) menu(); });
awal(); tulisMutu();
if (new URLSearchParams(location.search).has('uji')) window.UJI = { get m() { return m; }, get L() { return L; }, kendali, get dunia() { return dunia; }, pindahGigi, get main() { return main; } };
