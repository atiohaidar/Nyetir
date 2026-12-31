// Tidak ada batas yang tidak kelihatan: ke mana pun mobil pergi, yang menghentikannya harus benda yang tampak, bukan lantai yang tiba-tiba habis.
// 1. Telusuri seluruh peta dari parkiran: tidak boleh ada tempat tercapai yang berbatasan dengan lantai habis atau air tanpa pembatas.
// 2. Semua jalan yang tersambung di peta bisa didatangi.  3. Mobil dan truk melaju acak dan tidak pernah tertahan tepi yang tidak digambar.
// Jalankan: node uji/batas.mjs, dan node uji/batas.mjs hp untuk map versi HP
import fs from 'node:fs'; import zlib from 'node:zlib'; import { Tabrakan, pakaiHP } from '../js/tabrak.js'; import { luaskan } from '../js/peta-luas.js'; import { Mobil, otomatis, LANGKAH as H, RODA } from '../js/gerak.js'; import { Truk, kendaliTruk } from '../js/truk.js';
import { JARINGAN, JALAN } from '../maps/telyu/tempat/kampus.js';
const p = f => new URL('../maps/telyu/data/jalur/' + f, import.meta.url), buka = f => new Uint8Array(zlib.inflateSync(fs.readFileSync(p(f)))), D = JSON.parse(fs.readFileSync(p('mobil.json'))), L = JSON.parse(fs.readFileSync(p('mobil/daftar.json')));
const hp = process.argv[2] === 'hp' ? pakaiHP : isi => isi, K = new Tabrakan(D, hp(buka('mobil.bin'), D.lebar * D.tinggi)); K.pasang([]); luaskan(K, L, async n => hp(buka(`mobil/${n}.bin`), 160000)); await K.luas.siap(-270, 220, 900);
let gagal = 0; const lapor = (n, ok, t) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', t); };

const s = .2, x0 = -944, z0 = -264, W = 5700, HH = 4900, B = new Uint8Array(W * HH), ke = (x, z) => Math.round((z - z0) / s) * W + Math.round((x - x0) / s), X = c => x0 + c % W * s, Z = c => z0 + (c / W | 0) * s;
for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) { const x = x0 + i * s, z = z0 + j * s; let v = 0; for (const [a, b] of [[.05, .05], [-.05, .05], [.05, -.05], [-.05, -.05]]) { const q = K.luas.mentah(x + a, -(z + b)), t = q === 2 || q === 1 && K.padat(x + a, -(z + b), 0) ? 2 : q === 3 ? 3 : 0; if (t === 2 || t > v && v !== 2) v = t; } B[j * W + i] = v; }
const cakram = r => { const o = []; for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) if (i * i + j * j <= (r / s) ** 2) o.push(j * W + i); return o; }, sesak = new Uint8Array(W * HH), Q = cakram(.9), Q2 = cakram(1.08);
for (let j = 10; j < HH - 10; j++) for (let i = 10; i < W - 10; i++) { const c = j * W + i; if (B[c]) for (const e of Q) sesak[c + e] = 1; }
const C = new Uint8Array(W * HH), q = [ke(0, 0)]; C[q[0]] = 1; let luas = 0; const bocor = new Map(); while (q.length) { const c = q.pop(); luas += s * s; for (const e of Q2) if (B[c + e] === 3) { const k = Math.round(X(c) / 8) * 8 + ',' + Math.round(Z(c) / 8) * 8; bocor.set(k, (bocor.get(k) || 0) + 1); break; } for (const d of [1, -1, W, -W]) if (!C[c + d] && !sesak[c + d]) { C[c + d] = 1; q.push(c + d); } }
lapor('tepi tanpa pembatas', !bocor.size, `${Math.round(luas)} m2 tercapai, ${bocor.size} tempat bocor ${[...bocor].slice(0, 30).map(([k, n]) => k + '(' + n + ')').join(' ')}`);
const putus = JARINGAN.filter(r => { const g = r.titik || JALAN[r.nama][0], A = g.flatMap((a, i) => i ? Array.from({ length: 10 }, (_, k) => [g[i - 1][0] + (a[0] - g[i - 1][0]) * k / 10, g[i - 1][1] + (a[1] - g[i - 1][1]) * k / 10]) : []), n = A.filter(([x, z]) => Q2.some(e => C[ke(x - 11.85, z - 4.6) + e])).length; r.n = Math.round(n / A.length * 100); return n < A.length * (r.nama.startsWith('lorong') ? .4 : .6); });
lapor('semua jalan terjangkau', !putus.length, `${JARINGAN.length} jalan${putus.length ? ', putus: ' + putus.map(r => r.nama + ' ' + r.n + '%').join(', ') : ''}`);

// ada benda di bawah badan (depan 4 m, belakang 1 m, truk ditambah ekornya)
const tertindih = (m, ekor) => { for (let f = -1.2 - ekor; f < 4.4 + ekor / 4; f += .1) for (let w = -1.3; w <= 1.3; w += .1) if (K.petak(m.x + f * Math.cos(m.t) - w * Math.sin(m.t), m.y + f * Math.sin(m.t) + w * Math.cos(m.t)) === 2) return true; return false; };
// berkendara acak dari banyak tempat yang tercapai: roda tidak pernah sampai ke lantai yang habis
const acak = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(4021), bisa = []; for (let k = 0; bisa.length < 1500 && k < 4e6; k++) { const c = acak() * W * HH | 0; if (C[c]) bisa.push(c); }
for (const [nama, buat, kendali, n, lama] of [['mobil', (x, y, t) => new Mobil(x, y, t, 'D'), otomatis, 400, 14], ['truk', (x, y, t) => new Truk(x, y, t, 'D', { bengkok: 0 }), kendaliTruk, 60, 12]]) {
  let jalan = 0, habis = [], jauh = 0, tabrak = 0; for (const c of bisa) { if (jalan >= n) break; const m = buat(X(c), -Z(c), acak() * 6.28); if (tertindih(m, nama === 'mobil' ? 0 : 9)) continue; jalan++; m.auto = true; const i = { gas: true, rem: false, kiri: false, kanan: false }; let tb = 0, mundur = 0;
    for (let t = 0; t < lama; t += H) { if (t > tb) { tb = t + .5 + acak() * 1.5; const b = acak(); i.kiri = b < .25; i.kanan = b > .75; } if (mundur > 0) { mundur -= H; i.gas = false; i.rem = true; } else { i.gas = true; i.rem = false; } const x = m.x, y = m.y; m.satu(H, kendali(m, i, H), K); const k = K.tumbuk(m, H); if (k) { tabrak++; if (mundur <= 0 && Math.abs(m.v) < .4) mundur = 1.5; } jauh += Math.hypot(m.x - x, m.y - y);
      const R = nama === 'mobil' ? RODA.map(([f, w]) => [m.x + f * Math.cos(m.t) - w * Math.sin(m.t), m.y + f * Math.sin(m.t) + w * Math.cos(m.t)]) : [m.titik(0, 0), m.titik(3, 0)]; const l = R.find(([a, b]) => K.luas.mentah(a, b) === 3); if (l) { habis.push(l.map(v => Math.round(v))); break; } } }
  lapor(`${nama} melaju acak`, jalan >= n * .9 && !habis.length, `${jalan} kali, ${(jauh / 1000).toFixed(1)} km, roda di lantai habis ${habis.length} kali ${habis.slice(0, 12).map(l => l[0] + ',' + -l[1]).join(' ')}`); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exitCode = gagal ? 1 : 0;
