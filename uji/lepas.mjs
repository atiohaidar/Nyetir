// Setir dilepas = seperti mobil asli: langsung bergerak, makin kencang makin cepat, diam waktu berhenti, dan membalas selip sendiri. Jalankan: node uji/lepas.mjs
import { Mobil, ATUR, MENTOK, UKURAN as U, LANGKAH as H, lepasSetir } from '../js/gerak.js'; import { Tabrakan } from '../js/tabrak.js';
let gagal = 0; const lapor = (n, ok, isi) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', isi); }, f = (v, n = 2) => v.toFixed(n), G = 180 / Math.PI, P = ATUR.putaran, jepit = (v, a, b) => Math.min(b, Math.max(a, v));
// jari menahan setir s0 selama 0,35 detik di laju tetap, lalu dilepas. Hasil: R = letak setir tiap langkah
const lepas = (km, s0, lama = 6, i = {}, jaga = true) => { const m = new Mobil(0, 0, 0, km < 0 ? 'R' : 'D'), R = []; m.no = km < 25 ? 0 : km < 55 ? 1 : km < 90 ? 2 : 3; m.v = km / 3.6; for (let t = 0; t < .35; t += H) { m.satu(H, { setir: s0 * Math.min(1, t / .15), jari: true }); if (jaga) m.v = km / 3.6; } s0 = m.s; for (let t = 0; t < lama; t += H) { m.satu(H, i); if (jaga) m.v = km / 3.6; R.push(m.s * Math.sign(s0)); } return { m, R, s0: Math.abs(s0) }; };
const kapan = (R, cek) => { const k = R.findIndex(cek); return k < 0 ? Infinity : (k + 1) * H; }, mulai = q => kapan(q.R, s => q.s0 - s >= 2 / 360), separuh = q => kapan(q.R, s => s < q.s0 / 2), lurus = q => kapan(q.R, s => s < 10 / 360), waktu = v => Number.isFinite(v) ? f(v) : 'tidak';
// ayunan = berapa kali setir berpindah sisi lebih dari `lebar` derajat
const ayunan = (R, lebar = 5) => { let sisi = 1, n = 0; for (const s of R) if (s * sisi < -lebar / 360) { n++; sisi = -sisi; } return n; };

// ---------- jeda dan laju pulang
{ const h = []; let ok = true; for (const km of [20, 30, 50, 80, 120]) for (const s of [.1, .25, P / 2, P]) { const q = lepas(km, s, 1), a = q.s0 - q.R[0], b = mulai(q), batas = s < .2 ? .075 : .05; ok &&= a > 0 && b <= batas; h.push(b); } lapor('dilepas: bergerak di langkah pertama', ok, `bergeser 2° dalam ${f(Math.min(...h) * 1000, 0)} sampai ${f(Math.max(...h) * 1000, 0)} ms di 20 sampai 120 km/jam, dari 36° sampai mentok`); }
{ let loncat = 0; for (const km of [10, 30, 60, 120]) { const q = lepas(km, P, 2); let v0 = 0, s = q.s0; for (const r of q.R) { const v = (s - r) / H; loncat = Math.max(loncat, Math.abs(v - v0)); v0 = v; s = r; } } lapor('lajunya naik dari nol, tidak melompat', loncat < .6, `perubahan terbesar antar langkah ${f(loncat)} putaran per detik`); }
// 180° di 50 km/jam: ban depannya sudah habis, jadi separuh pertama tidak lebih cepat lagi (boleh selisih tiga langkah, 25 ms), tetapi lurusnya tetap jauh lebih dulu
for (const [n, s] of [['90°', .25], ['180°', .5]]) { const T = [5, 10, 20, 30, 50].map(km => lepas(km, s)), a = T.map(separuh), b = T.map(lurus); lapor(`makin kencang makin cepat pulang, dari ${n}`, a.every((v, k) => !k || v <= a[k - 1] + 3 * H) && b.every((v, k) => !k || v < b[k - 1] * .9), `5, 10, 20, 30, 50 km/jam: separuhnya ${a.map(waktu).join(', ')} dtk, lurus ${b.map(waktu).join(', ')} dtk`); }
{ const h = [P, -.6, .1].map(s => { const m = new Mobil(0, 0, 0, 'P'); m.s = s; for (let t = 0; t < 3; t += H) m.satu(H, {}); return m.s === s; }); const m = new Mobil(0, 0, 0, 'D'); m.s = P; for (let t = 0; t < 3; t += H) m.satu(H, { rem: 1 }); lapor('berhenti: diam di tempat', h.every(Boolean) && m.s === P, 'tidak bergeser sama sekali dalam 3 detik'); }
{ const h = [5, 10, 15, 20].map(km => [km, separuh(lepas(km, .5)), separuh(lepas(-km, .5))]); lapor('mundur lebih lemah dari maju, tetapi tetap pulang', h.every(([, a, b]) => b > a * 1.1 && b < 3), h.map(([k, a, b]) => `${k}: ${f(a)} lawan ${f(b)} dtk`).join('; ')); }
{ const a = lepas(40, .4, 2), b = lepas(40, -.4, 2); lapor('kiri dan kanan sama', a.R.every((s, k) => Math.abs(s - b.R[k]) < 1e-6), 'selisih di bawah sejuta putaran'); }

