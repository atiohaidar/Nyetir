// Balapan melawan bot: tiap sirkuit dan tiap tingkat lawan dijalankan sampai garis akhir, dengan sopir tiruan di mobil pemain. Lawan harus bisa finis sendiri dengan mobil dan fisika yang sama, tanpa dorongan tersembunyi.
// Jalankan: node uji/balap.mjs (6 balapan sekaligus dibagi ke beberapa proses, ditambah dua di map versi HP)
import fs from 'node:fs'; import zlib from 'node:zlib'; import os from 'node:os'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { Mobil, LANGKAH as H, ATUR } from '../js/gerak.js'; import { Tabrakan, pakaiHP } from '../js/tabrak.js'; import { luaskan } from '../js/peta-luas.js'; import { pasangBenda } from '../js/benda.js'; import { buatBalapan, jam, TINGKAT } from '../js/balap.js'; import { Sopir } from '../js/bot.js'; import { SIRKUIT } from '../js/sirkuit.js'; import { tinggiLantai } from '../maps/telyu/tempat/basemen/denah.js';
const [, , satu, id, ting, hp] = process.argv; let gagal = 0; const lapor = (n, ok, t) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', t); };

async function petaBalap(hp) {
  const p = f => new URL('../maps/telyu/data/jalur/' + f, import.meta.url), buka = f => new Uint8Array(zlib.inflateSync(fs.readFileSync(p(f)))), D = JSON.parse(fs.readFileSync(p('mobil.json'))), c = hp ? pakaiHP : isi => isi, K = new Tabrakan(D, c(buka('mobil.bin'), D.lebar * D.tinggi));
  pasangBenda(K, JSON.parse(fs.readFileSync(p('mobil/benda.json')))); luaskan(K, JSON.parse(fs.readFileSync(p('mobil/daftar.json'))), async n => c(buka(`mobil/${n}.bin`), 160000)); await K.luas.siap(-270, 220, 900); return K;
}
const siap = (K, L) => { K.tanpaParkir(true); K.pasang(L.pembatas); K.mobil.push(...L.lawan.map(q => q.k)); };
// kaki = pemain(m, L, n) tiap langkah. Yang dicatat: kapan tiap mobil finis, berapa lama diam, di luar aspal, dipindahkan paksa, dan gaya terbesarnya
function jalankan(K, L, kaki, lama) {
  siap(K, L); const m = new Mobil(...L.mulai, 'D'); m.auto = true; const R = { m, diam: [0, 0, 0], luar: [0, 0, 0], loncat: 0, gaya: 0, aneh: 0, mundurF: 0 }, lalu = L.lawan.map(q => [q.m.x, q.m.y]); let n = 0;
  for (let t = 0; t < lama && !(L.aku.tamat && L.lawan.every(q => q.tamat)); t += H) {
    const o = kaki(m, L, n++); m.satu(H, L.masukan(m, o), K); K.tumbuk(m, H); K.gerakkan(H); L.langkah(m, H, K); if (!Number.isFinite(m.x + m.v)) R.aneh++;
    L.lawan.forEach((q, i) => { const g = q.m; if (!(g instanceof Mobil) || !Number.isFinite(g.x + g.y + g.v + g.t)) R.aneh++; if (L.jalan && Math.abs(g.v) < .5) R.diam[i] += H; if (g.jenis?.some(j => j.lunak)) R.luar[i] += H; const d = Math.hypot(g.x - lalu[i][0], g.y - lalu[i][1]); if (d > 1.5) R.loncat++; lalu[i] = [g.x, g.y]; if (g.jenis?.every(j => !j.lunak)) R.gaya = Math.max(R.gaya, Math.abs(g.aSamping) / ATUR.g); });
  } return R;
}

