// Layar pilihan mobil, layar depan, Belajar, dan Pengaturan: daftar latihannya, peta, dan contoh dari atas. Tanpa three.js. Yang menjalankan permainannya js/utama.js
import { pasangEfek } from './efek.js'; import { LATIHAN } from './latihan.js'; import { LATIHAN_TRUK } from './latihan-truk.js'; import { LATIHAN_MOTOR } from './latihan-motor.js'; import { MANUVER, jalurContoh } from './manuver.js'; import { DRIFT, versi } from './drift.js';
import { TINGKAT, jam } from './balap.js'; import { KENDARAAN, spekMobil } from './kendaraan.js'; import { HP } from './kendali.js';
const el = id => document.getElementById(id), A = el('awal');
const MOBIL = [...LATIHAN, ...Object.values(MANUVER), ...Object.values(DRIFT)], KELOMPOK = { dasar: 'Dasar', parkir: 'Parkir', tikungan: 'Tikungan', kendali: 'Kendali', manuver: 'Manuver', drift: 'Drift' };
// yang belum dibuat, hanya untuk mobil. Namanya tampil, tapi tidak bisa dipilih
const MENYUSUL = { dasar: [['Rem mendadak', 'Berhenti sependek mungkin'], ['Garis menikung', 'Masuk pelan, keluar cepat']], kendali: [['Melebar', 'Ban depan selip di tikungan'], ['Selip berbalas', 'Buntut ke kiri, lalu ke kanan'], ['Menghindar', 'Pindah lajur mendadak']] };
export const cari = id => MOBIL.find(l => l.id === id) || LATIHAN_MOTOR.find(l => l.id === id) || LATIHAN_TRUK.find(l => l.id === id), untukTruk = l => LATIHAN_TRUK.includes(l), BALAPAN = LATIHAN.find(l => l.balap);
// milik = daftar latihan untuk kendaraan itu: 'mobil' (Ertiga dan Avanza), 'motor', atau 'truk'
export const milik = l => LATIHAN_TRUK.includes(l) ? 'truk' : LATIHAN_MOTOR.includes(l) ? 'motor' : 'mobil'; const DAFTAR = { mobil: MOBIL, motor: LATIHAN_MOTOR, truk: LATIHAN_TRUK };
const isi = (k, jenis) => DAFTAR[jenis].filter(l => l.kelompok === k);
// latihan sesudahnya di kelompok yang sama
export const berikut = l => { if (!l.kelompok) return null; const d = isi(l.kelompok, milik(l)); return d[d.indexOf(l) + 1] || null; };
export const namaPakai = S => S.kendaraan === 'truk' ? 'Truk' : KENDARAAN[S.jenisMobil].nama;
// waktu terbaik dicatat per lintasan, per lawan, dan per mobil. Ertiga memakai nama yang lama, jadi catatan sebelum ada Avanza tetap berlaku
export const kunciRekor = (S, l) => l.id + '-' + S.tingkat + (S.jenisMobil === 'ertiga' ? '' : '-' + S.jenisMobil), rekor = (S, l = BALAPAN) => S.rekor[kunciRekor(S, l)];
export const tombolTingkat = S => Object.entries(TINGKAT).map(([k, t]) => `<button type="button" data-t="${k}" aria-pressed="${k === S.tingkat}">${t.nama}</button>`).join('');

