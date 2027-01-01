// Latihan truk: belok siku, mundur lurus, mundur masuk petak, keliling TULT, dan jalan bebas. Bentuk isinya sama dengan latihan.js, jadi bisa diuji di Node.
// Letaknya dipilih dari peta tabrakan 10 cm (alat/jalur-truk.mjs): cuma simpang di timur parkiran yang cukup lapang untuk mundur menyiku.
import { LATIHAN, panjangRute, rangka, setempat, kotak, cm, detik, derajat } from './latihan.js';
import { KEPALA as K, setirTahan } from './truk.js';
const RAD = Math.PI / 180, sudut = a => Math.atan2(Math.sin(a), Math.cos(a)), jepit = (v, a, b) => Math.min(b, Math.max(a, v)), diam = m => m.v === 0;
const HIDUNG = K.L + K.depan, km = v => Math.round(v * 3.6) + ' km/jam';
const setempatEkor = (R, m) => { const [x, y] = R.dari(...m.titikEkor(-m.L2, 0)); return { x, y, t: sudut(m.ekor.t - R.t0) }; };  // tengah gandar ekor
const pojokDi = (R, m) => [m.pojokEkor(), m.pojok()].map(b => b.map(p => R.dari(...p)));
// bagian yang paling jauh keluar kotak, atau null kalau seluruh truk di dalam
const NAMA = { x0: 'buntut ekor', y0: 'sisi kanan', y1: 'sisi kiri' };
const keluar = (B, x0, y0, y1) => { let o = null, m = .005; B.forEach((P, b) => P.forEach(([x, y]) => { for (const [k, d] of [['x0', x0 - x], ['y0', y0 - y], ['y1', y - y1]]) if (d > m) { m = d; o = { d, k, nama: k === 'x0' ? NAMA.x0 : (b ? 'Kepala' : 'Ekor') + ' di ' + NAMA[k] }; } })); return o; };
// denah di kartu hasil: petaknya tegak, hidung truk ke atas
const denah = (B, x0, y0, y1) => ({ p: [-y1, x0, -y0, 0], buka: 'atas', k: 17, badan: B.map(P => P.map(([x, y]) => [-y, x])) });

// ---------- pemandu mundur: bengkok yang diinginkan menurut letak ekor, lalu tombol mana yang harus ditekan
// Setir ke kanan membuat bengkok bertambah (kepala lebih ke kiri daripada ekor), dan buntut ekor pergi ke kiri
const lurus = (y, q) => jepit(q - jepit(y / 6, -.15, .15), -.25, .25), lurusLapang = (y, q) => jepit((q - jepit(y / 5, -.45, .45)) * 1.6, -.5, .5);  // jalan sempit: pelan-pelan, simpang yang lapang: lebih berani
const busur = (y, q, r, g) => jepit((Math.abs(y) < r + 1.5 ? g * Math.asin(5.19 / r) * Math.min(1, .15 + Math.abs(q) / .75) : 0) + (q - g * (Math.abs(y) >= r ? Math.PI / 2 : Math.acos(1 - Math.abs(y) / r))) * 1.8, -.75, .75);
export const JARI = { a: .7, b: .2 };  // HP: detik dari petunjuk berganti sampai jari lepas, dan detik per putaran untuk setirnya pulang ke posisi menahan. Setir yang sudah dilepas pulang sendiri, jadi cuma sisa jalannya yang dihitung
function pemandu(besar = 2.5, kecil = .5, lama = .25) { let k = 0, sejak = -9; return (mau, m, t) => { const e = (mau - m.bengkok - (m.kepala.w - m.ekor.w) * (m.auto ? .75 : (m.jari ? JARI.a : Math.max(0, m.tLepas)) + JARI.b * Math.abs(m.s - setirTahan(m)))) / RAD, baru = Math.abs(e) > besar ? Math.sign(e) : k && Math.sign(e) === k && Math.abs(e) > kecil ? k : 0; if (baru !== k && t - sejak > lama) { k = baru; sejak = t; } return k; }; }
const LURUSKAN = [{ teks: 'Pas. Lepas setir, mundur terus', papan: ['Pas. Mundur terus, setir lurus', 'Tahan [S], setir dilepas'], tombol: 'Tahan [S], setir dilepas' }, { teks: 'Ekor lari ke kanan, putar ke kanan', tombol: 'Tahan [S] dan [D]' }, { teks: 'Ekor lari ke kiri, putar ke kiri', tombol: 'Tahan [S] dan [A]' }];
// posisi akhirnya belum pas: maju beberapa meter sambil kembali ke tengah, lalu mundur lagi
function perbaikan() { let x0 = null; return { get nyala() { return x0 !== null; }, mulai(x) { x0 ??= x; }, lihat(R, m, jauh) { if (x0 === null) return null; const [x] = R.dari(m.x, m.y); if (x - x0 > jauh) { x0 = null; return null; } return { teks: 'Maju lurus, lalu coba mundur lagi', tombol: 'Tahan [W], setir dilepas' }; } }; }
// setir yang mengikuti satu garis lurus: y = samping gandar depan dari garis, q = arah terhadap garis
const ikut = (y, q, m, maks = 1.9) => jepit((jepit(-y / 5, -.32, .32) - q) * 2.6 - m.w * .5, -maks, maks);
const ikutTengah = R => (m, mau) => mau ? null : ikut(R.dari(...m.titik(K.L, 0))[1], sudut(m.t - R.t0), m);
const MELIPAT = { teks: 'Terlalu bengkok, maju dulu', tombol: 'Tahan [W], setir dilepas' }, KE_R = { teks: 'Injak rem, lalu pindah ke R', papan: ['Mundur pelan', 'Tahan [S]'] }, KE_D = { teks: 'Injak rem, lalu pindah ke D', papan: ['Maju pelan', 'Tahan [W]'] };
// catatan yang dipakai semua latihan: laju, bengkok, dan ban yang naik kanstin
function catatan() { const c = { cepat: 0, bengkok: 0, naik: 0, ekorNaik: 0, x: [0, 0] }; return Object.assign(c, { lihat(m) { c.cepat = Math.max(c.cepat, Math.abs(m.v)); c.bengkok = Math.max(c.bengkok, Math.abs(m.bengkok)); const a = m.naik > 0, b = m.roda.some((r, i) => r.b === m.ekor && m.naikRoda[i]); if (a && !c.x[0]) c.naik++; if (b && !c.x[1]) c.ekorNaik++; c.x = [a, b]; } }); }

