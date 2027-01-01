// Mata dan peta jalan mobil patroli. Tanpa three.js. Dipakai patroli.js:
//   const M = buatMata(K); M.ada(x, y, c, s, f0, f1, w0, w1, lain) = ada rintangan di kotak yang menghadap (c, s) itu; M.lengkung(...) = berapa meter lengkungan setir sebesar k masih kosong
//   const P = buatPeta(); P.medan(x, y) = jarak lewat jalan dari tiap petak ke titik itu
// Rintangan dicatat sebagai titik tepi tiap 10 cm, bukan diperiksa berkala di sepanjang jalan: tiang setipis apa pun tidak bisa lolos di sela pemeriksaan
import { PETA } from './peta-patroli.js';
const BLOK = 2, N = 20, KOSONG = [], SEKITAR = []; for (let a = -20; a <= 20; a++) for (let b = -20; b <= 20; b++) if (a * a + b * b <= 400) SEKITAR.push([a, b]); SEKITAR.sort((p, q) => p[0] ** 2 + p[1] ** 2 - q[0] ** 2 - q[1] ** 2);

export function buatMata(K) {
  const D = K.D, simpan = new Map(), x1 = D.x + D.lebar * D.petak, z1 = D.z + D.tinggi * D.petak;
  // ubin peta yang belum terunduh jangan disimpan sebagai kosong
  const termuat = (x, z) => { if (x >= D.x && z >= D.z && x < x1 && z < z1 || !K.luas) return true; const d = K.luas.daftar, a = Math.floor((x - d.x) / d.ubin), b = Math.floor((z - d.z) / d.ubin); return K.luas.ubin.has(a * 1000 + b); };
  const halang = (x, y) => { const p = K.petak(x, y); return p === 2 || p === 3 || p === 1 && K.padat(x, y, K.tinggiDasar(x, y)); };
  function blok(i, j) {
    const n = i * 100000 + j; let q = simpan.get(n); if (q) return q; const X = i * BLOK, Y = j * BLOK, s = BLOK / N, B = new Uint8Array((N + 2) ** 2); let banyak = 0; q = [];
    // ringkasan petanya bilang rata di blok ini dan sekelilingnya: tidak perlu membaca 484 petak. Hampir semua blok di jalan begini
    const u = Math.floor((X - D.x) / D.petak), v = Math.floor((-Y - D.z) / D.petak), n1 = Math.ceil(BLOK / D.petak) + 2, rata = K.tertinggi?.(u - 2, u + n1, v - n1, v + 2) === -Infinity;
    if (!rata) for (let b = -1; b <= N; b++) for (let a = -1; a <= N; a++) if (halang(X + (a + .5) * s, Y + (b + .5) * s)) { B[(b + 1) * (N + 2) + a + 1] = 1; banyak++; }
    if (banyak) for (let b = 1; b <= N; b++) for (let a = 1; a <= N; a++) { const c = b * (N + 2) + a; if (B[c] && !(B[c - 1] && B[c + 1] && B[c - N - 2] && B[c + N + 2])) q.push(X + (a - .5) * s, Y + (b - .5) * s); }
    if (!q.length) q = banyak === B.length ? [X + 1, Y + 1] : KOSONG; if (termuat(X, -Y) && termuat(X + BLOK, -Y - BLOK)) { if (simpan.size > 16000) { let n = 200; for (const k of simpan.keys()) { simpan.delete(k); if (!--n) break; } } /* yang paling lama saja: dikosongkan sekaligus berarti menyusun ratusan blok lagi di satu gambar */ simpan.set(n, q); } return q;
  }
  // panggil f(depan, samping) untuk tiap titik rintangan di kotak itu; f yang mengembalikan true menghentikannya. lain = [x, y, x, y, ...] benda yang tidak ada di peta
  function tiap(x, y, c, s, f0, f1, w0, w1, lain, f) {
    const mf = (f0 + f1) / 2, mw = (w0 + w1) / 2, a = (f1 - f0) / 2, b = (w1 - w0) / 2, X = x + mf * c - mw * s, Y = y + mf * s + mw * c, rx = Math.abs(a * c) + Math.abs(b * s), ry = Math.abs(a * s) + Math.abs(b * c), luar = a + BLOK * .71, lebar = b + BLOK * .71;
    const uji = q => { for (let i = 0; i < q.length; i += 2) { const u = q[i] - x, v = q[i + 1] - y, p = u * c + v * s, w = v * c - u * s; if (p >= f0 && p <= f1 && w >= w0 && w <= w1 && f(p, w)) return true; } return false; };
    if (lain && uji(lain)) return true; if (!(rx < 400 && ry < 400 && Math.abs(X) < 1e6 && Math.abs(Y) < 1e6)) return false; // di luar akal: jangan pernah berputar jutaan blok
    for (let i = Math.floor((X - rx) / BLOK); i <= Math.floor((X + rx) / BLOK); i++) for (let j = Math.floor((Y - ry) / BLOK); j <= Math.floor((Y + ry) / BLOK); j++) { const u = (i + .5) * BLOK - X, v = (j + .5) * BLOK - Y; if (Math.abs(u * c + v * s) > luar || Math.abs(v * c - u * s) > lebar) continue; const q = blok(i, j); if (q.length && uji(q)) return true; }
    return false;
  }
  // blok di sekitar satu mobil disusun sedikit demi sedikit sebelum diperlukan, yang terdekat dulu. Tanpa ini pengejaran di tempat baru menyusun ratusan blok dalam satu gambar (sampai 25 ms). s = penanda milik mobil itu, n = paling banyak yang disusun sekarang
  function cicil(x, y, s, n) { const i = Math.floor(x / BLOK), j = Math.floor(y / BLOK); if (s.i === undefined || Math.abs(i - s.i) + Math.abs(j - s.j) > 2) { s.i = i; s.j = j; s.k = 0; } for (let c = 0; n > 0 && s.k < SEKITAR.length && c < 400; c++, s.k++) { const a = s.i + SEKITAR[s.k][0], b = s.j + SEKITAR[s.k][1]; if (!simpan.has(a * 100000 + b)) { blok(a, b); n--; } } }
  const ya = () => true;
  return { cicil, tiap, ada: (x, y, c, s, f0, f1, w0, w1, lain) => tiap(x, y, c, s, f0, f1, w0, w1, lain, ya),
    // titik rintangan di depan mobil, untuk lengkung()
    depan(m, jauh, lain, sempit = 1e9) { const q = []; tiap(m.x, m.y, Math.cos(m.t), Math.sin(m.t), -.5, jauh + 5, -Math.min(sempit, jauh * .6 + 4), Math.min(sempit, jauh * .6 + 4), lain, (f, w) => { q.push(f, w); return false; }); return q; } };
}
// mobil yang berjalan dengan lengkung k (1/m, + ke kiri): berapa meter lagi sampai badannya menyentuh salah satu titik. a = bemper depan dari as belakang, b = setengah lebar termasuk jarak amannya
export function lengkung(q, k, jauh, a, b) {
  let s = jauh; if (Math.abs(k) < .002) { for (let i = 0; i < q.length; i += 2) if (Math.abs(q[i + 1]) < b && q[i] > a - .3) s = Math.min(s, Math.max(0, q[i] - a)); return s; }
  const R = 1 / k, r = Math.abs(R), g = Math.sign(R), dalam = r - b, luar = Math.hypot(r + b, a), d2 = dalam > 0 ? dalam * dalam * (1 - 1e-9) : -1, l2 = luar * luar * (1 + 1e-9); for (let i = 0; i < q.length; i += 2) { const f = q[i], w = R - q[i + 1], e = f * f + w * w; if (e < d2 || e > l2) continue; /* hypot dan atan2 mahal, dan hampir semua titik gugur di sini */ const p = Math.hypot(f, w); if (p < dalam || p > luar || f < 0 && p > r) continue; let t = Math.atan2(f, w * g); if (t < 0) t += 2 * Math.PI; const l = (t - Math.asin(Math.min(1, a / p))) * r; if (l > -.3 && l < s) s = Math.max(0, l); } return s;
}

