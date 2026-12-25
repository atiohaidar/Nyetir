// Jenis permukaan untuk rasa bannya (js/tanah.js): 0 rata (aspal, beton, lantai), 1 paving, 2 rumput, 3 tanah. Dipakai mobil.mjs dan ubin.mjs supaya peta inti dan ubinnya sama.
// Diambil dari jenis bahan di ground.js (angka bulat aS.z), sisanya dari nama benda
const LANTAI = [1, 1, 1, 1, 3, 2, 0, 0, 1, 1, 0, 1, 1];
export const jenisLantai = (o, I) => { const a = o.geometry.attributes.aS; return a ? LANTAI[Math.floor(a.getZ(I[0]) + .001)] || 0 : o.name === 'lahandekat' ? 3 : /^(rumput|atapkebun)$/.test(o.name) ? 2 : 0; };
// Per setengah meter, satu bait: dua bit untuk petak yang rata, dua bit untuk petak yang naik (kanstin memisahkan keduanya, jadi batasnya tetap setajam 10 cm). Tempat tertutup meneruskan tetangganya.
// A = jenis petak 10 cm (0 rata, 1 naik, sisanya tertutup), jenis = jenis permukaan tiap petak. Hasil: petanya dan luas tiap jenis (m2)
export function rapatkan(A, jenis, W, H) {
  const n = 5, w = W / n, h = H / n, G = new Uint8Array(w * h), luas = [0, 0, 0, 0]; let tadi = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = [[0, 0, 0, 0], [0, 0, 0, 0]]; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const c = (j * n + b) * W + i * n + a; if (A[c] < 2) { q[A[c]][jenis[c]]++; luas[jenis[c]] += .01; } }
    const [r, k] = q.map(v => { const m = Math.max(...v); return m ? v.indexOf(m) : -1; }); if (r >= 0 || k >= 0) tadi = (r < 0 ? k : r) | (k < 0 ? r : k) << 2; G[j * w + i] = tadi; }
  return { G, luas: luas.map(Math.round) };
}