// maju mengikuti satu garis lurus: 1 = ke kiri, -1 = ke kanan, 0 = sudah pas. Arahnya ditaksir sedikit ke depan, karena jari dan setirnya terlambat
function pelurus(besar, kecil, lama) { let k = 0, sejak = -9; return (R, m, t, tepi = .3) => { const y = R.dari(...m.titik(K.L, 0))[1], q = sudut(m.t - R.t0) + m.v * Math.tan(m.delta) / K.L * 2, e = jepit(-y / 7, -tepi, tepi) - q, baru = Math.abs(e) > besar ? Math.sign(e) : k && Math.sign(e) === k && Math.abs(e) > kecil ? k : 0; if (baru !== k && t - sejak > lama) { k = baru; sejak = t; } return k; }; }
// garis berhenti: waktunya mengerem dihitung dari laju, sudah termasuk kaki dan rem angin yang terlambat. d = hidung ke garis, negatif = belum sampai. turun = detik tambahan kalau garisnya di jalan menurun
function waktunyaRem(turun = 0) { let rem = false; return (m, d) => rem = m.v > .35 && (rem || d > -(1 + m.v * .85 + m.v * m.v / 7 + turun * m.v)); }  // sekali disuruh berhenti, tetap sampai hampir berhenti
const DI_SINI = { fase: 4, teks: 'Berhenti di sini', tombol: 'Lepas semua tombol' };
// laju yang aman di depan rute: paling besar 0,16 g ke samping, dan rem halus 1 m/s2 sampai ke tikungannya
function lajuAman(J) { const n = J.length, V = J.map((b, i) => { const a = J[Math.max(0, i - 2)], c = J[Math.min(n - 1, i + 2)], j = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), l = 2 * Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (j(a, b) * j(b, c) * j(a, c) || 1); return Math.sqrt(.16 * 9.81 / Math.max(l, 1 / 60)); }); let cepat = false;
  return (i, v) => { let aman = 99, d = 0; for (let k = i; k < Math.min(n, i + 14); k++) { if (k > i) d += Math.hypot(J[k][0] - J[k - 1][0], J[k][1] - J[k - 1][1]); aman = Math.min(aman, Math.sqrt(V[k] ** 2 + 2 * d)); } return cepat = v > aman + (cepat ? -.4 : .5); }; }