if (satu === 'satu') { // satu balapan penuh. Pemainnya sopir tiruan yang sedikit lebih lambat dari lawan tengah
  const K = await petaBalap(hp === 'hp'), L = buatBalapan(id, ting), W = TINGKAT[ting], s = new Sopir(L.lintasan, { grip: W.grip[1] * .97, rem: W.rem, gas: W.gas, puncak: W.puncak, goyah: .25 }, 7); let o = {}; const R = jalankan(K, L, (m, L, n) => n % 4 ? o : o = s.pikir(m, L.aku, L.lawan, H * 4), 600), S = L.sirkuit;
  const T = L.urutan.map(q => q.tamat), semua = T.every(t => t > 0), putar = L.lawan.map(q => q.tamat / S.putaran), hasil = L.hasil(), laju = L.lawan.map(q => S.titik.length / 5 * S.jarak * S.putaran / q.tamat * 3.6);
  lapor(`${id} ${ting}${hp ? ' (map HP)' : ''}`, semua && !R.aneh && R.diam.every(d => d < 8) && R.loncat <= 1 && T.every((t, i) => !i || t >= T[i - 1]) && hasil.posisi === L.posisi && hasil.baris.length === 4,
    `${L.urutan.map(q => q.nama + ' ' + (q.tamat ? jam(q.tamat) : 'belum')).join(', ')}; satu putaran lawan ${Math.min(...putar).toFixed(0)} sampai ${Math.max(...putar).toFixed(0)} detik (rata-rata ${Math.max(...laju).toFixed(0)} km/jam), diam paling lama ${Math.max(...R.diam).toFixed(1)} detik, di luar aspal ${Math.max(...R.luar).toFixed(1)} detik, dipindahkan ${R.loncat} kali`);
  console.log('#' + JSON.stringify({ id, ting, hp, cepat: Math.min(...L.lawan.map(q => q.tamat || 1e9)) / S.putaran })); process.exit(gagal ? 1 : 0);
}

// ---------- sirkuitnya: jalannya cukup lebar, pembatasnya di luar lintasan, dan garis balapnya di dalam aspal
for (const S of SIRKUIT) { const L = buatBalapan(S.id), J = L.lintasan; let sempit = 1e9, tepi = 1e9, dekat = 1e9, dalam = 0; for (let i = 0; i < J.n; i++) { sempit = Math.min(sempit, J.kiri[i] + J.kanan[i]); tepi = Math.min(tepi, J.kiri[i] - J.garis[i], J.kanan[i] + J.garis[i]); const [x, y] = J.titik(i, J.garis[i]); dalam = Math.min(dalam, tinggiLantai(x + 11.85, 4.6 - y) ?? 0); for (const b of L.pembatas) if (Math.abs(b.z - J.z[i]) < 1.5) dekat = Math.min(dekat, Math.hypot(b.x - x, b.y - y)); }
  lapor('sirkuit ' + S.id, sempit > 3.3 && tepi > .9 && dekat > 1.9 && dalam < -2.9 && L.mulai[0] < 0, `${Math.round(J.panjang)} m, ${S.putaran} putaran, bagian tersempit ${sempit.toFixed(1)} m, garis balap paling dekat ${tepi.toFixed(2)} m dari tepi dan ${dekat.toFixed(1)} m dari ${L.pembatas.length} pembatas, lantai basemen ${dalam.toFixed(1)} m`); }

