// Tempat kartu tips (tips.js) muncul: layar muat dan lembar "Tips nyetir". Di sini juga garis kemajuannya
import { KARTU, pilihTips, pasangTips, siapkanTips } from './tips.js';
const el = id => document.getElementById(id);
// kira-kira seberapa jauh tiap langkahnya. Garisnya terus merayap ke langkah berikutnya, jadi tidak pernah kelihatan macet
const LANGKAH = [['langit', .06], ['parkiran', .14], ['gedung', .24], ['pohon', .36], ['Memarkir', .48], ['cahaya', .56], ['daerah', .62], ['mobil', .68], ['truk', .74], ['Memuat sekitar', .8], ['lawan', .84], ['Memanaskan', .9]];
// selagi memuat judulnya langsung isinya, bukan pertanyaan: pertanyaan di layar tunggu dikira kuis yang harus dijawab
const sambil = K => ({ ...K, judul: K.ringkas });
export function buatLayarTips({ dilihat, simpan }) {
  let buang = null, giliran = null, kini = null, tahan = null, minta = false, maju = 0;
  const garis = (v, lama) => { const g = el('garisMuat'); g.style.transition = lama ? `transform ${lama}s cubic-bezier(.1,.7,.3,1)` : 'none'; g.style.transform = `scaleX(${v})`; };
  const bersih = () => { buang?.(); buang = null; el('muat').classList.remove('kartu'); el('bacaDulu').hidden = el('tipsBerikut').hidden = true; el('tipsMuat').replaceChildren(); kini = null; };
  const lepas = () => { const f = tahan; tahan = null; f?.(); };
  el('bacaDulu').onclick = () => { if (tahan) return lepas(); minta = true; el('bacaDulu').textContent = 'Oke, ditunggu'; el('bacaDulu').disabled = true; el('judulMuat').textContent = 'Menyiapkan game. Mulainya menunggu kamu'; };
  // tips berikutnya selagi memuat. Kartunya baru diganti begitu yang baru siap, jadi tidak pernah kosong. kini = { id, truk, penuh, K } selama ada tipsnya
  const siapBerikut = () => { const q = kini, K = pilihTips(q.id, q.truk, dilihat()); q.nanti = K; if (q.penuh) siapkanTips(K).catch(() => {}); };
  async function berikutnya() { const q = kini; if (!q || q.ganti || el('muat').hidden) return; const K = q.nanti; if (!q.penuh) { el('tipsSingkat').textContent = K.ringkas; simpan(K.id); return siapBerikut(); } q.ganti = true;
    try { const w = document.createElement('div'), b = await pasangTips(w, sambil(K)); if (kini !== q) return b(); buang?.(); buang = b; el('tipsMuat').replaceChildren(...w.childNodes); el('tipsMuat').scrollTop = 0; simpan(K.id); } catch { /* internetnya putus: kartu yang sekarang tetap, dan yang ini dilewati */ simpan(K.id); } finally { q.ganti = false; if (kini === q) siapBerikut(); } }
  el('tipsBerikut').onclick = berikutnya; addEventListener('keydown', e => { if (e.code === 'ArrowRight' && !e.repeat && kini && !el('muat').hidden && el('lembarTips').hidden && e.target.type !== 'range') { e.preventDefault(); berikutnya(); } });
  // ---------- lembar tips: semua kartunya bisa dibaca kapan saja
  let no = 0, tutupBuku = null, P = null;
  const tampil = async n => { no = (n + KARTU.length) % KARTU.length; const k = no; el('noTips').textContent = `${no + 1} dari ${KARTU.length}`; P?.(); P = null; el('isiTips').replaceChildren(); try { const b = await pasangTips(el('isiTips'), KARTU[k]); if (k !== no || el('lembarTips').hidden) { if (k === no) b(); return; } P = b; el('isiTips').scrollTop = 0; } catch { if (k === no) el('isiTips').textContent = 'Belum bisa dibuka. Periksa internetnya, lalu coba lagi.'; } };
  const tutup = () => { if (el('lembarTips').hidden) return; el('lembarTips').hidden = true; P?.(); P = null; el('isiTips').replaceChildren(); const f = tutupBuku; tutupBuku = null; f?.(); };
  el('tipsLalu').onclick = () => tampil(no - 1); el('tipsLanjut').onclick = () => tampil(no + 1); el('tutupTips').onclick = tutup;
  addEventListener('keydown', e => { if (el('lembarTips').hidden) return; if (e.code === 'Escape') { e.preventDefault(); tutup(); } else if (e.target.type === 'range') return e.stopImmediatePropagation(); else if (e.code === 'ArrowRight') tampil(no + 1); else if (e.code === 'ArrowLeft') tampil(no - 1); else if (!/^(Tab|Enter|Space|Arrow|Page|Home|End)/.test(e.code)) return e.stopImmediatePropagation(); else return; e.stopImmediatePropagation(); }, true);
  return {
    // kartunya diunduh selagi orangnya masih di layar awal, supaya langsung ada waktu Mulai ditekan
    siapkan(id, truk) { giliran = pilihTips(id, truk, dilihat()); siapkanTips(giliran).catch(() => {}); },
    // penuh = map pertama kali disusun, cukup lama untuk membaca satu kartu. Sesudah itu muatnya sebentar, jadi cukup satu kalimat
    mulai(id, truk, penuh) {
      const f = el('latar').lastElementChild?.currentSrc; if (f) el('muat').style.setProperty('--foto', `url("${f}")`); // foto menu yang tadi, sudah diunduh, jadi layar muatnya terasa lanjutannya
      maju = 0; minta = false; garis(0); el('judulMuat').textContent = 'Menyiapkan game'; el('tipsSingkat').textContent = ''; bersih(); const K = pilihTips(id, truk, dilihat()); if (!penuh) { el('tipsSingkat').textContent = K.ringkas; simpan(K.id); kini = { id, truk, penuh }; siapBerikut(); el('tipsBerikut').hidden = false; return; }
      pasangTips(el('tipsMuat'), sambil(K)).then(b => { if (el('muat').hidden || el('muat').classList.contains('gagal')) return b(); buang = b; simpan(K.id); el('muat').classList.add('kartu'); el('judulMuat').textContent = 'Menyiapkan game. Nanti mulai sendiri'; el('bacaDulu').textContent = 'Mulai kalau aku siap'; el('bacaDulu').disabled = false; el('bacaDulu').hidden = el('tipsBerikut').hidden = false; kini = { id, truk, penuh }; siapBerikut(); }).catch(() => { el('tipsSingkat').textContent = K.ringkas; });
    },
    tahap(t) { const i = LANGKAH.findIndex(([k]) => t.includes(k)); if (i < 0) return; const [, v] = LANGKAH[i]; if (v < maju) return; maju = v; garis(Math.min(.97, v + .1), 7); },
    // mapnya sudah siap. Yang tadi menekan "Mulai kalau aku siap" ditunggu sampai menekan Mulai
    async siap(boleh = true) { if (minta && buang && boleh) { garis(1, .3); el('tahap').textContent = 'Siap'; el('judulMuat').textContent = 'Gamenya sudah siap'; el('bacaDulu').disabled = false; el('bacaDulu').textContent = 'Mulai'; el('bacaDulu').classList.add('utama'); el('bacaDulu').focus({ preventScroll: true }); await new Promise(f => { tahan = f; }); el('bacaDulu').classList.remove('utama'); } bersih(); },
    lepas, gagal() { el('muat').classList.add('gagal'); bersih(); el('tipsSingkat').textContent = ''; },
    buka(f) { tutupBuku = f; el('lembarTips').hidden = false; tampil(0); el('tutupTips').focus({ preventScroll: true }); }, tutup,
  };
}
