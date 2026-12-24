# Nyetir

Belajar nyetir dan parkir di Telkom University, langsung di browser. Mobilnya Suzuki Ertiga matic, tempatnya parkiran TULT dan jalan di sekitarnya.

**Main:** https://atiohaidar.github.io/Nyetir/

| Latihan | Tempat |
| --- | --- |
| Jalan dan berhenti | Lajur barat parkiran |
| Parkir mundur | Petak parkiran TULT |
| Parkir paralel | Tepi jalan asrama |
| Zigzag | Lajur kosong parkiran |
| Keliling TULT | Jalan lingkar |

## Kendali

| | Komputer | HP (dimiringkan) |
| --- | --- | --- |
| Maju | `W` |  Tombol Gas |
| Rem, lalu mundur | `S` | Tombol Rem, gigi R untuk mundur |
| Setir | `A` dan `D` | Putar setir di kanan bawah |
| Gigi | Pindah sendiri | Persneling di kanan atas |
| Rem tangan | `Spasi` | |
| Ganti kamera | `V` | Menu |
| Lihat belakang | Tahan `C` | |
| Klakson | `E` | |
| Ulangi, atau taruh lagi di jalan (Jalan bebas) | `R` | Menu |
| Menu | `Esc` | Tombol Menu |

Tata tombolnya mengikuti GTA V. Ketuk `A` atau `D` untuk koreksi kecil, tahan untuk belok penuh. Lepas gas, mobil meluncur lalu berhenti sendiri. Stik game juga bisa: picu kanan gas, picu kiri rem. Di HP, pindah gigi harus sambil menginjak rem dan berhenti. Lepas rem di D atau R, mobilnya merayap seperti mobil matic asli.

## Hitungannya

Rumus geraknya ada di `js/gerak.js`. Radius putar 5,2 m, jarak sumbu 2,74 m, jejak roda, dan ukuran bodi memakai data Ertiga 2015. Jumlah putaran setir, laju merayap, dan cengkeram ban masih perkiraan. Tabrakan memakai peta 10 cm yang dihitung dari bentuk map.

- **Kanstin:** tiap ban punya pegas dan memanjat bentuk kanstinnya. Pelan tertahan, cukup kencang naik, dan badannya ikut miring.
- **Tabrakan:** momentum dan putaran berpindah ke mobil yang ditabrak (`js/tabrak.js`). Mobil parkir terdorong dengan ban terkunci, kerucut terpental.
- **Ban:** punya batas cengkeram, jadi mobil bisa selip kalau kecepatannya kelewatan.
- Berat mobil lain, titik berat, dan pegas masih perkiraan. Bodi belum bisa penyok, dan pohon, tiang, serta motor tidak bisa roboh.

```bash
node uji/latihan.mjs      # sopir otomatis menyelesaikan semua latihan, lalu rumus dasarnya dicek
node uji/fisika.mjs        # kanstin, benturan, momentum, selip
node server.js 5000       # buka di http://localhost:5000
```

Kalau map berubah, hitung ulang peta tabrakannya: `npm i --no-save @napi-rs/canvas && node alat/mobil.mjs tult`. Sebelum commit, jalankan `node alat/versi.mjs` supaya browser tidak memakai berkas lama.

## Kredit

- Map: [Maps Tel-U](https://github.com/Masjid-Syamsul-Ulum/maps-telyu), denah dari rekaman drone Tio Haidar. Letak kompleks asrama dan Jl. Sukapura © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL.
- Langit dan cahayanya: ["Sunflowers (Pure Sky)"](https://polyhaven.com/a/sunflowers_puresky), Sergej Majboroda dan Jarod Guest, Poly Haven, [CC0](https://polyhaven.com/license). Disiapkan dengan `alat/langit/langit.py`.
- Three.js r170, MIT (`lib/LICENSE-three.txt`).
