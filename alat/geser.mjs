// Yang bergeser antara dua salinan game: lintasan balapan, rute patroli, dan daerah tiap latihan. Dipanggil alat/ambil-peta.mjs.
//   node alat/geser.mjs <folder game lama> <folder game baru>
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pathToFileURL } from 'node:url'; import './rumah.mjs';
const [, , A, B] = process.argv, BATAS = .25, KITAR = 12; // m: geseran yang disebut, dan jari-jari di sekitar titik mulai latihan

async function buka(R) {
  const dari = f => import(pathToFileURL(path.join(path.resolve(R), f)).href), J = path.join(R, 'maps/telyu/data/jalur'), baca = f => new Uint8Array(zlib.inflateSync(fs.readFileSync(path.join(J, f)))), json = f => JSON.parse(fs.readFileSync(path.join(J, f)));
  const { Tabrakan, pakaiHP } = await dari('js/tabrak.js'), { luaskan } = await dari('js/peta-luas.js'), { Lintasan } = await dari('js/bot.js'), { SIRKUIT } = await dari('js/sirkuit.js'), { LAJUR } = await dari('js/rute-patroli.js'), { tinggiTanah } = await dari('js/landai.js'), D = json('mobil.json');
  const peta = async ubah => { const K = new Tabrakan(D, ubah(baca('mobil.bin'), D.lebar * D.tinggi)); K.pasang([]); luaskan(K, json('mobil/daftar.json'), async n => ubah(baca(`mobil/${n}.bin`), 160000)); await K.luas.siap(-270, 220, 900); return K; };
  const daftar = [...(await dari('js/latihan.js')).LATIHAN, ...(await dari('js/latihan-truk.js')).LATIHAN_TRUK, ...(await dari('js/latihan-motor.js')).LATIHAN_MOTOR, ...Object.entries((await dari('js/drift.js')).DRIFT).map(([id, v]) => ({ id, ...v })), ...Object.entries((await dari('js/manuver.js')).MANUVER).map(([id, v]) => ({ id, ...v }))];
  const latihan = daftar.filter(l => l.buat && !l.balap).map(l => { let q = null; try { q = l.buat()?.mulai; } catch { /* memakai pin */ } return { nama: `${l.nama} (${l.id})`, di: Array.isArray(q) ? q : l.pin }; }).filter(l => l.di);
  return { balapan: SIRKUIT.map(S => { const L = new Lintasan(S); return { nama: S.nama, L, titik: Array.from({ length: L.n }, (_, i) => L.titik(i, 0)), lebar: i => L.kiri[i] + L.kanan[i] }; }), patroli: LAJUR, latihan, K: { laptop: await peta(q => q), HP: await peta(pakaiHP) }, tinggiTanah };
}
const kePotong = ([x, y], [a, b], [c, d]) => { const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return Math.hypot(x - a - u * t, y - b - v * t); };
const jarak = (p, G) => { let m = 1e9; for (let i = 0; i < G.length; i++) m = Math.min(m, kePotong(p, G[i], G[(i + 1) % G.length])); return m; }, m1 = v => v.toFixed(1).replace('.', ',');
function garis(nama, lama, baru) {
  const d = baru.map(p => jarak(p, lama)), potong = []; d.forEach((v, i) => { if (v <= BATAS) return; const e = potong.at(-1); if (e && i - e.akhir <= 3) { e.akhir = i; if (v > e.d) { e.d = v; e.i = i; } } else potong.push({ awal: i, akhir: i, d: v, i }); });
  if (!potong.length) return console.log(`${nama}: tetap (paling jauh ${m1(Math.max(...d))} m)`);
  console.log(`${nama}: bergeser di ${potong.length} tempat`); for (const q of potong.sort((a, b) => b.d - a.d).slice(0, 8)) console.log(`  ${m1(q.d)} m di x ${Math.round(baru[q.i][0])}, y ${Math.round(baru[q.i][1])}, sepanjang ${Math.round((q.akhir - q.awal + 1) * 2.5)} m`);
}

const L = await buka(A), N = await buka(B);
for (const [i, q] of N.balapan.entries()) { const p = L.balapan[i]; if (!p) { console.log(`Balapan ${q.nama}: baru`); continue; } garis(`Balapan ${q.nama}`, p.titik, q.titik);
  let sempit = 0, di = 0; q.titik.forEach((t, j) => { let k = 0, m = 1e9; p.titik.forEach((s, e) => { const d = Math.hypot(t[0] - s[0], t[1] - s[1]); if (d < m) { m = d; k = e; } }); const e = p.lebar(k) - q.lebar(j); if (e > sempit) { sempit = e; di = j; } }); if (sempit > .5) console.log(`  menyempit paling banyak ${m1(sempit)} m di x ${Math.round(q.titik[di][0])}, y ${Math.round(q.titik[di][1])}, tinggal ${m1(q.lebar(di))} m`); }
const rute = q => q.patroli.map((w, i) => q.balapan[0].L.titik(i, w / 100)); garis('Rute patroli', rute(L), rute(N));
let tetap = 0; const padat = v => v === 2 || v === 3;
for (const l of N.latihan) {
  const [x, y] = l.di, tanah = N.tinggiTanah(x, y) - L.tinggiTanah(x, y), beda = []; for (const [nama, K] of Object.entries(N.K)) { let n = 0, dekat = 1e9; for (let a = -KITAR; a <= KITAR; a += .1) for (let b = -KITAR; b <= KITAR; b += .1) { const d = Math.hypot(a, b); if (d <= KITAR && padat(K.petak(x + a, y + b)) !== padat(L.K[nama].petak(x + a, y + b))) { n++; dekat = Math.min(dekat, d); } } if (n > 5) beda.push(`${nama}: ${m1(n / 100)} m2 berubah, paling dekat ${m1(dekat)} m dari titik mulai`); }
  if (!beda.length && Math.abs(tanah) < .02) { tetap++; continue; } console.log(`Latihan ${l.nama}: ${[...beda, ...(Math.abs(tanah) < .02 ? [] : [`tanahnya ${tanah > 0 ? 'naik' : 'turun'} ${m1(Math.abs(tanah))} m`])].join('; ')}`);
}
console.log(`Latihan yang sekitarnya tetap: ${tetap} dari ${N.latihan.length}`); process.exit(0);
