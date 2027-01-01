// Ngebut melewati tanjakan: mobilnya loncat, bannya ikut lepas dari tanah, jatuhnya sesuai gaya berat, dan mendarat dengan tenang. Jalan biasa: bannya tetap menapak. node uji/loncat.mjs
import { Mobil, LANGKAH as H } from '../js/gerak.js'; let gagal = 0; const lapor = (n, ok, t) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', t); };
// gundukan: naik `tinggi` m sepanjang `n` m, lalu langsung datar lagi di bawah (turun sepanjang `m` m)
const tanah = (tinggi, n, m) => { const z = x => x < 40 ? 0 : x < 40 + n ? tinggi * (1 - Math.cos(Math.PI * (x - 40) / n)) / 2 : x < 40 + n + m ? tinggi * (1 + Math.cos(Math.PI * (x - 40 - n) / m)) / 2 : 0; return { tinggi: z, ban: x => ({ z: z(x), x: (z(x + .05) - z(x - .05)) / .1, y: 0, naik: false }) }; };
const lari = (jenis, km, K) => { const m = new Mobil(0, 0, 0, 'D', jenis); m.auto = true; m.pegas(0, K); for (let i = 0; i < 1 / H; i++) { m.v = km / 3.6; m.x = 0; m.satu(H, { auto: true, setir: 0 }, K); } const R = { udara: 0, tinggi: 0, tempel: 0, g: [], m }; let vz = 0;
  for (let i = 0; i < 8 / H && m.x < 200; i++) { vz = m.vz; m.satu(H, { auto: true, setir: 0, gas: .3 }, K); const semua = m.beban.every(n => n === 0); if (semua) { R.udara += H; R.g.push((m.vz - vz) / H); } R.tinggi = Math.max(R.tinggi, Math.min(...m.angkat));
    m.ban.forEach((z, j) => { const [f, w] = m.spek.RODA[j], badan = m.z + (f - m.spek.BADAN.b) * m.angguk + w * m.miring; R.tempel = Math.max(R.tempel, badan - z); }); } return R; };
for (const jenis of ['ertiga', 'avanza', 'motor']) {
  const a = lari(jenis, 90, tanah(1.2, 14, 14)), turun = m => m.spek.BEBAN[2] / m.spek.BADAN.pegas + .021 + .12;
  lapor(jenis + ' 90 km/jam di tanjakan: loncat', a.udara > .25 && a.tinggi > .1, `${a.udara.toFixed(2)} detik di udara, ban terangkat ${(a.tinggi * 100).toFixed(0)} cm`);
  lapor(jenis + ', ban ikut badannya', a.tempel < turun(a.m), `jarak badan ke ban paling jauh ${(a.tempel * 100).toFixed(0)} cm dari keadaan tanpa beban`);
  lapor(jenis + ', jatuhnya menurut gaya berat', a.g.every(g => Math.abs(g + 9.81) < .02), `${a.g.length} langkah di udara`);
  lapor(jenis + ', mendarat tenang', a.m.angkat.every(v => v === 0) && Math.abs(a.m.vz) < .05 && Math.abs(a.m.angguk) < .02 && Math.abs(a.m.miring) < .01, `laju naik turun ${a.m.vz.toFixed(3)} m/s, angguk ${(a.m.angguk * 57.3).toFixed(1)} derajat, ${(a.m.v * 3.6).toFixed(0)} km/jam`);
  const b = lari(jenis, 25, tanah(1.2, 14, 14)), c = lari(jenis, 90, tanah(0, 14, 14)); lapor(jenis + ', pelan dan di jalan rata tetap menapak', !b.udara && !b.tinggi && !c.udara && !c.tinggi, `25 km/jam ${b.udara.toFixed(2)} detik, rata ${c.udara.toFixed(2)} detik`);
}
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
