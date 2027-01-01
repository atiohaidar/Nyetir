// Yang tampil di layar waktu balapan: posisi, putaran, waktu, hitung mundur, dan peta kecil lintasannya. Semuanya tulisan dan garis langsung di atas pemandangan, tanpa panel.
import { jam } from './balap.js';
const el = id => document.getElementById(id), WARNA = { Merah: '#C2402F', Putih: '#F4F4F0', Hitam: '#1C1D1B', Biru: '#2F6FD0' };
export function buatLayarBalap(suara) {
  const papan = {}, beda = (n, v, f) => { if (papan[n] !== v) { papan[n] = v; f(v); } }, C = el('petaBalap'), g = C.getContext('2d'); let J = null, dasar = null, ke = null, papanNama = null, disamarkan = false, q = 1, w = 0, h = 0, tunggu = 0;
  // garis lintasannya digambar sekali; tiap kali cuma ditempel lagi, lalu titik mobilnya
  function siapkan(L) {
    J = L.lintasan; w = C.clientWidth; h = C.clientHeight; q = Math.min(2, devicePixelRatio || 1); C.width = Math.round(w * q); C.height = Math.round(h * q); if (!w) { J = null; return; }
    const X = [...J.x], Y = [...J.y].map(v => -v), a = Math.min(...Y), b = Math.max(...Y), c = Math.min(...X), d = Math.max(...X), k = Math.min((w - 18) / (b - a), (h - 18) / (d - c)); ke = (x, y) => [w / 2 + (-y - (a + b) / 2) * k, h / 2 - (x - (c + d) / 2) * k];
    dasar = document.createElement('canvas'); dasar.width = C.width; dasar.height = C.height; const p = dasar.getContext('2d'); p.setTransform(q, 0, 0, q, 0, 0); p.lineJoin = 'round'; for (const [warna, tebal] of [['#0A0B0ACC', 6.5], ['#FFFFFF', 3]]) { p.strokeStyle = warna; p.lineWidth = tebal; p.beginPath(); for (let i = 0; i < J.n; i++) p[i ? 'lineTo' : 'moveTo'](...ke(J.x[i], J.y[i])); p.closePath(); p.stroke(); }
    const [x, y] = ke(J.x[0], J.y[0]), n = [-J.ny[0], -J.nx[0]]; p.lineWidth = 3; p.strokeStyle = '#0A0B0A'; p.beginPath(); p.moveTo(x - n[0] * 6, y - n[1] * 6); p.lineTo(x + n[0] * 6, y + n[1] * 6); p.stroke();
  }
  function peta(L, m) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, C.width, C.height); g.drawImage(dasar, 0, 0); g.setTransform(q, 0, 0, q, 0, 0); g.lineWidth = 1.4;
    for (const r of [...L.urutan].reverse()) if (!r.aku && r.tampil !== false) { g.beginPath(); g.arc(...ke(r.m.x, r.m.y), 4, 0, 7); g.fillStyle = r.hex || WARNA[r.nama]; g.strokeStyle = r.nama === 'Hitam' && !r.hex ? '#FFFFFF' : '#0A0B0A'; g.fill(); g.stroke(); }
    const [x, y] = ke(m.x, m.y), a = -m.t - Math.PI / 2; g.beginPath(); for (const [r, s] of [[7.5, 0], [6, 2.45], [2, Math.PI], [6, -2.45]]) g.lineTo(x + Math.cos(a + s) * r, y + Math.sin(a + s) * r); g.closePath(); g.fillStyle = L.hexKu || '#F5C518'; g.strokeStyle = '#0A0B0A'; g.fill(); g.stroke();
  }
  return {
    // L = balapan, atau null: layarnya kembali seperti latihan biasa
    pasang(L) { J = null; for (const k in papan) delete papan[k]; el('main').classList.toggle('balapan', !!L); for (const n of ['balap', 'petaBalap', 'hitung']) el(n).hidden = !L; el('hitung').textContent = ''; this.nama(null); },
    // nama di atas tiap mobil selama kamera pembuka. N = letaknya di layar (0 sampai 1), atau null: disembunyikan
    nama(N, t = 0) {
      const e = el('namaStart'), samar = !!N && t < -1.45; if (samar !== disamarkan) el('main').classList.toggle('membuka', disamarkan = samar); if (!N) { if (!e.hidden) e.hidden = true; return; } if (!papanNama) { e.replaceChildren(...N.map(q => { const s = document.createElement('span'), i = document.createElement('i'); i.style.background = q.hex || WARNA[q.nama] || '#F5C518'; s.append(i, q.nama); return s; })); papanNama = [...e.children]; }
      e.hidden = false; const w = innerWidth, h = innerHeight, k = Math.min(1, Math.max(0, (t + 3.5) / .4)) * Math.min(1, Math.max(0, (-1.25 - t) / .3)); /* yang dekat di tempatnya, yang lebih jauh naik kalau tulisannya bertumpuk */ const taruh = []; [...N.keys()].sort((a, b) => N[a].jauh - N[b].jauh).forEach(i => { const q = N[i], s = papanNama[i].style; s.opacity = q.ada ? k : 0; if (!q.ada) return; const x = q.x * w; let y = q.y * h; for (const [X, Y] of taruh) { const p = Math.min(1, Math.max(0, (96 - Math.abs(X - x)) / 24)); /* naiknya pelan, tidak melompat */ y = Math.min(y, y + (Math.min(y, Y - 25) - y) * p); } taruh.push([x, y]); s.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; });
    },
    langkah(L, m, dt) {
      if (!J) siapkan(L); beda('posisi', L.posisi, v => { el('posisi').textContent = v; }); beda('lap', L.lap, v => { el('lap').textContent = `${v}/${L.putaran}`; el('lap').parentElement.hidden = L.putaran < 2; }); beda('waktu', jam(Math.max(0, L.aku.tamat || L.t)), v => { el('waktu').textContent = v; });
      beda('hitung', L.hitung, v => { const e = el('hitung'); e.textContent = v || ''; e.classList.remove('muncul'); if (v) { void e.offsetWidth; e.classList.add('muncul'); suara(v === 'Mulai' ? [1046, .55] : [523, .16]); } });
      if ((tunggu -= dt) <= 0 && J) { tunggu = .066; peta(L, m); }
    } };
}
