// Tabrakan: peta 10 cm dari bentuk asli map (maps/tult/jalur/mobil.bin), ditambah kotak mobil parkir dan kerucut.
// Isi petak: 0 jalan, 1 kanstin atau tanah tinggi (ban tidak bisa naik), 2 tertutup (bodi tidak bisa lewat), 3 tanpa lantai.
import { UKURAN as U } from './gerak.js';
const kotak = (x, y, t, p, l) => ({ x, y, c: Math.cos(t), s: Math.sin(t), p: p / 2, l: l / 2 });
// tepi bodi dengan pojok membulat 25 cm, jarak antar titik paling jauh 8 cm
const TEPI = (() => { const o = [], a = U.L + U.depan, b = -U.belakang, w = U.W / 2, r = .25, garis = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .08); for (let i = 0; i < n; i++) o.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); }, busur = (x, y, q) => { for (let i = 0; i < 5; i++) { const g = (q + i / 5) * Math.PI / 2; o.push([x + Math.cos(g) * r, y + Math.sin(g) * r]); } };
  garis(a, -w + r, a, w - r); busur(a - r, w - r, 0); garis(a - r, w, b + r, w); busur(b + r, w - r, 1); garis(b, w - r, b, -w + r); busur(b + r, -w + r, 2); garis(b + r, -w, a - r, -w); busur(a - r, -w + r, 3); return o; })();
const RODA = [[U.L, U.jejakDepan / 2], [U.L, -U.jejakDepan / 2], [0, U.jejakBelakang / 2], [0, -U.jejakBelakang / 2]];

export class Tabrakan {
  constructor(info, isi) { this.D = info; this.isi = isi; this.mobil = []; this.kerucut = []; }
  pasang(mobil, kerucut = []) { this.mobil = mobil.map(m => kotak(m.x, m.y, m.t, m.panjang, m.lebar)); this.kerucut = kerucut.map(([x, y]) => ({ x, y, r: .16, jatuh: false })); }
  petak(x, y) { const D = this.D, i = Math.floor((x - D.x) / D.petak), j = Math.floor((-y - D.z) / D.petak); return i < 0 || j < 0 || i >= D.lebar || j >= D.tinggi ? 3 : this.isi[j * D.lebar + i]; }
  // tinggi jalan (m) dari petak 1 m, dihaluskan
  tinggi(x, y) { const D = this.D, W = Math.round(D.lebar * D.petak), H = Math.round(D.tinggi * D.petak), o = D.lebar * D.tinggi, u = x - D.x - .5, v = -y - D.z - .5, i = Math.floor(u), j = Math.floor(v); let a = 0, b = 0; for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const I = i + p, J = j + q; if (I < 0 || J < 0 || I >= W || J >= H) continue; const h = this.isi[o + J * W + I]; if (h === 127) continue; const k = (p ? u - i : 1 - u + i) * (q ? v - j : 1 - v + j); a += k * (h > 127 ? h - 256 : h); b += k; } return b > .01 ? a / b / 100 : 0; }
  dalamMobil(x, y) { for (const k of this.mobil) { const dx = x - k.x, dy = y - k.y; if (Math.abs(dx * k.c + dy * k.s) < k.p && Math.abs(dy * k.c - dx * k.s) < k.l) return true; } return false; }
  // null, 'mobil', 'benda', atau 'kanstin'
  cek(m) {
    for (const [f, w] of TEPI) { const [x, y] = m.titik(f, w); if (this.dalamMobil(x, y)) return 'mobil'; if (this.petak(x, y) === 2) return 'benda'; }
    // pojok mobil parkir bisa masuk di antara dua titik tepi
    for (const k of this.mobil) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = k.x + a * k.p * k.c - b * k.l * k.s - m.x, Y = k.y + a * k.p * k.s + b * k.l * k.c - m.y, c = Math.cos(m.t), s = Math.sin(m.t), f = X * c + Y * s, w = Y * c - X * s; if (f > -U.belakang + .1 && f < U.L + U.depan - .1 && Math.abs(w) < U.W / 2 - .02) return 'mobil'; }
    for (const [f, w] of RODA) for (const e of [-.12, .12]) { const [x, y] = m.titik(f + e, w); if (this.petak(x, y)) return 'kanstin'; }
    return null;
  }
  // kerucut yang baru tersenggol
  senggol(m) { const kena = []; for (const k of this.kerucut) { if (k.jatuh) continue; const X = k.x - m.x, Y = k.y - m.y, c = Math.cos(m.t), s = Math.sin(m.t), f = X * c + Y * s, w = Y * c - X * s; if (f > -U.belakang - k.r && f < U.L + U.depan + k.r && Math.abs(w) < U.W / 2 + k.r) { k.jatuh = true; k.dorong = [Math.cos(m.t) * Math.sign(m.v || 1), Math.sin(m.t) * Math.sign(m.v || 1)]; kena.push(k); } } return kena; }
  // jarak lurus ke belakang dari bumper, untuk bunyi sensor parkir
  belakang(m, maks = 2) { for (let d = 0; d < maks; d += .05) for (const w of [-.65, 0, .65]) { const [x, y] = m.titik(-U.belakang - d, w); if (this.petak(x, y) === 2 || this.dalamMobil(x, y)) return d; } return Infinity; }
}
export async function muatTabrakan(alamat) {
  const [D, B] = await Promise.all([fetch(alamat + 'mobil.json').then(r => r.json()), fetch(alamat + 'mobil.bin').then(async r => new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()))]);
  return new Tabrakan(D, B);
}
