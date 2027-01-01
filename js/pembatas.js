// Pembatas yang kelihatan di semua tempat jalannya habis: pagar panel beton di tepi kampus, pagar pengaman di tepi air,
// dan penutup jalan (pembatas plastik, papan belang, kerucut) di ujung jalan. Letaknya dari maps/telyu/data/jalur/mobil/daftar.json (alat/ubin.mjs);
// yang membuatnya padat js/peta-luas.js, garisnya sama persis. Kerucutnya ikut didaftarkan sebagai kerucut biasa, jadi bisa roboh.
import { sandarTanah, tinggiTanah } from './landai.js';
import * as T from 'three'; import { pembatasAir, PANJANG } from '../maps/telyu/tempat/basemen/pembatas-air.js';
const PETAK = 150;
const acak = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// beton bernoda: rembesan dari atas, debu di kaki, sambungan panel
function gambarBeton(baris) { const c = document.createElement('canvas'), w = c.width = 256, h = c.height = 256, g = c.getContext('2d'); let n = 1; const r = () => acak(n++); g.fillStyle = '#b4b0a7'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { const v = r() < .5 ? 70 : 225; g.fillStyle = `rgba(${v},${v - 3},${v - 9},${.03 + r() * .07})`; const s = 1 + r() * 5; g.fillRect(r() * w, r() * h, s * 2, s); }
  for (let i = 0; i < 46; i++) { const x = r() * w, l = 30 + r() * 190, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(58,56,50,${.1 + r() * .22})`); q.addColorStop(1, 'rgba(58,56,50,0)'); g.fillStyle = q; g.fillRect(x, 0, 1 + r() * 7, l); }
  const k = g.createLinearGradient(0, h, 0, h * .7); k.addColorStop(0, 'rgba(96,82,58,.55)'); k.addColorStop(1, 'rgba(96,82,58,0)'); g.fillStyle = k; g.fillRect(0, h * .7, w, h * .3);
  for (let i = 1; i < baris; i++) { const y = h * i / baris; g.fillStyle = 'rgba(40,38,34,.6)'; g.fillRect(0, y - 1.5, w, 3); g.fillStyle = 'rgba(235,232,222,.35)'; g.fillRect(0, y + 1.5, w, 2); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
function gambarBelang() { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#d8d6ce'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#a63a30'; for (let x = -32; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, 32); g.fill(); } g.fillStyle = 'rgba(70,64,52,.16)'; for (let i = 0; i < 60; i++) g.fillRect(acak(i) * 256, acak(i + 90) * 32, 3 + acak(i + 7) * 16, 2); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function gambarTulisan() { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#c98f2b'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#25231f'; g.lineWidth = 8; g.strokeRect(12, 12, 488, 136); g.fillStyle = '#25231f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 66px "Trebuchet MS", Arial, sans-serif'; g.fillText('JALAN DITUTUP', 256, 84, 450); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

const kotak = (w, h, d, y, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(0, y, z); return g; };
const gabung = L => { const p = [], n = [], u = [], x = []; let o = 0; for (const g of L) { p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); for (const i of g.index.array) x.push(i + o); o += g.attributes.position.count; g.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(x); return g; };
// penampang [z, y] ditarik sepanjang 1 m di sumbu x
const tarik = (P, l = 1) => { const p = [], u = [], x = []; let s = 0; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], o = p.length / 3, L = Math.hypot(b[0] - a[0], b[1] - a[1]); p.push(-l / 2, a[1], a[0], l / 2, a[1], a[0], l / 2, b[1], b[0], -l / 2, b[1], b[0]); u.push(0, a[1], 1, a[1], 1, b[1], 0, b[1]); x.push(o, o + 2, o + 1, o, o + 3, o + 2); s += L; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(x); g.computeVertexNormals(); return g; };

// luas = K.luas dari peta-luas.js, K = Tabrakan, akar = tempat menggambar, bayangan = map.bayangan, kerucut = bahan kerucut dari dunia.js
// enteng = mutu Super ringan: tiang pagar dan sisi panel yang tidak kelihatan dibuang, dan digambar sampai 220 m saja
export function buatPembatas({ K, akar, bayangan, kerucut, enteng = false }) {
  const JAUH = enteng ? 220 : 320, panel = () => { const g = new T.BoxGeometry(1, 2.3, .07).toNonIndexed(), n = {}; /* sisi atas, depan, belakang */ for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; n[k] = new T.BufferAttribute(new Float32Array([...a.array.slice(12 * a.itemSize, 18 * a.itemSize), ...a.array.slice(24 * a.itemSize)]), a.itemSize); } const h = new T.BufferGeometry(); for (const k in n) h.setAttribute(k, n[k]); h.setIndex([...Array(18).keys()]); h.translate(0, .75, 0); return h; };
  const G = new T.Group(); G.name = 'pembatas'; akar.add(G); const std = o => new T.MeshStandardMaterial({ roughness: .9, ...o });
  const beton = std({ map: gambarBeton(4), color: 0xc4c0b6 }), baja = std({ color: 0x9aa0a0, roughness: .55, metalness: .35, side: T.DoubleSide }), belang = std({ map: gambarBelang(), roughness: .6 }), papan = std({ map: gambarTulisan(), roughness: .6 });
  const AIR = pembatasAir(T);
  // tiap jenis: satu ruas sepanjang 1 m yang ditarik mengikuti garisnya, tiangnya di pangkal ruas
  const JENIS = { pagar: { langkah: 2.4, s: [enteng ? panel() : gabung([kotak(1, 2.3, .07, .75), kotak(.083, 2.75, .2, .8).translate(-.5, 0, 0)]), beton] },
    beton: { langkah: PANJANG, s: AIR.bentuk.map(g => [g.clone().scale(1 / PANJANG, 1, 1), AIR.bahan]) }, // pembatas plastik yang sama dengan di mulut basemen dan di lintasan balapan
    rel: { langkah: 2, s: [gabung([tarik(enteng ? [[.0, .42], [.07, .57], [0, .72]] : [[.0, .42], [.07, .48], [.02, .57], [.07, .66], [0, .72]]), ...(enteng ? [] : [kotak(.055, 1, .11, .25, -.06).translate(-.5, 0, 0)])]), baja] } };
  const petak = new Map(), O = new T.Object3D(), taruh = (nama, bagian, x, z) => { const k = Math.floor(x / PETAK) + '_' + Math.floor(z / PETAK) + '|' + nama + bagian; O.updateMatrix(); if (!petak.has(k)) petak.set(k, { nama, bagian, M: [] }); petak.get(k).M.push(O.matrix.clone()); }, tinggi = (x, z) => { const h = K.tinggi(x, -z); return Number.isFinite(h) ? h : 0; }, ujung = [];
  for (const { jenis, titik } of K.luas.daftar.pembatas) { const J = JENIS[jenis];
    for (let i = 1; i < titik.length; i++) { const [a, b] = [titik[i - 1], titik[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .02) continue; const n = Math.max(1, Math.round(L / J.langkah)), r = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let k = 0; k < n; k++) { const q = (k + .5) / n, x = a[0] + (b[0] - a[0]) * q, z = a[1] + (b[1] - a[1]) * q; const [naik] = sandarTanah(x, -z, r); O.position.set(x, tinggiTanah(x, -z), z); O.rotation.set(0, r, Math.atan(naik), 'YXZ'); O.scale.set(L / n + (jenis === 'pagar' ? .02 : jenis === 'beton' ? -.02 : 0), 1, 1); taruh(jenis, Array.isArray(J.s[0]) ? k & 1 : 's', x, z); } }
    if (jenis === 'beton') { const [a, b] = [titik[0], titik.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 3) ujung.push({ a, b, L }); } }
  for (const { nama, bagian, M } of petak.values()) { const [g, m] = bagian === 's' ? JENIS[nama].s : JENIS[nama].s[bagian], q = new T.InstancedMesh(g, m, M.length); M.forEach((v, i) => q.setMatrixAt(i, v)); q.name = 'pembatas'; q.computeBoundingSphere(); q.castShadow = q.receiveShadow = true; G.add(q); }

  // ujung jalan: papan belang dan tulisan di belakang beton, kerucut di depannya
  const daftar = [], kaki = gabung([kotak(.07, 1.75, .07, .87), kotak(.5, .06, .4, .03)]);
  for (const { a, b, L } of ujung) { const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], t = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let n = [-u[1], u[0]]; { const j = K.luas.daftar.ujung.reduce((q, p) => Math.hypot(p[0] - t[0], p[1] - t[1]) < Math.hypot(q[0] - t[0], q[1] - t[1]) ? p : q); if ((j[0] - t[0]) * n[0] + (j[1] - t[1]) * n[1] < 0) n = n.map(v => -v); } /* n = ke arah jalan */ const h = tinggi(t[0] + n[0] * 3, t[1] + n[1] * 3), g = new T.Group(); g.position.set(t[0], h, t[1]); g.rotation.y = Math.atan2(n[0], n[1]); const l = Math.min(L * .72, 5.4);
    for (const y of [1.08, 1.5]) { const m = new T.Mesh(kotak(l, .22, .04, y, -.12), belang); g.add(m); } for (const x of [-l * .4, l * .4]) { const m = new T.Mesh(kaki, baja); m.position.set(x, 0, -.17); g.add(m); } const p = new T.Mesh(kotak(1.9, .6, .04, 2, -.13), papan); g.add(p); for (const x of [-.7, .7]) { const m = new T.Mesh(kotak(.05, 2.25, .05, 1.12, -.17), baja); m.position.x = x; g.add(m); }
    g.traverse(m => { m.castShadow = m.receiveShadow = true; }); g.userData.pusat = t; G.add(g);
    const c = Math.max(3, Math.round(L / 1.9)); for (let i = 0; i < c; i++) { const s = (i + .5) / c * L - L / 2, d = 2.3 + .5 * acak(i + t[0]) + (i % 2 ? .35 : 0); daftar.push([t[0] + u[0] * s + n[0] * d, -(t[1] + u[1] * s + n[1] * d)]); } }

  // kerucut: satu InstancedMesh per bahan, digeser waktu tersenggol
  const bagian = [[new T.CylinderGeometry(.03, .14, .66, 16), .36, kerucut[0]], [new T.CylinderGeometry(.077, .102, .15, 16), .4, kerucut[1]], [new T.BoxGeometry(.36, .035, .36), .018, kerucut[2]]].map(([g, y, m]) => { g.translate(0, y, 0); const q = new T.InstancedMesh(g, m, daftar.length); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.name = 'pembatas'; G.add(q); return q; }), sumbu = new T.Vector3();
  let isi = []; const satu = (k, i) => { const q = k.rebah * Math.PI / 2 * .93; O.position.set(k.x, tinggi(k.x, -k.y) + Math.sin(q) * .13, -k.y); O.scale.set(1, 1, 1); if (k.jatuh) O.quaternion.setFromAxisAngle(sumbu.set(-k.ay, 0, -k.ax).normalize(), -q); else O.rotation.set(0, i, 0); O.updateMatrix(); for (const m of bagian) { m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; } };
  bayangan?.tambah(G);
  return { grup: G,
    // sesudah K.pasang: kerucut di ujung jalan didaftarkan lagi dan berdiri di tempatnya
    pasang() { isi = daftar.map(([x, y]) => ({ x, y, r: .14, vx: 0, vy: 0, jatuh: false, rebah: 0, ax: 1, ay: 0, tepi: true })); K.kerucut.push(...isi); isi.forEach((k, i) => { satu(k, i); k.tanda = 0; }); },
    langkah(x, z) { isi.forEach((k, i) => { if (!k.jatuh) return; const t = k.x + k.y * 7 + k.rebah; if (t !== k.tanda) { k.tanda = t; satu(k, i); bayangan?.goyang?.(); } }); for (const m of G.children) if (m.userData.pusat) m.visible = Math.hypot(m.userData.pusat[0] - x, m.userData.pusat[1] - z) < JAUH; else if (m.isInstancedMesh && m.frustumCulled) m.visible = Math.hypot(m.boundingSphere.center.x - x, m.boundingSphere.center.z - z) < JAUH + m.boundingSphere.radius; } };
}
