// Kaca spion: gambar kecil dari arah belakang. Dipakai Ertiga (ertiga.js) dan truk (truk-dunia.js).
// Tanpa pengolahan akhir (mutu ringan) cerminnya ditulis dengan nada warna dan ruang warna yang sama persis dengan kanvas, jadi program bahannya sama dan tidak ada shader yang disusun lagi.
import * as T from 'three';
const TITIK = 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
const polos = (map, o) => new T.ShaderMaterial({ uniforms: { map: { value: map } }, vertexShader: TITIK, fragmentShader: 'uniform sampler2D map; varying vec2 v; void main() { gl_FragColor = vec4( texture2D( map, v ).rgb * .93, 1.0 ); }', toneMapped: false, fog: false, ...o });

// satu cermin: k = kameranya, rt = gambarnya, layar = bahan untuk bingkai di layar, kaca = bahan untuk kaca di mobil. siap() menyesuaikan ukuran dan mutunya
export function buatCermin(map, k, sampel = 0) {
  const c = { k, rt: null, layar: null, kaca: null, jadi: false }; let olah;
  c.siap = (w, h) => { const P = map.cahaya.pasca; if (olah === P && c.rt.width === w && c.rt.height === h) return c; c.jadi = false; if (olah === P) { c.rt.setSize(w, h); return c; } olah = P; for (const x of [c.rt, c.layar, c.kaca]) x?.dispose();
    c.rt = new T.WebGLRenderTarget(w, h, P ? { type: T.HalfFloatType, samples: sampel } : { colorSpace: T.SRGBColorSpace, internalFormat: 'RGBA8' }); c.rt.isXRRenderTarget = !P; // tanda ini membuat three memakai nada warna kanvas di gambar cermin
    c.layar = P ? P.bahanLayar(c.rt.texture) : polos(c.rt.texture, { depthTest: false, depthWrite: false }); c.kaca = P ? new T.MeshBasicMaterial({ map: c.rt.texture, color: 0xd8dcda, side: T.DoubleSide, fog: false }) : polos(c.rt.texture, { side: T.DoubleSide }); return c; };
  return c;
}

// memotret satu cermin. ringan = benda yang tidak kelihatan di cermin sekecil ini tidak digambar: serasah, semak, benda kecil, dan yang disebut pemanggil
const LANGIT = new T.Color(.62, .74, .9), KECIL = /^(serasah|tikar|perdu\w*|kecildekat|keciljauh|gelang|menjari\d*|pohonjauh|semakjauh|bunga\w*|helaian|kotajauh|kotadekat|siluet|peneduhtengah|peneduhjauh|hias|bilah|pisang|jarang|atapkebun|cakrawala|lahanjauh)$/;
export function buatPemotret({ renderer: r, scene, map }) {
  const warna = new T.Color(); let kecil = [], hitung = 0;
  return (c, sembunyi = [], kasar = 2) => { if (kasar > 1 && hitung++ % 120 === 0) { kecil = []; if (map.cahaya.rumput) kecil.push(map.cahaya.rumput.mesh); map.akar.traverse(o => { if (o.isMesh && KECIL.test(o.name)) kecil.push(o); }); }
    const l = r.getRenderTarget(), al = r.getClearAlpha(); r.getClearColor(warna); r.setClearColor(LANGIT, 1); c.k.updateWorldMatrix(true, false); c.k.matrixWorldInverse.copy(c.k.matrixWorld).invert(); map.susun(c.k, kasar);
    const O = [...(kasar > 1 ? kecil : []), ...sembunyi].filter(o => o.visible); for (const o of O) o.visible = false; r.setRenderTarget(c.rt); r.render(scene, c.k); r.setRenderTarget(l); for (const o of O) o.visible = true; r.setClearColor(warna, al); c.jadi = true; };
}

// bingkai .spion kiri dan kanan di layar, di atas gambar yang sudah jadi. ukur(i, w, h) dipanggil waktu ukuran bingkainya berubah; nisbah = lebar banding tinggi gambar cerminnya, kelebihannya dipotong. kabin = letaknya untuk pandangan sopir Ertiga (gaya.css)
export function buatBingkai(r, cermin, { ukur = () => {}, nisbah = 0, kabin = false } = {}) {
  const el = ['spionkiri', 'spionkanan'].map(id => document.getElementById(id)), utama = document.getElementById('main'), S = new T.Scene(), k = new T.OrthographicCamera(0, 1, 1, 0, -1, 1), Q = el.map(() => { const q = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial()); q.frustumCulled = false; S.add(q); return q; }); let tadi = '', nyala = false;
  const isi = () => Q.forEach((q, i) => { q.material = cermin[i].layar; });
  return {
    tampil(v) { if (v === nyala) return; nyala = v; el.forEach(e => { e.hidden = !v; e.classList.toggle('kabin', kabin); }); tadi = ''; },
    tata() { const kunci = innerWidth + 'x' + innerHeight + r.getPixelRatio(); if (kunci === tadi) return true; const R = el.map(e => e.getBoundingClientRect()); if (!R[0].width) return false; tadi = kunci; k.right = innerWidth; k.top = innerHeight; k.updateProjectionMatrix();
      R.forEach((b, i) => { const w = b.width - 4, h = b.height - 4, x = b.left + 2, y = innerHeight - b.bottom + 2, u = 10, s = new T.Shape(); s.moveTo(x + u, y); s.lineTo(x + w - u, y); s.quadraticCurveTo(x + w, y, x + w, y + u); s.lineTo(x + w, y + h - u); s.quadraticCurveTo(x + w, y + h, x + w - u, y + h); s.lineTo(x + u, y + h); s.quadraticCurveTo(x, y + h, x, y + h - u); s.lineTo(x, y + u); s.quadraticCurveTo(x, y, x + u, y);
        const g = new T.ShapeGeometry(s, 6), p = g.attributes.position, v = g.attributes.uv, a = nisbah ? w / h / nisbah : 1, ku = Math.min(1, a), kv = Math.min(1, 1 / a); for (let j = 0; j < p.count; j++) v.setXY(j, .5 + (.5 - (p.getX(j) - x) / w) * ku, .5 + ((p.getY(j) - y) / h - .5) * kv); Q[i].geometry.dispose(); Q[i].geometry = g; ukur(i, w, h); }); return true; },
    gambar() { if (!nyala || !tadi || utama.hidden) return; isi(); const a = r.autoClear; r.autoClear = false; r.setRenderTarget(null); r.render(S, k); r.autoClear = a; },
    panaskan() { isi(); const l = r.getRenderTarget(); r.setRenderTarget(null); r.compile(S, k); r.setRenderTarget(l); },
  };
}
