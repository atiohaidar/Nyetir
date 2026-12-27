// Layar selama contoh diputar: nomor tahap, tulisannya, tombol papan tiknya, dan pedal, setir, tuas, serta gigi yang bergerak mengikuti sopir contoh
import { gambarSetir, gambarTuas } from './kendali.js';
const el = id => document.getElementById(id), PANAH = { 'Panah atas': '↑', 'Panah bawah': '↓', 'Panah kiri': '←', 'Panah kanan': '→' };
const HABIS = { gas: 0, rem: 0, setir: 0 };  // contohnya sudah selesai dan mobilnya tinggal berhenti: tidak ada yang perlu ditiru lagi
export const tuts = k => PANAH[k] ? `<kbd aria-label="${k}">${PANAH[k]}</kbd>` : `<kbd>${k}</kbd>`;
// arah setir yang diminta langkahnya (1 kiri, -1 kanan), begitu tangan sopirnya sungguh sampai di sana. Koreksi kecil dan setir yang sedang diluruskan cuma kelihatan di gambar setirnya, tidak ikut menyala
const belok = (T, s) => { let lepas = false, a = 0; for (const k of T) if (k.length > 1 && !PANAH[k] && k !== 'Spasi') lepas = k === 'Lepas'; else if (!lepas && (k === 'A' || k === 'D')) a = k === 'A' ? 1 : -1; return s * a > .06 ? a : 0; };
export function buatLayarContoh({ sorot, tarikan, lewati }) {
  let tadi = '', L = null; const injak = { gas: -1, rem: -1 }, laptop = matchMedia('(pointer:fine)').matches; el('lewati').addEventListener('click', lewati);
  const pedal = (n, v) => { v = Math.round(v * 20) / 20; if (v === injak[n]) return; injak[n] = v; el(n).classList.toggle('tekan', v > 0); el(n).style.setProperty('--dalam', v.toFixed(2)); };
  const kunci = (n, ya, niat) => { const c = el(n).classList; c.toggle('tekan', ya); c.toggle('niat', ya && niat); };
  return {
    // ya = contohnya sedang tampil. Sesudahnya semua pedal kembali lepas, dan js/kendali.js yang mengaturnya lagi
    nyala(ya) { el('main').classList.toggle('mencontoh', ya); el('contohKe').hidden = el('lewati').hidden = !ya; tadi = ''; L = null; injak.gas = injak.rem = -1; if (ya) document.querySelector('.perintah').classList.remove('sepi'); if (!ya) { pedal('gas', 0); pedal('rem', 0); for (const n of ['kiri', 'kanan', 'gas', 'rem']) kunci(n, false); sorot([], 0); } },
    // DOM hanya disentuh kalau isinya berubah
    langkah(D, m) {
      const i = D.tamat ? HABIS : D.i, t = D.tahap, q = D.l.langkah[t - 1], mundur = m.gigi === 'R', gas = +i.gas || 0, rem = +i.rem || 0, s = i.setir, arah = belok(q.tuts, s), niat = q.tuts.some(k => PANAH[k]);
      gambarSetir(s); gambarTuas(!!i.tangan, tarikan); if (laptop) { pedal('gas', mundur ? rem : gas); pedal('rem', mundur ? gas : rem); } else { pedal('gas', gas); pedal('rem', rem); }  // laptop: S = mundur, jadi gas di gigi R tampil di S
      const pelan = D.kala < .75, k = `${t}|${pelan}|${arah}|${gas > 0}|${rem > 0}|${!!i.tangan}|${m.gigi}`; if (k === tadi) return; const baru = !tadi || tadi[0] !== k[0]; tadi = k;
      el('contohKe').textContent = `Contoh, langkah ${t} dari 4${pelan ? ', diperlambat' : ''}`;
      if (baru) { el('teks').textContent = q.teks; el('tombolan').innerHTML = q.tuts.map(k => PANAH[k] || /^([A-Z]|Spasi)$/.test(k) ? tuts(k) : k).join(' '); el('fase').hidden = false; [...el('fase').children].forEach((q, n) => q.classList.toggle('sudah', n < t)); }
      kunci('kiri', arah > 0, niat); kunci('kanan', arah < 0, niat); el(mundur ? 'rem' : 'gas').classList.toggle('niat', gas > 0 && niat); el(mundur ? 'gas' : 'rem').classList.remove('niat');
      if (m.gigi !== L) { L = m.gigi; document.querySelectorAll('#gigi button').forEach(b => { b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.dataset.g === m.gigi); }); el('gigi').style.setProperty('--no', 'PRND'.indexOf(m.gigi)); }
      // yang sedang dipakai sopirnya menyala
      sorot([gas > 0 && (laptop && mundur ? 'rem' : 'gas'), rem > 0 && (laptop && mundur ? 'gas' : 'rem'), i.tangan && 'remtangan', arah && 'setir', arah && laptop && (arah > 0 ? 'kiri' : 'kanan'), D.l.id === 'jturn' && t === 3 && 'gigi'].filter(Boolean), arah);
    },
  };
}