// ---------- peta jalan: petak 1 m yang bisa dilewati mobil (alat/peta-patroli.mjs)
let isiPeta = null; export function buatPeta() {
  const { x: X, y: Y, w: W, h: H } = PETA; if (!isiPeta) { isiPeta = new Uint8Array(W * H); let c = 0, v = 0; for (const a of PETA.isi.split(',')) { const n = parseInt(a, 36); if (v) isiPeta.fill(1, c, c + n); c += n; v = 1 - v; } }
  const B = isiPeta, nomor = (x, y) => { const i = Math.floor(x - X), j = Math.floor(y - Y); return i < 1 || j < 1 || i >= W - 1 || j >= H - 1 ? -1 : j * W + i; }, tempat = c => [X + c % W + .5, Y + Math.floor(c / W) + .5];
  const dekat = (x, y, r = 4) => { const c = nomor(x, y); if (c >= 0 && B[c]) return c; let d = r * r + 1, n = -1; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const e = a * a + b * b, k = nomor(x + a, y + b); if (e < d && k >= 0 && B[k]) { d = e; n = k; } } return n; };
  const TETANGGA = [[1, 5], [-1, 5], [W, 5], [-W, 5], [W + 1, 7], [W - 1, 7], [1 - W, 7], [-1 - W, 7]];
  // menyebar dari titik itu lewat jalan saja; ember bergantian karena langkahnya 5 (lurus) dan 7 (serong)
  // hasilnya dipakai sampai medan berikutnya dihitung: lariknya cuma satu
  const L = new Int32Array(W * H).fill(-1); let terisi = []; const jarak = { get: c => L[c] < 0 ? undefined : L[c], has: c => L[c] >= 0 };
  function medan(x, y, sampai = 170) {
    const c0 = dekat(x, y, 6); if (c0 < 0) return null; for (const c of terisi) L[c] = -1; terisi = [c0]; L[c0] = 0; const E = Array.from({ length: 8 }, () => []); E[0].push(c0); for (let d = 0, sepi = 0; d < sampai * 5 && sepi < 8; d++) { const e = E[d & 7]; if (!e.length) { sepi++; continue; } sepi = 0; for (const c of e) { if (L[c] !== d) continue; for (const [g, n] of TETANGGA) { const k = c + g; if (!B[k]) continue; const l = d + n, b = L[k]; if (b < 0) terisi.push(k); if (b < 0 || l < b) { L[k] = l; E[l & 7].push(k); } } } e.length = 0; }
    return { c0, terisi, di: (a, b) => { const c = dekat(a, b); return c < 0 ? Infinity : (jarak.get(c) ?? Infinity) / 5; },
      // titik-titik jalan dari (a, b) ke tujuannya, tiap meter
      jalur(a, b, panjang) { let c = dekat(a, b, 5); const o = []; if (c < 0 || !jarak.has(c)) return o; let arah = 0; for (let i = 0; i < panjang && c !== c0; i++) { let m = jarak.get(c), n = c; for (const g of [arah, 1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) { const l = g ? jarak.get(c + g) : undefined; if (l === undefined) continue; const v = l + (Math.abs(g) === 1 || Math.abs(g) === W ? 0 : 2); if (l < jarak.get(c) && v < m) { m = v; n = c + g; } } if (n === c) { for (const g of [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) { const l = jarak.get(c + g); if (l !== undefined && l < jarak.get(c)) { n = c + g; break; } } if (n === c) break; } arah = n - c; c = n; o.push(tempat(c)); } return o; } };
  }
  return { medan, dekat, tempat, ada: (x, y) => { const c = nomor(x, y); return c >= 0 && !!B[c]; } };
}
