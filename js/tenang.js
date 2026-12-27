// Badan yang dilihat dari kursi sopir: tanpa getaran jalan. Fisikanya tetap bergetar di atas pegasnya, tetapi mata dan isi kabin tidak ikut, seperti kepala orang yang meredamnya sendiri.
// Dua bagian: ayunan karena rem, gas, dan tikungan dihitung langsung dari dorongannya, jadi terasa secepat biasanya; sisanya (tanah, kanstin, tanjakan) dihaluskan, yang kecil hampir hilang dan yang besar tetap diikuti.
// Tidak bergantung pada Three.js, jadi bisa diukur di Node (uji/tanah.mjs)
import { pegasKritis } from './kejar.js';
import { ERTIGA, KENDARAAN, rapikanJenis } from './kendaraan.js';
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
// [jawaban, pegas, redam]: sudut sesudah tenang tiap m/s2, lalu kekakuan dan redaman ayunannya (per detik2, per detik). Mobil: dari pegasnya di kendaraan.js. Truk: diukur dari truk.js, miringnya pelan jadi cukup dari bagian yang dihaluskan
function ayunSpek({ ATUR: A, BADAN: B, RODA, UKURAN: U }) {
  const jumlah = f => RODA.reduce((t, r) => t + f(...r), 0), L2 = jumlah(f => (f - B.b) ** 2), W2 = jumlah((f, w) => w * w), ayun = (k, c, I) => [A.massa * B.tinggi / k, k / I, c / I];
  return { angguk: ayun(B.pegas * L2, B.redam * L2, B.angguk), miring: ayun(B.pegas * W2 + B.penstabil * U.jejakBelakang / U.jejakDepan, B.redam * W2, B.miring) };
}
const AYUN = Object.fromEntries(Object.entries(KENDARAAN).map(([id, S]) => [id, ayunSpek(S)]));
export const AYUN_MOBIL = AYUN[ERTIGA.id], ayunMobil = jenis => AYUN[rapikanJenis(jenis)];  // ayunMobil(m.jenisMobil) = ayunan mobil itu, untuk buatTenang
export const AYUN_TRUK = { angguk: [.0034, 140, 9], miring: [0, 100, 20] };
// Mengikuti satu angka dengan pegas teredam kritis: gerak kecil hampir hilang, dan yang lebih besar dari batas (m atau rad) makin cepat dikejar, supaya naik kanstin dan tanjakan tetap terlihat
export function buatIkut(lambat, tajam = 0, batas = 0) { let x = 0, v = 0; return (tuju, dt, mulai = false) => { if (mulai) { x = tuju; v = 0; } else [x, v] = pegasKritis(x, v, tuju, lambat + tajam * Math.max(0, Math.abs(tuju - x) - batas), dt); return x; }; }
export const tinggiKap = () => buatIkut(5, 80, .05), anggukKap = () => buatIkut(6), tinggiTruk = () => buatIkut(2.5, 55, .05);  // kamera kap mobil, dan kamera belakang truk
export function buatTenang(ayunan) {
  const S = { z: 0, angguk: 0, miring: 0 }, W = { ...S }, sisa = { z: buatIkut(5, 80, .05), angguk: buatIkut(5, 100, .03), miring: buatIkut(5, 100, .03) };
  // b = { z, angguk, miring } dari fisika, m.a dan m.aSamping = dorongannya. Hasil: badan yang tenang, dalam satuan yang sama
  return (b, m, dt, mulai = false) => {
    const o = {}; for (const n of ['z', 'angguk', 'miring']) {
      const a = ayunan[n]; if (a) { const [g, k, c] = a, tuju = g * jepit((n === 'angguk' ? m.a : m.aSamping) || 0, -9, 9); if (mulai) { S[n] = g ? b[n] : 0; W[n] = 0; } else for (let t = dt; t > 1e-6; t -= 1 / 120) { const h = Math.min(t, 1 / 120); W[n] += (k * (tuju - S[n]) - c * W[n]) * h; S[n] += W[n] * h; } }
      o[n] = S[n] + sisa[n](b[n] - S[n], dt, mulai); }
    return o; };
}
