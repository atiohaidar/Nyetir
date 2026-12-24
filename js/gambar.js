// Mutu gambar dan pantulan lingkungan di cat mobil.
import * as T from 'three';

// tinggi = kartu grafis sendiri, sedang = laptop biasa, ringan = HP. Bisa dipaksa lewat ?mutu=... atau localStorage 'nyetir-mutu'.
export const MUTU = ['ringan', 'sedang', 'tinggi'];
export function pilihMutu(hp, r) {
  let p = null; try { p = new URLSearchParams(location.search).get('mutu') || localStorage.getItem('nyetir-mutu'); } catch { /* penyimpanan ditutup */ }
  if (MUTU.includes(p)) return p; if (hp) return 'ringan';
  let g = ''; try { const c = r.getContext(), e = c.getExtension('WEBGL_debug_renderer_info'); g = String(c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER)); } catch { /* disembunyikan peramban */ }
  return /NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M\d|Arc\W+A\d/i.test(g) ? 'tinggi' : 'sedang';
}

// Pantulan di sekitar mobil diambil satu sisi kubus per bingkai supaya tidak tersendat, lalu disaring sekali. Diulang tiap mobil pindah JARAK meter.
const JARAK = { tinggi: 14, sedang: 30, ringan: 1e9 };
export function buatPantulan({ renderer: r, scene, map, mutu, bahan, sembunyi }) {
  const pm = new T.PMREMGenerator(r), cc = new T.WebGLCubeRenderTarget(mutu === 'ringan' ? 128 : 256, { type: T.HalfFloatType }), cu = new T.CubeCamera(.3, 900, cc), kini = new T.Vector3(1e9, 0, 0); let sisi = -1, hasil = null;
  cu.coordinateSystem = r.coordinateSystem; cu.updateCoordinateSystem();
  function satu(i) { const k = cu.children[i], lihat = sembunyi.map(o => o.visible), l = { t: r.getRenderTarget(), n: r.toneMapping }; sembunyi.forEach(o => { o.visible = false; }); cu.updateMatrixWorld(true); map.susun(k); r.toneMapping = T.NoToneMapping; r.setRenderTarget(cc, i); r.render(scene, k); r.setRenderTarget(l.t); r.toneMapping = l.n; sembunyi.forEach((o, j) => { o.visible = lihat[j]; }); }
  function selesai() { cc.texture.mapping = T.CubeReflectionMapping; hasil = pm.fromCubemap(cc.texture, hasil); for (const b of bahan()) if (b.envMap !== hasil.texture) { b.envMap = hasil.texture; b.needsUpdate = true; } }
  return {
    get peta() { return hasil?.texture || null; },
    // sekaligus: dipakai waktu layar muat masih menutup
    penuh(p) { kini.copy(p); cu.position.copy(p).setY(p.y + 1.1); for (let i = 0; i < 6; i++) satu(i); selesai(); sisi = -1; },
    // tiap bingkai, sebelum map.ikut(kamera)
    langkah(p) { if (sisi < 0) { if (!hasil || kini.distanceTo(p) < JARAK[mutu]) return; kini.copy(p); cu.position.copy(p).setY(p.y + 1.1); sisi = 0; } if (sisi < 6) satu(sisi++); else { selesai(); sisi = -1; } },
  };
}
