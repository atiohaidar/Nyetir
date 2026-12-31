// Penjaga kelancaran komputer (maps/telyu/tampilan/grafis/lancar.js) dengan komputer rekaan: mengejar 60, tidak bolak-balik, dan tidak menurunkan gambar kalau tidak ada gunanya. Jalankan: node uji/lancar-komputer.mjs
import { penjaga, TANGGA } from '../maps/telyu/tampilan/grafis/lancar.js'; import { buatDetak } from '../js/irama.js';
let gagal = 0; const lapor = (n, ok, isi) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', isi); }; let sd = 5; const acak = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; };
// kartu(t) = milidetik kartu grafis di tinggi penuh, js(t) = milidetik JavaScript, tetap = bagian beban kartu grafis yang tidak ikut ringan (spion, bayangan), kaku = layar yang membulatkan tiap bingkai ke gambar layar berikutnya
function jalan({ kartu, js = () => 5, hz = 60, detik = 120, ukur = true, mutu = 'tinggi', kunci = false, hp = false, tetap = 0, kaku = false, sentak = 0 }) {
  const G = penjaga({ mutu, kunci, hp, permainan: true }), P = [{ s: 0, i: G.i }], R = [], p = 1000 / hz; let t = 0, siap = 0;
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

// ---------- irama: rata-rata 30 yang jaraknya melompat 17, 33, 50 terasa lebih tersendat dari 30 yang rata. JavaScript dan kartu grafis jalan bersamaan, paling banyak dua gambar mengantre; yang dihitung waktu gambarnya sampai di layar
function tampil({ kartu, js = () => 6, hz = 60, detik = 90, ukur = true, mutu = 'tinggi', kunci = false, detak = true }) {
  const G = penjaga({ mutu, kunci, permainan: true }), D = buatDetak(), p = 1000 / hz, R = [], P = [{ s: 0, i: G.i }], Q = []; let t = 0, bebas = 0, dunia = 0, layar = 0, lepas = 0, dulu = false;
  while (t < detik * 1000) {
    let u = Math.ceil((Math.max(t + .01, bebas) - 1e-6) / p) * p; while (Q.length && Q[0] <= u) Q.shift(); if (Q.length >= 2) { u = Math.ceil(Q[0] / p) * p; while (Q.length && Q[0] <= u) Q.shift(); } t = u; if (detak && !D.giliran(t)) { bebas = t + .2; continue; }
    const s = t / 1000, ayun = 1 + .15 * Math.sin(s * 1.3), k = kartu(s) * TANGGA[G.i][2] * ayun * (.85 + acak() * .3), w = js(s) * ayun * (.8 + acak() * .4), dt = Math.min(.1, (t - dunia) / 1000); dunia = t; bebas = t + w; const jadi = Math.max(Q.at(-1) || 0, bebas) + k, l = Math.ceil(jadi / p) * p; Q.push(jadi); R.push([s, l - layar, l - t]); layar = l;
    if (ukur) G.kartu(k); if (G.bingkai(dt, detak ? D.sasaran : 0)) { D.pindah(); P.push({ s, i: G.i }); } if (detak) { D.selesai(w, ukur ? k : null); if (dulu && !D.terkunci) lepas++; dulu = D.terkunci; }
  }
  const J = (a, b = 1e9) => R.filter(r => r[0] >= a && r[0] < b).map(r => r[1]), laju = (a, b) => { const q = J(a, b); return 1000 * q.length / q.reduce((x, y) => x + y, 0); }, rata = (a, b) => { const q = J(a, b), m = [...q].sort((x, y) => x - y)[q.length >> 1]; return q.filter(d => Math.abs(d - m) < p * .5).length / q.length; }; const susul = a => { const q = R.filter(r => r[0] >= a).map(r => r[2]); return q.reduce((x, y) => x + y, 0) / q.length; }; return { G, D, P, laju, rata, susul, lepas };
}
const irama = (h, a = 25) => `${h.laju(a).toFixed(1)} bingkai per detik, ${(h.rata(a) * 100).toFixed(0)}% rata, ${h.susul(a).toFixed(0)} ms sampai di layar, ${h.lepas} kali dicoba lebih cepat, akhirnya ${h.G.kini.mutu} ${h.G.kini.skala}`;
for (const ukur of [true, false]) { const cara = ukur ? 'terukur' : 'tidak terukur';
  for (const v of [24, 26]) { const o = { kartu: di(v / .175), mutu: 'ringan', kunci: true, ukur }, a = tampil({ ...o, detak: false }), b = tampil(o); lapor(`kartu grafis ${v} ms di ujung tangga, ${cara}: lebih rata dan lebih cepat sampai di layar`, b.rata(25) > a.rata(25) + .15 && b.susul(25) < a.susul(25) - 5 && b.laju(25) > 28.5, `dulu ${irama(a)}; sekarang ${irama(b)}`); }
  { const h = tampil({ kartu: di(7), ukur }); lapor(`komputer kuat, ${cara}: tidak pernah dikunci`, h.laju(2) > 59 && h.P.length === 1 && !h.D.terkunci, irama(h, 2)); }
  { const h = tampil({ kartu: di(30), ukur }); lapor(`cukup diringankan, ${cara}: tetap 60, tidak dikunci`, h.laju(25) > 57 && !h.D.terkunci, irama(h)); }
  { const h = tampil({ kartu: s => s < 40 ? 148 : 50, mutu: 'ringan', kunci: true, ukur, detik: 240 }); lapor(`tempat yang berat terlewati, ${cara}: kembali 60`, h.laju(25, 40) < 32 && h.laju(150) > 57, `${h.laju(25, 40).toFixed(1)} lalu ${h.laju(150).toFixed(1)}`); }
}
{ const h = tampil({ kartu: di(8), js: di(22), detik: 200 }); lapor('prosesor yang lambat: gambarnya tidak dikorbankan', h.G.i === 2 && h.P.filter(q => q.s > 15).length === 0, irama(h)); }
{ const o = { kartu: di(185), mutu: 'ringan', kunci: true }, h = tampil(o), a = tampil({ ...o, detak: false }); lapor('30 pun tidak selalu tercapai: kunci tidak menolong, tapi juga tidak merusak', h.rata(25) >= a.rata(25) - .06 && h.laju(25) > a.laju(25) - 3, `dulu ${irama(a)}; sekarang ${irama(h)}`); }
for (const hz of [120, 144]) { const o = { kartu: di(150), mutu: 'ringan', kunci: true, hz }, a = tampil({ ...o, detak: false }), h = tampil(o); lapor(`layar ${hz} Hz: dikunci ke pecahan lajunya`, h.D.terkunci && h.rata(25) > a.rata(25) && h.laju(25) > 24, `dulu ${irama(a)}; sekarang ${irama(h)}`); }
for (const hz of [30, 50, 144]) { const h = tampil({ kartu: di(4), js: di(2), hz }); lapor(`layar ${hz} Hz dan komputernya kuat: semua gambar layar dipakai`, h.laju(10) > hz * .97 && !h.D.terkunci, irama(h, 10)); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