// ---------- tidak bergoyang, sampai laju tertinggi
{ const top = new Mobil(0, 0, 0, 'D'); for (let t = 0; t < 90; t += H) top.satu(H, { gas: 1 }); const maks = top.v * 3.6, h = []; let ok = true;
  for (const km of [5, 10, 20, 30, 40, 50, 70, 90, 120, 150, maks]) { const Q = [.03, .1, .25, .5, P].map(s => lepas(km, s, 8, { gas: .35 }, false)), n = Q.map(q => ayunan(q.R)), sisa = Math.max(...Q.map(q => Math.max(...q.R.slice(-240).map(Math.abs)) * 360)); ok &&= Math.max(...n) <= 2 && sisa < 5; h.push(`${f(km, 0)}: ${Math.max(...n)}x, sisa ${f(sisa, 1)}°`); }
  lapor('tidak bergoyang melewati lurus berulang-ulang', ok, h.join('; ')); }
{ // tikungan biasa (0,35 g): sedikit sekali lewatnya
  const h = [30, 50, 80, 120].map(km => { const v = km / 3.6, s = P * Math.tan(Math.atan(.35 * 9.81 * U.L / v ** 2) + .02) / Math.tan(MENTOK), q = lepas(km, s, 4); return [km, s * 360, -Math.min(...q.R) * 360]; }); lapor('tikungan biasa: lewat dari lurus hanya sedikit', h.every(([, s, l]) => l < Math.max(6, s * .3)), h.map(([k, s, l]) => `${k}: dari ${f(s, 0)}° lewat ${f(Math.max(0, l), 1)}°`).join('; ')); }

// ---------- selip dibalas sendiri
{ const h = []; let ok = true; for (const sisi of [1, -1]) for (const [v, b] of [[8, 25], [12, 20], [16, 15]]) { // ekor terbuang: badan mobil sudah miring b derajat dari arah jalannya, setir lurus, tangan lepas
    const m = new Mobil(0, 0, 0, 'D'); m.no = 1; m.v = v * Math.cos(b / G); m.vl = -sisi * v * Math.sin(b / G); m.w = sisi * .7; let balas = 0; for (let t = 0; t < .8; t += H) { m.satu(H, {}); balas = Math.max(balas, -sisi * m.s); } for (let t = 0; t < 4; t += H) m.satu(H, {}); ok &&= balas > .08 && Math.abs(m.w) < .03 && Math.abs(m.s) < .02; if (sisi > 0) h.push(`${f(v * 3.6, 0)} km/jam, ekor ${b}°: membalas ${f(balas * 360, 0)}°`); }
  lapor('ekor terbuang: setir membalas ke arah selipnya, lalu lurus lagi', ok, h.join('; ')); }

