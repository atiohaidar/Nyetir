// Kendali: papan tik, layar sentuh, dan mouse. Hasilnya satu objek i untuk Mobil.satu().
import { Pegangan } from './gerak.js';
export const HP = matchMedia('(pointer:coarse)').matches;
const el = id => document.getElementById(id);
// Papan tik: W A S D atau panah (tombol dan panah yang searah ditekan bareng = nyetir niat, lihat NIAT di gerak.js), Spasi rem tangan, V kamera, C lihat belakang, E klakson, R ulangi, Esc menu. Stik game: picu gas dan rem, tuas kiri setir.
const lingkar = el('lingkar'); let sTadi = NaN; export const gambarSetir = s => { if (s !== sTadi) lingkar.style.transform = `rotate(${-(sTadi = s) * 360}deg)`; };
// rem tangan di layar: tuasnya terangkat dan tanda (!) menyala selama ditarik. saatUbah dipanggil sekali tiap ditarik atau dilepas
let tuasTadi = false; export const gambarTuas = (v, saatUbah) => { if (v !== tuasTadi) { el('remtangan').classList.toggle('tekan', tuasTadi = v); saatUbah(v); } };
export function buatKendali({ mobil, pindahGigi, saatMenu, saatKamera, saatUlang, saatKlakson }) {
  const tekan = new Set(), i = { gas: false, rem: false, dua: 0, kiri: false, kanan: false, setir: null, jari: false, diam: false, belakang: false, niat: false, niatBelok: false, auto: !HP }, KIRI = ['KeyA', 'ArrowLeft'], KANAN = ['KeyD', 'ArrowRight'], GAS = ['KeyW', 'ArrowUp'], REM = ['KeyS', 'ArrowDown'];
  const papan = v => { if (i.auto === v) return; i.auto = v; document.body.classList.toggle('auto', v); }; document.body.classList.toggle('auto', i.auto);
  const kaki = new Map();  /* jari di pedal: { n: pedalnya, d: dalamnya } */ let aktif = false; const fisik = new Set();  // tombol yang sungguh sedang ditahan, juga waktu menu terbuka
  // dua tombol berlawanan ditekan bareng: yang terakhir ditekan yang menang, jadi pindah jari tidak bikin mobil diam
  const ada = A => A.some(k => tekan.has(k)), dobel = A => A.every(k => tekan.has(k)), akhir = (A, B) => { let v = 0; for (const k of tekan) if (A.includes(k)) v = 1; else if (B.includes(k)) v = -1; return v; };
  // pedal di layar: tengah gambarnya = injakan yang wajar, digeser ke atas makin dalam, ke bawah makin ringan, juga di luar tombolnya. Letak gambar dihitung dari posisi diamnya, karena pedalnya sendiri ikut bergerak
  const letakPedal = n => { const b = el(n).getBoundingClientRect(), G = getComputedStyle(el(n).firstElementChild), [w, t, m] = [G.width, G.height, G.marginTop].map(parseFloat), kiri = b.left + parseFloat(getComputedStyle(el(n)).paddingLeft); return t ? { y: b.top + m + t / 2, h: t / 2, atas: b.top, kiri, kanan: kiri + w } : { y: b.top + b.height / 2, h: b.height / 2, atas: b.top, kiri: b.left, kanan: b.right }; }; let letak = null;
  // HP: jari yang digeser masuk ke gambar pedal sebelah langsung menginjak pedal itu, tidak perlu diangkat dulu. Di celahnya atau di luar keduanya tetap pedal yang terakhir. Dari gas boleh juga digeser ke kanan ke tuas rem tangan dan balik lagi: tarik, lepas, langsung gas. Jari yang sedang tinggi (gas dalam) harus sedikit lebih jauh ke kanan, supaya dorongan serong ke atas tidak menyenggol tuasnya
  const pedalDi = (n, e) => { const { gas, rem, remtangan: T } = letak; const dekat = e.clientY >= gas.atas - gas.h; if (n === 'gas' && dekat && e.clientX - T.kiri >= Math.max(0, T.atas - e.clientY)) return 'remtangan'; if (n === 'remtangan') { if (e.clientX > gas.kanan) return n; if (dekat && e.clientX >= gas.kiri) return 'gas'; } return n !== 'rem' ? e.clientX <= rem.kanan && e.clientY >= rem.atas ? 'rem' : n === 'gas' || e.clientX <= gas.kanan && e.clientY >= gas.atas ? 'gas' : n : e.clientX >= gas.kiri && e.clientX <= gas.kanan && e.clientY >= gas.atas ? 'gas' : n; };
  const dalam = ({ y, h }, e) => { const naik = y - e.clientY; return Math.min(1, Math.max(.25, .75 + (naik > 0 ? .25 * naik / Math.max(36, h) : .5 * naik / Math.max(48, h * 1.3)))); }, injakan = n => Math.max(0, ...[...kaki.values()].filter(k => k.n === n).map(k => k.d));
  const dalamTadi = {}, hitung = () => { const j = akhir(GAS, REM), k = akhir(KIRI, KANAN); i.rem = j < 0 || injakan('rem') || false; i.gas = !i.rem && (j > 0 || injakan('gas') || false); i.dua = ada(GAS) && ada(REM) ? 1 : injakan('rem') && injakan('gas') || 0; i.diam = tekan.has('Space') || injakan('remtangan') > 0; i.belakang = tekan.has('KeyC'); i.kiri = k > 0; i.kanan = k < 0; i.niat = !!j && dobel(j > 0 ? GAS : REM); i.niatBelok = !!k && dobel(k > 0 ? KIRI : KANAN); for (const [n, v, d] of [['gas', i.gas, i.niat], ['rem', i.rem, i.niat], ['kiri', i.kiri, i.niatBelok], ['kanan', i.kanan, i.niatBelok]]) { el(n).classList.toggle('tekan', !!v); el(n).classList.toggle('niat', !!v && d); } for (const n of ['gas', 'rem']) { const d = injakan(n); if (d) el(n).classList.add('tekan'); const v = (d || +i[n]).toFixed(2); if (v !== dalamTadi[n]) el(n).style.setProperty('--dalam', dalamTadi[n] = v); } };
  let tadi = [], stik = false;
  const lepas = () => { if (tekan.has('KeyE')) saatKlakson(false); tekan.clear(); kaki.clear(); jari.clear(); lepasTangan(); batalGigi(); hitung(); };
  addEventListener('keydown', e => {
    fisik.add(e.code); if (stik && !e.repeat) bukanStik();
    if (!aktif || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(Key[WASD]|Arrow.*|Space)$/.test(e.code)) { e.preventDefault(); papan(true); tekan.add(e.code); hitung(); return; }
    if (e.repeat) return; if (e.code === 'KeyC') { papan(true); tekan.add(e.code); hitung(); } else if (e.code === 'KeyE') { tekan.add(e.code); saatKlakson(true); } else if (e.code === 'KeyV') saatKamera(); else if (e.code === 'KeyR') saatUlang(); else if (e.code === 'Escape' || e.code === 'KeyM') saatMenu();
  });
  addEventListener('keyup', e => { fisik.delete(e.code); if (e.code === 'KeyE' && tekan.has(e.code)) saatKlakson(false); tekan.delete(e.code); hitung(); }); addEventListener('blur', () => { fisik.clear(); lepas(); }); document.addEventListener('visibilitychange', () => document.hidden && lepas());
  for (const n of ['gas', 'rem', 'remtangan']) { const b = el(n); b.addEventListener('pointerdown', e => { e.preventDefault(); bukanStik(); if (HP) papan(false); b.setPointerCapture(e.pointerId); if (!kaki.size) letak = { gas: letakPedal('gas'), rem: letakPedal('rem'), remtangan: letakPedal('remtangan') }; kaki.set(e.pointerId, { n, d: dalam(letak[n], e) }); hitung(); }); b.addEventListener('pointermove', e => { const q = kaki.get(e.pointerId); if (q) { if (HP) q.n = pedalDi(q.n, e); q.d = dalam(letak[q.n], e); hitung(); } }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => { kaki.delete(e.pointerId); hitung(); }); }
  // persneling: ketuk hurufnya, atau seret tuasnya lalu lepas. --no = letak tuas, 0 = P sampai 3 = D. Kalau ditolak tuasnya kembali ke gigi yang sekarang.
  // Dijentik (cepat, atau terlalu pendek untuk sampai ke huruf sebelah, mulai dari dekat kenopnya) = langsung ke gigi jalan berikutnya: R ke D atau D ke R, N dilewati. Jadi waktu mundur kencang ibu jari tidak perlu menakar jarak
  const G = el('gigi'), huruf = [...G.querySelectorAll('[data-g]')]; let seret = null; const tuas = (no = huruf.findIndex(b => b.dataset.g === mobil().gigi)) => G.style.setProperty('--no', no), batalGigi = () => { seret = null; G.classList.remove('seret'); tuas(); };
  const noDi = y => { const [a, z] = [huruf[0], huruf.at(-1)].map(b => { const r = b.getBoundingClientRect(); return r.top + r.height / 2; }); return z > a ? (y - a) / (z - a) * (huruf.length - 1) : 0; }, batasNo = v => Math.min(huruf.length - 1, Math.max(0, v));
  G.addEventListener('pointerdown', e => { if (!HP || seret || !aktif) return; e.preventDefault(); bukanStik(); papan(false); G.setPointerCapture(e.pointerId); const no = noDi(e.clientY), kini = huruf.findIndex(b => b.dataset.g === mobil().gigi); seret = { id: e.pointerId, y: e.clientY, t: e.timeStamp, kini, dekat: Math.abs(no - kini) < 1.2, g: Math.round(batasNo(no)), geser: Math.abs(no - kini) < .6 ? kini - no : 0, jalan: false }; });
  G.addEventListener('pointermove', e => { if (seret?.id !== e.pointerId) return; if (!seret.jalan && Math.abs(e.clientY - seret.y) < 7) return; seret.jalan = true; G.classList.add('seret'); tuas(batasNo(noDi(e.clientY) + seret.geser)); });
  G.addEventListener('pointerup', e => { if (seret?.id !== e.pointerId) return; let no = seret.jalan ? Math.round(batasNo(noDi(e.clientY) + seret.geser)) : seret.g;
    { const { kini, dekat } = seret, d = e.clientY - seret.y; if (dekat && Math.abs(d) > 14 && (e.timeStamp - seret.t < 260 || no === kini)) no = d > 0 ? Math.max(no, kini < 1 ? 1 : 3) : Math.min(no, kini > 1 ? 1 : 0); } seret = null; pindahGigi(huruf[no].dataset.g); batalGigi(); });
  for (const t of ['pointercancel', 'lostpointercapture']) G.addEventListener(t, e => { if (seret?.id === e.pointerId) batalGigi(); });
  G.addEventListener('click', e => { const g = e.detail === 0 && e.target.closest('[data-g]')?.dataset.g; if (HP && aktif && g) { pindahGigi(g); batalGigi(); } });  // pembaca layar
  // setir = tangan: jari memutar gambarnya saat itu juga, dan angka yang sama dipakai kendaraan di langkah berikutnya. Boleh banyak jari: satu yang memimpin, dan kalau diangkat atau diam yang lain meneruskan dari letak yang sama
  const S = el('setir'), tangan = new Pegangan(), jari = new Map(), masih = new Map();  /* masih = jari yang belum diangkat, juga selama menu terbuka */ let pemimpin = null, pusat = [0, 0, 1];
  const setel = s => { i.setir = s; i.jari = HP; if (HP) gambarSetir(s); }, lepasTangan = () => { pemimpin = null; i.setir = null; i.jari = false; };
  const pimpin = id => { const q = jari.get(id), r = S.getBoundingClientRect(), s = i.setir ?? mobil().s; pemimpin = id; pusat = [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; setel(tangan.pegang(q.x - pusat[0], q.y - pusat[1], s, q.t, pusat[2] * .25, mobil().putaran ?? 1.75)); };
  const sentuh = e => { masih.set(e.pointerId, e); bukanStik(); if (HP) papan(false); jari.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); if (pemimpin === null) pimpin(e.pointerId); };
  S.addEventListener('pointerdown', e => { if (!aktif) return; e.preventDefault(); S.setPointerCapture(e.pointerId); sentuh(e); });
  S.addEventListener('pointermove', e => {
    if (masih.has(e.pointerId)) masih.set(e.pointerId, e); if (!aktif) return; const q = jari.get(e.pointerId); if (!q) { if (HP && S.hasPointerCapture(e.pointerId)) sentuh(e); return; }  // jarinya tidak pernah diangkat selama menu atau pemberitahuan lewat: lanjut
    if (pemimpin !== e.pointerId && e.timeStamp - jari.get(pemimpin).t > 150) pimpin(e.pointerId);
    for (const c of [...(e.getCoalescedEvents?.() || []), e]) { if (pemimpin === e.pointerId) setel(tangan.putar(c.clientX - pusat[0], c.clientY - pusat[1], c.timeStamp)); if (c.clientX !== q.x || c.clientY !== q.y) { q.x = c.clientX; q.y = c.clientY; q.t = c.timeStamp; } }
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) S.addEventListener(t, e => { masih.delete(e.pointerId); if (!jari.delete(e.pointerId) || pemimpin !== e.pointerId) return; if (jari.size) pimpin([...jari.keys()].at(-1)); else lepasTangan(); });
  addEventListener('resize', () => { if (pemimpin !== null) pimpin(pemimpin); });
  // stik game, dibaca tiap gambar
  function bukanStik() { if (!stik) return; stik = false; delete i.arah; delete i.pijak; hitung(); }
  function baca() {
    const g = [...(navigator.getGamepads?.() || [])].find(g => g?.connected && g.mapping === 'standard'); if (!g) return bukanStik();
    const x = -(g.axes[0] || 0), q = Math.max(0, Math.abs(x) - .12) / .88, gas = g.buttons[7]?.value || 0, rem = g.buttons[6]?.value || 0, b = [0, 1, 2, 3, 9, 8].map(n => !!g.buttons[n]?.pressed), baru = n => b[n] && !tadi[n];
    if (!stik && (Math.abs(x) > .3 || gas > .1 || rem > .1 || b.some((v, n) => baru(n)))) { stik = true; if (aktif) papan(true); }
    if (!aktif) { const k = [baru(4) || baru(1) ? 'batal' : '', baru(0) ? 'pilih' : '', g.buttons[13]?.pressed && !tadi.bawah ? 'bawah' : '', g.buttons[12]?.pressed && !tadi.atas ? 'atas' : '', baru(5) ? 'ulang' : ''].find(Boolean); tadi = b; tadi.bawah = g.buttons[13]?.pressed; tadi.atas = g.buttons[12]?.pressed; return k; }
    if (stik) { i.niat = i.niatBelok = false; i.arah = Math.sign(x) * q ** 1.4; i.gas = gas > .04 && gas >= rem; i.rem = rem > .04 && rem > gas; i.pijak = Math.max(gas, rem); i.dua = gas > .5 && rem > .5 ? gas : 0; i.diam = b[0]; i.belakang = b[1]; }
    const t = tadi; tadi = b; if (b[2] !== !!t[2]) saatKlakson(b[2]); if (b[3] && !t[3]) saatKamera(); if (b[5] && !t[5]) saatUlang(); else if (b[4] && !t[4]) saatMenu();
  }
  document.addEventListener('contextmenu', e => { if (aktif) e.preventDefault(); });
  return { i, lepas, baca, tuas() { if (!seret) tuas(); }, nyala(v) { aktif = v; lepas(); if (!v) gambarTuas(false, () => {}); if (v && HP) for (const e of [...masih.values()]) if (S.hasPointerCapture(e.pointerId)) sentuh(e); if (v && i.auto) { for (const k of [...GAS, ...REM, ...KIRI, ...KANAN, 'KeyC', 'Space']) if (fisik.has(k)) tekan.add(k); hitung(); } } };
}