const K = await petaBalap(false);
{ // sebelum "Mulai" tidak ada yang bisa mencuri start, dan gas yang ditahan waktu hitung mundur tidak membuat mobilnya lompat
  const L = buatBalapan('kampus', 'jago'), x0 = L.mulai[0], y0 = L.mulai[1]; siap(K, L); const m = new Mobil(...L.mulai, 'D'); m.auto = true; let geser = 0, bot = 0; const awal = L.lawan.map(q => [q.m.x, q.m.y]); while (L.t < -H) { m.satu(H, L.masukan(m, { auto: true, setir: 0, gas: 1 }), K); K.tumbuk(m, H); K.gerakkan(H); L.langkah(m, H, K); geser = Math.max(geser, Math.hypot(m.x - x0, m.y - y0)); L.lawan.forEach((q, i) => { bot = Math.max(bot, Math.hypot(q.m.x - awal[i][0], q.m.y - awal[i][1])); }); }
  lapor('tidak ada yang mencuri start', geser < .3 && bot < .3 && L.posisi === 1, `gas diinjak selama hitung mundur: pemain bergeser ${(geser * 100).toFixed(0)} cm, lawan ${(bot * 100).toFixed(0)} cm, posisi awal ${L.posisi}`); }
{ // pemain berhenti melintang di tengah jalan: lawan yang datang lagi harus lewat atau mengitari, bukan macet selamanya
  const L = buatBalapan('kampus', 'sedang'), J = L.lintasan, f = 62, [x, y] = J.titik(f, 1.2), t = J.arah(f) + .5; siap(K, L); const m = new Mobil(x, y, t, 'P'); m.auto = true; let diam = 0; const lewat = [0, 0, 0]; for (let u = 0; u < 90; u += H) { m.satu(H, { auto: true, setir: 0, rem: 1 }, K); K.tumbuk(m, H); K.gerakkan(H); L.langkah(m, H, K); L.lawan.forEach((q, i) => { if (!lewat[i] && q.f > f + 12) lewat[i] = u; if (L.jalan && !lewat[i] && Math.abs(q.m.v) < .5) diam += H; }); }
  lapor('jalan terhalang mobil pemain', lewat.every(v => v), `ketiganya lewat pada detik ${lewat.map(v => v.toFixed(0)).join(', ')}, diam di depannya ${diam.toFixed(1)} detik`); }
{ // salah arah diberi tahu, keluar jauh ditawari kembali, dan "Taruh lagi di lintasan" menaruh mobil di jalan menghadap ke depan
  const L = buatBalapan('kampus', 'santai'), J = L.lintasan; siap(K, L); const m = new Mobil(...L.mulai, 'D'); m.auto = true; for (let u = 0; u < 5; u += H) { m.satu(H, L.masukan(m, { auto: true, setir: 0, gas: 0, rem: 1 }), K); L.langkah(m, H, K); } const [x, y] = J.titik(93, 0), a = J.arah(93); m.kembali([x, y, a + Math.PI]); L.aku.f = 93; const teks = new Set(); for (let u = 0; u < 3; u += H) { m.satu(H, { auto: true, setir: 0, gas: .6 }, K); L.langkah(m, H, K); teks.add(L.perbarui(m).teks); }
  m.kembali([x + Math.cos(a + 1.57) * 30, y + Math.sin(a + 1.57) * 30, a]); L.langkah(m, H, K); teks.add(L.perbarui(m).teks); L.kembali(m); L.langkah(m, H, K); const beda = Math.abs(Math.atan2(Math.sin(m.t - J.arah(L.aku.f)), Math.cos(m.t - J.arah(L.aku.f))));
  lapor('salah arah, keluar jauh, ditaruh lagi', teks.has('Arahnya kebalik') && teks.has('Kembali ke lintasan') && Math.abs(L.aku.w) < .3 && beda < .05, `pesannya: ${[...teks].filter(Boolean).join(', ')}; ditaruh ${Math.abs(L.aku.w).toFixed(2)} m dari tengah jalan`); }

// ---------- balapan penuh, tiap proses satu
const tugas = [...SIRKUIT.flatMap(S => Object.keys(TINGKAT).map(t => [S.id, t])), ['kampus', 'sedang', 'hp'], ['kampus', 'jago', 'hp']], C = []; await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => { while (tugas.length) { const t = tugas.shift(); await new Promise(f => { const p = spawn(process.execPath, [fileURLToPath(import.meta.url), 'satu', ...t], { stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; p.stdout.on('data', d => s += d); p.on('close', kode => { for (const b of s.trim().split('\n')) if (b[0] === '#') C.push(JSON.parse(b.slice(1))); else console.log(b); if (kode) gagal++; f(); }); }); } }));
for (const S of SIRKUIT) { const c = t => C.find(q => q.id === S.id && q.ting === t && !q.hp)?.cepat, [a, b, d] = ['santai', 'sedang', 'jago'].map(c); lapor(`tingkat lawan di ${S.id}`, a > b * 1.08 && b > d * 1.04, `lawan tercepat per putaran: santai ${a?.toFixed(0)}, sedang ${b?.toFixed(0)}, jago ${d?.toFixed(0)} detik`); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