// ---------- dipegang lagi
{ let beda = 0, lanjut = 0, macet = 0; for (const km of [20, 50, 80]) { const m = new Mobil(0, 0, 0, 'D'); m.no = 1; m.v = km / 3.6; let s = 0, atas = 0; for (let n = 0; n < 6; n++) { // ganti pegangan: putar 0,3 detik, lepas 0,1 detik (roda kemudi meneruskan putarannya sebentar), sambung dari letaknya
      for (let k = 0; k < 36; k++) { s = jepit(s + 1.5 * H, -P, P); m.satu(H, { setir: s, jari: true }); beda = Math.max(beda, Math.abs(m.s - s)); m.v = km / 3.6; } atas = Math.max(atas, s); for (let k = 0; k < 12; k++) { m.satu(H, {}); lanjut = Math.max(lanjut, m.s - s); m.v = km / 3.6; } const a = m.s; m.satu(H, { setir: a, jari: true }); beda = Math.max(beda, Math.abs(m.s - a)); s = a; } if (atas < .9) macet++; } lapor('ganti pegangan cepat: sambung dari letaknya, tetap bisa diputar', beda === 0 && !macet && lanjut < .15, `selisih ${beda}, terus sendiri paling jauh ${f(lanjut * 360, 0)}°`); }

// ---------- dilepas selagi jari masih memutar: diteruskan, tidak berhenti dulu
const jentik = (km, dari, w, lama = .2) => { const m = new Mobil(0, 0, 0, km ? 'D' : 'P'); m.no = km < 25 ? 0 : 1; m.v = km / 3.6; for (let t = 0; t < .5; t += H) m.satu(H, { setir: dari * Math.min(1, t / .3), jari: true }); let s = m.s; for (let k = 1; k <= lama * 120 + .5; k++) { if (k % 2 === 0) s += w * 2 * H; m.satu(H, { setir: s, jari: true }); } return m; };
{ const T = []; let ok = true; for (const km of [5, 10, 20, 30, 60]) for (const w of [-1, -2, -2.5]) { const m = jentik(km, .8, w), s0 = m.s; let k = 0, pelan = Infinity; while (s0 - m.s < 2 / 360 && k < 60) { m.satu(H, {}); k++; } T.push(k * H); for (let n = 0; n < 12 && m.s > .1; n++) { const a = m.s; m.satu(H, {}); pelan = Math.min(pelan, (a - m.s) / H); } ok &&= k <= 3 && pelan > .1; } lapor('dilepas selagi jari memutar balik: diteruskan', ok, `bergeser 2° dalam ${f(Math.min(...T) * 1000, 0)} sampai ${f(Math.max(...T) * 1000, 0)} ms di 5 sampai 60 km/jam`); }
{ const m = jentik(0, .8, 2), s = m.s; for (let k = 0; k < 120; k++) m.satu(H, {}); const n = jentik(20, .8, 0), a = n.vTangan; lapor('dijentik waktu berhenti: tinggal di tempat; jari yang diam tidak menyimpan laju', m.s === s && Math.abs(a) < .02, `bergeser ${m.s - s}`); }
{ let laju = 0; for (const km of [20, 25, 30, 40, 60, 120]) for (const s of [.5, 1, P]) { const q = lepas(km, s, 2); let a = q.s0; for (const r of q.R) { laju = Math.max(laju, Math.abs(a - r) / H); a = r; } } lapor('pulangnya tidak lebih cepat dari tangan orang', laju <= 2.6, `paling cepat ${f(laju)} putaran per detik`); }

{ const h = [5, 10, 20, 30, 50].flatMap(km => [1, 2, 2.6].map(w => { const m = new Mobil(0, 0, 0, 'D'); m.no = km < 25 ? 0 : 1; m.v = km / 3.6; let s = .5, l = 0; for (let t = 0; t < .4; t += H) m.satu(H, { setir: s, jari: true }); while (s > 0) { s = Math.max(0, s - w * H); m.satu(H, { setir: s, jari: true }); } for (let t = 0; t < 2; t += H) { m.satu(H, {}); l = Math.max(l, -m.s); } return l * 360; })); lapor('diluruskan jari lalu dilepas tepat di lurus: lewatnya kecil', Math.max(...h) < 20, `paling jauh ${f(Math.max(...h), 0)}°`); }

