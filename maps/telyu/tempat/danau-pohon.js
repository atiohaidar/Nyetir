// Pohon, palem, semak, dan air mancur di danau dan halaman rektorat. Dipanggil danau.js sesudah bangunannya.
import { undi } from '../perkakas/fasad.js';
import { susurPagar } from '../benda/tanaman/index.js';
import { JALAN } from './kampus.js';
import { diJalan } from '../perkakas/simpang.js';
import {
  UTARA,
  SELATAN,
  GELADAK,
  MURAL,
  RM,
  PUTAR,
  WIYATA,
  kot,
  SELASAR,
  elips,
  tepiB,
  JALUR,
  sumbu,
  PI,
  BONSAI,
  SAWIT,
  tinggiSawit,
} from './danau-denah.js';

export async function pohon(K, tanam) {
  const { R, keGaris, dalam, ringkas: hp } = K,
    dekat = (p, x, z, d) => dalam(p, x, z) || keGaris([...p, p[0]], x, z) < d;
  const U = JALAN.utama[0],
    LAPANGAN = [
      [-506, 341],
      [-527, 342],
      [-549, 343],
      [-571, 344.6],
      [-592, 346.4],
      [-613, 348],
    ];
  await K.jeda();
  const no = (x, z) =>
    diJalan(x, z, 1.8) ||
    Math.hypot((x + 493) / 36, (z - 216) / 27) < 1 ||
    Math.hypot((x + 493) / 25, (z - 236) / 29) < 1 ||
    dekat(UTARA, x, z, 4.6) ||
    dekat(SELATAN, x, z, 4.8) ||
    dekat(GELADAK, x, z, 5) ||
    Math.hypot(x - MURAL[0], z - MURAL[1]) < RM + 3 ||
    keGaris(U, x, z) < 10.4 ||
    Math.hypot(x - PUTAR[0], z - PUTAR[1]) < 15 ||
    (x > -499 && x < -473.6 && z > 343) ||
    WIYATA.some(p => dekat(p, x, z, 2.6)) ||
    Math.hypot(x + 445, z - 335) < 8 ||
    dekat(kot(-468, 354, -456.6, 364), x, z, 3) ||
    dekat(kot(-482, 312, -462, 356), x, z, 1.5) ||
    keGaris(
      [
        [-462, 204],
        [-455, 195],
        [-444, 189.6],
        [-430, 187.6],
        [-415.6, 187.3],
      ],
      x,
      z,
    ) < 4.5 ||
    keGaris(
      [
        [-411, 309],
        [-428, 318],
        [-450, 334],
        [-476.4, 336],
      ],
      x,
      z,
    ) < 2.4 ||
    (x > -368 && x < -346 && Math.abs(z - 305) < 3.5) ||
    (x > -500 && z < 242) ||
    (x < -536 && z < 243) ||
    keGaris(SELASAR, x, z) < 3 ||
    keGaris(LAPANGAN, x, z) < 3.2 ||
    (x < -502 && z > 341) ||
    (x > -541 && x < -527 && z > 305 && z < 342);
  await K.jeda();
  const gerbang = ([x, z]) => !(x > -510 && x < -474 && z > 430); // tajuknya menembus tiang gerbang
  const hijau = (a, b) => {
      const k = R(a, b);
      return [k * R(0.86, 1.08), k, k * R(0.72, 0.92)];
    },
    W = (L, a, b, c, d) => L.map(([x, z]) => [x, z, R(a, b), R(0, 6.28), hijau(c, d), 0]);
  await K.jeda();
  const hutan = await K.tebarAlon(
      [
        [-560, 170],
        [-500, 170],
        [-500, 240],
        [-344, 244],
        [-344, 390],
        [-400, 390],
        [-438, 410],
        [-448, 446],
        [-505, 446],
        [-508, 380],
        [-508, 340],
        [-600, 344],
        [-600, 244],
        [-560, 240],
      ],
      7,
      no,
    ),
    tepi = [...elips(-377, 345, 34.6, 37.2, -40, 210, 22), ...elips(-380, 282, 25, 21, -210, 10, 14)].filter(
      ([x, z]) => !(x > -382 && x < -346 && z > 293 && z < 318) && Math.hypot(x - MURAL[0], z - MURAL[1]) > RM + 4,
    );
  await K.jeda();
  const pot = [118, 162, 205, 248].map(a => elips(...MURAL, RM - 2, RM - 2, a, a, 1)[0]),
    isi = hutan.filter(gerbang),
    besar = isi.filter(([x, z]) => undi(x, z) > 0.22),
    payung = isi.filter(([x, z]) => undi(x, z) <= 0.22);
  // dinding pohon rapat di belakang pagar tanaman boulevard, dan pohon di petak trotoar jalan lapangan
  for (let z = 358; z < 430; z += 5.2)
    for (const e of [-1, 1]) {
      const x = tepiB(z, e < 0 ? 1 : 4) + e * (8.2 + 2.4 * undi(z, e + 2));
      if (!diJalan(x, z, 2)) besar.push([x, z + undi(e + 3, z)]);
    }
  for (let z = 360; z < 430; z += 6)
    for (const e of [-1, 1]) {
      const x = tepiB(z, e < 0 ? 1 : 4) + e * (13.6 + 2 * undi(e + 4, z));
      if (!diJalan(x, z, 2) && !dekat(SELATAN, x, z, 4.8) && !dekat(UTARA, x, z, 4.6) && !(x > -482 && z < 367))
        besar.push([x, z]);
    }
  for (const p of [
    [-514.6, 252],
    [-511.4, 260],
    [-513.2, 267],
    [-509, 272],
    [-467.6, 246],
    [-468.4, 254.6],
    [-471.6, 264],
    [-464, 239],
  ])
    if (!diJalan(...p, 1.6) && !WIYATA.some(q => dekat(q, ...p, 2.6))) besar.push(p);
  const jalur = JALUR.filter(([x], i) => !(x < -531 && x > -536.4) && i !== 5 && i);
  for (const [i, [x, z]] of JALUR.entries())
    if (i && i !== 3 && !diJalan(x - 3.4, z + 0.3, 0.9)) besar.push([x - 3.4, z - 3.6 - 1.5 * undi(i, 12)]);
  // pagar tanaman: rendah berbunga ungu di tepi jalan utama, kotak tebal di boulevard, dan perdu pangkas di belakangnya
  await K.jeda();
  const isiTaman = [],
    pagar = [];
  for (const e of [-1, 1]) {
    const g = [];
    for (let z = 262; z <= (e < 0 ? 334 : 309); z += 6) g.push([sumbu(z) + e * 9.3, z]);
    pagar.push(
      ...susurPagar(g, {
        tinggi: 0.5,
        tebal: 1.1,
        warna: [0.44, 0.47, 0.42],
        hindar: (x, z) => Math.abs(z - 287.4) < 1.6 || diJalan(x, z, 0.5),
      }),
    );
    const b = [];
    for (let z = 357; z <= 440; z += 7) b.push([tepiB(z, e < 0 ? 1 : 4) + e * 3.4, z]);
    pagar.push(
      ...susurPagar(b, { tinggi: 0.85, tebal: 1.7, warna: [0.3, 0.4, 0.22], hindar: (x, z) => diJalan(x, z, 0.8) }),
    );
    for (let z = 359; z < 436; z += 4.6) {
      const x = tepiB(z, e < 0 ? 1 : 4) + e * 5.6,
        t = undi(z, e + 5);
      if (!diJalan(x, z, 1))
        pagar.push([
          x,
          z,
          [0.72 + 0.25 * t, 2 + 1.1 * t, 1.35],
          0,
          t > 0.8 ? [0.36, 0.26, 0.16] : [0.26, 0.33, 0.18],
          0,
        ]);
    }
  }
  for (let i = 0; i < 46; i++) {
    const t = undi(i, 4) * 13,
      x = -503.4 - t;
    isiTaman.push([
      x,
      338.4 + 0.8 * undi(4, i) - 2.4 * undi(i, 6) * (t < 5 ? 1 : 0.4) + t * 0.07,
      [0.8, 0.55, 0.8],
      i,
      i % 3 ? [0.95, 1.05, 0.32] : [0.5, 0.62, 0.3],
      0.03,
    ]);
  }
  const semak = Array.from({ length: 22 }, (_, i) => {
    const x = -499.4 + i * 0.62,
      m = Math.abs(x + 493);
    return [
      x,
      244 + 0.8 * undi(i, 7),
      [0.75, m > 4 ? 0.9 : 1.7, 0.75],
      i,
      m > 4 ? [0.95, 0.95, 0.3] : i % 3 ? [0.8, 0.4, 0.36] : [0.5, 0.55, 0.3],
      0.5,
    ];
  }).concat(isiTaman);
  for (let z = 359; z < 437; z += 1.9) {
    const t = undi(z, 1),
      x = (tepiB(z, 2) + tepiB(z, 3)) / 2 + (t - 0.5) * 0.9;
    semak.push([x, z, 0.5 + 0.35 * t, t * 6, t > 0.72 ? [0.85, 0.45, 0.35] : [0.5, 0.62, 0.36], 0.13]);
  } // rumpun di median
  for (let i = 0; i < 60; i++) {
    const a = ((-32 + i * 1.5) * PI) / 180,
      x = -493 + 24 * Math.cos(a),
      z = 238 + 28 * Math.sin(a) * (a < 0 ? 0.3 : 1);
    if (a > 0 && !diJalan(x, z, 1) && Math.hypot(x + 478, z - 257) > 5)
      semak.push([x, z, 0.9, i, i % 9 > 6 ? [0.8, 0.42, 0.4] : [0.45, 0.58, 0.3], 0]);
  }
  for (const [x, z] of [
    [-470.2, 238.6],
    [-471.4, 241.6],
    [-469, 240],
  ])
    semak.push([x, z, 0.9, x, [0.7, 0.75, 0.35], 0.02]);
  for (let i = 0; i < 90; i++) {
    const x = -500.5 - undi(i, 1) * 9,
      z = 248 + undi(i, 2) * 86;
    if (
      keGaris(U, x, z) > 10.5 &&
      Math.abs(z - 287.4) > 2 &&
      Math.hypot((x + 493) / 24, (z - 236) / 28) > 1 &&
      undi(i, 9) < 0.45
    )
      semak.push([x, z, 0.7 + 0.5 * undi(i, 3), i, [0.42, 0.52, 0.3], 0]);
  }
  const belukar = isi
    .filter(
      ([x, z]) =>
        (x > -480 && x < -440 && z > 358 && undi(z, x) < 0.6) ||
        (x < -536 && z < 243) ||
        (x > -466 && z < 334 && undi(z, x) < 0.45) ||
        (x < -500 && x > -513 && z > 248 && z < 322 && undi(z, x) < 0.5),
    )
    .map(([x, z]) => [x + 2.4, z + 2, 0.55 + 0.4 * undi(x, z, 2), x, [0.34, 0.42, 0.24], 0])
    .filter(([x, z]) => !no(x, z));
  const jarum = BONSAI.flatMap(([x, z], q) =>
    [
      [-1.7, 1.55, 1.9, 0.5],
      [1.8, 1.8, 1.7, 0.5],
      [0.1, 2.15, 2.4, 0.55],
      [-0.6, 2.8, 2, 0.6],
      [0.4, 3.4, 1.5, 0.6],
    ].map(([a, y, l, t], i) => [
      x + a * (q ? -1 : 1),
      z + (i % 2 ? 0.4 : -0.4),
      [l * 1.5, t * 1.7, l * 1.5],
      i,
      [0.36, 0.5, 0.28],
      y - 0.3,
    ]),
  );
  // tajuk sawit: serumpun pelepah panjang yang melengkung jatuh, dua lapis; pakis menumpang di batangnya
  const sawit = SAWIT.flatMap(([z, e]) =>
      [
        [2, 2.7, 2.7],
        [1, 3.4, 2],
        [0, 3.3, 0.9],
      ].map(([q, l, t]) => [
        sumbu(z) + e * 5.9,
        z,
        [l, t, l],
        undi(z, e + 4) * 6 + q,
        [0.27, 0.34, 0.22],
        tinggiSawit(z, e) - [0.35, 0.9, 1][q],
      ]),
    ),
    pakis = SAWIT.filter(([z, e]) => undi(e + 3, z) < 0.7).flatMap(([z, e]) =>
      [1.15, 1.9, 2.5].map((y, i) => [
        sumbu(z) + e * 5.9,
        z,
        [1.05 - i * 0.15, 1.6, 1.05 - i * 0.15],
        i * 2,
        [0.36, 0.52, 0.26],
        y,
      ]),
    );
  await K.jeda();
  return [
    await tanam('peneduhdanau', 'peneduhtinggi', W(besar, 0.85, 1.18, 0.2, 0.34)),
    await tanam('trembesidanau', 'trembesi', W([...payung, ...jalur, [-533.7, 336.8]], 0.75, 1, 0.26, 0.38)),
    await tanam('pohondanau', 'pohonhalaman', W(tepi, 0.9, 1.4, 0.34, 0.52)),
    await tanam('palemsawitdanau', 'palempendek', sawit),
    await tanam('semakpakisdanau', 'semakrendah', pakis),
    await tanam('perdupagardanau', 'pagartanaman', pagar),
    await tanam('perdubelukardanau', 'belukar', belukar),
    await tanam('semakjarumdanau', 'perdu', jarum),
    await tanam(
      'dadapdanau',
      'dadapkuning',
      [0, 1, 2, 3, 4].map(i => {
        const z = 366.8 + i * 14;
        return [(tepiB(z, 2) + tepiB(z, 3)) / 2, z, 0.34 + 0.1 * undi(i, 8), i, [0.6, 0.68, 0.7], 0.1];
      }),
    ),
    await tanam(
      'ketapangdanau',
      'ketapang3',
      pot.map(([x, z], i) => [x, z, 0.62 + 0.06 * i, i * 1.7, [0.62, 0.66, 0.36], 0.9]),
    ),
    await tanam('semakdanau', 'semakrendah', hp ? semak.filter((_, i) => i % 2) : semak),
  ]; // semak paling akhir: jumlahnya beda di HP
}
