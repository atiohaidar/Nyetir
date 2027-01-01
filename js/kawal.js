// Kamera adegan sesudah tertangkap patroli: mula-mula mengitari mobil yang dihentikan, lalu mengikuti iring-iringannya dari beberapa sisi bergantian sampai pemainnya menekan Lanjut.
// Tidak bergantung pada Three.js, jadi bisa diuji di Node (uji/kawal.mjs). Koordinat gerak: x utara, y barat, tinggi ke atas. Mobil = { x, y, t } di as belakang.
const halus = q => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); }, campur = (a, b, q) => a + (b - a) * q;
export const LAMA_TANGKAP = 3.2, LAMA_SUDUT = 5.2, GELAP = .35;
// tiap sudut: [mata, lihat, fov] dari q (0 sampai 1 sepanjang sudutnya) dan w (sisi, 1 kiri -1 kanan). Letak ditulis [maju, kiri, tinggi] dari D = patroli di depan atau P = mobil pemain
const SUDUT = {
  depan: (q, w) => [['D', campur(11, 8.5, q), w * 2.3, .85], ['D', -3, 0, .9], 42],
  pinggir: () => null, // kamera diam di tepi jalan, dihitung di bawah
  bahu: (q, w) => [['P', campur(-6.8, -5.6, q), w * campur(3, 2.4, q), 2.5], ['D', -2, 0, .7], 50],
  samping: (q, w) => [['P', campur(1, 9, q), w * 6.6, campur(1.1, 1.7, q)], ['P', campur(3.5, 7.5, q), 0, .75], 48],
  atas: (q, w) => [['P', campur(-13, -8, q), w * campur(9, 5, q), campur(10, 12.5, q)], ['P', 6, 0, .5], 46],
  roda: (q, w) => [['P', campur(-.6, .8, q), w * 2.3, .6], ['D', -.5, w * .5, .9], 56],
};
const URUTAN = ['depan', 'pinggir', 'bahu', 'samping', 'atas', 'roda'];
export function buatAdegan({ K, tenang = false }) {
  const tinggi = (x, y) => K.tinggi?.(x, y) || 0, dari = (m, f, w, z) => { const c = Math.cos(m.t), s = Math.sin(m.t), x = m.x + (1.4 + f) * c - w * s, y = m.y + (1.4 + f) * s + w * c; return [x, y, tinggi(m.x, m.y) + z]; };
  // kamera tidak di dalam tembok atau pohon, dan garis pandangnya ke mobil tidak tertutup
  const bebas = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .4), p = K.petak; if (!p) return true; for (const [u, v] of [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]]) if (p.call(K, a[0] + u, a[1] + v) === 2) return false; for (let i = 1; i < n; i++) if (p.call(K, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) === 2) return false; return true; };
  let no = -1, kini = null, t0 = 0, arah = null, arahP = null;
  const hitung = (S, q, D, P) => { if (S.nama === 'pinggir') return { mata: S.mata, lihat: dari(P, 4.5, 0, .8), fov: campur(54, 44, Math.sin(q * Math.PI)) }; const [m, l, fov] = SUDUT[S.nama](q, S.w), A = { D, P }; return { mata: dari(A[m[0]], m[1], m[2], m[3]), lihat: dari(A[l[0]], l[1], l[2], l[3]), fov }; };
  // bagian waktu sudut itu yang pandangannya bersih, dihitung dari letak iring-iringannya nanti
  const nilai = (S, nanti, laju, selisih) => { let n = 0; const N = 9; for (let i = 0; i < N; i++) { const q = i / (N - 1), j = q * LAMA_SUDUT * laju, a = nanti(j), b = nanti(j - selisih), D = { x: a[0], y: a[1], t: a[2] }, P = { x: b[0], y: b[1], t: b[2] }, k = hitung(S, q, D, P); if (K.gelap?.(P.x, P.y) && S.nama !== 'bahu' && S.nama !== 'roda') continue; if (bebas(k.mata, dari(P, 0, 0, 0)) && bebas(k.mata, dari(D, 0, 0, 0))) n++; } return n / N; };
  function pilih(nanti, laju, selisih) {
    if (tenang) return { nama: 'bahu', w: 0 }; let cadangan = null, terbaik = -1;
    for (let i = 1; i <= URUTAN.length; i++) { const k = (no + i) % URUTAN.length, nama = URUTAN[k], calon = []; for (const w of k % 2 ? [1, -1] : [-1, 1]) { if (nama !== 'pinggir') calon.push({ nama, w }); else for (const j of [18, 14, 22]) for (const s of [5.6, 4.4]) { const a = nanti(j); calon.push({ nama, w, mata: dari({ x: a[0], y: a[1], t: a[2] }, 0, w * s, 1.15) }); } }
      for (const S of calon) { const n = nilai(S, nanti, laju, selisih); if (n > terbaik) { terbaik = n; cadangan = { ...S, k }; } if (n > .95) { no = k; return S; } } }
    no = cadangan.k; return cadangan;
  }
  // waktu mobilnya berangkat dari tempat ia dihentikan: kamera diam yang melihat seluruh jalan keluarnya, tidak berdiri di jalurnya sendiri
  let diam = null; function berdiri(jalur) { const T = []; for (let s = 0; s <= 15; s += 1.5) T.push(jalur(s)); let n0 = -1e9; const A = T[0], B = T[5]; for (const [r, z] of [[7.5, 1.7], [10, 2.6], [6, 2.2], [12, 4.5]]) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, x = (A[0] + B[0]) / 2 + Math.cos(a) * r, y = (A[1] + B[1]) / 2 + Math.sin(a) * r, mata = [x, y, tinggi(x, y) + z]; let n = 0, dekat = 1e9; for (const p of T) { const q = dari({ x: p[0], y: p[1], t: p[2] }, 0, 0, 0); dekat = Math.min(dekat, Math.hypot(q[0] - x, q[1] - y)); if (bebas(mata, q)) n += 1; } if (dekat < 3.6) n -= 20; n += .8 * Math.cos(Math.atan2(y - B[1], x - B[0]) - B[2]) /* lebih enak dari depan */ - r * .05; if (n > n0) { n0 = n; diam = mata; } } }
  // mengitari mobil yang baru dihentikan: dari delapan arah dipilih yang paling terbuka
  let mulaiDari = null; const LEBAR = .7, mengitari = (P, a, q) => { const r = campur(8.2, 6.6, q); return { mata: [P.x + 1.2 * Math.cos(P.t) + Math.cos(a) * r, P.y + 1.2 * Math.sin(P.t) + Math.sin(a) * r, tinggi(P.x, P.y) + campur(1, 1.5, q)], lihat: dari(P, 0, 0, .75), fov: 46 }; };
  return {
    get nama() { return kini?.nama || ''; }, bebas,
    tangkap(t, P, lain = []) { const q = halus(t / LAMA_TANGKAP) * (tenang ? 0 : 1); if (mulaiDari == null) { let n0 = -1; for (let i = 0; i < 12; i++) { const a = P.t + .5 + i * Math.PI / 6; let n = 0; for (const e of [0, .5, 1]) { const k = mengitari(P, a + e * LEBAR, e); if (bebas(k.mata, k.lihat)) n += 2; for (const b of lain) { const p = dari(b, 0, 0, 0); if (Math.hypot(p[0] - k.mata[0], p[1] - k.mata[1]) < 3.2) n -= 3; /* di dalam mobil patrolinya */ else { const u = Math.cos(Math.atan2(p[1] - k.mata[1], p[0] - k.mata[0]) - Math.atan2(k.lihat[1] - k.mata[1], k.lihat[0] - k.mata[0])); if (u > .86) n += .4; } } } if (n > n0) { n0 = n; mulaiDari = a; } } mulaiDari ??= P.t + 2.5; } return mengitari(P, mulaiDari + q * LEBAR, q); },
    berangkat(P, jalur) { if (!diam) berdiri(jalur); const l = dari(P, 1, 0, .7), d = Math.hypot(l[0] - diam[0], l[1] - diam[1]); return { mata: diam, lihat: l, fov: Math.min(58, Math.max(30, 2 * Math.atan(4.4 / d) * 180 / Math.PI)) }; },
    // waktu sejak iring-iringannya mulai. nanti(j) = letak di rute j meter di depan patroli terdepan
    langkah(t, dt, D, P, nanti, laju) {
      diam = null; const s = Math.max(5, Math.hypot(D.x - P.x, D.y - P.y)); if (!kini || !tenang && t - t0 >= LAMA_SUDUT) { kini = pilih(nanti, laju, s); t0 = t; arah = D.t; arahP = P.t; }
      const ikut = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-dt * 3.5)); arah = ikut(arah, D.t); arahP = ikut(arahP, P.t); return hitung(kini, (t - t0) / LAMA_SUDUT, { ...D, t: arah }, { ...P, t: arahP });
    },
  };
}
