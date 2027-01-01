# Panduan untuk AI dan pengembang

Game mobil di browser: three.js, statis, tanpa proses build. Tayang dari cabang `master` lewat GitHub Pages. Kode, komentar, dan pesan commit berbahasa Indonesia. Penjelasan lengkap ada di `README.md`, keputusan pemiliknya di `KEPUTUSAN.md`.

- Peta (`maps/telyu/`) dianggap selesai dan sekarang diubah langsung di sini, tidak lewat repo maps-telyu. Jangan ditambah isinya; fokusnya membuatnya lebih ringan. Jangan menjalankan `alat/ambil-peta.mjs` tanpa diminta: perubahan di sini akan tertimpa.
- Repo ini publik: tidak ada foto 360, wajah, pelat nomor, atau data pribadi.
- Sebelum mendorong ke `master`, jalankan tes yang terkait di `uji/`, dan `node alat/versi.mjs` kalau ada berkas js, css, atau data yang berubah.
