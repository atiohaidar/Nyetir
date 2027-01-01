// Yang dilukis langsung di atas gambar 3D, sebelum tulisannya: warna gambar (kecerahan, kontras, jenuh, hangat, vinyet) dan garis hujan. Waktunya ikut film, jadi hasilnya selalu sama.
import { nilai } from './kurva.js';
const acak = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export function lukisGambar(g, w, h, sumber, R, e) {
  const n = (k, baku) => nilai(R?.[k], e) ?? baku, c = n('kecerahan', 1), k = n('kontras', 1), j = n('jenuh', 1), f = [c !== 1 && `brightness(${c})`, k !== 1 && `contrast(${k})`, j !== 1 && `saturate(${j})`].filter(Boolean).join(' ');
  if (f) g.filter = f; g.drawImage(sumber, 0, 0, w, h); if (f) g.filter = 'none';
  const p = n('hangat', 0); if (p) { const q = Math.min(1, Math.abs(p)), m = p > 0 ? [255, 255 - 42 * q, 255 - 120 * q] : [255 - 105 * q, 255 - 38 * q, 255]; g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${m.map(Math.round)})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
}
export function lukisVinyet(g, w, h, R, e) { const v = nilai(R?.vinyet, e); if (!v) return; const r = Math.hypot(w, h) / 2, G = g.createRadialGradient(w / 2, h / 2, r * .45, w / 2, h / 2, r); G.addColorStop(0, 'rgba(0,0,0,0)'); G.addColorStop(1, `rgba(0,0,0,${.85 * v})`); g.fillStyle = G; g.fillRect(0, 0, w, h); }
// t = waktu adegan, jadi hujannya ikut melambat di gerak lambat. Tiga lapis: yang dekat panjang dan cepat
export function lukisHujan(g, w, h, lebat, t, waktu, miring = 0) {
  if (!lebat) return; const N = Math.round(420 * lebat), terang = waktu === 'malam' ? .55 : waktu === 'senja' ? .7 : 1, u = h / 1080 * (w < h ? .8 : 1); g.save(); g.translate(w / 2, h / 2); g.rotate(.09 + miring * Math.PI / 180); const W = Math.hypot(w, h); g.lineCap = 'round';
  for (let l = 0; l < 3; l++) { g.strokeStyle = `rgba(214,224,236,${[.13, .17, .2][l] * terang})`; g.lineWidth = [1, 1.5, 2.3][l] * u; g.beginPath(); const p = [34, 62, 120][l] * u, v = [1.3, 1.9, 3][l]; for (let i = 0; i < N * [.5, .33, .17][l]; i++) { const s = i * 3 + l * 977, a = acak(s) + t * v * (.85 + .3 * acak(s + 1)), putaran = Math.floor(a), x = (acak(s + 2 + putaran * 31) - .5) * W, y = (a - putaran - .5) * W * 1.1; g.moveTo(x, y); g.lineTo(x, y + p); } g.stroke(); } g.restore();
}