// ---------- 1. belok siku: dari gerbang asrama ke jalan timur. Ekor memotong ke dalam, jadi ambil kiri dulu dan belok belakangan
export const RUTE_BELOK = (() => { const L = [], y = x => { const q = jepit((x + 18) / 8, 0, 1); return -13.6 + 2.4 * q * q * (3 - 2 * q); }; for (let x = -52; x < -8.6; x += 2) L.push([x, y(x)]); for (let a = 0; a <= 90; a += 18) L.push([-8.5 + 6.5 * Math.sin(a * RAD), -18 + 6.5 * Math.cos(a * RAD)]); for (let v = -20; v >= -46; v -= 2) L.push([-2.1, v]); return L; })();
// Lima perintah besar: maju, ambil kiri, lurus lagi, belok kanan, luruskan. Kalau setirnya dilepas truk tetap di jalurnya sendiri (tuntun), jadi yang dilatih kapan mulai membelok
const JALUR_KIRI = -11.2;
function belok() {
  const R = rangka(-2.1, -45, -90 * RAD), c = catatan(), rem = waktunyaRem(.3), betul = pelurus(.35, .1, 1.5); let f = 0, dekat = Infinity, sejak = 0, kiri = false, cepat = null;
  const tuntun = (m, mau, jari = null) => { const [x, y] = m.titik(K.L, 0), q = sudut(m.t), [, v] = R.dari(x, y), p = sudut(m.t - R.t0);
    if (jari !== null) return f === 2 && jari > 0 ? Math.min(jari, ikut(y - JALUR_KIRI, q, m)) : f >= 3 && jari < 0 && Math.abs(p) < .3 ? Math.max(jari, ikut(v, p, m)) : null;   // jari di setir HP: hanya ditahan supaya tidak kebablasan
    if (f >= 3) return Math.abs(p) > (mau < 0 ? .3 : .9) || mau > 0 ? null : ikut(v, p, m);   // ekornya sudah menghadap ke timur: D yang telat dilepas tidak lagi membelokkan truk
    if (f === 2) return mau > 0 ? ikut(y - JALUR_KIRI, q, m) : mau < 0 ? null : ikut(y - jepit(y, -13.6, JALUR_KIRI), q, m);
    return mau ? null : ikut(y + 13.6, q, m); };
  return { mulai: [-50, -13.6, 0], batas: 3, gigi: 'P', kamera: 'belakang', total: 4, rute: RUTE_BELOK, garis: [[R.ke(0, -1.9), R.ke(0, 1.9)]],
    perbarui(m, t, peta) {
      c.lihat(m); const [hx, hy] = m.titik(HIDUNG, 0), [d] = R.dari(hx, hy), putar = -sudut(m.t) / RAD, f0 = f; m.tuntun = tuntun; m.batas = jepit(3 - (hx + 38) * .07, 1.9, 3);
      if (f === 0 && m.gigi === 'D') f = 1; if (f === 1 && hx > -20) f = 2; if (f === 2 && hx > (m.auto ? -5 : -4.2)) f = 3; if (f >= 2 && f < 4 && putar > 90 - (10 + 22 * Math.abs(m.v) * .55)) f = 4; if (f !== f0) sejak = t;
      // jarak ban ekor sisi kanan ke kanstin, selama membelok
      if (peta && f >= 2 && Math.abs(m.bengkok) > 6 * RAD) for (const g of m.E.gandar) for (let s = 0; s < 2.5; s += .05) if (peta.petak(...m.titikEkor(-g, -(m.E.jejak / 2 + .26 + s)))) { dekat = Math.min(dekat, s); break; }
      if (f === 4 && diam(m) && d > -3) { const ok = d <= 0 && !c.ekorNaik && !c.naik, mepet = dekat < .3; return { fase: 4, selesai: { lulus: ok, judul: c.ekorNaik ? 'Ban ekor naik trotoar' : c.naik ? 'Ban naik trotoar' : d > 0 ? 'Kelewatan garis' : mepet ? 'Lewat, tapi mepet sekali' : 'Ekornya lewat dengan aman', baris: [['Ban ekor ke trotoar', dekat < .05 ? 'kurang dari 5 cm' : dekat < 2.5 ? cm(dekat) : 'lebih dari 2,5 m'], ['Paling bengkok', derajat(c.bengkok)], ['Paling cepat', km(c.cepat)], ['Waktu', detik(t)]],
        saran: c.ekorNaik ? 'Maju lebih jauh sebelum membelok. Ban ekor selalu memotong ke dalam.' : c.naik ? 'Ban depan melebar terlalu jauh. Mulai belok sedikit lebih awal.' : d > 0 ? 'Mulai mengerem lebih awal. Rem truk terlambat hampir setengah detik.' : mepet ? 'Ambil kiri lebih lebar sebelum membelok.' : 'Jaraknya sudah aman.' } }; }
      if (m.gigi === 'P') return { fase: 1, ...KE_D };
      if (f === 4 && d > -3 && m.v < .35) return DI_SINI; if (f === 4 && diam(m)) return { fase: 4, teks: 'Maju sedikit lagi', tombol: 'Tahan [W]' };
      // sekali muncul, peringatannya tinggal paling sedikit sedetik dan sampai lajunya turun jelas
      const batas = m.batas + (f < 2 ? .7 : .5); if (f < 4 && m.v > batas) cepat ??= t; else if (cepat !== null && t - cepat > 1 && m.v < batas - .42) cepat = null;
      if (f < 4 && cepat !== null) return { fase: Math.max(1, f), teks: 'Terlalu cepat, rem dulu', tombol: 'Tahan [S] sebentar' };
      if (f === 3) return { fase: 3, teks: 'Sekarang belok kanan', tombol: 'Tahan [W] dan [D]' };
      if (f === 4 && rem(m, d)) return { fase: 4, teks: 'Berhenti sebelum garis kuning', tombol: 'Tahan [S]' };
      if (f < 2) return { fase: 1, teks: 'Maju lurus lewat gerbang', tombol: 'Tahan [W]' };
      if (f === 2) { const [, y] = m.titik(K.L, 0), v = y + (m.auto ? .3 : Math.sin(m.t + m.v * Math.tan(m.delta) / K.L * (.4 + Math.abs(m.s) * .45)) * (m.v * (.4 + Math.abs(m.s) * .4) + 3)); if (v > JALUR_KIRI - .3) kiri = true; return kiri ? { fase: 2, teks: 'Lurus lagi, jangan belok dulu', tombol: 'Tahan [W], setir dilepas' } : { fase: 2, teks: 'Ambil kiri dulu, setengah putaran', papan: ['Ambil kiri dulu', 'Tahan [W] dan [A]'] }; }
      const k = t - sejak < 1.5 ? 0 : betul(R, m, t); return { fase: 4, ...[{ teks: 'Luruskan setir, maju terus', tombol: 'Tahan [W], setir dilepas' }, { teks: 'Balas setir ke kiri', tombol: 'Tahan [W] dan [A]' }, { teks: 'Ke kanan sedikit lagi', tombol: 'Tahan [W] dan [D]' }].at(k) };
    } };
}

