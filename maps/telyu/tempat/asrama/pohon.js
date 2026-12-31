// Letak pohon dan tanah gundul di kompleks asrama. Tiap fungsi mengembalikan daftar letak dengan undian tetapnya sendiri.
// Dipakai: pohonAsrama(), rimbunAsrama(), gundulAsrama()
import { GEDUNG, GANG, LORONG } from './tapak.js';

// [x, z, skala, warna, putar]; letaknya diacak tetap supaya sama di setiap perangkat
export function pohonAsrama() {
  let s = 77;
  const R = (a, b) => {
    s = Math.imul(s ^ (s >>> 15), 1 | s);
    s ^= s + Math.imul(s ^ (s >>> 7), 61 | s);
    return a + (b - a) * (((s ^ (s >>> 14)) >>> 0) / 4294967296);
  };
  const kecil = [],
    besar = [],
    hijau = () => {
      const k = R(0.34, 0.56);
      return [k * R(0.95, 1.1), k * 0.95, k * R(0.9, 1.15)];
    };
  const dekatBangunan = (x, z) =>
    GEDUNG.some(g => Math.abs(x - g[0]) < 11.6 && Math.abs(z - g[1]) < 27.4) ||
    GEDUNG.some(g => {
      const e = g[3] ? 1 : -1;
      return Math.abs(x - g[0] - e * 13) < 5 && Math.abs(z - g[1]) < 6;
    });
  const bersih = (x, z) =>
    !dekatBangunan(x, z) &&
    GANG.every(g => Math.abs(x - g) > 1.9) &&
    LORONG.every(l => Math.abs(z - l) > 1.9) &&
    !(x > -124 && x < -89 && z > -83 && z < -57);
  // rapat di gang antar punggung gedung, jarang di halaman yang berhadapan teras
  for (const [x, jarak] of [
    [-92, 13],
    [-126, 9.5],
    [-160, 17],
    [-194, 11],
  ])
    for (const e of [-1, 1])
      for (let z = 7 + e * 2; z > -182; z -= jarak * R(0.8, 1.25)) {
        const X = x + e * R(2.6, 4),
          Z = z + R(-1, 1);
        if (x === -92 && Z < -112) continue;
        if (x === -194 && e < 0 && Z > -54) continue;
        if (bersih(X, Z)) kecil.push([X, Z, R(1.1, 1.75), hijau(), R(0, 6.28)]);
      }
  for (const z of [-118, -184.5])
    for (const e of [-1, 1])
      for (let x = -98; x > -192; x -= 11 * R(0.8, 1.3)) {
        const X = x,
          Z = z + e * R(2.6, 4.4);
        if (bersih(X, Z)) kecil.push([X, Z, R(1.1, 1.8), hijau(), R(0, 6.28)]);
      }
  // Asrama Park: pohon besar yang rimbun
  for (const [x, z] of [
    [-98, -88],
    [-99, -99],
    [-110, -90],
    [-108, -104],
    [-119, -95],
    [-118, -107],
    [-104, -112],
  ])
    besar.push([x, z, R(0.55, 0.8), hijau().map(v => v * 0.7), R(0, 6.28)]);
  for (let i = 0; i < 9; i++)
    besar.push([R(-203, -198), -62 - i * 14 + R(-3, 3), R(0.55, 0.8), hijau().map(v => v * 0.7), R(0, 6.28)]);
  return { kecil, besar };
}
