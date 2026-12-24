// Pemain tiruan: melihat jalan terlambat 0,22 detik, cuma bisa menekan atau melepas tombol, dan jarinya butuh waktu.
// Dipakai untuk menyetel rasa kendali keyboard. Jalankan: node uji/pemain.mjs [berkas gerak lain untuk dibandingkan]
import { pathToFileURL } from 'node:url';
const G = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : '../js/gerak.js'), { Mobil, LANGKAH: h, otomatis, UKURAN: U } = G;
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), km = v => (v * 3.6).toFixed(0);
// jalan(x) = letak tengah jalan. Hasil: rata-rata melenceng, terjauh, dan banyaknya tekanan tombol per menit
export function setirJalan(jalan, v, panjang, { telat = .22, pandang = 1.0, tahan = .07 } = {}) {
  const m = new Mobil(0, 0, 0, 'D'); m.v = v; m.y = jalan(0) ; const riwayat = []; let t = 0, tombol = 0, kunci = 0, tekan = 0, E = 0, M = 0, n = 0, ay = 0;
  while (m.x < panjang && t < 90) {
    riwayat.push([m.x, m.y, m.t, m.v, m.w]); const p = riwayat[Math.max(0, riwayat.length - 1 - Math.round(telat / h))];
    if (t >= kunci) { // orang menebak ke mana mobil pergi, lalu menekan ke arah yang kurang
      const d = Math.max(4, p[3] * pandang), a = p[2] + p[4] * telat, x = p[0] + Math.cos(p[2]) * (d + p[3] * telat), y = p[1] + Math.sin(a) * (d + p[3] * telat) + .5 * p[4] * p[3] * pandang ** 2 * .5, e = jalan(x) - y, ambang = .16 + .012 * p[3], mau = e > ambang ? 1 : e < -ambang ? -1 : 0;
      if (mau !== tombol) { if (mau) tekan++; tombol = mau; kunci = t + tahan; } }
    m.satu(h, otomatis(m, { kiri: tombol > 0, kanan: tombol < 0, gas: m.v < v }, h)); t += h; const e = m.y - jalan(m.x); E += e * e; M = Math.max(M, Math.abs(e)); ay = Math.max(ay, Math.abs(m.v * m.w)); n++;
  }
  return { rata: Math.sqrt(E / n), jauh: M, tekan: tekan / t * 60, t, ay };
}
const lurus = x => x < 15 ? 0 : 1.2, pindah = L => x => { const q = jepit((x - 20) / L, 0, 1); return 3 * q * q * (3 - 2 * q); }, kelok = P => x => 2 * (1 - Math.cos(2 * Math.PI * Math.max(0, x - 15) / P)) / 2;
export const JALAN = [['kembali ke tengah lajur', lurus, 120], ['pindah lajur 3 m', pindah(22), 130], ['jalan berkelok', kelok(60), 200]];
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const v of [15, 30, 45]) for (const [nama, f, L] of JALAN) { const r = setirJalan(f, v / 3.6, L); console.log(String(v).padStart(3), 'km/jam', nama.padEnd(24), 'melenceng', (r.rata * 100).toFixed(0).padStart(3), 'cm, terjauh', (r.jauh * 100).toFixed(0).padStart(3), 'cm, tekan', r.tekan.toFixed(0).padStart(3), '/menit, belok', (r.ay / 9.81).toFixed(2), 'g'); }
  // satu ketukan pendek: seberapa jauh mobil berbelok. Terlalu besar = gugup, terlalu kecil = malas
  for (const v of [0, 5, 15, 30, 50, 70]) { const o = []; for (const d of [.08, .2, .5]) { const m = new Mobil(0, 0, 0, 'D'); m.v = v / 3.6; let t = 0, s = 0; while (t < 2.5) { m.satu(h, otomatis(m, { kiri: t < d, gas: m.v < v / 3.6 }, h)); s = Math.max(s, m.s); t += h; } o.push(`${(d * 1000).toFixed(0)} ms: setir ${s.toFixed(2)}, arah ${(m.t * 57.3).toFixed(1)}°`); } console.log(String(v).padStart(3), 'km/jam', o.join(' | ')); }
  { const m = new Mobil(0, 0, 0, 'D'); m.v = 30 / 3.6; let t = 0; while (m.v > 0 && t < 30) { m.satu(h, otomatis(m, {}, h)); t += h; } console.log('lepas gas dari 30 km/jam:', t.toFixed(1), 'detik,', m.x.toFixed(0), 'm'); }
  { const o = []; for (const d of [.1, .2, .4]) { const m = new Mobil(0, 0, 0, 'P'); for (let t = 0; t < 4; t += h) m.satu(h, otomatis(m, { gas: t < d }, h)); o.push(`${d * 1000} ms ${(m.x * 100).toFixed(0)} cm`); } console.log('ketuk W dari diam:', o.join(', ')); }
  { const o = []; for (const d of [.1, .2, .4, 1, 2, 4]) { const m = new Mobil(0, 0, 0, 'P'); let v = 0; for (let t = 0; t < d + 3; t += h) { m.satu(h, otomatis(m, { rem: t < d }, h)); v = Math.min(v, m.v); } o.push(`${d * 1000} ms ${(-m.x * 100).toFixed(0)} cm (${km(-v)} km/jam)`); } console.log('ketuk S dari diam:', o.join(', ')); }
  // batas supaya rasa kendalinya tidak mundur lagi waktu kode diubah
  const buruk = []; for (const v of [15, 30, 45]) for (const [nama, f, L] of JALAN) { const r = setirJalan(f, v / 3.6, L); if (r.rata > .3 || r.tekan > 200) buruk.push(nama + ' ' + v); } console.log(buruk.length ? 'GAGAL ' + buruk.join(', ') : 'semua lulus'); process.exitCode = buruk.length ? 1 : 0;
}
