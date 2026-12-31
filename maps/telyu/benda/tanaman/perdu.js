// Perdu: yang dipangkas bulat telur dan yang tumbuh liar.

export function bentukPerdu(bekal) {
  const { rig, sin, PI, jepit, V, R, cos, REG, AW, AH, rnd, kartu, geo } = bekal;
  const telur = n => {
    const o = rig(),
      [x, y, w, h] = REG.perdu,
      S = 14,
      K = 9,
      jari = t => 0.42 * Math.pow(sin(PI * Math.pow(0.07 + 0.925 * t, 0.8)), 0.62),
      N = (a, t) => V(cos(a), (t - 0.4) * 1.9, sin(a)).normalize();
    for (let i = 0; i <= K; i++)
      for (let j = 0; j <= S; j++) {
        const t = i / K,
          a = (j / S) * 2 * PI,
          r = jari(t) * 0.88,
          m = N(a, t);
        o.p.push(cos(a) * r, 0.02 + t * 0.93, sin(a) * r);
        o.n.push(m.x, m.y, m.z);
        o.u.push((x + 70 + 116 * (j & 1)) / AW, (y + 70 + 116 * (i & 1)) / AH);
        o.c.push(0.55, 0.55, 0.5);
        o.a.push(1, 0);
      }
    for (let i = 0; i < K; i++)
      for (let j = 0; j < S; j++) {
        const q = i * (S + 1) + j;
        o.i.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2);
      }
    for (let i = 0; i < n; i++) {
      const t = Math.pow((i + rnd()) / n, 0.92),
        a = i * 2.39996,
        r = jari(t) * R(0.84, 1),
        m = N(a, t),
        q = V(cos(a) * r, 0.02 + t * 0.95, sin(a) * r),
        u = V(R(-1, 1), R(-1, 1), R(-1, 1)).cross(m).normalize(),
        v = m.clone().cross(u),
        tl = R(-1.1, 1.1),
        e = u.multiplyScalar(cos(tl)).addScaledVector(m, sin(tl)),
        s = R(0.13, 0.2),
        k = R(0.8, 1.14),
        muda = rnd() < 0.04 + 0.42 * t * t * t ? R(0.3, 0.9) : 0;
      m.x += R(-0.3, 0.3);
      m.y += R(-0.3, 0.3);
      m.z += R(-0.3, 0.3);
      m.normalize();
      kartu(
        o,
        q.addScaledVector(e, -s / 2),
        e.multiplyScalar(s),
        v.multiplyScalar(s / 2),
        'perdu',
        () => m,
        [k * (1 + 0.5 * muda), k * (1 - 0.2 * muda), k * R(0.85, 1.05) * (1 - 0.25 * muda)],
        { goyang: 0.003, isi: 0.6 },
      );
    }
    for (let v = 0; v < o.p.length / 3; v++) {
      const t = o.p[v * 3 + 1],
        k = 0.42 + 0.62 * Math.pow(jepit(t), 0.7);
      for (let c = 0; c < 3; c++) o.c[v * 3 + c] *= k;
    }
    return geo(o);
  };

  return { telur };
}
