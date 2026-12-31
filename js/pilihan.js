// Pilihan gambar di game: ingatannya, layar pilihannya, dan pemberitahuan waktu gambarnya diturunkan. Tanpa three.js.
import { ingatan, kabarTurun } from '../maps/telyu/tampilan/grafis/pilihan.js';
import { tanya, perlu } from '../maps/telyu/tampilan/grafis/layar.js';
import { MUTU, baku } from '../maps/telyu/tampilan/grafis/mutu.js';
export const I = ingatan('nyetir-mutu');
const el = id => document.getElementById(id), hp = matchMedia('(pointer:coarse)').matches, opsi = { judul: 'Nyetir', ingat: I, contoh: './aset/mutu/', slogan: 'Game nyetir di Telkom University.' };
export const namaMutu = () => MUTU[I.mutu || baku(hp)].nama;
// kunjungan pertama; daftar latihan baru dimuat di lanjut()
export const mulaiDulu = async lanjut => perlu(I) ? tanya({ ...opsi, lanjut }) : lanjut();
export const ubah = () => tanya({ ...opsi, judul: 'Ubah gambar', ubah: true });
export const muatUlang = () => { const u = I.ulang(); u === location.href ? location.reload() : location.replace(u); };

// ---------- pemberitahuan; tombolnya mengembalikan mutu dan menguncinya
let jam = 0; const tutup = () => { clearTimeout(jam); el('kabar').hidden = true; };
export function kabari(pakai, lama, tetap, muat) { // muat = memuat ulang sekarang juga supaya ringannya penuh, kalau boleh
  const [teks, tombol] = kabarTurun(pakai, lama), k = el('kabar'), p = document.createElement('p'), b = document.createElement('button'); p.textContent = teks; b.textContent = tombol; b.className = 'tombol';
  b.onclick = () => { tutup(); I.pilih(lama); I.tetapkan(); tetap(lama); }; k.replaceChildren(p, b); if (muat) { const c = document.createElement('button'); c.textContent = 'Muat ulang sekarang'; c.className = 'tombol'; c.onclick = () => { tutup(); muat(); }; k.append(c); } k.hidden = false; clearTimeout(jam); jam = setTimeout(tutup, 14000);
}
