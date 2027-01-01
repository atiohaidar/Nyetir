// Memilah semua mesh sebuah grup menurut nama dan jenisnya, lalu menentukan tingkat ringannya.
// pasang(grup) sekaligus, cicil(grup) langkah demi langkah; keduanya memberi fungsi pelepas.
import { MOBIL, rapatkan, bagi } from './rapat.js';

const SEMAK = /^(semak|perdu|belukar|pagartanaman|puring|hanjuang)/;

export function cicilJarak(bekal) {
  const {
    dorong,
    potong,
    irit,
    lebur,
    leburDiam,
    ulang,
    PARKIR,
    polos,
    hp,
    lihat,
    pasangDaun,
    daun,
    T,
    tebal,
    gabung,
    urutBesar,
    dariNama,
    pecah,
    pasangImpor,
    batasnya,
    milik,
  } = bekal;
  // segitiga kecil gedung, dinding, gapura, lampu, dan kanstin baru dibuang kalau besarnya di layar tinggal HILANG piksel, jadi
  // bentuknya tidak kelihatan berubah waktu didekati. Daftarnya [jarak paling dekat, panjang, tebal]
  const TITIK = irit ? 627 : 1500, // satu meter di jarak satu meter, sama dengan di daun.js
    HILANG = 1.2,
    samar = L => L.map(([d, a, ...b]) => [Math.max(d, (a * TITIK) / HILANG), a, ...b]);
  // pasang() sekaligus; cicil() = langkah-langkahnya, supaya halaman bisa memberi jeda. Hasil akhirnya sama: pelepasnya
  const pasang = grup => {
    const G = cicil(grup);
    let q;
    do q = G.next();
    while (!q.done);
    return q.value;
  };
  function* ringankan(g, L) {
    const o = [];
    for (const [mulai, sel] of L) {
      yield;
      o.push({ mulai, g: rapatkan(T, g, sel) });
    }
    yield;
    return o;
  }
  // Semua mesh satu daerah: tiap mesh disusun sendiri, lalu pohonnya diganti sekaligus. Selagi dicicil, gambar pohon bisa
  // selesai diunduh; impostor() melewati daerah yang masih disusun (bekal.dulu = yang sudah ada sebelumnya). Jadi susunan
  // pohonnya selalu sama, tidak tergantung mana yang datang lebih dulu
  function* cicil(...M) {
    const lepas = [];
    let dulu = (bekal.dulu = new Set(dorong)),
      beres = false;
    try {
      for (const m of M) lepas.push(yield* susun(m));
      if (bekal.imp) {
        pasangImpor(dorong.filter(e => !dulu.has(e)));
        bekal.resetSlot();
      }
      beres = true;
      return () => lepas.forEach(f => f());
    } finally {
      if (bekal.dulu === dulu) bekal.dulu = null;
      dulu = null; // jangan ikut tertahan oleh pelepasnya: daerah lain yang sudah dibuang jadi tidak lepas dari memori
      if (!beres) lepas.forEach(f => f());
    }
  }
  // benda berulang yang cuma satu buah di titik nol jadi jaring biasa, supaya bisa dipecah per petak
  const tunggal = m => {
    const q = new T.Mesh(m.geometry, m.material);
    for (const k of ['name', 'castShadow', 'receiveShadow', 'renderOrder', 'userData', 'onBeforeRender', 'onAfterRender'])
      q[k] = m[k];
    m.parent.add(q);
    q.updateMatrixWorld(true);
    m.removeFromParent();
    return q;
  };
  function* susun(grup) {
    const semua = [];
    let dulu = new Set(dorong),
      dulunya = new Set(potong);
    grup.updateWorldMatrix(true, true);
    /* induk daerah yang baru dimuat belum tentu sudah di letaknya */ grup.traverse(o => {
      if (o.isMesh) semua.push(o);
    });
    if (irit) {
      lebur(semua);
      leburDiam(semua);
    }
    for (const asal of semua) {
      yield;
      const m = asal.name === 'halamanasrama' && asal.count === 1 && !asal.geometry.attributes.aux ? tunggal(asal) : asal,
        g = m.geometry,
        n = (g.index ? g.index.count : g.attributes.position.count) / 3,
        nm = m.name;
      if (m.isInstancedMesh) {
        if (nm === 'serasah' && irit) {
          ulang(m, []);
          dorong.at(-1).batas = 18;
          dorong.at(-1).buang = true;
          continue;
        } // dari 17 m daunnya sudah mengecil sampai hilang (tampilan/nyata/)
        if (PARKIR.test(nm) && n <= 200) {
          polos.add(m);
          m.visible = !bekal.tanpa;
        }
        if (/^ilalang$/.test(nm) && !g.attributes.aux) {
          if (!irit && !hp) {
            ulang(m, []);
            dorong.at(-1).liar = true;
          }
          continue;
        }
        if (nm === 'serasah') {
          lihat.push([m, hp ? 24 : 42]);
          continue;
        }
        if (g.attributes.aux) {
          if (n < 60) continue;
          pasangDaun(m.material);
          ulang(m, daun(g, SEMAK.test(nm)), { skala: true });
          const e = dorong.at(-1);
          e.daun = true;
          // daun digambar sebelum tanah dan gedung, dari tingkat yang dekat: yang tertutup daun tidak usah dihitung
          e.L.forEach((t, j) => (t.m.renderOrder = -1 + j * 0.01));
        } else if (/^mobil_(?!bayangan)/.test(nm)) {
          if (n > 200)
            ulang(
              m,
              yield* ringankan(g, irit ? [...MOBIL.map(([mulai, sel]) => [mulai * 0.55, sel]), [85, 0.32]] : MOBIL),
            );
          if (irit && n > 200)
            dorong.at(-1).penuh = true; /* bentuknya berat, jadi tiap mobil memakai tingkatnya sendiri */
        } else if (nm === 'skuter')
          ulang(
            m,
            yield* ringankan(
              g,
              n > 600
                ? [[hp ? 9 : 16, 0.06], [hp ? 26 : 42, 0.15], [hp ? 70 : 110, 0.3], ...(irit ? [[115, 0.42]] : [])]
                : [
                    [45, 0.15],
                    [120, 0.26],
                  ],
            ),
          );
        else if (nm === 'asrama' && irit) {
          // muka barat dan timurnya tidak pernah terlihat bersamaan dari tanah: yang membelakangi mata dilewati
          const P = g.attributes.position,
            I = g.index,
            D = [
              [0, 0, 0],
              ...samar([
                [55, 0.45, 0.08],
                [105, 0.9, 0.15],
              ]),
            ],
            di = (i, e) =>
              [0, 1, 2].every(k => {
                const v = I.getX(i + k),
                  x = P.getX(v) * e;
                return x > 7.3 && x < 8.7 && Math.abs(P.getZ(v)) < 21 && P.getY(v) < 12.4;
              }),
            semua = Array.from({ length: I.count / 3 }, (_, k) => k * 3),
            S = [-1, 1].map(e => semua.filter(i => !di(i, e)));
          ulang(m, [
            ...D.slice(1).map(([mulai, a, b]) => ({ mulai, g: bagi(T, g, tebal(g, a, b)) })),
            ...S.flatMap(p => D.map(([mulai, a, b]) => ({ mulai: 1e9, g: bagi(T, g, tebal(g, a, b, p)) }))),
          ]);
          dorong.at(-1).belah = D.length;
        } else if (irit && /^kota(dekat|jauh)$|^pohonjauh$/.test(nm)) gabung.push(m);
        else if (nm === 'asrama') {
          const { ix, banyak } = urutBesar(g);
          g.setIndex(ix);
          ulang(m, [
            { mulai: samar([[70, 0.45]])[0][0], g: bagi(T, g, ix, banyak(0.45)) },
            { mulai: samar([[150, 1.1]])[0][0], g: bagi(T, g, ix, banyak(1.1)) },
          ]);
        }
        if (PARKIR.test(nm) && dariNama.has(m)) dariNama.get(m).buang = true;
        continue;
      }
      if (irit && (nm === 'tikar' || nm === 'siluet')) {
        yield* pecah(
          m,
          nm === 'tikar' ? 40 : 480,
          nm === 'tikar'
            ? [
                [30, 0.4, 0.1],
              ]
            : [[400, 4, 2]],
        );
        continue;
      }
      if (/^(rumput|dataran|lahandekat)$/.test(nm) && !m.renderOrder) m.renderOrder = 1.2; // di bawah tanah lain: lihat lahanjauh
      if (n > 9000 && /^lahan(jauh)?$/.test(nm)) {
        yield* pecah(m, 80); // tanah: hanya yang di luar pandangan yang dilewati
        continue;
      }
      if (
        n < 1500 ||
        /^(lahan|lahandekat|lahanjauh|cakrawala|putih|kaca|pita|gelang|kisi|helaian|tikar|bendera)$/.test(nm)
      )
        continue;
      if (/^kecil/.test(nm)) {
        yield* pecah(
          m,
          irit ? 60 : 30,
          samar(
            irit
              ? [
                  [25, 0.06, 0.02],
                  [50, 0.12, 0.05],
                  [110, 0.4, 0.1],
                ]
              : [
                  [60, 0.12],
                  [140, 0.4],
                ],
          ),
        );
        continue;
      }
      yield* pecah(
        m,
        80,
        samar(
          irit
            ? nm === 'kanstin'
              ? [
                  [18, 0.1, 0.05],
                  [60, 0.1, 0.1],
                ]
              : nm === 'lampu'
                ? [
                    [14, 0.1, 0],
                    [40, 0.2, 0],
                    [110, 0.5, 0],
                  ]
                : [
                    [30, 0.15, 0.04],
                    [60, 0.25, 0.08],
                    [125, 0.6, 0.15],
                    [240, 1.2, 0.3],
                  ]
            : nm === 'kanstin'
              ? []
              : nm === 'lampu'
                ? [
                    [60, 0.2],
                    [150, 0.5],
                  ]
                : [
                    [70, 0.22],
                    [150, 0.6],
                  ],
        ),
      );
    }
    const a = dorong.filter(e => !dulu.has(e)),
      b = potong.filter(e => !dulunya.has(e));
    dulu = dulunya = null; // sama seperti di cicil()
    bekal.resetSlot();
    return () => {
      for (const [L, x] of [
        [dorong, a.filter(q => !q.pohon).flatMap(q => [q, ...(q.ganti || [])])],
        [potong, b],
      ])
        for (const q of x) {
          L.splice(L.indexOf(q), 1);
          batasnya.delete(q.g);
          q.L?.forEach(t => milik.delete(t.m));
          if (q.L) dariNama.delete(q.L[0].m);
        }
      for (const m of semua) polos.delete(m);
    };
  }

  return { pasang, cicil };
}
