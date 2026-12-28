// Mencari jalan yang benar-benar bisa disetir dari letak mobil sekarang ke jalan: maju dan mundur, dengan belokan yang sanggup dilakukan mobilnya. Dipakai patroli.js waktu mobil yang tertangkap dikawal pergi.
// cariKeluar(...) = generator. Tiap yield berarti boleh berhenti dulu (hitungannya dicicil antar gambar supaya tidak tersendat); hasil akhirnya [{ x, y, t, arah }] tiap RUAS meter, atau null
export const RUAS = .3; const LANGKAH = 1.2, SEL = .8, SUDUT = 24, K = [0, 1 / 13, -1 / 13, 1 / 6.4, -1 / 6.4], putar = a => Math.atan2(Math.sin(a), Math.cos(a));
// maju sejauh d dengan lengkung k
export const geser = ([x, y, t], k, d) => { const b = t + k * d; return Math.abs(k) < 1e-4 ? [x + d * Math.cos(t), y + d * Math.sin(t), t] : [x + (Math.sin(b) - Math.sin(t)) / k, y - (Math.cos(b) - Math.cos(t)) / k, putar(b)]; };
// kena(x, y, t, rapat) = badannya menyentuh sesuatu; taksir(x, y) = kira-kira berapa meter lagi; sampai(x, y, t) = sudah di tujuan; berat(x, y) = pengali biaya (rumput lebih mahal dari jalan)
export function* cariKeluar(awal, { kena, taksir, sampai, berat = () => 1, batas = 40000 }) {
  const kunci = (x, y, t) => (Math.floor(x / SEL) + 5000) * 10000 * SUDUT + (Math.floor(y / SEL) + 5000) * SUDUT + (Math.round(t / (2 * Math.PI) * SUDUT) + SUDUT) % SUDUT, biaya = new Map(), tumpuk = [];
  const masuk = q => { let i = tumpuk.length; tumpuk.push(q); while (i) { const p = (i - 1) >> 1; if (tumpuk[p].f <= q.f) break; tumpuk[i] = tumpuk[p]; i = p; } tumpuk[i] = q; };
  const ambil = () => { const a = tumpuk[0], q = tumpuk.pop(); if (tumpuk.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= tumpuk.length) break; if (c + 1 < tumpuk.length && tumpuk[c + 1].f < tumpuk[c].f) c++; if (tumpuk[c].f >= q.f) break; tumpuk[i] = tumpuk[c]; i = c; } tumpuk[i] = q; } return a; };
  masuk({ p: awal, g: 0, f: 0, arah: 1, k: 0, dari: null, n: 0 });
  for (let hit = 0; tumpuk.length && hit < batas; hit++) {
    if (hit % 40 === 39) yield; const q = ambil(); if (q.tutup) continue; const [x, y, t] = q.p;
    if (q.n > 1 && q.arah > 0 && sampai(x, y, t)) { const R = []; for (let a = q; a.dari; a = a.dari) R.push(a); const o = [{ x: awal[0], y: awal[1], t: awal[2], arah: R.at(-1).arah }]; for (const a of R.reverse()) for (let i = 1, n = LANGKAH / RUAS; i <= n; i++) { const p = geser(a.dari.p, a.k, a.arah * i * RUAS); o.push({ x: p[0], y: p[1], t: p[2], arah: a.arah }); } return o; }
    const c0 = kunci(x, y, t); if (biaya.get(c0) < q.g - 1e-6) continue;
    for (const arah of [1, -1]) for (const k of K) { const p = geser(q.p, k, arah * LANGKAH), g = q.g + LANGKAH * (arah > 0 ? 1 : 1.6) * berat(p[0], p[1]) + Math.abs(k) * 1.5 + Math.abs(k - q.k) * 2 + (q.dari && arah !== q.arah ? 5 : 0), c = kunci(...p), b = biaya.get(c); if (b !== undefined && b <= g) continue; const h = taksir(p[0], p[1], p[2]); if (!Number.isFinite(h) || kena(p[0], p[1], p[2], q.n < 4)) continue; biaya.set(c, g); masuk({ p, g, f: g + h * 1.4, arah, k, dari: q, n: q.n + 1 }); }
  }
  return null;
}
