// Penjaga kelancaran komputer (maps/tult/grafis/lancar.js) dengan komputer rekaan: mengejar 60, tidak bolak-balik, dan tidak menurunkan gambar kalau tidak ada gunanya. Jalankan: node uji/lancar-komputer.mjs
import { penjaga, TANGGA } from '../maps/tult/grafis/lancar.js';
let gagal = 0; const lapor = (n, ok, isi) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', isi); }; let sd = 5; const acak = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; };
// kartu(t) = milidetik kartu grafis di tinggi penuh, js(t) = milidetik JavaScript, tetap = bagian beban kartu grafis yang tidak ikut ringan (spion, bayangan), kaku = layar yang membulatkan tiap bingkai ke gambar layar berikutnya
function jalan({ kartu, js = () => 5, hz = 60, detik = 120, ukur = true, mutu = 'tinggi', kunci = false, hp = false, tetap = 0, kaku = false, sentak = 0 }) {
  const G = penjaga({ mutu, kunci, hp }), P = [{ s: 0, i: G.i }], R = [], p = 1000 / hz; let t = 0, siap = 0;
  while (t < detik * 1000) { const a = .95 + acak() * .1, k = kartu(t / 1000) * TANGGA[G.i][2] * a, w = Math.max(k + tetap, js(t / 1000) * a) + (sentak && acak() < sentak ? 50 : 0); siap = kaku ? t + Math.ceil(w / p - 1e-6) * p : Math.max(siap, t) + w; const u = kaku ? siap : Math.max(t + p, Math.ceil(siap / p - 1e-6) * p), dt = u - t; t = u; R.push([t / 1000, dt]); if (ukur) G.kartu(k); if (G.bingkai(Math.min(.1, dt / 1000))) P.push({ s: t / 1000, i: G.i }); }
  const laju = (a, b = 1e9) => { const J = R.filter(r => r[0] >= a && r[0] < b); return 1000 * J.length / J.reduce((x, r) => x + r[1], 0); }; return { G, P, laju, turun: P.filter((q, n) => n && q.i > P[n - 1].i).length, naik: P.filter((q, n) => n && q.i < P[n - 1].i).length };
}
const cerita = h => `${h.laju(10).toFixed(1)} bingkai per detik, ${h.turun} kali turun, ${h.naik} kali naik, akhirnya ${h.G.kini.mutu} ${h.G.kini.skala}`, di = v => () => v;
for (const ukur of [true, false]) { const cara = ukur ? 'terukur' : 'tidak terukur';
  { const h = jalan({ kartu: di(7), ukur }); lapor(`komputer kuat, ${cara}: gambarnya utuh`, h.P.length === 1 && h.laju(1) > 59, cerita(h)); }
  for (const v of [20, 26, 34, 45]) { const h = jalan({ kartu: di(v), ukur }), mulai = h.P.at(-1).s; lapor(`kartu grafis ${v} ms, ${cara}: sampai 60`, h.laju(20) > 57.5 && h.P[1].s < 3.5 && h.naik <= 5, `turun pertama detik ${h.P[1].s.toFixed(1)}, terakhir pindah detik ${mulai.toFixed(0)}, ${cerita(h)}`); }
  { const h = jalan({ kartu: di(24), ukur, kaku: true }); lapor(`layar kaku, ${cara}: tetap sampai 60`, h.laju(20) > 57, cerita(h)); }
  { const h = jalan({ kartu: di(150), ukur }); lapor(`sangat lemah, ${cara}: paling ringan`, h.G.i === TANGGA.length - 1, cerita(h)); }
  { const h = jalan({ kartu: di(8), js: di(26), ukur, detik: 600 }); lapor(`yang lambat JavaScript, ${cara}: gambarnya tidak dikorbankan`, h.G.kini.mutu === 'tinggi' && h.G.i === 2 && h.P.length <= 13, cerita(h)); }
  for (const hz of [30, 50]) { const h = jalan({ kartu: di(12), hz, ukur, detik: 600 }); lapor(`layar ${hz} Hz, ${cara}: gambarnya utuh`, h.G.i === 2 && h.P.length <= 13, cerita(h)); }
  { const h = jalan({ kartu: di(12), ukur, sentak: .02 }); lapor(`sentakan jarang, ${cara}: gambarnya tidak turun`, h.G.i === 2 && h.P.length <= 3, cerita(h)); }
  { const h = jalan({ kartu: s => s < 30 ? 30 : 6, ukur, detik: 200 }); lapor(`beban hilang, ${cara}: ketajamannya kembali`, h.G.kini.skala === 1, cerita(h)); }
}
{ const h = jalan({ kartu: di(12), tetap: 9 }); lapor('beban di luar pengukur (spion, bayangan): tetap diringankan', h.laju(20) > 57, cerita(h)); }
{ const h = jalan({ kartu: di(60), kunci: true }); lapor('mutu dikunci orangnya: hanya ketajaman yang turun', h.G.kini.mutu === 'tinggi' && h.G.kini.skala < .7, cerita(h)); }
{ const h = jalan({ kartu: di(40), mutu: 'ultra' }); lapor('dari ultra', h.laju(20) > 57, cerita(h)); }
{ const h = jalan({ kartu: di(60), mutu: 'ringan', hp: true }); lapor('telepon: cukup 30, tidak diburamkan lebih dari itu', h.laju(20) > 29 && h.G.kini.skala === 1, cerita(h)); }
{ const h = jalan({ kartu: di(110), mutu: 'ringan', hp: true }); lapor('telepon lemah: turun sampai 30', h.laju(20) > 28 && h.G.kini.skala < 1, cerita(h)); }
{ const h = jalan({ kartu: di(150), mutu: 'ringan' }), k = jalan({ kartu: di(150), mutu: 'ringan', kunci: true }); lapor('ringan yang tersendat pindah ke super ringan, kecuali dikunci', h.G.kini.mutu === 'super' && k.G.kini.mutu === 'ringan' && h.naik <= 5, cerita(h)); }
{ const h = jalan({ kartu: di(75), mutu: 'ringan', kunci: true }); lapor('ringan dikunci dan masih berat: detail yang jauh ikut dikurangi, tidak mentok di ketajaman', h.G.kini.mutu === 'ringan' && h.G.kini.rinci <= .5 && jalan({ kartu: di(7), mutu: 'ringan', kunci: true }).G.kini.rinci === 1, cerita(h) + ', detail ' + h.G.kini.rinci); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