// ---------- 2. mundur lurus 24 m di jalan asrama. Mulainya sengaja sedikit bengkok
const LEBAR = 1.65;
function mundurLurus() {
  const R = rangka(-85.4, -13.4, 0), P = -13, pandu = pemandu(), c = catatan(), betul = perbaikan(), tengah = ikutTengah(R); let salah = '', f = 0, melenceng = 0, maju = 0, arah = '';
  return { mulai: [...R.ke(P + 5.95 + 24, -.3), 0], bengkok: 3 * RAD, batas: 1.7, gigi: 'P', kamera: 'belakang', tunduk: .22, jauh: 13, sudutKamera: { a: 60 * RAD, d: 22, t: 1.05 }, tatap: [-5, 0], rangka: R, total: 4, mundur: true, petak: kotak(R, P, -LEBAR, 0, LEBAR), kerucut: [[P, -LEBAR - .35], [P, LEBAR + .35], [0, -LEBAR - .35], [0, LEBAR + .35]].map(p => R.ke(...p)), jatuh: 0, utuh: true, senggol() { this.jatuh++; },
    perbarui(m, t) {
      c.lihat(m); const q = setempatEkor(R, m), B = pojokDi(R, m), luar = keluar(B, P, -LEBAR, LEBAR), buntut = B[0][2][0]; if (m.v > .15 && arah !== 'D') { if (f) maju++; arah = 'D'; } else if (m.v < -.15) arah = 'R'; if (f) melenceng = Math.max(melenceng, Math.abs(q.y));
      if (f === 0 && m.v < -.1) f = 1; if (f === 1 && buntut < 6) f = 2; if (f === 2 && buntut < P + 4) f = 3; if (f === 3 && buntut > P + 7) f = 2;
      if (m.gigi === 'P' && diam(m) && f > 1 && buntut < P + 2.6) { const depan = Math.max(...B[1].map(p => p[0])); if (!luar && depan < .1) { const y = B.flat().map(p => p[1]), kiri = LEBAR - Math.max(...y), kanan = LEBAR + Math.min(...y), ok = !this.jatuh; return { fase: 4, selesai: { lulus: ok, judul: ok ? maju ? 'Masuk, dengan maju memperbaiki' : 'Lurus, sekali mundur' : 'Kerucut tersenggol', baris: [['Sisa kiri', cm(kiri)], ['Sisa kanan', cm(kanan)], ['Ke garis belakang', cm(buntut - P)], ['Miring', derajat(q.t)], ['Paling melenceng', cm(melenceng)], ['Waktu', detik(t)]], saran: melenceng > .8 ? 'Betulkan waktu ekornya baru sedikit lari. Makin lama ditunggu makin susah.' : c.bengkok > 25 * RAD ? 'Koreksinya terlalu besar. Ketuk saja, lalu lihat ekornya.' : 'Rapi. Koreksi kecil dan awal memang kuncinya.', denah: denah(B, P, -LEBAR, LEBAR) } }; }
        if (luar && !betul.nyala) { if (luar.k === 'x0') return { fase: 4, teks: 'Buntut lewat garis, maju sedikit', tombol: 'Tahan [W]' }; betul.mulai(R.dari(m.x, m.y)[0]); salah = `${luar.nama} masih keluar ${cm(luar.d)}. `; } }
      { const h = betul.lihat(R, m, 8); m.tuntun = h ? tengah : null; if (h) return { fase: 4, ...h, ...(m.v < .2 ? { teks: salah + 'Maju dulu' } : {}) }; }
      if (m.gigi === 'P') return { fase: Math.max(1, f), ...KE_R, ...(f ? {} : { papan: ['Mundur 24 m ke antara kerucut', 'Tahan [S]'] }) };
      if (Math.abs(m.bengkok) > 48 * RAD || m.gigi === 'D' && Math.abs(m.bengkok) > 8 * RAD) return { fase: f || 1, ...MELIPAT };
      if (buntut < P + 1.7) return Math.abs(m.v) < .05 ? { fase: 4, teks: 'Pindah ke P', papan: ['Berhenti sebentar', 'Lepas semua tombol'], tombol: '' } : { fase: 4, teks: 'Berhenti sebelum garis', tombol: 'Lepas semua tombol' };
      return { fase: Math.max(1, f + (f > 1)), ...LURUSKAN.at(pandu(lurus(q.y, q.t), m, t)) };
    } };
}

