// Tepi jalan lingkar menara, lalu dua fungsi untuk berkas lain di G.userData: tanam (bentuk yang sudah ada ditanam di
// daerah lain) dan ikut (daun di antara kamera dan kendaraan memudar).
import { SEMAK_LINGKAR, POHON_LINGKAR } from '../../tempat/lingkar.js';

export function untukDaerah(bekal) {
  const { G, tanam, acak, C, uniform, bentukBaru } = bekal;
  const bentuk = n => bentukBaru(n) || G.getObjectByName(n).geometry.clone();
  tanam(
    'perdulingkar',
    bentuk('perdu'),
    SEMAK_LINGKAR.map(([x, z, w, h]) => [x, z, [w / 0.82, h, w / 0.82], , [0.95, 1, 0.9], 0.03]),
  );
  tanam(
    'pohonlingkar',
    bentuk('pohonhalaman'),
    POHON_LINGKAR.map(([x, z, s]) => [x, z, s, , [0.42, 0.4, 0.4], 0.02]),
  );
  const ragam = m => {
    const A = m.instanceMatrix.array,
      W = [
        [1, 1, 1],
        [1.12, 1.1, 0.95],
        [1.42, 1.26, 0.95],
        [0.74, 0.82, 0.92],
        [1.75, 1.45, 0.9],
        [1.35, 1.05, 0.8],
        [0.88, 1.08, 1.05],
        [1.1, 1.3, 0.8],
      ];
    for (let i = 0; i < m.count; i++) {
      const a = acak((A[i * 16 + 12] * 7) | 0, (A[i * 16 + 14] * 7) | 0),
        b = acak((A[i * 16 + 14] * 11) | 0, (A[i * 16 + 12] * 5) | 0),
        w = W[(a * W.length) | 0],
        h = 0.72 + 0.62 * b * b + (b > 0.93 ? 0.22 : 0);
      m.getColorAt(i, C);
      m.setColorAt(i, C.setRGB(C.r * w[0], C.g * w[1], C.b * w[2]));
      for (const k of [4, 5, 6]) A[i * 16 + k] *= h;
    }
  };
  const ragamHalus = m => {
    const A = m.instanceMatrix.array,
      W = [
        [1, 1, 1],
        [1.12, 1.08, 0.9],
        [0.82, 0.88, 0.95],
        [1.2, 1.12, 0.85],
        [0.92, 1.04, 1],
        [0.74, 0.8, 0.88],
      ];
    for (let i = 0; i < m.count; i++) {
      const a = acak((A[i * 16 + 12] * 7) | 0, (A[i * 16 + 14] * 7) | 0),
        h = 0.88 + 0.26 * acak((A[i * 16 + 14] * 11) | 0, (A[i * 16 + 12] * 5) | 0),
        w = W[(a * W.length) | 0];
      m.getColorAt(i, C);
      // biru negatif = tanda untuk daun-foto.js: rumus warna pohon besar kampus barat, bukan pohon bergumpal
      m.setColorAt(i, C.setRGB(C.r * w[0], C.g * w[1], C.b * w[2]));
      for (const k of [4, 5, 6]) A[i * 16 + k] *= h;
    }
    m.computeBoundingSphere();
  };
  G.userData.tanam = (nama, jenis, daftar) => {
    const m = tanam(nama, bentuk(jenis), daftar, jenis);
    if (jenis === 'peneduhjauh') ragam(m);
    if (/^(trembesi|peneduhtinggi|cemara)$/.test(jenis)) ragamHalus(m);
    m.userData.rendah = /^(pagartanaman|semakrendah|belukar)$/.test(jenis); // tidak ikut daftar pohon jauh (alat/ringan.mjs)
    G.remove(m);
    return m;
  };
  // daun yang memudar di antara kamera dan kendaraan. kamera dan kendaraan: letak di dunia
  G.userData.ikut = (kamera, kendaraan) => {
    uniform.pKam.value.copy(kamera.position);
    if (kendaraan) uniform.pMobil.value.copy(kendaraan).setY(kendaraan.y + 0.9);
    else uniform.pMobil.value.set(0, -1e4, 0);
  };
}