// ---------- menabrak dengan tangan lepas: setir boleh pulang, tidak terlempar
{ const n = 600, d = { x: -30, z: -30, petak: .1, lebar: n, tinggi: n }, isi = new Uint8Array(n * n + 14400 + n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (-30 + (i + .5) * .1 > 5) { isi[j * n + i] = 2; isi[n * n + 14400 + j * n + i] = 200; }
  const h = [[30, 0, 0], [30, .5, 0], [30, 1, 0], [12, .3, 0], [30, .5, .3], [30, .5, -.3]].map(([km, t, s]) => { const K = new Tabrakan(d, isi), m = new Mobil(-3, -4, t, 'D'); K.pasang([]); m.no = 1; m.v = km / 3.6; m.s = s; let kena = 0, besar = 0, s0 = 0; for (let k = 0; k < 480; k++) { m.satu(H, {}, K); if (kena) besar = Math.max(besar, Math.abs(m.s) - Math.abs(s0)); const q = K.tumbuk(m, H); if (q && !kena) { kena = q.laju; s0 = m.s; } } return { kena, besar }; });
  lapor('menabrak tembok dengan tangan lepas: setir tidak terlempar', h.every(q => q.kena > .25 && q.besar < .06), h.map(q => `${f(q.kena * 3.6, 0)} km/jam: ${f(q.besar * 360, 0)}°`).join('; ')); }

// ---------- J-turn: mundur, banting, lepas waktu pindah ke tuas, pegang lagi. fps = seberapa sering jari dan tuas dibaca
function jturn(km, lama, sisi = 1, fps = 60) {
  const m = new Mobil(0, 0, 0, 'R'); m.v = -km / 3.6; let t = 0, s = 0, tahap = 0, tLepas = 0, i = {}, baca = 0, s0 = 0, s1 = 0, lompat = 0, tLurus = 0;
  while (t < 6) { if (t >= baca) { baca += 1 / fps; const h = 1 / fps;
      if (!tahap) { s = Math.min(P, s + 4 * h); i = { setir: sisi * s, jari: true }; if (Math.abs(m.t) * G > 80) { tahap = 1; tLepas = t; s0 = m.s * sisi; i = {}; } }
      else if (tahap === 1) { if (t - tLepas > lama / 2) m.gigi = 'D'; if (t - tLepas >= lama) { tahap = 2; s = m.s; s1 = s * sisi; } }
      if (tahap === 2) { const mau = m.v > 1 ? jepit(P * Math.tan(jepit(Math.atan2(m.vl, m.v) - m.w * .1, -.6, .6)) / Math.tan(MENTOK), -P, P) : 0; const d = jepit(mau - s, -TANGAN * h, TANGAN * h); s += d; i = { setir: s, jari: true, gas: .6 }; } }
    const a = m.s; m.satu(H, i); if (tahap) lompat = Math.max(lompat, Math.abs(m.s - a)); t += H; if (Math.abs(m.w) > .1 || Math.abs(m.s) > .05) tLurus = t; }
  return { arah: Math.abs(m.t) * G, v: m.v * 3.6, w: m.w, s0, s1, lompat, tLurus, bersih: Math.abs(m.vl) < .1 };
}
const TANGAN = 2.6;
for (const km of [30, 40, 50]) { const h = [.25, .35, .45].flatMap(l => [1, -1].flatMap(k => [120, 60, 15].map(fps => ({ l, fps, k, ...jturn(km, l, k, fps) })))), baik = q => q.arah > 160 && q.arah < 225 && q.v > 20 && Math.abs(q.w) < .05 && q.bersih && q.s0 - q.s1 > .2 && q.lompat <= TANGAN / 15 + .001 && q.tLurus < 3.5, c = h.filter(q => q.fps === 60 && q.k === 1);
  lapor(`J-turn dari mundur ${km} km/jam`, h.every(baik), c.map(q => `lepas ${q.l} dtk: setir ${f(q.s0)} jadi ${f(q.s1)}, berputar ${f(q.arah, 0)}°, lurus di ${f(q.tLurus, 1)} dtk`).join('; ')); }
{ const m = new Mobil(0, 0, 0, 'D'); lapor('stabil untuk keadaan aneh', [[0, 0, 0], [3, -9, 5], [-14, 9, -4], [0, 12, 0], [50, 0, 0]].every(([v, vl, w]) => { Object.assign(m, { v, vl, w, s: P, vTangan: 0, dorong: 7000, beban: [0, 9000, 0, 0] }); for (let k = 0; k < 600; k++) { m.s = lepasSetir(m, H); if (!Number.isFinite(m.s) || Math.abs(m.s) > P || Math.abs(m.vTangan) > 15) return false; } return true; }), 'ban terangkat, melintang, dan 180 km/jam'); }
process.exitCode = gagal ? 1 : 0; console.log(gagal ? gagal + ' gagal' : 'semua lulus');
