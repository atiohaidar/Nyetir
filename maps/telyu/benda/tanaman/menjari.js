// Pohon berdaun menjari, bentuk halus dan kasar.

export function bentukMenjari(bekal) {
  const { rig, V, T, R, pipa, UP, arah, rnd, kartu, tajukN, teduh, geo } = bekal;
  const menjariRig = (batang, pucuk, n = 25) => {
    const o = rig(),
      titik = [];
    for (const [P, a, b] of batang) {
      const p = P.map(q => V(...q)),
        c = new T.CatmullRomCurve3(p),
        m = p.length * 4,
        q = c
          .getPoints(m)
          .map((v, i) => (i && i < m ? v.add(V(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(a * 0.13)) : v));
      pipa(o, q, a, b, a > 0.04 ? 9 : 6, 'kulit2');
      q.forEach((v, i) => titik.push([v, a + ((b - a) * i) / m]));
    }
    for (const [x, y, z, tp = 0.6] of pucuk) {
      const e = V(x, y, z);
      let bd = 1e9,
        asal = null,
        ra = 0.02;
      for (const [v, w] of titik) {
        const d = v.distanceTo(e) + Math.max(0, v.y - y + 0.25) * 3;
        if (d < bd) {
          bd = d;
          asal = v;
          ra = w;
        }
      }
      const tengah = asal.clone().lerp(e, 0.55);
      tengah.y -= 0.1 * asal.distanceTo(e);
      const P = [asal.clone(), tengah, e];
      pipa(o, P, Math.min(ra * 0.7, 0.022), 0.008, 5, 'kulit2');
      const d = e.clone().sub(tengah).normalize().addScaledVector(UP, 0.5).normalize(),
        k0 = R(0.88, 1.1);
      for (let i = 0; i < n; i++) {
        const t = i / n,
          a = i * 2.4 + R(-0.35, 0.35),
          f = arah(a, 0.95 - 1.95 * t + R(-0.25, 0.25))
            .addScaledVector(d, 0.3 * (1 - t))
            .normalize(),
          l = V(-f.z, 0, f.x).normalize().applyAxisAngle(f, R(-0.6, 0.6)),
          s = R(0.36, 0.5),
          k = k0 * R(0.82, 1.16) * (1.16 - 0.34 * t);
        kartu(
          o,
          e.clone().addScaledVector(d, 0.04 - tp * t),
          f.multiplyScalar(s),
          l.multiplyScalar(s * 0.5),
          'jari' + ((rnd() * 4) | 0),
          tajukN(x, y - 0.3, z, 0.8, 0.3),
          [k * 0.62, k * 0.59, k * R(0.44, 0.51)],
          { lentur: R(1, 2), goyang: 0.02, isi: 0.3 },
        );
      }
    }
    return teduh(o, 0.22, 0.34, 0.3);
  };
  const menjari = (...a) => geo(menjariRig(...a));

  return { menjari, menjariRig };
}
