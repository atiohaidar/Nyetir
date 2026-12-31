// Peta tabrakan seluruh kampus. mobil.bin hanya memuat sekitar TULT; selebihnya diambil per ubin 40 m waktu kendaraan mendekat
// dan dibuang lagi waktu jauh. Pertanyaannya tetap lewat Tabrakan yang sama (petak, tinggi, puncak), jadi fisikanya tidak berubah.
// Jenis permukaan (aspal, paving, rumput, tanah) ada di ekor tiap ubin, per setengah meter; ubin tanpa ekor itu dianggap rata.
// Garis pembatas dari daftar.json ikut dipadatkan di sini, persis di tempat js/pembatas.js menggambarnya.
import { JENIS } from './tanah.js'; import { pakaiHP, pisahkanParkir, bukaParkir } from './tabrak.js'; import { pasangBenda } from './benda.js';
export const TEBAL = { pagar: .16, beton: .5, rel: .18 };  // meter
const MUAT = 130, BUANG = 230;

// cap(x, z, x1, z1, tebal, f): panggil f(i, j) untuk tiap petak 10 cm yang terkena garis setebal itu
function cap([x0, z0], [x1, z1], tebal, ox, oz, s, W, H, f) {
  const r = tebal / 2 + s * .35, a = Math.max(0, Math.floor((Math.min(x0, x1) - r - ox) / s)), b = Math.min(W - 1, Math.floor((Math.max(x0, x1) + r - ox) / s)), c = Math.max(0, Math.floor((Math.min(z0, z1) - r - oz) / s)), d = Math.min(H - 1, Math.floor((Math.max(z0, z1) + r - oz) / s)), u = x1 - x0, v = z1 - z0, L = u * u + v * v || 1;
  for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const x = ox + (i + .5) * s - x0, z = oz + (j + .5) * s - z0, t = Math.min(1, Math.max(0, (x * u + z * v) / L)); if ((x - u * t) ** 2 + (z - v * t) ** 2 <= r * r) f(i, j); }
}
// daftar = isi daftar.json, ambil(nama) = Promise isi ubin yang sudah dimekarkan
export function luaskan(K, daftar, ambil) {
  const D = K.D, U = daftar.ubin, s = daftar.petak, N = Math.round(U / s), ada = new Set(daftar.ada), ubin = new Map(), janji = new Map(), ruas = daftar.pembatas.flatMap(p => p.titik.slice(1).map((q, i) => [p.titik[i], q, TEBAL[p.jenis]]));
  const LX = Math.round((D.x - daftar.x) / s), LZ = Math.round((D.z - daftar.z) / s), W = D.lebar, H = D.tinggi, W1 = Math.round(W * s), H1 = Math.round(H * s), inti = K.isi, puncakInti = K.puncak.bind(K), tinggiInti = K.tinggiDasar.bind(K), jenisInti = K.jenis.bind(K);
  for (const [a, b, t] of ruas) cap(a, b, t, D.x, D.z, s, W, H, (i, j) => { inti[j * W + i] = 2; K.parkir.delete(j * W + i); });
  let akhir = null, kunci = -1; const cari = (a, b) => { const k = a * 1000 + b; if (k !== kunci) { kunci = k; akhir = ubin.get(k) || null; } return akhir; };
  // i, j dihitung dari sudut peta inti, boleh di luarnya
  const jenis = (i, j) => { if (i >= 0 && j >= 0 && i < W && j < H) return inti[j * W + i]; const I = i + LX, J = j + LZ, a = Math.floor(I / N), b = Math.floor(J / N), q = cari(a, b); return q ? q[(J - b * N) * N + I - a * N] : ada.has(a + '_' + b) ? 0 : 3; };
  const mentah = (x, y) => jenis(Math.floor((x - D.x) / s), Math.floor((-y - D.z) / s));
  // lantai yang habis selalu berada di belakang pembatas, jadi dihitung padat: pagar setipis apa pun tidak bisa ditembus walau ditabrak kencang
  K.petak = (x, y) => mentah(x, y) === 3 ? 2 : mentah(x, y);
  K.puncak = (i, j) => { if (i >= 0 && j >= 0 && i < W && j < H) return puncakInti(i, j); const I = i + LX, J = j + LZ, a = Math.floor(I / N), b = Math.floor(J / N), q = cari(a, b); if (!q) return null; const c = (J - b * N) * N + I - a * N; if (q[c] !== 1) return null; const h = q[N * N + U * U + c]; return (h > 127 ? h - 256 : h) / 200; };
  K.jenis = (x, y, naik) => { const i = x - D.x, j = -y - D.z; if (i >= 0 && j >= 0 && i < W1 && j < H1) return jenisInti(x, y, naik); const M = U * 2, I = Math.floor((x - daftar.x) * 2), J = Math.floor((-y - daftar.z) * 2), a = Math.floor(I / M), b = Math.floor(J / M), q = cari(a, b), g = q && q[N * N * 2 + U * U + (J - b * M) * M + I - a * M] || 0; return JENIS[naik ? g >> 2 : g & 3]; };
  // tinggi jalan per meter, u dan v dari sudut peta inti
  const meter = (u, v) => { if (u >= 0 && v >= 0 && u < W1 && v < H1) return inti[W * H + v * W1 + u]; const I = u + D.x - daftar.x, J = v + D.z - daftar.z, a = Math.floor(I / U), b = Math.floor(J / U), q = cari(a, b); return q ? q[N * N + (J - b * U) * U + I - a * U] : 127; };
  K.tinggiDasar = (x, y) => { const u = x - D.x - .5, v = -y - D.z - .5, i = Math.floor(u), j = Math.floor(v); if (i >= 0 && j >= 0 && i < W1 - 1 && j < H1 - 1) return tinggiInti(x, y); let a = 0, b = 0; for (let k = 0; k < 4; k++) { const p = k & 1, q = k >> 1, h = meter(i + p, j + q); if (h === 127) continue; const n = (p ? u - i : 1 - u + i) * (q ? v - j : 1 - v + j); a += n * (h > 127 ? h - 256 : h); b += n; } return b > .01 ? a / b / 100 : 0; };

  // ringkasan per 8 x 8 petak (Tabrakan.tertinggi) juga untuk ubin: tanpa ini, di luar peta inti semua titik bodi dan ban tiap mobil diperiksa satu per satu di tiap langkah.
  // Boleh lebih tinggi dari sebenarnya, tidak boleh lebih rendah. Blok di tepi peta inti memakai yang tertinggi dari keduanya. Ubin yang belum termuat = rata, sama dengan jenis() dan K.puncak
  const NB = N >> 3, tertinggiInti = K.tertinggi.bind(K), isiBlok = (q, u, v) => { let t = -Infinity; for (let j = v * 8; j < v * 8 + 8; j++) for (let i = u * 8; i < u * 8 + 8; i++) { const c = j * N + i, p = q[c]; if (p > 1) return Infinity; if (p === 1) { const h = q[N * N + U * U + c], z = (h > 127 ? h - 256 : h) / 200; if (z > t) t = z; } } return t; };
  K.tertinggi = (i0, i1, j0, j1) => {
    if (i0 >= 0 && j0 >= 0 && i1 < W && j1 < H) return tertinggiInti(i0, i1, j0, j1); if (!(i1 - i0 < 400 && j1 - j0 < 400)) return Infinity; let t = -Infinity;
    if (i1 >= 0 && j1 >= 0 && i0 < W && j0 < H) t = tertinggiInti(Math.max(0, i0), Math.min(W - 1, i1), Math.max(0, j0), Math.min(H - 1, j1));
    for (let J = (j0 + LZ) >> 3; J <= (j1 + LZ) >> 3 && t < Infinity; J++) for (let I = (i0 + LX) >> 3; I <= (i1 + LX) >> 3; I++) {
      const a = Math.floor(I / NB), b = Math.floor(J / NB), q = cari(a, b); if (!q) { if (ada.has(a + '_' + b)) continue; const x = I * 8 - LX, y = J * 8 - LZ; if (x >= 0 && y >= 0 && x + 7 < W && y + 7 < H) continue; return Infinity; }
      const B = q.blok ||= new Float32Array(NB * NB).fill(NaN), n = (J - b * NB) * NB + I - a * NB; let z = B[n]; if (z !== z) z = B[n] = isiBlok(q, I - a * NB, J - b * NB); if (z > t) t = z; }
    return t; };

  // ruas pembatas per ubin, dengan lebihan satu meter; dan paling banyak satu ubin per gambar layar, kecuali selagi layar muat menunggunya
  const ruasUbin = new Map(); for (const r of ruas) { const [[x0, z0], [x1, z1]] = r; for (let a = Math.floor((Math.min(x0, x1) - 1 - daftar.x) / U); a <= Math.floor((Math.max(x0, x1) + 1 - daftar.x) / U); a++) for (let b = Math.floor((Math.min(z0, z1) - 1 - daftar.z) / U); b <= Math.floor((Math.max(z0, z1) + 1 - daftar.z) / U); b++) { const k = a * 1000 + b; (ruasUbin.get(k) || ruasUbin.set(k, []).get(k)).push(r); } }
  let buru = 0, giliran = Promise.resolve(); const napas = () => buru || !globalThis.requestAnimationFrame ? null : new Promise(f => { const t = setTimeout(f, 100); requestAnimationFrame(() => { clearTimeout(t); f(); }); });
  const muat = (a, b) => { const n = a + '_' + b, k = a * 1000 + b; if (!ada.has(n) || ubin.has(k)) return null; if (janji.has(k)) return janji.get(k); const p = ambil(n).then(isi => giliran = giliran.then(napas).then(() => isi)).then(isi => { const x = daftar.x + a * U, z = daftar.z + b * U, P = isi.parkir = pisahkanParkir(isi, N * N); for (const [p, q, t] of ruasUbin.get(k) || []) cap(p, q, t, x, z, s, N, N, (i, j) => { isi[j * N + i] = 2; P.delete(j * N + i); }); K.benda?.buka(isi, x, z, N, N, N * N + U * U); if (K.sepi) bukaParkir(isi, P, true); ubin.set(k, isi); kunci = -1; }).catch(e => { console.warn('ubin gagal dimuat:', n, e); }).finally(() => janji.delete(k)); janji.set(k, p); return p; };
  const sekitar = (x, z, r) => { const o = []; if (!(Math.abs(x) < 1e5 && Math.abs(z) < 1e5)) return o; for (let a = Math.floor((x - r - daftar.x) / U); a <= Math.floor((x + r - daftar.x) / U); a++) for (let b = Math.floor((z - r - daftar.z) / U); b <= Math.floor((z + r - daftar.z) / U); b++) { const p = muat(a, b); if (p) o.push(p); } return o; };
  let lalu = null; const luas = { daftar, ubin, mentah, tanpaParkir(ya) { for (const isi of ubin.values()) { bukaParkir(isi, isi.parkir, ya); isi.blok = null; } },
    // dipanggil tiap gambar; bekerja hanya kalau sudah pindah 10 m
    ikut(x, z) { if (lalu && Math.hypot(x - lalu[0], z - lalu[1]) < 10) return; lalu = [x, z]; sekitar(x, z, MUAT); for (const k of ubin.keys()) { const a = Math.floor(k / 1000), b = k - a * 1000; if (Math.hypot(daftar.x + (a + .5) * U - x, daftar.z + (b + .5) * U - z) > BUANG) { ubin.delete(k); kunci = -1; } } },
    siap: async (x, z, r = 60) => { buru++; try { await Promise.all(sekitar(x, z, r)); } finally { buru--; } } };
  K.luas = luas; return luas;
}
export async function muatLuas(K, alamat, hp = false, versi = new URL(import.meta.url).search) {
  const siapkan = hp ? isi => pakaiHP(isi, 160000) : isi => isi, ambil = async n => siapkan(new Uint8Array(await new Response((await fetch(alamat + 'mobil/' + n + '.bin' + versi)).body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()));  // satu ubin = 400 x 400 petak
  const [daftar, benda] = await Promise.all(['daftar', 'benda'].map(async n => (await fetch(alamat + 'mobil/' + n + '.json' + versi)).json()));
  pasangBenda(K, benda); return luaskan(K, daftar, ambil);
}
