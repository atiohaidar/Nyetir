// Gerakan mobil di kartu tips layar muat (js/tips.js), dihitung dengan fisika game lalu disimpan ke aset/tips/<kartu>.json. Ulangi tiap js/gerak.js atau js/truk.js berubah:
//   node alat/tips.mjs            tulis semua kartu dan cetak hasilnya
// uji/tips.mjs memakai hasil hitungan yang sama untuk memastikan cara yang benar memang selamat dan cara yang salah memang gagal
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { Mobil, UKURAN as U, ATUR as A, MENTOK, LANGKAH as H } from '../js/gerak.js'; import { Truk, KEPALA as K, EKOR, ATUR_TRUK as AT } from '../js/truk.js';
const G = 180 / Math.PI, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), sudut = a => Math.atan2(Math.sin(a), Math.cos(a)), keSetir = d => A.putaran * Math.tan(jepit(d, -MENTOK, MENTOK)) / Math.tan(MENTOK), dekat = (s, tuju, laju) => s + jepit(tuju - s, -laju * H, laju * H);
export const TIKUNG = { R: 40, x: 22 }, KM = { tikungan: 55, buntut: 50, tuas: 60, jarak: 40, licin: 70, blong: 45, putar: 40 };
// jalankan satu adegan: tiap langkah sopir(m, t) mengembalikan masukan, setirnya sudah dalam putaran. henti(m) = benturan, adegannya berhenti di situ
function rekam({ m, lama, sopir, pg = 'depan', mu = null, henti = null, sebelum = null, dari = 0 }) {
  const c0 = A.cengkeram, l0 = A.luncur, P = []; A.penggerak = pg; const gesek = v => { A.cengkeram = v ?? c0; A.luncur = v == null ? l0 : v * .8; }; gesek(typeof mu === 'number' ? mu : null);
  try { for (let t = 0; t < lama; t += H) { if (typeof mu === 'function') gesek(mu(m)); sebelum?.(m, t); const i = sopir(m, t), ex = m.x, ey = m.y, L = m.ekor ? K.L : U.L, dx0 = m.x + Math.cos(m.t) * L, dy0 = m.y + Math.sin(m.t) * L; m.satu(H, { jari: true, ...i }); const dx = m.x + Math.cos(m.t) * L - dx0, dy = m.y + Math.sin(m.t) * L - dy0, laju = Math.hypot(m.x - ex, m.y - ey) / H;
    if (t >= dari) P.push({ t: t - dari, x: m.x, y: m.y, a: m.t, s: m.s, gas: +(i.gas || 0), rem: +(i.rem || 0), tuas: m.tuas || 0, v: laju, w: Math.hypot(dx, dy) / H > .4 ? sudut(Math.atan2(dy, dx) - m.t) : null, e: m.ekor?.t, lain: i.lain, no: m.gigi === 'R' ? 1 : 0 }); if (henti?.(m)) { P.kena = true; break; } }
  } finally { gesek(null); A.penggerak = 'depan'; } return P;
}
// ---------- tikungan ke kanan di jalan basah, R 40 m
const jalurTikung = (x, y) => { if (x < TIKUNG.x) return { e: y, arah: 0, s: x - TIKUNG.x }; const dx = x - TIKUNG.x, dy = y + TIKUNG.R, q = Math.atan2(dx, dy); return { e: Math.hypot(dx, dy) - TIKUNG.R, arah: -q, s: q * TIKUNG.R }; };
function tikungan(pilih, pg) {
  const m = Object.assign(new Mobil(0, 0, 0, 'D'), { v: KM.tikungan / 3.6, no: 2 }); let gas = .25, s = 0, e = 0;
  const P = rekam({ m, pg, mu: .5, lama: 6, sopir: () => { const f = jalurTikung(m.x + Math.cos(m.t) * U.L, m.y + Math.sin(m.t) * U.L), V = Math.max(3, m.v), selip = Math.atan2(m.vl + m.w * U.L, m.v), de = sudut(m.t + selip - f.arah), mulai = f.s > 3; e = Math.max(e, f.e); let rem = 0, ke = -(f.s + V * .18 > 0 ? U.L / TIKUNG.R : 0) - .9 * de - Math.atan(.55 * f.e / V * 2);
    if (pilih === 'dulu') { rem = m.v * 3.6 > 43 && f.s < -1 ? .42 : 0; gas = f.s > 0 ? .18 : 0; ke = Math.max(ke + selip * .35, selip - .16); }
    if (pilih === 'gas') { if (mulai) gas = Math.min(1, gas + H * 2.5); ke = pg === 'depan' && mulai ? -.5 : Math.max(ke + selip * .3, selip - .17); }
    if (pilih === 'terlanjur') { if (f.s > -1) { gas = 0; rem = .3; } ke = Math.max(ke + selip * .3, selip - .1); }
    s = dekat(s, keSetir(ke), 1.4); return { setir: s, gas, rem }; } });
  P.ukur = { lebar: e }; return P;
}
// ---------- buntut keluar di jalan lurus: tuasnya disentak sebentar supaya buntutnya lepas, lalu sopirnya memilih
function buntut({ km, pg = 'depan', mu = null, saat, awal = .2, lepas = true, pilih, gas = 0, lama = 5 }) {
  const m = Object.assign(new Mobil(0, 0, 0, 'D'), { v: km / 3.6, no: km > 45 ? 2 : 1 }); let s = 0;
  return rekam({ m, pg, mu, lama, sopir: (_, t) => { const tuju = t < .3 ? 0 : t < saat || pilih === 'kanan' ? -awal : pilih === 'lurus' ? 0 : m.v < .8 ? 0 : jepit(keSetir(Math.atan2(m.vl + m.w * U.L, m.v)) + (t < saat + .35 ? 0 : jepit(-m.t * .45 - m.y * .035, -.3, .3)), -1.4, 1.4); s = dekat(s, tuju, 1.6); return { setir: s, tangan: t > .3 && (t < saat || !lepas), gas: t < saat ? 0 : gas }; } });
}
// ---------- mobil depan mengerem mendadak. Orangnya baru mengerem `reaksi` detik sesudah lampu remnya menyala
function jarak(detik, reaksi = 1.3) {
  const v0 = KM.jarak / 3.6, m = Object.assign(new Mobil(0, 0, 0, 'D'), { v: v0, no: 1 }), d = Object.assign(new Mobil(v0 * detik + U.P, 0, 0, 'D'), { v: v0, no: 1 }), P = rekam({ m, lama: 6, sebelum: (_, t) => d.satu(H, { jari: true, setir: 0, gas: t < 1 ? .18 : 0, rem: t < 1 ? 0 : 1 }), sopir: (_, t) => ({ setir: 0, gas: t < 1 ? .18 : 0, rem: t < 1 + reaksi ? 0 : 1, lain: d.x }), henti: () => d.x - m.x < U.P }); P.ukur = { sisa: d.x - m.x - U.P }; return P;
}
// ---------- genangan: selama di atas air, bannya hampir tidak memegang jalan
export const AIR = [20, 50];
function licin(salah) {
  const m = Object.assign(new Mobil(0, 0, 0, 'D'), { v: KM.licin / 3.6, no: 3 }), air = () => m.x + U.L > AIR[0] && m.x < AIR[1]; let s = 0;
  return rekam({ m, lama: 6, mu: q => q.x + U.L > AIR[0] && q.x < AIR[1] ? .06 : .55, sopir: () => { const masuk = m.x + U.L > AIR[0] + 4; s = dekat(s, salah && masuk && m.v > 3 ? -.55 : 0, 1.8); return { setir: s, gas: masuk ? 0 : .3, rem: salah && masuk ? 1 : !salah && m.x > AIR[1] + 4 ? .25 : 0 }; }, air });
}
// ---------- rem kaki blong: remnya diinjak tapi tidak terasa. Yang benar menarik tuasnya sedikit demi sedikit
function blong(salah) {
  const m = Object.assign(new Mobil(0, 0, 0, 'D'), { v: KM.blong / 3.6, no: 1 }); let s = 0;
  return rekam({ m, lama: 9, sopir: (_, t) => { const tuju = salah ? (t > 1.4 ? -.12 : 0) : jepit(keSetir(-m.t * 1.2 - m.y * .06), -.3, .3); s = dekat(s, tuju, 1.2); const mau = t < 1.4 ? 0 : salah ? 1 : Math.min(.42, (t - 1.4) * .12); return { setir: s, tangan: m.tuas < mau }; } });
}
// ---------- J-turn: mundur, lepas gas, setir dibanting, pindah ke D di tengah putaran, lalu diluruskan
function putar(pilih) {
  const m = new Mobil(0, 0, 0, 'R'); let ancang = 0; while (-m.v * 3.6 < KM.putar) { m.satu(H, { jari: true, setir: 0, gas: 1 }); ancang += H; } m.x = m.y = 0;
  const banting = pilih === 'kurang' ? .35 : A.putaran, lihat = []; let s = 0, tD = 0, lebar = [0, 0];
  const P = rekam({ m, lama: 6, sopir: (_, t) => { if (t < .5) return { setir: 0, gas: .3 }; lihat.push([-m.t, -m.w]); const [a, w] = lihat[Math.max(0, lihat.length - 25)]; if (!tD && pilih === 'benar' && a + w * .4 > Math.PI / 2) { tD = t; m.gigi = 'D'; }
    const e = Math.PI - a - w * .32, tuju = pilih !== 'benar' ? banting : tD ? -jepit(e * .9, -.6, .6) * A.putaran : banting; s = dekat(s, tuju, 2.4); for (const [, y] of m.pojok()) lebar = [Math.min(lebar[0], y), Math.max(lebar[1], y)]; return { setir: s, gas: tD && t > tD + .15 && a > 1.75 ? .6 : 0 }; } });
  P.ukur = { putar: -m.t * G, lebar: lebar[1] - lebar[0], v: m.v * 3.6 }; return P;
}
// ---------- parkir, kerangka sama dengan js/latihan.js. kotak lain = [x, y, sudut, panjang, lebar]
const pojokKotak = ([x, y, t, p, l]) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [x + a * p / 2 * Math.cos(t) - b * l / 2 * Math.sin(t), y + a * p / 2 * Math.sin(t) + b * l / 2 * Math.cos(t)]);
const kenaKotak = (P, Q) => { for (const S of [P, Q]) for (let i = 0; i < 4; i++) { const [a, b] = [S[i], S[(i + 1) % 4]], n = [b[1] - a[1], a[0] - b[0]], f = p => p[0] * n[0] + p[1] * n[1], u = P.map(f), v = Q.map(f); if (Math.max(...u) < Math.min(...v) || Math.max(...v) < Math.min(...u)) return false; } return true; };
export const PETAK = { mundur: [[-2.48, 2.65, Math.PI / 2, 4.32, 1.79], [2.48, 2.6, Math.PI / 2, 4.3, 1.7]], paralel: [[-1.95, -1.1, 0, 3.9, 1.69], [6.6 + 2.15, -1.1, 0, 4.3, 1.7]] };
function mundur(x0) {
  const m = new Mobil(x0 - 2.6, 7, 0, 'D'); let f = 0, tf = 0, s = 0, lurus = 0;
  const P = rekam({ m, lama: 16, henti: () => PETAK.mundur.some(k => kenaKotak(m.pojok(), pojokKotak(k))), sopir: (_, t) => { const sisa = Math.PI / 2 - m.t, ganti = n => { f = n; tf = t; }; let rem = 0, tuju = 0;
    if (f === 0) { rem = m.x > x0 - .28 ? 1 : m.v > 1.3 ? .4 : 0; if (rem === 1 && m.v === 0) { m.gigi = 'R'; ganti(1); } }
    else if (f === 1) { rem = 1; tuju = -A.putaran; if (s <= -A.putaran + .01) ganti(2); }
    else if (f === 2) { tuju = -A.putaran; rem = -m.v > .95 ? .4 : 0; if (sisa < .15) ganti(3); }
    else { rem = m.y - U.belakang < .75 ? 1 : -m.v > .8 ? .4 : 0; lurus = m.v === 0 && f === 3; } s = dekat(s, tuju, 1.6); return { setir: s, rem }; } });
  P.ukur = { x: m.x, y: m.y, miring: 90 - m.t * G }; return P;
}
function paralel(balas) {
  const m = new Mobil(4.2, -3.45, 0, 'D'); let f = 0, s = 0;
  const P = rekam({ m, lama: 18, henti: () => PETAK.paralel.some(k => kenaKotak(m.pojok(), pojokKotak(k))), sopir: () => { let rem = 0, tuju = 0;
    if (f === 0) { rem = m.x > 6.4 ? 1 : m.v > 1.3 ? .4 : 0; if (rem === 1 && m.v === 0) { m.gigi = 'R'; f = 1; } }
    else if (f === 1) { rem = 1; tuju = A.putaran; if (s >= A.putaran - .01) f = 2; }
    else if (f === 2) { tuju = A.putaran; rem = -m.v > .85 ? .4 : 0; if (-1.1 - m.y <= balas(m)) f = 3; }
    else if (f === 3) { rem = 1; tuju = -A.putaran; if (s <= -A.putaran + .01) f = 4; }
    else { tuju = f === 5 ? 0 : -A.putaran; rem = -m.v > .8 ? .4 : 0; if (Math.abs(m.t) < .05 || f === 5) { f = 5; rem = 1; } } s = dekat(s, tuju, 1.7); return { setir: s, rem }; } });
  P.ukur = { x: m.x, y: m.y, miring: m.t * G }; return P;
}
// ---------- zigzag: jalur yang sama, yang telat baru membelok sesudah kerucutnya sampai di depan bumper
export const KERUCUT = [8, 16, 24];
function zigzag(telat) {
  const m = Object.assign(new Mobil(-4, 0, 0, 'D'), { v: 2.8 }), J = []; for (let x = -8; x < 50; x += .4) { const q = x - telat * jepit((x - 7) / 6, 0, 1), tepi = jepit((q - 1) / 5, 0, 1) * jepit((29 - q) / 5, 0, 1); J.push([x, -1.7 * Math.cos((q - KERUCUT[0]) / 8 * Math.PI) * tepi]); } let s = 0;
  const P = rekam({ m, lama: 13, henti: () => KERUCUT.some(k => kenaKotak(m.pojok(), pojokKotak([k, 0, 0, .36, .36]))), sopir: () => { const p = J.find(q => q[0] > m.x + 2.4) || J.at(-1), dx = p[0] - m.x, dy = p[1] - m.y, w = dy * Math.cos(m.t) - dx * Math.sin(m.t); s = dekat(s, jepit(keSetir(Math.atan(2 * w / (dx * dx + dy * dy) * U.L)), -A.putaran, A.putaran), 1.6); return { setir: s, gas: m.v < 2.7 ? .2 : 0, rem: m.v > 3 ? .3 : 0 }; } }); P.ukur = { x: m.x }; return P;
}
// ---------- truk. Belok kiri siku di perempatan: jalan 7 m, trotoar di dalam sudut mulai di x = SIKU[0], y = SIKU[1]
export const SIKU = [16, 1.75];
const lajuTruk = (m, v) => ({ gas: Math.abs(m.v) < v ? .5 : 0, rem: Math.abs(m.v) > v + .5 ? .3 : 0 });
function trukBelok(salah) {
  const m = new Truk(-1, 0, 0, 'D'); m.v = 2.2; const J = [], cx = salah ? 12.4 : 17.8, r = salah ? 5.5 : 4.5; for (let x = -4; x < cx; x += .5) J.push([x, 0]); const y0 = J.at(-1)[1]; for (let q = 0; q <= 90; q += 5) J.push([cx + r * Math.sin(q / G), y0 + r - r * Math.cos(q / G)]); const xl = J.at(-1)[0]; for (let y = y0 + r; y < 60; y += .5) J.push([xl + (18.5 - xl) * jepit((y - y0 - r) / 26, 0, 1), y]); let s = 0, i = J.findIndex(p => p[0] > 3), naik = 0, saat = 0;
  const P = rekam({ m, lama: 15, sopir: (_, t) => { const [x, y] = m.titik(K.L, 0); while (i < J.length - 1 && Math.hypot(J[i][0] - x, J[i][1] - y) < 3.2) i++; const dx = J[i][0] - m.x, dy = J[i][1] - m.y, w = dy * Math.cos(m.t) - dx * Math.sin(m.t); s = dekat(s, jepit(2 * w / (dx * dx + dy * dy) * K.L / Math.tan(AT.kunci) * AT.putaran, -AT.putaran, AT.putaran), 1.3); const E = EKOR[20], [px, py] = m.titik(K.pin, 0); for (const g of E.gandar) { const u = px - Math.cos(m.ekor.t) * g - Math.sin(m.ekor.t) * E.jejak / 2, v = py - Math.sin(m.ekor.t) * g + Math.cos(m.ekor.t) * E.jejak / 2; naik = Math.max(naik, Math.min(SIKU[0] - u, v - SIKU[1])); } if (naik > .4 && !saat) saat = t; return { setir: s, ...lajuTruk(m, 2.4) }; } }); P.ukur = { naik, putar: m.t * G, y: m.y }; if (salah) P.tanda = saat; return P;
}
function trukMundur(salah) {
  const m = new Truk(0, 0, 0, 'R', { bengkok: 4 / G }); let s = 0, q = 0;
  const P = rekam({ m, lama: 13, henti: () => salah && Math.abs(q) > 62, sopir: (_, t) => { q = sudut(m.t - m.ekor.t) * G; const tuju = t < 1 ? 0 : salah ? Math.sign(m.ekor.t) * 1.1 * jepit((t - 1) / 2, 0, 1) : jepit((q - 1.3 * m.ekor.t * G) * .11, -1.4, 1.4); s = dekat(s, tuju, .9); return { setir: s, ...lajuTruk(m, .9) }; } }); P.ukur = { bengkok: q, ekor: m.ekor.t * G, y: m.y }; return P;
}
export const buat = () => ({
  tikungan: Object.fromEntries(['depan', 'belakang'].flatMap(p => ['dulu', 'terlanjur', 'gas'].map(q => [p + '-' + q, tikungan(q, p)]))),
  buntut: { 'depan-benar': buntut({ km: KM.buntut, mu: .5, saat: .65, pilih: 'balas', gas: .3 }), 'depan-salah': buntut({ km: KM.buntut, mu: .5, saat: .65, pilih: 'kanan' }), 'belakang-benar': buntut({ km: KM.buntut, mu: .5, saat: .65, pilih: 'balas', pg: 'belakang' }), 'belakang-salah': buntut({ km: KM.buntut, mu: .5, saat: .65, pilih: 'lurus', gas: 1, pg: 'belakang' }) },
  tuas: { benar: buntut({ km: KM.tuas, saat: .58, pilih: 'balas' }), salah: buntut({ km: KM.tuas, saat: .58, lepas: false, pilih: 'balas' }) },
  jarak: { benar: jarak(3), salah: jarak(1) },
  licin: { benar: licin(false), salah: licin(true) }, blong: { benar: blong(false), salah: blong(true) },
  putar: { benar: putar('benar'), salah: putar('kurang') },
  mundur: { benar: mundur(3.85), salah: mundur(2.5) }, paralel: { benar: paralel(m => 3.68 * (1 - Math.cos(m.t)) + .1), salah: paralel(m => 3.68 * (1 - Math.cos(m.t)) + .75) }, zigzag: { benar: zigzag(0), salah: zigzag(2.4) },
  'truk-belok': { benar: trukBelok(false), salah: trukBelok(true) }, 'truk-mundur': { benar: trukMundur(false), salah: trukMundur(true) },
});
// ringkas: tiap 0,1 detik. x y dalam cm, sudut dalam persepuluh derajat, setir dalam perseratus putaran, pedal 0 sampai 9
export function ringkas(P, dt = .1) {
  const I = []; for (let t = 0; t < P.at(-1).t; t += dt) I.push(P[Math.min(P.length - 1, Math.round(t / H))]); I.push(P.at(-1)); const bulat = (f, k) => I.map(p => Math.round(f(p) * k)); let w = 0; const W = I.map(p => { if (p.w != null) w += sudut(p.w - w); return Math.round(w * G * 10); }), o = { dt, x: bulat(p => p.x, 100), y: bulat(p => p.y, 100), a: bulat(p => p.a * G, 10), s: bulat(p => p.s, 100), g: bulat(p => p.gas, 9), r: bulat(p => p.rem, 9), w: W, v: bulat(p => p.v * 3.6, 1) };
  if (I.some(p => p.tuas > .05)) o.t = bulat(p => p.tuas, 9); if (I[0].e != null) o.e = bulat(p => p.e * G, 10); if (I[0].lain != null) o.l = bulat(p => p.lain, 100); if (I.some(p => p.no)) o.n = I.map(p => p.no); if (P.kena) o.kena = 1; if (P.tanda) o.tanda = Math.round(P.tanda / dt); return o;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const B = buat(); for (const [id, S] of Object.entries(B)) { const isi = JSON.stringify(Object.fromEntries(Object.entries(S).map(([k, P]) => [k, ringkas(P)]))); fs.writeFileSync(new URL(`../aset/tips/${id}.json`, import.meta.url), isi + '\n'); console.log(id, (isi.length / 1024).toFixed(1), 'KB'); for (const [k, P] of Object.entries(S)) { const z = P.at(-1), X = P.map(p => p.x), Y = P.map(p => p.y), A = P.map(p => p.a * G); console.log('  ', k.padEnd(20), `${z.t.toFixed(1)} dtk x ${Math.min(...X).toFixed(1)}..${Math.max(...X).toFixed(1)} y ${Math.min(...Y).toFixed(1)}..${Math.max(...Y).toFixed(1)} arah ${Math.min(...A).toFixed(0)}..${Math.max(...A).toFixed(0)} akhir ${z.a * G | 0}° ${(z.v * 3.6).toFixed(0)} km/jam${P.kena ? ' KENA' : ''}`, JSON.stringify(P.ukur || {}, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v)); } } }
