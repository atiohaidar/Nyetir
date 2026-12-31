// Lahan parkir TULT: aspal, paving, garis parkir, kanstin, dan lampu jalan. Isinya di folder benda/tanah/.
//   const G = ground(T, { aniso, max, selatan, enteng });   // grup siap pakai; max = ukuran tekstur, di bawah 1024 = Ringan;
//   enteng = shader paling sederhana untuk mutu "Super ringan" (khusus game)
// Urutan bagiannya jangan ditukar: pengundi R dipakai berurutan, dan urutan mesh dicari modul lain.
import { bahan } from '../../tampilan/bahan.js';
import { rng, butir, smooth } from './alat.js';
import { siapkanGaris } from './garis.js';
import { lukisPeta } from './peta.js';
import { siapkanPengumpul } from './kumpul.js';
import { susunPermukaan } from './permukaan.js';
import { lukisMarka } from './marka.js';
import { siapkanLampu, pasangLampu } from './lampu.js';
import { siapkanSusun } from './susun.js';

export { ROWS, BAYS, LAMPS } from './denah.js';

export function ground(T, { aniso = 8, miring = aniso, max = 1024, selatan = false, enteng = false } = {}) {
  const G = new T.Group(),
    R = rng(7),
    FB = bahan(T, { aniso: miring, max, derau: butir(max) });
  G.userData.bahan = FB;
  const dasar = { G, R, FB, aniso, max, selatan, enteng, ...siapkanGaris({ selatan }) };
  const peta = lukisPeta(T, dasar);
  const kumpul = siapkanPengumpul(T, dasar);
  const { datar, garis, kanstin, wadah } = kumpul;
  const muka = susunPermukaan({ ...dasar, ...kumpul });
  lukisMarka({ ...dasar, ...kumpul, ...muka });
  const lampu = siapkanLampu(T, { ...dasar, wadah, barat: muka.barat });
  const { susun, F32 } = siapkanSusun(T, { ...dasar, ...peta, wadah });
  susun(G);
  // lantai daerah lain: bahan yang sama, jaring sendiri. isi({datar,garis,kanstin,smooth,jeda}) boleh dicicil; dipanggil satu per satu
  G.userData.lantai = async (isi, jeda = () => {}) => {
    const a = wadah.datar,
      b = wadah.kanstin;
    wadah.datar = [];
    wadah.kanstin = { p: [], n: [], u: [], k: [], i: [] };
    try {
      await isi({ datar, garis, kanstin, smooth, jeda });
      await jeda();
      return susun(new T.Group());
    } finally {
      wadah.datar = a;
      wadah.kanstin = b;
    }
  };
  pasangLampu(T, { G, F32, ...lampu });
  return G;
}
