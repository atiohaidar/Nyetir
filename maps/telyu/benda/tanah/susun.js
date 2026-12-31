// Bahan permukaan dan kanstin, dan susun(): mengubah isi wadah (kumpul.js) menjadi mesh di sebuah grup.
// Dipakai untuk lahan parkir dan lantai daerah lain (G.userData.lantai).
import { AO_ISI, KV_DEK, KV_ISI, KF_DEK, KF_ISI, NORMAL_KANSTIN } from './shader-kanstin.js';
import { pasangEnteng, FRAG_ENTENG_DEK, FRAG_ENTENG, KF_ENTENG_DEK, KF_ENTENG } from './shader-enteng.js'; // khusus game
import { VERT_DEK, VERT_ISI, FRAG_DEK, FRAG_ISI } from './shader-datar.js';
import { petaLereng } from '../../tampilan/lereng-gambar.js';

const pasang = (m, vd, vi, fd, fi, nm, uni, key, hemat) => {
  if (hemat) m.defines.HEMAT = 1;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', vd).replace('#include <project_vertex>', vi);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', fd)
      .replace('#include <map_fragment>', fi)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*rg;')
      .replace('#include <normal_fragment_maps>', nm)
      .replace('#include <aomap_fragment>', AO_ISI);
  };
  m.customProgramCacheKey = () => key;
  return m;
};

// F32 = pembuat atribut, dipakai juga untuk lampu
export function siapkanSusun(T, { FB, tM, X0, Z0, SX, SZ, max, enteng, G, wadah }) {
  const uni = {
      tS: FB.tS,
      tM: { value: tM },
      uM: { value: new T.Vector4(X0, Z0, SX, SZ) },
      uG: { value: new T.Vector2(Math.floor(21.75 / 0.35), 3) },
      ...(petaLereng() ? { tLereng: { value: petaLereng() } } : {}),
    },
    F32 = (a, n) => new T.Float32BufferAttribute(a, n);
  // enteng: khusus game
  const BL = enteng
      ? pasangEnteng(
          new T.MeshStandardMaterial({ roughness: 0.93, metalness: 0, side: T.DoubleSide }),
          VERT_DEK,
          VERT_ISI,
          FRAG_ENTENG_DEK,
          FRAG_ENTENG,
          uni,
          'tultlahan',
        )
      : pasang(
          new T.MeshStandardMaterial({ roughness: 1, metalness: 0, side: T.DoubleSide }),
          VERT_DEK,
          VERT_ISI,
          FRAG_DEK,
          FRAG_ISI,
          '#include <normal_fragment_maps>\nnormal=normalize(normal-vTg*nr.x-vBt*nr.y);',
          uni,
          'tultlahan',
          max < 1024,
        ),
    BK = enteng
      ? pasangEnteng(
          new T.MeshStandardMaterial({ roughness: 0.8, metalness: 0 }),
          KV_DEK,
          KV_ISI,
          KF_ENTENG_DEK,
          KF_ENTENG,
          uni,
          'tultkanstin',
        )
      : pasang(
          new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }),
          KV_DEK,
          KV_ISI,
          KF_DEK,
          KF_ISI,
          NORMAL_KANSTIN,
          uni,
          'tultkanstin',
        );
  G.userData.hemat = ya => {
    if (enteng) return;
    ya ||= max < 1024;
    if (ya === !!BL.defines.HEMAT) return;
    if (ya) BL.defines.HEMAT = 1;
    else delete BL.defines.HEMAT;
    BL.needsUpdate = true;
  };
  // hitungan yang lebih sedikit, dipakai kalau mutunya turun ke ringan
  BL.onBeforeRender = () => {
    BL.onBeforeRender = () => {};
    setTimeout(FB.susulkan, 2500);
  };
  const TG = [0.007, 0.0065, 0.005, 0.003, 0.002, 0, -0.002];
  const susun = H => {
    {
      wadah.datar.sort((p, q) => p.lp - q.lp);
      const pos = [],
        nor = [],
        s = [],
        t = [],
        ix = [];
      for (const d of wadah.datar) {
        const o = pos.length / 3;
        for (const v of d.v) {
          pos.push(v[0], v[1] || TG[d.lp], v[2]);
          nor.push(0, 1, 0);
          s.push(v[3], v[4], v[5], v[6]);
          t.push(v[7], v[8], v[9], v[10]);
        }
        for (const f of d.f) ix.push(o + f[0], o + f[1], o + f[2]);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', F32(pos, 3));
      g.setAttribute('normal', F32(nor, 3));
      g.setAttribute('aS', F32(s, 4));
      g.setAttribute('aT', F32(t, 4));
      g.setIndex(ix);
      const m = new T.Mesh(g, BL);
      m.name = 'lahan';
      m.receiveShadow = true;
      m.renderOrder = 1; // digambar sesudah benda lain: hitungannya paling banyak, dan yang tertutup mobil, tanaman, atau gedung jadi dilewati
      m.userData.tex = [tM];
      H.add(m);
    }
    if (wadah.kanstin.i.length) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', F32(wadah.kanstin.p, 3));
      g.setAttribute('normal', F32(wadah.kanstin.n, 3));
      g.setAttribute('uv', F32(wadah.kanstin.u, 2));
      g.setAttribute('aK', F32(wadah.kanstin.k, 4));
      g.setIndex(wadah.kanstin.i);
      const m = new T.Mesh(g, BK);
      m.name = 'kanstin';
      m.castShadow = m.receiveShadow = true;
      H.add(m);
    }
    return H;
  };
  return { susun, F32 };
}