// ---------- 3. mundur masuk petak 3,5 m di sisi sopir: truk lewat dulu, lalu ekornya masuk ke kanan
export const PETAK_TRUK = { x: -12.4, y: -12.7, P: 13, W: 1.75, r: 7.8, jalan: -1.7 };
function mundurMasuk() {
  const D = PETAK_TRUK, R = rangka(D.x, D.y, 0), W = D.W, P = -D.P, pandu = pemandu(6, 1.5, .8), c = catatan(), betul = perbaikan(), tengah = ikutTengah(R), X = D.jalan, ZONA = [-37.4, -39.2], Y = ZONA[1] - D.y; let salah = '', f = 0, maju = 0, arah = '', luruskan = false;
  // jalur hijau: letak tengah gandar ekor yang ideal, lurus lalu seperempat lingkaran
  const jalur = []; for (let y = -32; y < D.y - D.r; y += 1) jalur.push([X, y]); for (let a = 0; a <= 90; a += 6) jalur.push([X - D.r + D.r * Math.cos(a * RAD), D.y - D.r + D.r * Math.sin(a * RAD)]); jalur.push([D.x - 2, D.y]);
  return { mulai: [X, -25, -90 * RAD], batas: 1.7, gigi: 'P', kamera: 'belakang', sudutKamera: { a: 118 * RAD, d: 19, t: .72 }, tatap: [4, -6], rangka: R, total: 4, petak: kotak(R, P, -W, 0, W), zona: [[X - 1.5, ZONA[0]], [X + 1.5, ZONA[0]], [X + 1.5, ZONA[1]], [X - 1.5, ZONA[1]]], pandu: jalur,
    kerucut: [[P, -W - .55], [P, W + .55], [P / 2, -W - .55], [P / 2, W + .55], [0, -W - 1.1], [0, W + .8]].map(p => R.ke(...p)), jatuh: 0, utuh: true, senggol() { this.jatuh++; },
    perbarui(m, t) {
      c.lihat(m); const q = setempatEkor(R, m), B = pojokDi(R, m), luar = keluar(B, P, -W, W), buntut = Math.min(...B[0].map(p => p[0])); if (m.v > .15 && arah !== 'D') { if (f > 1) maju++; arah = 'D'; } else if (m.v < -.15) arah = 'R';
      const pas = m.y < ZONA[0] + .4 && m.y > Y + D.y - .3; if (f === 0 && diam(m) && pas) f = 1; if (f === 1 && m.v < -.1) f = 2; if (f === 0 && m.v < -.3 && m.y < -33) f = 2; if (Math.abs(q.t) < .4 && Math.abs(q.y) < 2) luruskan = true; else if (Math.abs(q.t) > .7) luruskan = false; if (f === 2 && luruskan) f = 3; if (f === 3 && !luruskan) f = 2;
      if (m.gigi === 'P' && diam(m) && buntut < P + 2.6 && f > 1) { const depan = Math.max(...B[1].map(p => p[0])); if (!luar && depan < .1) { const y = B.flat().map(p => p[1]), kiri = W - Math.max(...y), kanan = W + Math.min(...y), ok = !this.jatuh; return { fase: 4, selesai: { lulus: ok, judul: ok ? maju ? `Masuk, ${maju} kali maju` : 'Masuk, sekali mundur' : 'Kerucut tersenggol', baris: [['Sisa kiri', cm(kiri)], ['Sisa kanan', cm(kanan)], ['Ke garis belakang', cm(buntut - P)], ['Miring', derajat(q.t)], ['Paling bengkok', derajat(c.bengkok)], ['Waktu', detik(t)]], saran: !ok ? 'Beri jarak lebih dari kerucut sebelum ekornya masuk.' : Math.abs(kiri - kanan) > .8 ? `Masih mepet ke ${kiri < kanan ? 'kiri' : 'kanan'}. Mulai menyiku sedikit lebih ${kiri < kanan ? 'awal' : 'lambat'}.` : 'Posisinya sudah di tengah.', denah: denah(B, P, -W, W) } }; }
        if (luar && !betul.nyala) { if (luar.k === 'x0') return { fase: 4, teks: 'Buntut lewat garis, maju sedikit', tombol: 'Tahan [W]' }; betul.mulai(R.dari(m.x, m.y)[0]); salah = `${luar.nama} masih keluar ${cm(luar.d)}. `; } }
      { const h = betul.lihat(R, m, 8); m.tuntun = h ? tengah : null; if (h) return { fase: 4, ...h, ...(m.v < .2 ? { teks: salah + 'Maju dulu' } : {}) }; }
      m.tujuan = f === 3 ? lurusLapang(q.y, q.t) : f === 2 ? busur(q.y, q.t, D.r, -1) : null;
      if (f === 0) return m.gigi === 'P' ? { fase: 1, ...KE_D } : m.y < Y + D.y - .3 ? { fase: 1, teks: 'Kelewatan, mundur sedikit', tombol: 'Tahan [S]' } : { fase: 1, ...(m.y < ZONA[0] + .2 + m.v * 1.1 ? { teks: 'Berhenti di tanda hijau', tombol: 'Lepas semua tombol' } : { teks: 'Maju, ban belakang kepala berhenti di hijau', tombol: 'Tahan [W]' }) };
      if (m.gigi === 'P') return { fase: Math.max(2, f), ...KE_R };
      if (Math.abs(m.bengkok) > 62 * RAD || m.gigi === 'D' && Math.abs(m.bengkok) > 12 * RAD) return { fase: f, ...MELIPAT };
      if (f === 3 && buntut < P + 1.7) return Math.abs(m.v) < .05 ? { fase: 4, teks: 'Pindah ke P', papan: ['Berhenti sebentar', 'Lepas semua tombol'], tombol: '' } : { fase: 4, teks: 'Berhenti sebelum garis', tombol: 'Lepas semua tombol' };
      if (f === 3) return { fase: buntut < -4 ? 4 : 3, ...LURUSKAN.at(pandu(m.tujuan, m, t)) };
      if (!betul.nyala && q.x < 1 && (Math.abs(q.y) > 1.1 || Math.abs(q.t) > .5) && m.v < .02) { salah = `Ekornya terlalu ke ${q.y > 0 ? 'kiri' : 'kanan'}. `; betul.mulai(R.dari(m.x, m.y)[0]); luruskan = true; }  // sudah di mulut petak tapi meleset
      const k = pandu(m.tujuan, m, t), belum = q.y < -D.r - 1.5;
      if (belum) return { fase: 2, ...(k ? LURUSKAN.at(k) : { teks: 'Mundur lurus sampai jalurnya belok', tombol: 'Tahan [S], setir dilepas' }) };
      return { fase: Math.abs(q.t) > 50 * RAD ? 2 : 3, ...[{ teks: 'Pas. Lepas setir, ikuti jalur hijau', papan: ['Pas. Mundur ikuti jalur hijau', 'Tahan [S], setir dilepas'], tombol: 'Tahan [S], setir dilepas' }, { teks: 'Balas setir ke kanan', tombol: 'Tahan [S] dan [D]' }, { teks: `Setir ke kiri ${Math.abs(m.bengkok) > 12 * RAD ? 'setengah' : 'satu'} putaran`, papan: ['Setir ke kiri, ekor masuk ke kanan', 'Tahan [S] dan [A]'], tombol: 'Tahan [S] dan [A]' }].at(k) };
    } };
}

