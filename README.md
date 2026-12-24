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
| Gas dan rem | `W` dan `S` | Tombol di kiri bawah |
| Setir | `A` dan `D` | Putar setir di kanan bawah |
| Gigi | `E` maju, `Q` mundur, `N`, `P` | Persneling di kanan atas |
| Kamera | `C` | Menu |
| Menu | `Esc` | Tombol Menu |

Pindah gigi harus sambil menginjak rem dan berhenti. Lepas rem di D atau R, mobilnya merayap seperti mobil matic asli.

## Hitungannya

Rumus geraknya ada di `js/gerak.js`. Radius putar 5,2 m, jarak sumbu 2,74 m, jejak roda, dan ukuran bodi memakai data Ertiga 2015. Jumlah putaran setir, laju merayap, dan cengkeram ban masih perkiraan. Tabrakan memakai peta 10 cm yang dihitung dari bentuk map.

```bash
node uji/latihan.mjs      # sopir otomatis menyelesaikan semua latihan, lalu rumus dasarnya dicek
node server.js 5000       # buka di http://localhost:5000
```

Kalau map berubah, hitung ulang peta tabrakannya: `npm i --no-save @napi-rs/canvas && node alat/mobil.mjs tult`.

## Kredit

- Map: [Maps Tel-U](https://github.com/Masjid-Syamsul-Ulum/maps-telyu), denah dari rekaman drone Tio Haidar. Letak kompleks asrama dan Jl. Sukapura © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL.
- Langit: "Kloofendal Overcast (Pure Sky)", Poly Haven, CC0.
- Three.js r170, MIT (`lib/LICENSE-three.txt`).
