// Jalur contoh yang digambar di aspal: putih = ban menggelinding, kuning = mobilnya meluncur menyamping. Nomor 2 sampai 4 berdiri di tempat langkahnya dimulai, dengan garis bentuk mobil di langkah 2 dan 3.
// Dibuat sekali tiap latihan dipasang; tiap gambar cuma panjang yang tampil dan warna nomornya yang berubah
import * as T from 'three';
import { spekMobil } from './kendaraan.js';
const PUTIH = [.96, .96, .93], KUNING = [.92, .55, .01], LEBAR = .26;  // linier
const bahan = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .92, side: T.DoubleSide, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
const nomor = {}; const gambarNomor = (n, kini) => nomor[n + '' + kini] ||= (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fillStyle = kini ? '#F5C518' : '#1C1D1B'; g.fill(); g.lineWidth = 6; g.strokeStyle = kini ? '#1C1D1B' : '#F4F4F0'; g.stroke(); g.fillStyle = kini ? '#1C1D1B' : '#F4F4F0'; g.font = '600 74px Mono,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 69); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.SpriteMaterial({ map: t, fog: false, depthWrite: false }); })();
// J = tapakContoh di demo.js, J.jenisMobil = mobil yang digambar garis bentuknya. lihat = [arah, tunduk] kamera contohnya, supaya nomornya juga tidak bertumpuk di layar: dari sudut serendah itu dua nomor yang berjauhan ke belakang kelihatan berimpit
export function buatPanduan(J, K, [arah, tunduk] = J.lihat || [0, 1.5]) {
  const U = spekMobil(J.jenisMobil).UKURAN, G = new T.Group(), P = [], C = [], I = [], taruh = (x, y, w) => { P.push(x, K.tinggi(x, y) + .03, -y); C.push(...w); return P.length / 3 - 1; };
  const pita = (a, b, l, w) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (a[1] - b[1]) / d * l / 2, v = (b[0] - a[0]) / d * l / 2, n = taruh(a[0] + u, a[1] + v, w); taruh(a[0] - u, a[1] - v, w); taruh(b[0] - u, b[1] - v, w); taruh(b[0] + u, b[1] + v, w); I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  // satu potongan tiap titik jalurnya, jadi panjang yang tampil bisa mengikuti mobilnya. Titik yang hampir berimpit digabung
  const akhir = []; let a = null; J.forEach((p, i) => { if (!a) a = p; else if (Math.hypot(p.x - a.x, p.y - a.y) > .3 || i === J.length - 1) { const d = Math.hypot(p.x - a.x, p.y - a.y) || 1, e = .06 / d; pita([a.x - (p.x - a.x) * e, a.y - (p.y - a.y) * e], [p.x, p.y], LEBAR, p.selip ? KUNING : PUTIH); a = p; } akhir[i] = I.length; });
  const jadikan = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new T.Mesh(g, bahan); m.renderOrder = 4; m.frustumCulled = false; P.length = C.length = I.length = 0; G.add(m); return m; }, jalur = jadikan();
  const mulai = [2, 3, 4].map(n => J.findIndex(p => p.tahap === n)), titik = mulai.map(i => J[i]), bentuk = [];
  for (const p of titik.slice(0, 2)) { const c = Math.cos(p.t), s = Math.sin(p.t), ke = (f, w) => [p.x + f * c - w * s, p.y + f * s + w * c], a = U.P / 2, b = U.W / 2, S = [ke(a - .5, b), ke(a, b - .45), ke(a, .45 - b), ke(a - .5, -b), ke(-a, -b), ke(-a, b)]; S.forEach((q, i) => pita(q, S[(i + 1) % 6], .09, PUTIH)); pita(ke(a * .42, b * .8), ke(a * .42, -b * .8), .09, PUTIH); bentuk.push(jadikan()); }
  // nomornya di sisi yang paling lega: jauh dari jalur, dari bentuk mobilnya, dan dari nomor lain
  const letak = []; for (const p of titik) { let baik = null; for (let n = 0; n < 24; n++) { const s = n * Math.PI / 12, x = p.x + Math.cos(s) * 3.1, y = p.y + Math.sin(s) * 3.1, dekat = (D, r) => Math.min(9, ...D.map(q => Math.hypot(q.x - x, q.y - y) - r)), nilai = Math.min(dekat(J, .9), dekat(titik.filter(q => q !== p), 2.4), dekat(letak, 1.7), 1.8, ...letak.map(q => { const u = q.x - x, v = q.y - y; return Math.hypot(u * Math.sin(arah) - v * Math.cos(arah), (u * Math.cos(arah) + v * Math.sin(arah)) * Math.sin(tunduk)) - .4; })); if (!baik || nilai > baik.nilai + 1e-6) baik = { x, y, nilai }; } letak.push(baik); }
  const papan = letak.map((q, i) => { const s = new T.Sprite(gambarNomor(i + 2, false)); s.scale.setScalar(1.25); s.position.set(q.x, K.tinggi(q.x, q.y) + .75, -q.y); s.renderOrder = 6; s.onBeforeRender = (r, S, k) => s.scale.setScalar(Math.min(1.25, .1 * k.position.distanceTo(s.position)));  /* yang dilewati kamera dari dekat tidak menutupi layar */ G.add(s); gambarNomor(i + 2, true); return s; });
  let no = 0, tahapTadi = -1, kini = 0;
  const tahap = n => { if (n === kini) return; kini = n; papan.forEach((s, i) => { s.material = gambarNomor(i + 2, i + 2 === n); s.renderOrder = i + 2 === n ? 7 : 6; }); };
  G.userData = { letak,
    // contoh sedang berjalan: jalurnya tergambar sampai tempat mobilnya, nomornya muncul begitu langkahnya mulai
    ikut(x, y, n) { if (n !== tahapTadi) { tahapTadi = n; no = Math.max(no, n > 1 ? mulai[n - 2] : 0); bentuk.forEach((b, i) => { b.visible = n >= i + 2; }); papan.forEach((s, i) => { s.visible = n >= i + 2; }); tahap(n); }
      let d = 1e9, i = no; for (let q = no; q < Math.min(J.length, no + 14); q++) { const e = Math.hypot(J[q].x - x, J[q].y - y); if (e < d) { d = e; i = q; } } if (d < 1.5) no = i; jalur.geometry.setDrawRange(0, akhir[no]); },
    awal() { no = 0; tahapTadi = -1; }, utuh() { jalur.geometry.setDrawRange(0, Infinity); for (const o of G.children) o.visible = true; }, tahap };
  return G;
}
