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

### Truk trailer

Pilih **Truk** di layar awal: kepala 4x2 dengan ekor peti 20 kaki, panjang 10,9 m.

| Latihan | Tempat |
| --- | --- |
| Belok siku | Gerbang asrama ke jalan timur |
| Mundur lurus | Jalan asrama, 24 meter |
| Mundur masuk petak | Simpang timur parkiran |
| Keliling TULT | Jalan lingkar |

Tombolnya sama dengan mobil. Waktu mundur, dua spion dan sudut bengkoknya muncul, dan garis putih menunjukkan jalur ban ekor. Setir yang dilepas menahan bengkoknya, jadi `A` dan `D` cukup untuk koreksi. Dari kamera kabin, tahan `C` untuk menoleh ke kanan.

## Kendali

| | Komputer | HP (dimiringkan) |
| --- | --- | --- |
| Maju | `W` |  Tombol Gas |
| Rem, lalu mundur | `S` | Tombol Rem, gigi R untuk mundur |
| Setir | `A` dan `D` | Putar setir di kanan bawah |
| Gigi | Pindah sendiri | Persneling di kanan atas |
| Rem tangan | `Spasi` | |
| Ganti kamera (belakang, kap mesin, dalam mobil, samping, atas) | `V` | Menu |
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
- **Truk:** kepala dan ekor dua benda yang tersambung di king pin (`js/truk.js`), dengan rem angin yang terlambat, delapan gigi, dan ekor yang memotong ke dalam. Berat dan pegasnya perkiraan.
- Berat mobil lain, titik berat, dan pegas masih perkiraan. Bodi belum bisa penyok, dan pohon, tiang, serta motor tidak bisa roboh.

```bash
node uji/latihan.mjs      # sopir otomatis menyelesaikan semua latihan, lalu rumus dasarnya dicek
node uji/fisika.mjs        # kanstin, benturan, momentum, selip
node uji/truk.mjs          # rumus gerak truk
node uji/latihan-truk.mjs  # sopir tiruan membaca petunjuk dan menyelesaikan latihan truk
node uji/patuh.mjs         # pemain yang hanya menurut petunjuk, dengan reaksi lambat sampai cepat, keyboard dan HP
node alat/jalur-truk.mjs   # gambar jalan yang muat untuk truk
node server.js 5000       # buka di http://localhost:5000
```

Kalau map berubah, hitung ulang peta tabrakannya: `npm i --no-save @napi-rs/canvas && node alat/mobil.mjs tult`. Sebelum commit, jalankan `node alat/versi.mjs` supaya browser tidak memakai berkas lama.

## Kredit

- Map: [Maps Tel-U](https://github.com/Masjid-Syamsul-Ulum/maps-telyu), denah dari rekaman drone Tio Haidar. Letak kompleks asrama dan Jl. Sukapura © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL.
- Langit dan cahayanya: ["Sunflowers (Pure Sky)"](https://polyhaven.com/a/sunflowers_puresky), Sergej Majboroda dan Jarod Guest, Poly Haven, [CC0](https://polyhaven.com/license). Disiapkan dengan `alat/langit/langit.py`.
- Foto daun, rumput, dan kulit pohon, semuanya CC0, disusun jadi satu atlas dengan `alat/tanaman/atlas.py`: Poly Haven [Pachira Aquatica 01](https://polyhaven.com/a/pachira_aquatica_01) (Rob Tuytel dan Rico Cilliers), [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) (Rob Tuytel dan Rico Cilliers), [Island Tree 01](https://polyhaven.com/a/island_tree_01) (Rob Tuytel dan Rico Cilliers), [Anthurium Botany 01](https://polyhaven.com/a/anthurium_botany_01) (Rob Tuytel dan Rico Cilliers), [Fern 02](https://polyhaven.com/a/fern_02) (Rob Tuytel dan Rico Cilliers), [Searsia Lucida](https://polyhaven.com/a/searsia_lucida) (James Ray Cock dan Jenelle van Heerden), [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) (Rico Cilliers), [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant) (Amal Kumar), [Japanese Camphor Bark](https://polyhaven.com/a/japanese_camphor_bark) (Charlotte Baglioni), [Tree Bark 03](https://polyhaven.com/a/tree_bark_03) (Rob Tuytel); ambientCG (Lennart Demes) [LeafSet002](https://ambientcg.com/view?id=LeafSet002), [LeafSet011](https://ambientcg.com/view?id=LeafSet011), [LeafSet013](https://ambientcg.com/view?id=LeafSet013), [LeafSet018](https://ambientcg.com/view?id=LeafSet018), [LeafSet022](https://ambientcg.com/view?id=LeafSet022), [Foliage001](https://ambientcg.com/view?id=Foliage001), [Foliage005](https://ambientcg.com/view?id=Foliage005), [Foliage008](https://ambientcg.com/view?id=Foliage008).
- Foto aspal, paving, rumput, tembok, dan atap, semuanya CC0 dari Poly Haven, disiapkan dengan `alat/bahan/bahan.py`: [Herringbone Pavement 03](https://polyhaven.com/a/herringbone_pavement_03) (Rob Tuytel), [Interlocking Concrete Pavers](https://polyhaven.com/a/interlocking_concrete_pavers) (Amal Kumar), [Forest Ground 03](https://polyhaven.com/a/forrest_ground_03) (Rob Tuytel), [Grass Ground](https://polyhaven.com/a/grass_ground) (Charlotte Baglioni), [Asphalt Pit Lane](https://polyhaven.com/a/asphalt_pit_lane) (Dimitrios Savva), [Brushed Concrete 2](https://polyhaven.com/a/brushed_concrete_2) (Dario Barresi, Dimitrios Savva), [Painted Concrete](https://polyhaven.com/a/painted_concrete) (Dario Barresi, Dimitrios Savva), [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) (Amal Kumar), [Corrugated Iron 02](https://polyhaven.com/a/corrugated_iron_02) (Jenelle van Heerden, Sergej Majboroda), [Clay Roof Tiles 03](https://polyhaven.com/a/clay_roof_tiles_03) (Amal Kumar).
- Bentuk Suzuki Ertiga dibuat khusus untuk proyek ini dan dipadatkan dengan `alat/ertiga.mjs`. Acuan bentuknya foto di Wikimedia Commons oleh [Alex Neman](https://commons.wikimedia.org/wiki/User:Alex_Neman) dan オーバードライブ83, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), ditambah foto mobil sendiri. Fotonya cuma dilihat dan diukur, tidak ada yang ikut di dalam berkas. Merek tidak dipasang, dan proyek ini tidak terkait dengan Suzuki.
- Three.js r170, MIT (`lib/LICENSE-three.txt`).
