// Tempat kartu tips (tips.js) muncul: layar muat dan lembar "Tips nyetir". Di sini juga garis kemajuannya
import { KARTU, pilihTips, pasangTips, siapkanTips } from './tips.js';
const el = id => document.getElementById(id);
// kira-kira seberapa jauh tiap langkahnya. Garisnya terus merayap ke langkah berikutnya, jadi tidak pernah kelihatan macet
const LANGKAH = [['langit', .06], ['parkiran', .14], ['gedung', .24], ['pohon', .36], ['Memarkir', .48], ['cahaya', .56], ['daerah', .62], ['mobil', .68], ['truk', .74], ['Memuat sekitar', .8], ['lawan', .84], ['Memanaskan', .9]];
export function buatLayarTips({ dilihat, simpan, roda = () => 'depan' }) {
  const bukaTab = w => { if (roda() === 'belakang') w.querySelector('#tab-belakang')?.click(); };  // kartunya terbuka di penggerak mobil yang dipilih
  let buang = null, giliran = null, tahan = null, minta = false, maju = 0;
  const garis = (v, lama) => { const g = el('garisMuat'); g.style.transition = lama ? `transform ${lama}s cubic-bezier(.1,.7,.3,1)` : 'none'; g.style.transform = `scaleX(${v})`; };
  const bersih = () => { buang?.(); buang = null; el('muat').classList.remove('kartu'); el('bacaDulu').hidden = true; };
  const lepas = () => { const f = tahan; tahan = null; f?.(); };
  el('bacaDulu').onclick = () => { if (tahan) return lepas(); minta = true; el('bacaDulu').textContent = 'Oke, ditunggu'; el('bacaDulu').disabled = true; };
  // ---------- lembar tips: semua kartunya bisa dibaca kapan saja
  let no = 0, tutupBuku = null, P = null;
  const tampil = async n => { no = (n + KARTU.length) % KARTU.length; const k = no; el('noTips').textContent = `${no + 1} dari ${KARTU.length}`; P?.(); P = null; el('isiTips').replaceChildren(); try { const b = await pasangTips(el('isiTips'), KARTU[k]); if (k !== no || el('lembarTips').hidden) { if (k === no) b(); return; } P = b; bukaTab(el('isiTips')); el('isiTips').scrollTop = 0; } catch { if (k === no) el('isiTips').textContent = 'Belum bisa dibuka. Periksa internetnya, lalu coba lagi.'; } };
  const tutup = () => { if (el('lembarTips').hidden) return; el('lembarTips').hidden = true; P?.(); P = null; el('isiTips').replaceChildren(); const f = tutupBuku; tutupBuku = null; f?.(); };
  el('tipsLalu').onclick = () => tampil(no - 1); el('tipsLanjut').onclick = () => tampil(no + 1); el('tutupTips').onclick = tutup;
  addEventListener('keydown', e => { if (el('lembarTips').hidden) return; if (e.code === 'Escape') { e.preventDefault(); tutup(); } else if (e.code === 'ArrowRight') tampil(no + 1); else if (e.code === 'ArrowLeft') tampil(no - 1); else if (!/^(Tab|Enter|Space|Arrow|Page|Home|End)/.test(e.code)) return e.stopImmediatePropagation(); else return; e.stopImmediatePropagation(); }, true);
  return {
    // kartunya diunduh selagi orangnya masih di layar awal, supaya langsung ada waktu Mulai ditekan
    siapkan(id, truk) { giliran = pilihTips(id, truk, dilihat()); siapkanTips(giliran).catch(() => {}); },
    // penuh = map pertama kali disusun, cukup lama untuk membaca satu kartu. Sesudah itu muatnya sebentar, jadi cukup satu kalimat
    mulai(id, truk, penuh) {
      maju = 0; minta = false; garis(0); el('tipsSingkat').textContent = ''; bersih(); const K = pilihTips(id, truk, dilihat()); if (!penuh) { el('tipsSingkat').textContent = K.ringkas; simpan(K.id); return; }
      pasangTips(el('tipsMuat'), K).then(b => { if (el('muat').hidden || el('muat').classList.contains('gagal')) return b(); buang = b; bukaTab(el('tipsMuat')); simpan(K.id); el('muat').classList.add('kartu'); el('bacaDulu').textContent = 'Tunggu, masih baca'; el('bacaDulu').disabled = false; el('bacaDulu').hidden = false; }).catch(() => { el('tipsSingkat').textContent = K.ringkas; });
    },
    tahap(t) { const i = LANGKAH.findIndex(([k]) => t.includes(k)); if (i < 0) return; const [, v] = LANGKAH[i]; if (v < maju) return; maju = v; garis(Math.min(.97, v + .1), 7); },
    // mapnya sudah siap. Yang tadi menekan "Tunggu, masih baca" ditunggu sampai menekan Mulai
    async siap(boleh = true) { if (minta && buang && boleh) { garis(1, .3); el('tahap').textContent = 'Siap'; el('bacaDulu').disabled = false; el('bacaDulu').textContent = 'Mulai'; el('bacaDulu').classList.add('utama'); el('bacaDulu').focus({ preventScroll: true }); await new Promise(f => { tahan = f; }); el('bacaDulu').classList.remove('utama'); } bersih(); },
    lepas, gagal() { el('muat').classList.add('gagal'); bersih(); el('tipsSingkat').textContent = ''; },
    buka(f) { tutupBuku = f; el('lembarTips').hidden = false; tampil(0); el('tutupTips').focus({ preventScroll: true }); }, tutup,
  };
}
