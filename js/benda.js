// Benda ringan di pinggir jalan: bangku, pot, dan bak terdorong menurut beratnya; rambu, patok, dan pohon kecil roboh; perdu diterobos dan menahan mobil sedikit (kira-kira seperlima berat mobil).
// Daftarnya maps/telyu/data/jalur/mobil/benda.json (alat/benda.mjs). Di peta tabrakan bendanya tertulis sebagai petak tertutup; waktu petanya dimuat petak itu dibuka dan bendanya hidup di sini.
// Yang tidak ada di peta (versi HP menggambar lebih sedikit) tidak pernah hidup, jadi yang ditabrak selalu yang tampak. Yang sudah ditinggal jauh kembali ke tempatnya
import { ATUR as A } from './gerak.js'; import { ERTIGA } from './kendaraan.js';
const BERAKAR = { pohon: 42000, tanaman: 15000 }, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), KOTAK = 8, PULIH = 120, kunci = (x, y) => Math.floor(x / KOTAK) * 100000 + Math.floor(y / KOTAK);
// berat (kg), perkiraan dari ukurannya: bangku kayu dan besi, tiang rambu dengan umpaknya, kayu basah
const berat = (jenis, p, l, h) => BERAKAR[jenis] ? jepit(900 * Math.PI * p * p * h * 1.6, 4, 90) : jenis === 'tiang' ? jepit(6 + 7 * h, 7, 28) : jepit(8 + 60 * p * l * 4 * h, 10, 130);
export const PATAH = { laju: .7, tiang: 90, ...BERAKAR };  // m/s laju bumper sampai akar atau umpaknya menyerah, lalu dorongan yang dimakannya (N s): pohon dan tanaman berbatang sekian kali jari-jari batang pangkat dua kali 1 meter, rambu tetap
export function pasangBenda(K, data) {
  const semua = data.benda.map(([jenis, x, z, g, p, l, tinggi, petak], no) => { const t = g * Math.PI / 180, M = berat(jenis, p, l, tinggi); return { no, ringan: true, jenis, x, y: -z, t, c: Math.cos(t), s: Math.sin(t), p, l, tinggi, petak, M, im: 1 / M, ii: 12 / (M * 4 * (p * p + l * l)), vx: 0, vy: 0, w: 0, bangun: false, x0: x, y0: -z, t0: t, miring: 0, angguk: 0, vMiring: 0, vAngguk: 0, hidup: false, jatuh: false, rebah: 0, vRebah: 0, ax: 1, ay: 0 }; });
  const peta = new Map(), taruh = k => { const n = kunci(k.x, k.y); if (n === k.n) return; peta.get(k.n)?.delete(k); (peta.get(n) || peta.set(n, new Set()).get(n)).add(k); k.n = n; }, perdu = data.perdu.map(([x, z, r]) => ({ x, y: -z, x0: x, y0: -z, r: r * .75, gepeng: 0 }));
  const semak = new Map(); for (const q of perdu) { const n = kunci(q.x, q.y); (semak.get(n) || semak.set(n, []).get(n)).push(q); }
  const bangun = new Set(), berubah = new Set(), gepeng = new Set();
  const dekat = (x, y, r = 4, peta1 = peta) => { const o = []; if (!(Math.abs(x) < 1e5 && Math.abs(y) < 1e5)) return o; for (let i = Math.floor((x - r) / KOTAK); i <= Math.floor((x + r) / KOTAK); i++) for (let j = Math.floor((y - r) / KOTAK); j <= Math.floor((y + r) / KOTAK); j++) for (const k of peta1.get(i * 100000 + j) || []) o.push(k); return o; };
  // petak tertutup di kotak a..b jadi seperti petak di sekelilingnya: jalan rata, atau kanstin setinggi tetangganya. oh = letak lapisan tinggi petaknya
  const bukaPetak = (isi, x0, z0, W, H, oh, [a, b, c, d]) => {
    const s = .1, i0 = Math.round((a - x0) / s), j0 = Math.round((b - z0) / s), i1 = Math.round((c - x0) / s), j1 = Math.round((d - z0) / s); if (i1 < 0 || j1 < 0 || i0 >= W || j0 >= H) return false; const L = [], tinggi = n => isi[oh + n] > 127 ? isi[oh + n] - 256 : isi[oh + n]; let rata = 0; const naik = [];
    for (let j = Math.max(0, j0 - 2); j <= Math.min(H - 1, j1 + 2); j++) for (let i = Math.max(0, i0 - 2); i <= Math.min(W - 1, i1 + 2); i++) { const n = j * W + i, v = isi[n]; if (i >= i0 - 1 && i <= i1 + 1 && j >= j0 - 1 && j <= j1 + 1) { if (v === 2 ? i >= i0 && i <= i1 && j >= j0 && j <= j1 : v === 1) L.push(n); } else if (v === 0) rata++; else if (v === 1) naik.push(tinggi(n)); }
    const h = naik.sort((a, b) => a - b)[naik.length >> 1]; let ada = false; // kaki atau tepi bendanya sendiri tercatat sebagai tanah tinggi: ikut diratakan
    for (const n of L) { const v = isi[n]; if (v === 2) ada = true; if (naik.length > rata) { if (v === 2 || Math.abs(tinggi(n) - h) > 14) { isi[n] = 1; isi[oh + n] = h & 255; } } else if (v === 2 || !naik.length) isi[n] = 0; } return ada; };
  // dipanggil sekali untuk tiap potongan peta: peta inti dan tiap ubin
  const buka = (isi, x0, z0, W, H, oh) => { const x1 = x0 + W * .1 + 1, z1 = z0 + H * .1 + 1, luar = (a, b, c, d) => a > x1 || b > z1 || c < x0 - 1 || d < z0 - 1; /* kebanyakan jauh di luar potongan ini */ for (const k of semua) if (!luar(k.petak[0], k.petak[1], k.petak[2], k.petak[3]) && bukaPetak(isi, x0, z0, W, H, oh, k.petak) && !k.hidup) { k.hidup = true; taruh(k); } for (const p of data.petakPerdu) if (!luar(p[0], p[1], p[0], p[2])) bukaPetak(isi, x0, z0, W, H, oh, [p[0], p[1], p[0], p[2]]); };
  const pulihkan = k => { Object.assign(k, { x: k.x0, y: k.y0, t: k.t0, c: Math.cos(k.t0), s: Math.sin(k.t0), vx: 0, vy: 0, w: 0, bangun: false, jatuh: false, rebah: 0, vRebah: 0 }); bangun.delete(k); taruh(k); berubah.add(k); };
  const roboh = (k, nx, ny, u) => { k.jatuh = true; k.ax = nx * k.c + ny * k.s; k.ay = ny * k.c - nx * k.s; /* arah robohnya menurut badannya sendiri */ k.vRebah = jepit(u / Math.max(.6, k.tinggi), .4, 7); if (k.jenis === 'tiang') { k.vx = nx * u * .7; k.vy = ny * u * .7; } berubah.add(k); bangun.add(k); };
  // tiang dan pohon: berakar, jadi menahan sampai patah. m = kendaraan yang kena, momentumnya berkurang sebesar dorongan yang dimakan
  function terjang(m, h) {
    const { UKURAN: U, ATUR: A, BADAN } = m.spek || ERTIGA, B = m.kotakBadan?.() || [{ x: m.x, y: m.y, t: m.t, v: m.v, vl: m.vl, w: m.w, a: -U.belakang, b: U.L + U.depan, l: U.W / 2 }], besar = !!m.kotakBadan; let kena = null;
    for (const n of B) { const c = Math.cos(n.t), s = Math.sin(n.t), { a, b, l } = n, tengah = (a + b) / 2;
      for (const k of dekat(n.x + tengah * c, n.y + tengah * s, (b - a) / 2 + 1)) { if (k.jatuh || k.jenis === 'benda') continue; const X = k.x - n.x, Y = k.y - n.y, f = X * c + Y * s, w = Y * c - X * s, qf = jepit(f, a, b), qw = jepit(w, -l, l), r = Math.max(k.p, k.l); let nf = f - qf, nw = w - qw, d = Math.hypot(nf, nw); if (d > r) continue;
        if (d < 1e-6) { const p = [[b - f, 1, 0], [f - a, -1, 0], [l - w, 0, 1], [l + w, 0, -1]].sort((p, q) => p[0] - q[0])[0]; nf = p[1]; nw = p[2]; d = -p[0]; } else { nf /= d; nw /= d; }
        const un = (n.v - n.w * qw) * nf + (n.vl + n.w * qf) * nw; if (un <= .02) continue; const nx = nf * c - nw * s, ny = nf * s + nw * c, J = BERAKAR[k.jenis] ? PATAH[k.jenis] * k.p * k.p : PATAH.tiang, habis = un > PATAH.laju;
        if (!besar) { const e = qf - BADAN.b, lengan = e * nw - qw * nf, mudah = 1 / A.massa + lengan * lengan / BADAN.putar, j = habis ? Math.min(J + k.M * un * .5, un * .7 / mudah) : un / mudah; m.v -= j * nf / A.massa; m.vl -= j * nw / A.massa - lengan * j / BADAN.putar * BADAN.b; m.w -= lengan * j / BADAN.putar; if (!habis) { m.x -= nx * Math.min(.03, r - d); m.y -= ny * Math.min(.03, r - d); } }
        if (habis || besar) roboh(k, nx, ny, un); if (!kena || un > kena.laju) kena = { jenis: 'benda', laju: un * (habis ? .5 : 1), benda: k, x: k.x, y: k.y, hentak: 0 }; }
      let semakKena = false; for (const q of dekat(n.x + tengah * c, n.y + tengah * s, (b - a) / 2 + 2, semak)) { const X = q.x - n.x, Y = q.y - n.y, f = X * c + Y * s, w = Y * c - X * s; if (Math.hypot(f - jepit(f, a, b), w - jepit(w, -l, l)) > q.r) continue; if (!q.gepeng) { q.gepeng = 1; gepeng.add(q); } semakKena = true; }
      if (semakKena && !besar) { const u = Math.hypot(m.v, m.vl); if (u > .3) { const e = Math.max(0, 1 - (1.1 + .22 * u) * h / u); m.v *= e; m.vl *= e; } } }
    return kena;
  }
  // sebelum hitungan benturan: benda yang didorong kencang di sisi pendeknya ikut terguling. Kotaknya tetap sama, yang rebah gambarnya
  function langkah(h) {
    for (const k of bangun) { let diam = !k.bangun;
      if (k.jenis === 'benda') { taruh(k); const u = Math.hypot(k.vx, k.vy); if (!k.jatuh && u > 2.2) { const nx = k.vx / u, ny = k.vy / u, sisi = Math.abs(nx * k.c + ny * k.s) * k.p + Math.abs(ny * k.c - nx * k.s) * k.l; if (k.tinggi > sisi * 2.2) roboh(k, nx, ny, u * .5); } }
      if (k.jatuh && k.rebah < 1) { diam = false; k.vRebah += 14 / Math.max(.6, k.tinggi) * Math.sin(Math.max(.1, k.rebah * Math.PI / 2)) * h; k.rebah += k.vRebah * h / (Math.PI / 2); if (k.rebah >= 1) { k.rebah = 1; k.vRebah = 0; } }
      if (k.jenis === 'tiang') { const u = Math.hypot(k.vx, k.vy); if (u > 0) { const e = Math.max(0, u - .5 * A.g * h) / u; k.vx *= e; k.vy *= e; const x = k.x + k.vx * h, y = k.y + k.vy * h; if (K.padat(x, y, K.tinggiDasar(k.x, k.y))) k.vx = k.vy = 0; else { k.x = x; k.y = y; taruh(k); } diam = false; } }
      berubah.add(k); if (diam) bangun.delete(k); }
  }
  // yang sudah dipindah dan jauh dari pemain kembali ke tempatnya, tanpa kelihatan
  let hitung = 0; const digeser = new Set(), rapikan = (x, y) => { for (const k of berubah) digeser.add(k); if (++hitung % 60) return; for (const k of digeser) if (Math.hypot(k.x - x, k.y - y) > PULIH && Math.hypot(k.x0 - x, k.y0 - y) > PULIH) { pulihkan(k); digeser.delete(k); } for (const q of perdu) if (q.gepeng && Math.hypot(q.x - x, q.y - y) > PULIH) { q.gepeng = 0; gepeng.add(q); } };
  const B = { semua, perdu, gepeng, bangun, berubah, dekat, buka, terjang, langkah, rapikan, sentuh(k) { k.bangun = true; bangun.add(k); }, ulang() { for (const k of semua) if (k.jatuh || k.x !== k.x0 || k.y !== k.y0 || k.t !== k.t0) pulihkan(k); for (const q of perdu) if (q.gepeng) { q.gepeng = 0; gepeng.add(q); } digeser.clear(); } };
  const D = K.D; K.benda = B; buka(K.isi, D.x, D.z, D.lebar, D.tinggi, K.awal + K.W * K.H); K.blok.fill(NaN); return B;
}
