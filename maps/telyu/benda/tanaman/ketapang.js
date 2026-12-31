// Pohon ketapang, dan bagian yang dipakai pohon lain: rantai, kakiPohon, tajukN.

export function bentukKetapang(bekal) {
  const { pipa, R, rnd, PI, cos, sin, V, kartu, rig, UP, hemat, pada, jepit, jalur, tuju, geo, teduh } = bekal;
  const tajukN = (cx, cy, cz, naik, jt) => {
    const a = R(-jt, jt),
      b = R(-jt, jt),
      c = R(-jt, jt);
    return (x, y, z) => {
      const n = V(x - cx, (y - cy) * 0.8, z - cz).normalize();
      n.x += a;
      n.y += naik + b;
      n.z += c;
      return n.normalize();
    };
  };

  const ketapang = ({
    fork,
    arms,
    rb = 0.07,
    puncak = 0,
    jarak = 0.19,
    L = 0.5,
    tabung = true,
    sek = 0.17,
    lean = 0.03,
    lebar = 0.38,
    awal = 0.08,
    pekat = 0.34,
    dasar = 0.28,
    liuk = 0.045,
    lurus = 0,
  }) => {
    const o = rig(),
      lx = R(-1, 1) * lean * fork,
      lz = R(-1, 1) * lean * fork,
      atas = puncak || Math.max(0.3, ...arms.map(a => a[0])),
      B = [
        V(0, -0.04, 0),
        V(lx * 0.15 + 0.01, fork * 0.3, lz * 0.15),
        V(lx * 0.5 - 0.015, fork * 0.65, lz * 0.5 + 0.012),
        V(lx, fork, lz),
        V(lx * 1.25, fork + atas + 0.02, lz * 1.25),
      ];
    pipa(o, B, rb, rb * 0.5, 8);
    const N = tajukN(lx, fork - 0.4, lz, 1.05, 0.34),
      kipas = (p, d, l, rebah, k0 = 1) => {
        const u = UP.clone()
            .addScaledVector(d, -d.y)
            .normalize()
            .applyAxisAngle(d, R(-0.5, 0.5) + (rebah === 2 ? 1.4 : rebah ? (rnd() < 0.5 ? 1 : -1) * 1.4 : 0)),
          k = R(0.82, 1.16) * k0;
        const j = (rnd() * 8) | 0,
          w = [k * R(0.94, 1.06), k, k * R(0.9, 1.04)];
        if (hemat) return kartu(o, p, d.multiplyScalar(l), u.multiplyScalar(-l * 0.35), 'ket' + j, N, w);
        // satu ranting = dua gugus kecil berselang-seling, supaya helainya seukuran daun ketapang kencana yang asli
        for (const [m, t, s] of [
          [0, 0.3, 0.68],
          [0.4, -0.34, 0.64],
        ]) {
          const e = d.clone().applyAxisAngle(u, j & 1 ? t : -t),
            g = u.clone().applyAxisAngle(d, t);
          kartu(
            o,
            p.clone().addScaledVector(d, l * m),
            e.multiplyScalar(l * s * 1.16),
            g.multiplyScalar(-l * s * 0.31),
            'ket' + (m ? (j + 3) & 7 : j),
            N,
            w,
          );
        }
      };
    for (const [dh, yaw, el, LL] of arms) {
      const p0 = dh < 0 ? pada(B.slice(0, 4), jepit(1 + dh / fork, 0, 0.99)) : V(lx, fork + dh, lz),
        P = jalur(p0, yaw, (el > 0.6 ? 0.6 + (el - 0.6) * 0.42 : el) - 0.02, LL, 7, 0.12, liuk);
      pipa(o, P, rb * 0.36 * Math.sqrt(LL / 3) + 0.005, 0.004, 5, 'kulit1', [1, 1, 1], 0.006);
      let j = (rnd() * 6) | 0;
      for (let d = LL * awal + 0.08; d < LL * 0.96; d += sek * R(0.8, 1.2) * (1 - (0.25 * d) / LL), j++) {
        const t = d / LL,
          q = pada(P, t),
          D = tuju(P, t),
          lb = V(-D.z, 0, D.x).normalize(),
          tegak = j % 5 < 2,
          s = j % 2 ? 1 : -1,
          kecil = 1 - 0.36 * t,
          E = D.clone();
        let l2;
        if (tegak) {
          l2 = R(0.24, 0.74) * Math.pow(1 - t, 0.6) + 0.08;
          E.multiplyScalar(R(0.5, 1)).addScaledVector(lb, R(-0.45, 0.45));
          E.y += R(0.23, 0.39);
        } else {
          l2 = LL * lebar * Math.pow(1 - t, 0.6) * Math.min(1, 0.4 + t * 1.7) * R(0.55, 1.25) + 0.04;
          const sud = R(0.6, 1.05);
          E.multiplyScalar(cos(sud)).addScaledVector(lb, s * sin(sud));
          E.y += R(-0.06, 0.28);
        }
        E.normalize();
        if (tabung && l2 > 0.6)
          pipa(
            o,
            [q, q.clone().addScaledVector(E, l2)],
            0.004 + 0.006 * l2,
            0.003,
            3,
            'kulit1',
            [0.95, 0.95, 0.95],
            0.008,
          );
        for (let a = 0.02, i = j; a < l2 - 0.08; a += jarak * R(0.8, 1.2), i++) {
          const z = i % 2 ? 1 : -1,
            le = V(-E.z, 0, E.x).normalize(),
            f = E.clone()
              .multiplyScalar(R(0.75, 1))
              .addScaledVector(le, z * R(0.25, 0.75));
          f.y += R(-0.06, 0.3);
          kipas(
            q.clone().addScaledVector(E, a),
            f.normalize(),
            L * R(0.76, 1.06) * kecil,
            tegak ? i % 3 === 0 || (i % 3 === 1 && 2) : i % 6 > 0,
            0.92,
          );
        }
        kipas(
          q.clone().addScaledVector(E, Math.max(0, l2 - 0.1)),
          E.clone(),
          L * R(0.7, 0.96) * kecil,
          !tegak && j % 4 > 0,
          1.06,
        );
      }
      // ujung lengan makin tipis
      for (let d = LL * 0.62, i = 0; d < LL; d += 0.15 * R(0.8, 1.2), i++) {
        const t = d / LL,
          D = tuju(P, t),
          le = V(-D.z, 0, D.x).normalize(),
          f = D.clone().addScaledVector(le, (i % 2 ? 1 : -1) * R(0.05, 0.4));
        f.y += R(0, 0.25);
        kipas(pada(P, Math.min(t, 0.985)), f.normalize(), L * R(0.6, 0.8) * (1.25 - 0.9 * t), i % 2 === 0, 1.05);
      }
      kipas(pada(P, 0.97), tuju(P, 1), L * 0.34, false, 1.1);
    }
    return geo(teduh(o, 0.3, pekat, dasar));
  };
  const ukuran = (yaw0, A) => A.map(([h, f, e, l]) => [h, ((yaw0 + f) * PI) / 180, e, l]);
  const lengan = (lap, y0 = R(0, 6.3)) => {
    const A = [];
    for (const [h, n, el, l] of lap) {
      for (let i = 0; i < n; i++)
        A.push([h + R(-0.06, 0.1), y0 + (i * 2 * PI) / n + R(-0.24, 0.24), el + R(-0.09, 0.09), l * R(0.86, 1.12)]);
      y0 += PI / n + R(-0.3, 0.3);
    }
    return A;
  };

  return { tajukN, ketapang, ukuran, lengan };
}