// ---------- foto layar depan: aset/menu/<pilihan>-<kendaraan>, dan yang berakhiran -k untuk kotak kecilnya. Dibuat alat/foto-menu.mjs. Browser lama memakai WebP
const BISA_TRUK = ['bebas', 'belajar'], AVIF = await new Promise(f => { const g = new Image(); g.onload = () => f(g.width > 0); g.onerror = () => f(false); g.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIAAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAKG1kYXQSAAoIGAA2iAhoNCAyEh7Hh4VZ3///4sAAAJA1jjx+rQ=='; });
const foto = (p, kendaraan, kecil) => `aset/menu/${p}-${kendaraan}${kecil ? '-k' : ''}.${AVIF ? 'avif' : 'webp'}${new URL(import.meta.url).search}`;

// ---------- di sebelah kanan daftar: peta TULT untuk latihan tanpa contoh, atau foto jalan kampus yang sudah diunduh layar depan untuk Pengaturan. ke = meter game (x utara, y barat) ke titik gambar, utara di atas
const PETA = { isi: 'aset/peta.webp', w: 1200, h: 1000, ke: (x, y) => [600 + (-y - 39) * 3.75, 500 - (x + 29) * 3.75] };
function gambarPeta(l, kendaraan) {
  const P = el('peta'), w = P.clientWidth, h = P.clientHeight, [g, pin] = P.children; if (!w) return; pin.hidden = !l; if (!l) { g.src = el('latar').lastElementChild?.currentSrc || foto('bebas', kendaraan); /* halaman dimuat ulang di Pengaturan: fotonya belum ada */ g.alt = 'Jalan kampus Telkom University'; g.style.cssText = 'width:100%;height:100%;object-fit:cover'; return; }
  if (!g.src.endsWith(PETA.isi)) g.src = PETA.isi; g.alt = 'Peta Telkom University dari atas'; pin.textContent = l.nama;
  const kaki = A.querySelector('figcaption').offsetHeight + 12, geser = (v, layar, isi) => Math.min(0, Math.max(layar - isi, v)), k = Math.max(w / 720, h / 690), [cx, cy] = PETA.ke(...l.pin), x = geser(w / 2 - cx * k, w, PETA.w * k), y = geser((h - kaki) / 2 - cy * k, h, PETA.h * k), s = pin.offsetWidth / 2 + 6;
  g.style.cssText = `width:${PETA.w * k}px;height:${PETA.h * k}px;left:${x}px;top:${y}px`; pin.style.left = Math.min(w - s, Math.max(s, x + cx * k)) + 'px'; pin.style.top = Math.max(20, y + cy * k) + 'px';
}

// ---------- contoh dari atas: jalur yang sungguh ditempuh mobil contoh (jalurContoh), empat mobil di tiap langkahnya, dan satu mobil yang berjalan
const TENANG = matchMedia('(prefers-reduced-motion:reduce)'), jarak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// awal dan akhir yang cuma lurus dipotong, supaya manuvernya kelihatan besar
function potong(J) {
  let a = J.findIndex(p => p.tahap > 1), b = J.findIndex(p => p.tahap > 3), d = 0; if (a < 0) a = 0; if (b < 0) b = J.length - 1;
  while (a > 0 && d < 9) d += jarak(J[a], J[--a]); for (d = 0; b < J.length - 1 && d < 13;) d += jarak(J[b], J[++b]); return J.slice(a, b + 1);
}
const bentuk = (s, U) => { const L = U.P * s, W = U.W * s, b = -U.belakang * s; return `<rect x="${b}" y="${-W / 2}" width="${L}" height="${W}" rx="${W * .24}" stroke="#1C1D1B"/><path d="M${b + L * .74} ${-W * .4}Q${b + L * .81} 0 ${b + L * .74} ${W * .4}L${b + L * .6} ${W * .34}V${-W * .34}Z" fill="#1C1D1B" fill-opacity=".78"/><rect x="${b + L * .07}" y="${-W * .34}" width="${L * .07}" height="${W * .68}" rx="${W * .04}" fill="#1C1D1B" fill-opacity=".7"/>`; };
let jalan = null;  // yang sedang diputar: { g: gambar mobilnya, J, ke, T: waktu tiap titik, tanda, mulai }
const PANAH = { 'Panah atas': '↑', 'Panah bawah': '↓', 'Panah kiri': '←', 'Panah kanan': '→' };
function gambarContoh(l, jenis) {
  const U = spekMobil(jenis).UKURAN;
  l = versi(l, jenis); const alasan = l.tanpa?.[jenis]; if (alasan) jenis = l.bisa;  // mobil yang tidak bisa: jalurnya dari mobil yang bisa, dan peringatannya diganti alasannya
  const K = el('contoh'), R = K.firstElementChild, [ol, hati] = K.lastElementChild.children; R.querySelector('h2').textContent = l.nama; R.querySelector('p').textContent = l.masuk; hati.textContent = alasan || l.hati;
  ol.innerHTML = l.langkah.map((q, i) => `<li><span class="angka">${i + 1}</span><b>${q.teks}</b><span class="ketuk">${(q.tuts || []).map(k => PANAH[k] ? `<kbd aria-label="${k}">${PANAH[k]}</kbd>` : /^([A-Z]|Spasi)$/.test(k) ? `<kbd>${k}</kbd>` : `<span>${k}</span>`).join('')}</span></li>`).join('');
  R.querySelector('svg')?.remove(); jalan = null; const w = R.clientWidth, h = R.clientHeight, J = l.jalur ? l.utuh ? l.jalur(jenis) : potong(l.jalur(jenis)) : potong(jalurContoh(l.id, jenis)); if (!w || J.length < 2) return;
  // tengah badan mobil (titik hitungnya gandar belakang), kiri layar = arah mundur
  const C = U.P / 2 - U.belakang, B = J.map(p => ({ x: p.x + C * Math.cos(p.t), y: p.y + C * Math.sin(p.t) })), X = B.map(p => p.x), Y = B.map(p => -p.y), kecil = w < 500, nama = R.querySelector('.nama'), [x0, x1, y0, y1] = [Math.min(...X) - 3.2, Math.max(...X) + 3.2, Math.min(...Y) - 3.4, Math.max(...Y) + 3.4], tengah = (y0 + y1) / 2;
  // tepi jalannya selebar yang disebut di keterangannya, mengapit badan mobil. Yang jalurnya menyebar lebih lebar tidak pakai tepi
  const S = J.flatMap(p => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => -p.y - (C + a * U.P / 2) * Math.sin(p.t) - b * U.W / 2 * Math.cos(p.t))), as = (Math.min(...S) + Math.max(...S)) / 2, lebar = +(l.masuk.match(/jalan (\d+) meter/)?.[1] || 0) / 2;
  const N = [nama.offsetLeft + nama.offsetWidth, nama.offsetTop + nama.offsetHeight], muat = atas => { const s = Math.min((w - (kecil ? 12 : 56)) / (x1 - x0), (h - atas - 8) / Math.max(y1 - y0, 2 * lebar + 1.4), kecil ? 22 : 34), ox = w / 2 - (x0 + x1) / 2 * s, oy = atas + (h - atas) / 2 - tengah * s; return { atas, s, ox, oy, ke: p => [ox + p.x * s, oy - p.y * s] }; };
  // jalur yang tidak lewat di bawah namanya boleh memakai seluruh tinggi gambar
  let Z = muat(6); if (lebar || B.some(p => { const [x, y] = Z.ke(p); return x < N[0] + 2.6 * Z.s + 8 && y < N[1] + 2.6 * Z.s + 8; })) Z = muat(N[1] + (kecil ? 4 : 12)); if (Z.s < 1.5) Z = muat(6); if (Z.s < 1.5) return;  // layarnya terlalu pendek untuk gambarnya
  const { atas, s, ox, oy, ke } = Z, garis = q => 'M' + q.map(p => ke(p).map(v => v.toFixed(1)).join(' ')).join('L');
  // bagian selip: arah jalannya mobil tidak searah dengan badannya
  const selip = J.map((p, i) => { const a = J[Math.max(0, i - 1)], b = J[Math.min(J.length - 1, i + 1)], v = Math.hypot(b.x - a.x, b.y - a.y); return v > .1 && Math.abs(Math.sin(Math.atan2(b.y - a.y, b.x - a.x) - p.t)) > .16; }), dari = selip.indexOf(true), sampai = selip.lastIndexOf(true);
  const tempat = [1, 2, 3, 4].map(t => { const i = J.findIndex(p => p.tahap === t), n = J.filter(p => p.tahap === t).length; return i < 0 ? -1 : i + Math.floor((n - 1) * [.35, .6, .5, .92][t - 1]); }).filter(i => i >= 0), r = kecil ? 9 : 14;
  // nomornya di sisi mobil yang paling lega: jauh dari jalur, mobil lain, dan nomor lain
  const nomor = [], ruang = B.map(ke), badan = tempat.map(i => ruang[i]); for (const i of tempat) { const [x, y] = ruang[i], d = 2.1 * s + r; let baik = null; for (let n = 0; n < 16; n++) { const a = n * Math.PI / 8, c = [x + Math.cos(a) * d, y + Math.sin(a) * d]; if (c[0] < r + 2 || c[0] > w - r - 2 || c[1] < atas - 6 || c[1] < r + 2 || c[0] < N[0] + r && c[1] < N[1] + r || c[1] > h - r - 2) continue; const dekat = (Q, k) => Math.min(1e3, ...Q.filter(q => q !== ruang[i]).map(q => Math.hypot(q[0] - c[0], q[1] - c[1]) - k)), nilai = Math.min(dekat(ruang, r + 3), dekat(badan, r + 2.3 * s), dekat(nomor, 2 * r + 4), 1.6 * s) + Math.abs(Math.sin(a)); if (!baik || nilai > baik.nilai) baik = { nilai, c }; } nomor.push(baik ? baik.c : [x, y - d]); }
  const taruh = p => { const [x, y] = ke(p); return `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-p.t * 180 / Math.PI).toFixed(1)})`; }, gerak = !TENANG.matches, b = bentuk(s, U), tebal = kecil ? 1 : 1.6;
  R.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Contoh ${l.nama} dari atas, langkah 1 sampai 4">${lebar ? `<path d="M0 ${oy + (as - lebar) * s}H${w}M0 ${oy + (as + lebar) * s}H${w}" stroke="#DADAD3" stroke-opacity=".55" stroke-width="${kecil ? 1.5 : 3}"/>` : ''}<path d="${garis(B)}" fill="none" stroke="#FCFCFA" stroke-width="${kecil ? 2 : 3.5}" stroke-linecap="round" stroke-linejoin="round"/>${dari >= 0 && sampai > dari ? `<path d="${garis(B.slice(dari, sampai + 1))}" fill="none" stroke="#F5C518" stroke-width="${kecil ? 4 : 7}" stroke-linecap="round" stroke-linejoin="round"/>` : ''}${tempat.map((i, n) => `<g transform="${taruh(J[i])}" fill="${!gerak && n === 3 ? '#FCFCFA' : '#B9BAB4'}" stroke-width="${tebal}"${gerak ? ' opacity=".62"' : ''}>${b}</g>`).join('')}${gerak ? `<g class="jalan" transform="${taruh(J[0])}" fill="#FCFCFA" stroke-width="${tebal}">${b}</g>` : ''}${nomor.map(([x, y], n) => `<g class="nomor" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${r}"/><text text-anchor="middle" dy=".35em" font-size="${kecil ? 11 : 16}">${n + 1}</text></g>`).join('')}</svg>`);
  if (!gerak) return; // langkah yang penting diperlambat, sama seperti di contoh sungguhannya
  const pelan = l.pelan || l.buat(null, false, jenis).contoh?.pelan || {}, T = [0]; for (let i = 1; i < J.length; i++) T.push(T[i - 1] + (J[i].waktu - J[i - 1].waktu) / (pelan[J[i].tahap] || 1));
  jalan = { g: R.querySelector('.jalan'), J, T, taruh, tanda: [ol.children, R.querySelectorAll('.nomor')], mulai: null, tahap: 0 }; putar();
}
let bingkai = 0, tampak = true; new IntersectionObserver(([e]) => { tampak = e.isIntersecting; if (tampak) putar(); }).observe(el('contoh').firstElementChild);
function putar() { cancelAnimationFrame(bingkai); if (jalan && tampak && !document.hidden && !A.hidden && !el('contoh').hidden) bingkai = requestAnimationFrame(langkah); }
document.addEventListener('visibilitychange', putar);
function langkah(t) {
  if (!jalan) return;
  const { g, J, T, taruh, tanda } = jalan; jalan.mulai ??= t; const lama = T.at(-1), w = Math.max(0, (t - jalan.mulai) / 1000 - .5); if (w > lama + 1.2) jalan.mulai = t; let i = 1; while (i < T.length - 1 && T[i] < w) i++;
  const f = Math.min(1, (w - T[i - 1]) / Math.max(1e-6, T[i] - T[i - 1])), a = J[i - 1], b = J[i]; g.setAttribute('transform', taruh({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, t: a.t + Math.atan2(Math.sin(b.t - a.t), Math.cos(b.t - a.t)) * f }));
  if (b.tahap !== jalan.tahap) { jalan.tahap = b.tahap; for (const D of tanda) [...D].forEach((q, n) => q.classList.toggle('kini', n === b.tahap - 1)); } putar();
}

// ---------- layarnya. jalankan(latihan) memulai permainan; sibuk() = sedang main atau memuat; keluar() dipanggil waktu tombol kembali di browser ditekan selama itu, dan menjawab 'tetap' (tidak jadi keluar), 'muat', atau 'keluar'. saatTampil dipanggil tiap layar berganti, saatMobil waktu kartu mobil ditekan (diberi S.kendaraan yang sebelumnya), dan boleh mengembalikan yang dijalankan sesudah layar berikutnya tampil. tutupLembar() menutup lembar yang sedang terbuka di atasnya (Ubah gambar, Pelat) dan menjawab ada tidaknya
export function buatMenu({ S, simpan, jalankan, sibuk, keluar, saatTampil, saatMobil, tutupLembar }) {
  // S.kendaraan = 'mobil' atau 'truk', S.jenisMobil = mobil yang terakhir dipakai. Dua-duanya cuma diganti lewat kartu di layar pertama
  const truk = () => S.kendaraan === 'truk', pakaiApa = () => truk() ? 'truk' : S.jenisMobil, daftarnya = () => truk() ? 'truk' : S.jenisMobil === 'motor' ? 'motor' : 'mobil', namanya = () => namaPakai(S); let layar = 'mobil', kelompok = '', terpilih = null, sesudah = 'depan', jamGanti = -999, diSini = history.state?.layar || 'mobil';  // diSini = tempat di riwayat browser yang terakhir
  const pertama = k => { const d = isi(k, daftarnya()), cocok = l => daftarnya() !== 'mobil' || !l.tanpa?.[S.jenisMobil]; return d.find(l => l.id === S.terakhir) || d.find(l => !S.selesai[l.id] && cocok(l)) || d.find(cocok) || d[0]; };
  // yang dibuka: latihan terakhir, kalau tidak ada yang pertama belum selesai
  const mulaiDari = () => { const l = cari(S.terakhir); terpilih = l?.kelompok && milik(l) === daftarnya() ? l : Object.keys(KELOMPOK).flatMap(k => isi(k, daftarnya())).filter(l => !l.tanpa?.[S.jenisMobil]).find((l, i, d) => !S.selesai[l.id] || i === d.length - 1); kelompok = terpilih.kelompok; };
  const tulisDaftar = () => {
    el('belajarPakai').textContent = 'pakai ' + namanya();
    el('kelompok').innerHTML = Object.entries(KELOMPOK).filter(([k]) => isi(k, daftarnya()).length).map(([k, n]) => `<button type="button" data-kel="${k}" aria-pressed="${k === kelompok}">${n}</button>`).join('');
    el('daftar').innerHTML = isi(kelompok, daftarnya()).map(l => `<li><button type="button" data-l="${l.id}" aria-pressed="${l === terpilih}"><span><b>${l.nama}</b><small>${l.tempat}</small></span>${S.selesai[l.id] ? '<i class="sudah">Selesai</i>' : daftarnya() === 'mobil' && l.tanpa?.[S.jenisMobil] ? `<i>Pakai ${KENDARAAN[l.bisa].nama}</i>` : ''}</button></li>`).join('') + (daftarnya() !== 'mobil' ? [] : MENYUSUL[kelompok] || []).map(([n, t]) => `<li class="nanti"><span><b>${n}</b><small>${t}</small></span><i>Belum dibuat</i></li>`).join('');
  };
  const sisiKanan = () => { if (A.hidden) return; if (layar === 'mobil' || layar === 'depan') { jalan = null; return; } const l = layar === 'belajar' ? terpilih : null, c = layar === 'belajar' && !!l.langkah; el('contoh').hidden = !c; A.classList.toggle('adaContoh', c); const t = c && l.tanpa?.[S.jenisMobil]; el('mulaiLatihan').textContent = t ? `Pakai ${KENDARAAN[l.bisa].nama}` : 'Mulai latihan'; if (c) gambarContoh(l, S.jenisMobil); else { jalan = null; gambarPeta(l, pakaiApa()); } };
  // kartu mobil sudah ada di index.html, di sini cuma ditandai. Yang sedang memakai mobil karena undangan melihat mobilnya yang ditandai, walau simpanannya truk. Yang belum pernah main tidak punya mobil terakhir
  const kartu = j => A.querySelector(`[data-m=${j}]`), tulisMobil = () => { const d = simpan.baca(), j = d.kendaraan === 'truk' && truk() ? 'truk' : d.jenisMobil; for (const b of el('pilihMobil').children) b.lastElementChild.hidden = b.dataset.m !== j; };
  // satu foto besar memenuhi layar, dan isinya kendaraan yang dipilih. Yang diunduh cuma foto pilihan yang sedang dibuka; sebelum fotonya datang, foto kecilnya yang diburamkan mengisi tempatnya
  let pilihan = 'bebas'; const LATAR = el('latar'), UBIN = [...el('ubin').querySelectorAll('[data-p]')];
  // foto lamanya tetap tampil sampai yang baru datang, lalu berganti pelan. data-f = kendaraannya, atau pilihan-kendaraan
  let dituju = LATAR.lastElementChild?.dataset.f || ''; const ganti = (p, m) => { const f = p === 'bebas' ? m : `${p}-${m}`; if (f === dituju) return; dituju = f; LATAR.style.backgroundImage = `url(${foto(p, m, true)})`; const g = new Image(), buang = () => { for (const q of [...LATAR.children]) if (q !== g) q.remove(); }; g.alt = ''; g.draggable = false; g.dataset.f = f; g.onload = () => { if (f !== dituju) return; LATAR.append(g); g.classList.add('ada'); setTimeout(() => { if (LATAR.lastElementChild === g) buang(); }, 450); }; g.onerror = () => { if (f === dituju) buang(); }; g.src = foto(p, m); };
  const latar = () => ganti(pilihan, pakaiApa()), latarMobil = m => ganti('bebas', m || pakaiApa());
  const tulisDepan = () => { const r = rekor(S), T = truk(), M = el('mobilKini'); M.querySelector('img').src = kartu(pakaiApa()).querySelector('img').src; M.querySelector('h2').textContent = namanya();
    if (T && !BISA_TRUK.includes(pilihan)) pilihan = 'bebas'; // truk tidak ikut balapan dan main bareng
    for (const u of UBIN) { const p = u.dataset.p; u.hidden = T && !BISA_TRUK.includes(p); u.setAttribute('aria-pressed', p === pilihan); if (!u.hidden) u.firstElementChild.src = foto(p, pakaiApa(), true); } for (const q of A.querySelectorAll('[data-isi]')) q.hidden = q.dataset.isi !== pilihan; latar();
    el('tanpaBalap').hidden = !T; A.querySelector('[data-isi=belajar] .ket').textContent = T ? 'Dipandu belok, mundur, dan parkir.' : S.jenisMobil === 'motor' ? 'Dipandu slalom, angka 8, dan menikung.' : 'Dipandu dari gas dan rem sampai parkir.';
    el('pilihTingkat').innerHTML = tombolTingkat(S); el('rekorAwal').hidden = !r; if (r) el('rekorAwal').lastElementChild.textContent = jam(r); };
  const pilihUbin = p => { pilihan = p; tulisDepan(); }, mulaiPilihan = () => A.querySelector('.pilihan:not([hidden]) .utama');
  const pilih = l => { terpilih = l; kelompok = l.kelompok; S.terakhir = l.id; simpan.tulis(S); tulisDaftar(); sisiKanan(); };
  const fokus = e => e?.focus({ preventScroll: true, focusVisible: false });
  function tampil(baru = layar, dari = layar) {
    if (baru !== layar && [baru, layar].includes('mobil')) jamGanti = performance.now(); if (baru !== 'mobil') sesudah = 'depan'; layar = baru; A.hidden = false; A.querySelectorAll('.pilih').forEach(q => { q.hidden = q.dataset.layar !== layar; }); if (layar === 'mobil') tulisMobil(); if (layar === 'depan') tulisDepan(); if (layar === 'belajar') { if (!terpilih || milik(terpilih) !== daftarnya()) mulaiDari(); tulisDaftar(); } saatTampil(layar); sisiKanan();
    if (HP) return; // papan tik: langsung di pilihan yang wajar, dan kembali ke tombol yang tadi dipakai
    fokus(layar === 'mobil' ? [kartu(pakaiApa()), kartu(S.jenisMobil)].find(q => !q.hidden) : layar === 'belajar' ? A.querySelector('#daftar [aria-pressed=true]') : layar === 'pengaturan' ? el('ubahMutu') : dari === 'pengaturan' ? A.querySelector('[data-buka=pengaturan]') : mulaiPilihan());
  }
  // riwayat browser: pilihan mobil, depan, lalu Belajar atau Pengaturan, lalu permainannya. Layar depan selalu ada di antaranya, juga kalau langsung main dari undangan. Tombol kembali selalu mundur satu layar
  const riwayat = () => history.state?.layar || 'mobil', dorong = l => { if (riwayat() === 'mobil' && l !== 'depan') history.pushState({ layar: 'depan' }, ''); if (l !== riwayat()) history.pushState({ layar: l }, ''); diSini = l; }, buka = l => { dorong(l); tampil(l); }, kembali = () => { if (riwayat() !== 'mobil') history.back(); };
  let sendiri = false; addEventListener('popstate', () => { const l = riwayat(), tadi = diSini, tekan = !sendiri; diSini = l; sendiri = false; if (tekan && tadi !== 'mobil' && tutupLembar()) { diSini = tadi; return history.pushState({ layar: tadi }, ''); }  // tombol kembali menutup lembar yang terbuka dulu
    if (l === 'main') return sibuk() ? undefined : history.back(); if (sibuk()) { const k = keluar(); if (k === 'tetap') { diSini = 'main'; return history.pushState({ layar: 'main' }, ''); } if (k === 'muat') { layar = l; return; } } if (!A.hidden && l === layar) return; tampil(l); });
  addEventListener('resize', () => { if (!A.hidden) sisiKanan(); }); TENANG.addEventListener('change', () => { if (!A.hidden) sisiKanan(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat && !A.hidden && el('muat').hidden && layar !== 'mobil') { e.preventDefault(); kembali(); } });
  // kartu mobil: sekali tekan langsung lanjut. Ketukan atau Enter kedua, dan Enter yang ditahan, tidak boleh mengenai tombol di layar atau lembar berikutnya
  const pakai = j => { const dulu = S.kendaraan; S.kendaraan = j === 'truk' ? 'truk' : 'mobil'; if (j !== 'truk') S.jenisMobil = j; const lanjut = saatMobil(dulu); simpan.tulis(S); buka(sesudah); if (lanjut) lanjut(); };
  addEventListener('click', e => { if (!A.hidden && e.timeStamp - jamGanti < 500) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter' && !A.hidden && e.target.closest?.('button')) e.preventDefault(); }, true);
  A.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset, lagi = q => fokus(A.querySelector(q)); // isinya ditulis ulang, jadi fokusnya dikembalikan
    if (d.m) pakai(d.m); else if (d.p) { if (d.p === pilihan) mulaiPilihan().click(); /* ditekan lagi = mulai */ else pilihUbin(d.p); } else if (t.id === 'gantiMobil') kembali(); else if (d.t) { S.tingkat = d.t; simpan.tulis(S); tulisDepan(); lagi(`[data-t=${d.t}]`); } else if (d.buka) buka(d.buka); else if ('kembali' in d) kembali(); else if (t.id === 'mulaiBebas') jalankan(cari(truk() ? 'truk-bebas' : 'bebas')); else if (t.id === 'mulai') jalankan(BALAPAN); else if (t.id === 'mulaiLatihan') { if (!truk() && terpilih.tanpa?.[S.jenisMobil]) { S.jenisMobil = terpilih.bisa; saatMobil(S.kendaraan); simpan.tulis(S); tulisDaftar(); sisiKanan(); } else jalankan(terpilih); }
    else if (d.l) { pilih(cari(d.l)); lagi(`[data-l=${d.l}]`); } else if (d.kel) { pilih(pertama(d.kel)); lagi(`[data-kel=${d.kel}]`); }
  });
  const efek = pasangEfek(A, () => S.suara); pasangEfek(el('tirai'), () => S.suara); // menu jeda juga
  // panah kiri dan kanan pindah pilihan
  addEventListener('keydown', e => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (!n || e.repeat || A.hidden || layar !== 'depan' || !el('muat').hidden || !e.target.closest?.('#ubin, .pilihan, body') || e.target.closest?.('.lembar, #lembarTips, input')) return; const U = UBIN.filter(u => !u.hidden), u = U[(U.findIndex(q => q.dataset.p === pilihan) + n + U.length) % U.length]; e.preventDefault(); pilihUbin(u.dataset.p); u.focus({ preventScroll: true }); });
  // latar di pilihan kendaraan mengikuti kartu yang ditunjuk, dan menunggu sebentar supaya kartu yang cuma dilewati tidak ikut diunduh
  let jamLatar = 0; for (const [n, tunda] of [['pointerover', 120], ['pointerdown', 0], ['focusin', 0]]) el('pilihMobil').addEventListener(n, e => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m || n === 'pointerover' && e.pointerType !== 'mouse') return; clearTimeout(jamLatar); jamLatar = setTimeout(() => { if (layar === 'mobil') latarMobil(m); }, tunda); });
  // halaman dimuat ulang di tengah permainan: kembali ke layar asalnya
  if (riwayat() === 'main') { history.back(); tampil('depan'); } else tampil(riwayat());
  return { tampil, buka, pilih, get layar() { return layar; },
    // ke pilihan mobil dari tengah permainan (sesudah permainannya ditutup) atau dari lembar Main bareng. Sesudah memilih, pemain kembali ke layar asalnya
    ganti() { const n = { mobil: 0, depan: 1, belajar: 2, pengaturan: 2 }[layar] + (riwayat() === 'main'); sesudah = layar === 'belajar' ? 'belajar' : 'depan'; tampil('mobil'); if (n) { sendiri = true; history.go(-n); } },
    masuk() { A.hidden = true; efek.diam(); jalan = null; if (layar === 'mobil') layar = 'depan'; dorong('main'); },
    // sesudah permainan ditutup: latihan kembali ke Belajar di tab yang sama, yang lain ke depan
    pulang() { tampil(layar, 'depan'); if (riwayat() === 'main') { sendiri = true; history.back(); } } };
}