// ---------- 4. keliling TULT dengan truk. Rutenya sama dengan mobil
const asal = id => LATIHAN.find(l => l.id === id).buat();
function keliling() {
  const L = asal('keliling'), J = L.rute.slice(4) /* ekornya 12 m, jadi mulainya lebih jauh dari pembatas di depan basemen */, n = J.length, a = J[n - 2], b = J[n - 1], R = rangka(...b, Math.atan2(b[1] - a[1], b[0] - a[0])), c = catatan(), terlaluCepat = lajuAman(J), rem = waktunyaRem(); let i = 0;
  return { mulai: [...J[0], Math.atan2(J[1][1] - J[0][1], J[1][0] - J[0][0])], gigi: 'P', kamera: 'belakang', total: 4, rute: J, garis: L.garis,
    perbarui(m, t) {
      c.lihat(m); const [x, y] = m.titik(K.L, 0), [d] = R.dari(...m.titik(HIDUNG, 0)); while (i < n - 1 && Math.hypot(J[i][0] - x, J[i][1] - y) < 7) i++;
      if (i === n - 1 && diam(m) && d > -3) { const ok = d <= 0 && !c.naik; return { fase: 4, selesai: { lulus: ok, judul: d > 0 ? 'Kelewatan garis' : c.naik ? 'Sampai, tapi ban naik trotoar' : 'Sampai di depan tangga', baris: [['Jarak', panjangRute(J)], ['Ban naik trotoar', c.naik + ' kali'], ['Paling bengkok', derajat(c.bengkok)], ['Paling cepat', km(c.cepat)], ['Waktu', detik(t)]], saran: d > 0 ? 'Mulai mengerem lebih awal. Rem truk terlambat hampir setengah detik.' : c.naik ? 'Lewat agak ke luar waktu menikung, karena ekornya memotong ke dalam.' : c.cepat * 3.6 > 22 ? 'Truk bermuatan cukup 20 km/jam di kampus. Coba lebih pelan.' : 'Kecepatannya sudah aman.' } }; }
      if (m.gigi === 'P') return { fase: 1, ...KE_D };
      if (i > n * .9 && d > -40) { if (d > -3 && m.v < .35) return DI_SINI; if (diam(m)) return { fase: 4, teks: 'Maju sedikit lagi', tombol: 'Tahan [W]' }; if (rem(m, d)) return { fase: 4, teks: 'Berhenti di garis kuning', tombol: 'Tahan [S]' }; }
      if (terlaluCepat(i, m.v)) return { fase: Math.min(4, 1 + Math.floor(i / n * 4)), teks: 'Terlalu cepat, rem sebelum menikung', tombol: 'Tahan [S] sebentar' };
      { const [p, r] = [J[Math.max(0, i - 1)], J[i]], w = Math.atan2(r[1] - y, r[0] - x) - m.t, a = Math.atan2(Math.sin(w), Math.cos(w)), l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, geser = ((r[0] - p[0]) * (y - p[1]) - (r[1] - p[1]) * (x - p[0])) / l, fase = Math.min(4, 1 + Math.floor(i / n * 4));  // melenceng dari panah: kiri positif
        if (Math.abs(a) > 1.7) return { fase, teks: 'Salah arah, ikuti panah di jalan', tombol: '[S] mundur, [A] [D] setir' };
        if (m.v > .3 && (Math.abs(geser) > 1.6 || Math.abs(a) > .5) && a * m.s < .15 && Math.abs(a) > .12) return a > 0 ? { fase, teks: 'Belok kiri sekarang', tombol: 'Tahan [A]' } : { fase, teks: 'Belok kanan sekarang', tombol: 'Tahan [D]' }; }
      return i < n * .38 ? { fase: 1, teks: 'Ikuti panah, belok pelan ke kiri', tombol: '[W] gas, [A] kiri, [D] kanan' } : i < n * .62 ? { fase: 2, teks: 'Jaga jarak ekor dari pinggir dalam', tombol: '[W] gas, [A] kiri, [D] kanan' } : i < n * .8 ? { fase: 3, teks: 'Pelan, jalannya menikung ke kiri', tombol: 'Lepas [W] sebelum belok, [A] kiri' } : { fase: 4, teks: 'Garis kuning ada di depan', tombol: '[W] gas, [A] kiri, [D] kanan' };
    } };
}
function bebas() { const L = asal('bebas'), dulu = L.perbarui; return { ...L, perbarui(m, t) { const h = { ...dulu.call(L, m, t), tombol: '[W] maju, [S] mundur, [A] [D] setir' }; if (m.gigi === 'P' && !h.sepi) return { ...h, papan: ['Jalan bebas', h.tombol] }; return m.gigi === 'R' && Math.abs(m.bengkok) > 55 * RAD ? { fase: 0, ...MELIPAT } : h; } }; }

