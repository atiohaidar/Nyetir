// Lembar "Pelat nomor": satu kotak isian dengan contoh pelatnya. Dipakai layar awal dan menu. Tanpa three.js.
import { BAWAAN, PANJANG, JENIS, saring, rapikan, gambarPelat } from './pelat.js';
const el = id => document.getElementById(id);
// contoh pelat setajam layarnya. Tulisannya masuk lewat kanvas dan aria-label, tidak pernah lewat innerHTML
export function contoh(kanvas, teks, jenis, lebar) { const J = JENIS[jenis], w = Math.round(lebar * Math.min(3, devicePixelRatio || 1)); kanvas.width = w; kanvas.height = Math.round(w * J.T / J.W); kanvas.style.aspectRatio = J.W + '/' + J.T; gambarPelat(kanvas, teks, jenis, w > 500); kanvas.setAttribute('role', 'img'); kanvas.setAttribute('aria-label', 'Contoh pelat ' + teks); }

let selesai = null; export const batalPelat = () => selesai?.(null);
// f(teks) sesudah Simpan; Batal dan Escape mengembalikan null. Kosong = bawaan
export function isiPelat(teks, jenis) {
  const L = el('lembarPelat'), I = el('teksPelat'), B = el('bawaanPelat'), K = el('contohPelat'), kini = () => rapikan(I.value) || BAWAAN, gambar = () => { contoh(K, kini(), jenis, 340); B.hidden = kini() === BAWAAN; };
  // papan ketik HP menutupi bagian bawah layar: lembarnya mengikuti bagian yang masih kelihatan
  const V = window.visualViewport, letak = () => { L.style.top = (V?.offsetTop || 0) + 'px'; L.style.height = (V?.height || innerHeight) + 'px'; };
  return new Promise(f => { selesai?.(null); let susun = false; const asal = document.activeElement;
    // selama papan ketiknya masih menyusun kata, isinya jangan diganti: di Android hurufnya bisa dobel
    const ubah = () => { if (!susun) { const v = saring(I.value).slice(0, PANJANG); if (v !== I.value) { const p = I.selectionStart - (I.value.length - v.length); I.value = v; I.setSelectionRange(Math.max(0, p), Math.max(0, p)); } } gambar(); };
    const tutup = v => { selesai = null; P.abort(); L.hidden = true; I.blur(); f(v); asal?.focus?.({ preventScroll: true }); }, P = new AbortController(), o = { signal: P.signal }; selesai = tutup;
    I.addEventListener('input', ubah, o); I.addEventListener('compositionstart', () => { susun = true; }, o); I.addEventListener('compositionend', () => { susun = false; ubah(); }, o); I.addEventListener('change', () => { I.value = rapikan(I.value); gambar(); }, o);
    B.addEventListener('click', () => { I.value = BAWAAN; gambar(); I.focus(); }, o); el('batalPelat').addEventListener('click', () => tutup(null), o); el('formPelat').addEventListener('submit', e => { e.preventDefault(); tutup(kini()); }, o);
    // tombol game (W A S D, R, Escape, Enter) berhenti di lembar ini. Hanya keydown: kendali harus tetap tahu tombol yang dilepas di sini, kalau tidak gasnya tersangkut
    addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); if (!e.repeat) tutup(null); } if (e.key === 'Tab') { const F = [...L.querySelectorAll('input,button')].filter(b => !b.hidden), n = F.indexOf(document.activeElement), k = e.shiftKey ? -1 : 1; e.preventDefault(); F[(n + k + F.length) % F.length].focus(); } e.stopImmediatePropagation(); }, { ...o, capture: true });
    V?.addEventListener('resize', letak, o); V?.addEventListener('scroll', letak, o); addEventListener('resize', letak, o);
    I.value = teks; I.placeholder = BAWAAN; L.hidden = false; letak(); gambar(); I.focus({ preventScroll: true }); I.select(); });
}
