// Pohon peneduh bertajuk gumpal dan pohon rimba.

export function bentukPeneduh(bekal) {
  const { hemat, rig, V, R, pipa, cos, sin, arah, kartu, geo, teduh } = bekal;
  const gumpal = ({
    H,
    Rm,
    kaki,
    reg,
    n,
    besar,
    lobus = 8,
    pipih = 0.8,
    rb = 0.1,
    kulit = 'kulit1',
    sel = 0.5,
    pekat = 0.5,
    dasar = 0.3,
    sebar = 0.56,
    k0 = 1,
    rl = [0.4, 0.54],
    isian = [0.62, 1.04],
    acakan = 0,
    cabang = 99,
  }) => {
    const s0 = bekal.seed;
    const o = rig(),
      hy = (H - kaki) / 2,
      cy = kaki + hy,
      B = [V(0, -0.05, 0), V(R(-0.06, 0.06), kaki * 0.5, R(-0.06, 0.06)), V(0, kaki, 0), V(0, cy, 0)],
      L = [];
    pipa(o, B, rb, rb * 0.5, 7, kulit);
    for (let i = 0; i < lobus; i++) {
      const a = i * 2.4 + R(-0.2, 0.2),
        r = i ? Rm * sebar * R(0.72, 1.12) : Rm * 0.1,
        c = V(cos(a) * r, cy + hy * (i ? R(-0.3, 0.34) : 0.4), sin(a) * r);
      L.push([c, Rm * R(...rl)]);
      if (i && i < cabang) {
        const q = V(0, kaki * R(0.85, 1.1), 0);
        pipa(
          o,
          [
            q,
            V(q.x + (c.x - q.x) * 0.34, q.y + (c.y - q.y) * R(0.5, 0.68) + 0.02 * H, q.z + (c.z - q.z) * 0.34),
            V(q.x + (c.x - q.x) * 0.74, q.y + (c.y - q.y) * 0.92, q.z + (c.z - q.z) * 0.74),
            c,
          ],
          rb * 0.5,
          0.015,
          4,
          kulit,
        );
      }
    }
    for (let i = 0; i < n; i++) {
      const [c, r] = L[i % lobus],
        d = arah(R(0, 6.3), Math.asin(R(-0.62, 1))),
        q = c.clone().add(V(d.x * r, d.y * r * pipih, d.z * r).multiplyScalar(R(...isian))),
        u = V(R(-1, 1), R(-1, 1), R(-1, 1)).cross(d).normalize(),
        v = d.clone().cross(u).normalize(),
        tl = R(-0.8, 0.8),
        e = u.multiplyScalar(cos(tl)).addScaledVector(d, sin(tl)),
        s = besar * R(0.75, 1.2),
        m = d.clone().addScaledVector(
          q
            .clone()
            .sub(V(0, cy, 0))
            .normalize(),
          0.7,
        );
      m.y += 0.45;
      m.x += R(-0.25, 0.25);
      m.z += R(-0.25, 0.25);
      m.normalize();
      const k = k0 * R(0.86, 1.12);
      kartu(
        o,
        q.addScaledVector(e, -s / 2),
        e.multiplyScalar(s),
        v.multiplyScalar(s / 2),
        reg,
        () => m,
        [k * R(0.94, 1.06), k, k * R(0.9, 1.05)],
        { goyang: 0.02, isi: 0.5 },
      );
    }
    if (acakan) bekal.seed = (s0 + Math.imul(acakan, 0x6d2b79f5)) | 0;
    return geo(teduh(o, sel, pekat, dasar));
  };

  const peneduhHalus = () => {
    const s0 = bekal.seed;
    bekal.seed = 20261;
    const o = gumpal({
      H: 9.2,
      Rm: 5.5,
      kaki: 2.7,
      reg: 'lebar',
      n: hemat ? 260 : 1000,
      besar: hemat ? 1.7 : 0.94,
      lobus: 19,
      pipih: 0.68,
      rb: 0.2,
      kulit: 'kulit2',
      sel: 0.62,
      pekat: 0.36,
      dasar: 0.24,
      sebar: 0.68,
      rl: [0.3, 0.46],
      isian: [0.55, 1.05],
    });
    bekal.seed = s0;
    return o;
  };

  return { gumpal, peneduhHalus };
}