export const LATIHAN_TRUK = [
  { id: 'truk-belok', kelompok: 'dasar', nama: 'Belok siku', tempat: 'Tanpa naik trotoar', pin: [-20, -13.6], buat: belok },
  { id: 'truk-lurus', kelompok: 'parkir', nama: 'Mundur lurus', tempat: '24 meter, ekornya lurus', pin: [-82, -13.6], buat: mundurLurus },
  { id: 'truk-petak', kelompok: 'parkir', nama: 'Mundur masuk petak', tempat: 'Ekornya masuk petak', pin: [-2, -30], buat: mundurMasuk },
  { id: 'truk-keliling', kelompok: 'dasar', nama: 'Keliling menara', tempat: 'Satu putaran penuh', pin: [70, 42], buat: keliling },
  { id: 'truk-bebas', nama: 'Jalan bebas', tempat: 'Ke mana saja, tanpa nilai', pin: [-28, 8], buat: bebas },
];
// petunjuknya sudah ditulis untuk keyboard, jadi tidak perlu dicari lagi di untukPapan()
// di HP truk yang bengkok tidak kuat merayap sendiri: petunjuknya minta gas kalau sudah berhenti lebih dari sedetik tanpa diinjak remnya
// giginya tidak cocok dengan perintahnya (disuruh mundur padahal masih D): di HP tuasnya dulu yang disebut. Keyboard pindah sendiri
const harusGigi = (h, m) => { const mau = m.auto || m.gigi === 'P' || h.selesai ? null : /^Tahan \[W\]/.test(h.tombol) ? 'D' : /^Tahan \[S\]/.test(h.tombol) && !/^Berhenti|^Terlalu cepat/.test(h.teks) ? 'R' : null; return !mau || mau === m.gigi ? h : { ...h, teks: /, maju dulu$/.test(h.teks) ? h.teks.replace('maju dulu', 'pindah ke D') : 'Injak rem, lalu pindah ke ' + mau }; };
for (const l of LATIHAN_TRUK) { const buat = l.buat; l.buat = () => { const L = buat(), dulu = L.perbarui; let sejak = null; L.perbarui = function (...a) { const h = harusGigi(dulu.apply(this, a), a[0]), [m, t] = a; if (Math.abs(m.v) > .06 || !/[RD]/.test(m.gigi) || m.kaki > .05 || m.tekanan > .05 || m.auto && m.gas < .3) sejak = null; else sejak ??= t; const lama = sejak === null || h.selesai || /^Pindah|^Berhenti/.test(h.teks) ? 0 : t - sejak;
  const s = m.sentuhan; if (s && t - s.t < .6 && m.gas > .3 && Math.abs(m.v) < .3) { const apa = s.bagian === 'ekor' ? 'Ekor' : 'Kepala', maju = m.gigi === 'R'; return { ...h, teks: `${apa} kena benda, ${maju ? 'maju' : 'mundur'} dulu`, papan: [`${apa} kena benda, ${maju ? 'maju' : 'mundur'} dulu`, maju ? 'Tahan [W]' : 'Tahan [S]'] }; }
  if (lama > 1.5 && m.gas > .6) return { ...h, ...(m.gigi === 'R' ? { teks: 'Bannya tertahan, maju dulu', papan: ['Bannya tertahan, maju dulu', 'Tahan [W]'] } : { teks: 'Bannya tertahan, mundur dulu', papan: ['Bannya tertahan, mundur dulu', 'Tahan [S]'] }) }; if (lama > 1 && !m.auto) return { ...h, teks: 'Truknya berat, injak gas sedikit' }; return h.papan || h.selesai ? h : { ...h, papan: [h.teks, h.tombol] }; }; return L; }; }
export const GAGAL_TRUK = { mobil: ['Kena mobil lain', 'Lihat kedua spion. Ekor memotong ke dalam waktu belok, dan kepala melebar ke luar.'], benda: ['Kena benda di pinggir', 'Beri jarak lebih dari pinggir.'], terguling: ['Truknya terguling', 'Muatannya tinggi dan berat. Pelan dulu sebelum menikung.'] };

// saran di kartu menurut bagian yang kena dan arah jalannya. n = { jenis, bagian, mundur }
export const saranTruk = n => n.jenis === 'terguling' ? GAGAL_TRUK.terguling[1] : n.mundur ? 'Mundurnya lebih pelan. Begitu ragu, maju dulu untuk memperbaiki.' : n.bagian === 'ekor' ? 'Ekor memotong ke dalam waktu belok. Mulai beloknya sedikit lebih lambat.' : 'Kepala melebar ke luar waktu belok. Pelan dulu, dan belok sedikit lebih awal.';
