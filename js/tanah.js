// Permukaan yang dilewati ban: jenisnya, kekasarannya, dan hentakan kanstin. Dipakai gerak.js, truk.js, tabrak.js, dan ujinya (uji/tanah.mjs).
// kasar = kelas kekasaran ISO 8608, Gd pada 0,1 putaran per meter dalam 1e-6 m3 (A sampai 32, B 32-128, C 128-512, D 512-2048). Kelas tiap permukaan di sini perkiraan: paving rapi = A, tanah padat = C, rumput pangkas = batas C dan D
// gesek = dikali gesek aspal, puncaknya (ATUR.cengkeram 1) dan waktu terkunci (ATUR.luncur 0,8). Rumput kering 0,36 sampai 0,42 waktu mobil direm terkunci (Cenek dkk.), jadi separuh aspal; tanah dan kerikil padat 0,6 sampai 0,7. gulir = dikali hambatan gulir aspal (0,013): paving 0,015, tanah 0,03, rumput 0,04 (dua yang terakhir perkiraan)
// lunak = seberapa bunyinya bukan bunyi jalan keras
export const JENIS = [{ nama: 'rata', kasar: 0, gesek: 1, gulir: 1, lunak: 0 }, { nama: 'paving', kasar: 10, gesek: 1, gulir: 1.15, lunak: 0 }, { nama: 'rumput', kasar: 512, gesek: .5, gulir: 3, lunak: 1 }, { nama: 'tanah', kasar: 384, gesek: .7, gulir: 2.3, lunak: .8 }].map(j => ({ ...j, tinggi: Math.sqrt(j.kasar) }));

// Kekasaran = peta tinggi yang tetap di tempatnya, 16 x 16 m lalu berulang: rapat dayanya turun menurut kuadrat, seperti di ISO 8608. Karena menempel di tanah, ban belakang melewati bekas ban depan, makin kencang makin terasa, dan berhenti = diam.
// Dibuat sekali waktu map dimuat: enam lapis derau halus dengan petak 8 m sampai 25 cm. Yang lebih pendek dari itu rata di bawah tapak ban
const N = 128, PETAK = .125, SKALA = 4.2e-4; let peta = null;
function buatPeta() {
  const o = new Float32Array(N * N); let s = 20211; const acak = () => (s = s * 16807 % 2147483647) / 2147483647 * 2 - 1;
  for (let n = 2; n <= 64; n *= 2) { const L = Float32Array.from({ length: n * n }, acak), q = N / n, a = SKALA * (16 / n) ** .36; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / q, v = j / q, I = Math.floor(u), J = Math.floor(v), p = u - I, r = v - J, k = p * p * (3 - 2 * p), l = r * r * (3 - 2 * r), I1 = (I + 1) % n, J1 = (J + 1) % n; o[j * N + i] += a * ((L[J * n + I] * (1 - k) + L[J * n + I1] * k) * (1 - l) + (L[J1 * n + I] * (1 - k) + L[J1 * n + I1] * k) * l); } }
  return o;
}
// tinggi (m) untuk Gd = 1; dikali akar Gd permukaannya. Sumbunya diputar supaya jalan yang lurus utara-selatan tidak melewati garis yang sama berulang-ulang
export function kekasaran(x, y) {
  peta ||= buatPeta(); const u = (x * .8 + y * .6) / PETAK, v = (y * .8 - x * .6) / PETAK, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, a = i & N - 1, b = (j & N - 1) * N, c = i + 1 & N - 1, d = (j + 1 & N - 1) * N;
  return (peta[b + a] * (1 - p) + peta[b + c] * p) * (1 - q) + (peta[d + a] * (1 - p) + peta[d + c] * p) * q;
}
// Ban dan velg (sekitar 35 kg di atas karet yang kenyal, perkiraan) mengikuti tanah sampai 12 getaran per detik; yang lebih cepat diredam bannya sendiri, tidak sampai ke pegas.
// Z = hasil K.ban tiap roda. Hasil: tinggi r dan lajunya v tiap roda, ditambahkan ke tinggi tanah di pegas(). Pindah jenis permukaan berangsur dalam setengah meter
const LENTUR = 75 ** 2, REDAM = 66;
export function banKasar(m, h, Z) {
  const S = m.kasar ||= { a: Z.map(g => g.halus ? 0 : g.jenis?.tinggi || 0), r: Z.map(() => 0), v: Z.map(() => 0) }, d = Math.min(1, Math.abs(m.v) * h / .15);
  for (let j = 0; j < Z.length; j++) { const g = Z[j]; S.a[j] += ((g.halus ? 0 : g.jenis?.tinggi || 0) - S.a[j]) * d; S.v[j] += (LENTUR * (S.a[j] > .01 ? S.a[j] * g.bintik : 0) - LENTUR * S.r[j] - REDAM * S.v[j]) * h; S.r[j] += S.v[j] * h; }
  return S;
}
// rata-rata sifat permukaan menurut beban ban a sampai b
export const sifat = (m, nama, a, b) => { let n = 0, q = 0; for (let j = a; j < b; j++) { const w = m.beban[j] + 1; n += w; q += w * (m.jenis?.[j]?.[nama] ?? 1); } return q / n; };
export const lunak = m => m.jenis ? m.jenis.reduce((a, j) => a + (j?.lunak || 0), 0) / m.jenis.length : 0;

// Hentakan kanstin: ban yang naik lebih dari 5 cm dalam jalan yang pendek, dan benar-benar sampai di atasnya. Tanjakan landai, tanah bergelombang, dan ban yang sudah di atas tidak dihitung.
// Satu gandar = satu hentakan, jadi mobil yang melewati satu kanstin terasa dua kali: roda depan, lalu roda belakang. Dipanggil tiap langkah; hasilnya true kalau ada hentakan. Yang dipakai bunyinya saja, kameranya tidak ikut
export function buatHentak() {
  let rendah = null, jeda = [];
  return (m, h) => {
    const d = Math.abs(m.v) * h; let kena = false; rendah ||= [...m.ban];
    m.ban.forEach((z, j) => { const g = j >> 1; if (!(j & 1)) jeda[g] = Math.max(0, (jeda[g] || 0) - d); if (jeda[g] > 0) rendah[j] = z; else rendah[j] = Math.min(z, rendah[j] + d * .1); });
    m.ban.forEach((z, j) => { const g = j >> 1; if (!jeda[g] && z - rendah[j] > .05 && m.naikRoda[j]) { jeda[g] = .8; kena = true; } });
    return kena;
  };
}

// Aspal yang disiram untuk latihan drift (js/drift.js): kotak { x, y, c, s, p, l, bulat, gesek } berpojok bulat, pinggirnya berangsur setengah meter.
// jarak ke pinggirnya (m), negatif = di dalam. licin = pengali gesek ban di titik itu; dipakai Tabrakan.ban
export const tepiBasah = (B, x, y) => { const dx = x - B.x, dy = y - B.y, a = Math.abs(dx * B.c + dy * B.s) - B.p + B.bulat, b = Math.abs(dy * B.c - dx * B.s) - B.l + B.bulat; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - B.bulat; };
export const licin = (B, x, y) => B?.banyak ? Math.min(...B.banyak.map(q => licin(q, x, y))) /* beberapa genangan di studio film */ : B ? 1 - (1 - B.gesek) * Math.min(1, Math.max(0, .5 - tepiBasah(B, x, y) / .5)) : 1;
