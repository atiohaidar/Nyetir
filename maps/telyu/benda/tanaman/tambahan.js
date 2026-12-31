// Pohon dan perdu tambahan yang memakai undian sendiri, jadi tidak menggeser undian tanaman lain.

export function tanamanTambahan(bekal) {
  const { peneduhHalus, G, gumpal, hemat } = bekal;
  // tepi jalan lingkar menara: bentuk pohon dan semak yang sama, ditanam terakhir supaya acakan di atas tidak bergeser
  {
    const h = peneduhHalus();
    for (const n of ['peneduh', 'peneduhjauh']) {
      const m = G.getObjectByName(n);
      m.geometry.dispose();
      m.geometry = h.clone();
      m.computeBoundingSphere();
    }
  }
  {
    const s0 = bekal.seed;
    bekal.seed = 4711;
    const m = G.getObjectByName('jarang'),
      g = gumpal({
        H: 10.6,
        Rm: 6.2,
        kaki: 4,
        reg: 'lebar',
        n: hemat ? 480 : 1150,
        besar: hemat ? 1.2 : 0.8,
        lobus: 20,
        pipih: 0.6,
        rb: 0.17,
        kulit: 'kulit2',
        sel: 0.62,
        pekat: 0.34,
        dasar: 0.26,
        sebar: 0.66,
        rl: [0.26, 0.42],
        isian: [0.5, 1.04],
        cabang: 12,
      });
    bekal.seed = s0;
    m.geometry.dispose();
    m.geometry = g;
    m.computeBoundingSphere();
  }
}
