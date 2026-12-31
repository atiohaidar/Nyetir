// Jenis permukaan untuk rasa bannya (js/tanah.js): 0 rata (aspal, beton, lantai), 1 paving, 2 rumput, 3 tanah. Dipakai mobil.mjs dan ubin.mjs supaya peta inti dan ubinnya sama.
// Diambil dari jenis bahan di benda/tanah/ (angka bulat aS.z), sisanya dari nama benda
const LANTAI = [1, 1, 1, 1, 3, 2, 0, 0, 1, 1, 0, 1, 1];
import { KOTAK, bawah } from '../maps/telyu/tempat/basemen/denah.js';
const NOL = [11.85, 4.6];
export const jenisLantai = (o, I) => { const a = o.geometry.attributes.aS; return a ? LANTAI[Math.floor(a.getZ(I[0]) + .001)] || 0 : o.name === 'lahandekat' ? 3 : /^(rumput|atapkebun)$/.test(o.name) ? 2 : 0; };
// Kendaraan parkir (motor, mobil) disimpan terpisah dari tembok, karena balapan menyingkirkannya: 5 = menutup petak rata, 6 = menutup petak naik (tingginya ikut disimpan).
// Selain di berkasnya, petak itu dihitung tertutup (2). Dibaca js/tabrak.js
export const kendaraan = o => /^(skuter$|mobil_)/.test(o.name), diTubuh = (a, b) => b > .07 && a < 1.8;
export const lapisParkir = (A, parkir) => { const B = A.slice(); for (let c = 0; c < A.length; c++) if (parkir[c] && A[c] < 2) { B[c] = 5 + A[c]; A[c] = 2; } return B; };
// Per setengah meter, satu bait: dua bit untuk petak yang rata, dua bit untuk petak yang naik (kanstin memisahkan keduanya, jadi batasnya tetap setajam 10 cm). Tempat tertutup meneruskan tetangganya.
// A = jenis petak 10 cm (0 rata, 1 naik, sisanya tertutup), jenis = jenis permukaan tiap petak. Hasil: petanya dan luas tiap jenis (m2)
export function rapatkan(A, jenis, W, H) {
  const n = 5, w = W / n, h = H / n, G = new Uint8Array(w * h), luas = [0, 0, 0, 0]; let tadi = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = [[0, 0, 0, 0], [0, 0, 0, 0]]; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const c = (j * n + b) * W + i * n + a; if (A[c] < 2) { q[A[c]][jenis[c]]++; luas[jenis[c]] += .01; } }
    const [r, k] = q.map(v => { const m = Math.max(...v); return m ? v.indexOf(m) : -1; }); if (r >= 0 || k >= 0) tadi = (r < 0 ? k : r) | (k < 0 ? r : k) << 2; G[j * w + i] = tadi; }
  return { G, luas: luas.map(Math.round) };
}
// Basemen TULT: lantainya jauh di bawah batas 'tidak ada lantai', jadi petaknya ditentukan dari denahnya. Dipanggil sesudah A dihitung
export function galiBasemen(A, lantai, x0, z0, S, W) {
  for (let j = Math.floor((KOTAK[1] - NOL[1] - z0) / S); j <= (KOTAK[3] - NOL[1] - z0) / S; j++) for (let i = Math.floor((KOTAK[0] - NOL[0] - x0) / S); i <= (KOTAK[2] - NOL[0] - x0) / S; i++) { const h = bawah(x0 + (i + .5) * S + NOL[0], z0 + (j + .5) * S + NOL[1], true); if (h === undefined) continue; const c = j * W + i; A[c] = h === null ? 2 : 0; lantai[c] = 0; }
}
