# Kamera

`{ "kamera": "samping", "lihat": "budi", "detik": 4 }`

| kamera | hasilnya | cocok untuk |
| --- | --- | --- |
| `belakang` | mengikuti dari belakang | mobil yang dikejar. Pengejarnya ada di balik kamera; untuk memperlihatkan dua-duanya, `"lihat": ["pengejar", "buruan"]` atau pakai `depan` |
| `depan` | melihat muka mobil | dikejar dari belakang |
| `samping` | sejajar di samping | ngebut, ngobrol |
| `rendah` | dekat aspal, serong depan | pembuka, gagah |
| `roda` | dekat ban | tegang |
| `kap` | dari kap mesin ke depan | pandangan sopir |
| `drone` | terbang pelan di jalurnya sendiri, tidak mengejar mobil. Fokusnya boleh bangunan, mobilnya numpang lewat | pembuka, pindah tempat, suasana |
| `udara` | mengikuti mobil dari belakang atas | kejaran. Jangan di bawah atap gerbang |
| `atas` | tegak lurus dari atas | beberapa mobil sekaligus |
| `putar` | mengelilingi mobil | perkenalan, mobil diam |
| `pinggir` | kamera di pinggir jalan, membesarkan mobil yang jauh | mobil melintas |
| `orang` | POV: mata orang yang berdiri di pinggir jalan, menoleh mengikuti mobilnya. Orangnya tidak kelihatan | saksi, penonton, terasa ada di sana |
| `derek` | dekat lalu naik tinggi | penutup |
| `berdua` | dua mobil sekaligus: `"lihat": ["budi", "sari"]` | dialog. Mobilnya harus berdekatan |
| `bebas` | letaknya kamu hitung sendiri dari `pusat`, `sudut`, `jarak`, `tinggi` | apa saja yang belum ada di atas |

Tambahan (semuanya boleh kosong, sudah ada bakunya): `jarak`, `tinggi` (meter), `sisi` (`kiri` atau `kanan`), `sudut` (0 = dari depan mobil, 90 = dari kanannya, 180 = dari belakang), `gerak` (`mendekat`, `menjauh`, `naik`, `turun`, `melintas`, `memutar`), `halus`, `fokus`, `bingkai`, `fov`, `lambat` (`0.4` = gerak lambat), `judul`, `teks`, `transisi` (`"pudar"`).

#### Rasa kameranya: natural atau nempel

Bawaannya **natural**: kamera melayang seperti drone, ikut belok dan rem sedikit terlambat, dan bergeser pelan. Biasanya tidak perlu menulis apa-apa. Menjauh dari tembok dan pohon juga sudah otomatis.

| mau | tulis |
| --- | --- |
| natural (bawaan) | tidak usah ditulis |
| benar-benar nempel dan kaku di mobil | `"halus": "kaku"` |
| lebih melayang lagi | `"halus": 1.5` (0 = kaku, 1 = drone, paling besar 2) |
| satu film kaku semua | `"halus": "kaku"` di bagian paling atas naskah; shot tertentu boleh menulis `halus` sendiri |

#### Fokusnya tidak harus mobil

Di `lihat` dan `fokus` boleh ditulis nama pemain, nama tempat (bangunannya yang dibidik), atau titik `[x, y, tinggi]`.

| mau | tulis |
| --- | --- |
| bangunan jadi fokus, mobil numpang lewat | `{ "kamera": "drone", "lihat": ["rektorat", "budi"], "detik": 5 }` |
| drone melihat jalannya, mobil melintas | `{ "kamera": "drone", "lihat": "budi", "detik": 4 }` |
| kamera ikut mobil, bangunan jadi latarnya | `{ "kamera": "samping", "lihat": ["budi", "gku"], "detik": 4 }` |
| mulai dari bangunan, lalu pindah ke mobil | `{ "kamera": "udara", "fokus": [{ "lihat": "rektorat" }, { "detik": 2, "lihat": "budi" }], "detik": 5 }` |
| mobil di pinggir layar, bukan di tengah | `"bingkai": "kiri"` atau `"kanan"` |

`gerak` untuk `drone`: `melintas` (bawaan, bergeser menyamping), `mendekat`, `menjauh`, `naik`, `turun`, `memutar`. Mobilnya harus lewat dekat bangunan itu; atur dengan `dari`, `ke`, dan `maju`. Laporan menulis berapa persen mobilnya terlihat: untuk `drone` 40% ke atas sudah cukup. Di `fokus`, `detik` dihitung dari awal shot, dan `selama` (bawaan 1.8) adalah lamanya berpindah. Mobilnya baru jelas sesudah `detik` + `selama`, jadi sisakan paling sedikit 2 detik lagi sebelum shotnya habis.

Untuk `orang`, tempat berdirinya dipilih otomatis. Mau menentukan sendiri: `"mata": [-512, -392]`, atau `sisi`. Tingginya setinggi mata (1,62 m); `"tinggi": 1.1` untuk anak kecil atau orang duduk. Cocok 3 sampai 5 detik, ketika mobilnya melintas.

Campurkan: buka dengan `drone`, lalu `belakang` atau `samping`, dan pakai yang kaku hanya kalau memang mau terasa tegang.

Teks: `"teks": "Narasi tanpa nama."` atau `"teks": { "budi": "Ayo!" }` atau beberapa: `"teks": [{ "siapa": "budi", "isi": "Ayo!", "detik": 0, "selama": 2 }]`. `detik` di sini dihitung dari awal shot.

Shot 2 sampai 5 detik paling enak ditonton. Buat kejadian penting jatuh di tengah shot: laporan menulis kejadiannya di detik berapa dan tiap shot berjalan dari detik berapa ("adegan detik").

### Semua angka boleh bergerak

Di shot, `jarak`, `tinggi`, `sudut`, `fov`, `miring`, `toleh`, `dongak`, `goyang`, dan `lambat` boleh ditulis sebagai angka, daftar, atau detik demi detik. Perpindahannya mulus.

| tulis | artinya |
| --- | --- |
| `"tinggi": 2` | tetap 2 m |
| `"tinggi": [1, 12]` | naik dari 1 ke 12 m selama shot |
| `"jarak": [12, 5, 12]` | mendekat, lalu menjauh lagi |
| `"lambat": {"0": 1, "1.5": 0.2, "3": 1}` | melambat di detik 1,5 shot |

### Sentuhan, untuk kamera apa pun

| tulis | artinya |
| --- | --- |
| `"toleh": 20` | menoleh 20 derajat ke kanan (minus = kiri) |
| `"dongak": 10` | melihat lebih ke atas (minus = ke bawah) |
| `"miring": 12` | layarnya miring |
| `"goyang": 1` | dipegang tangan; 0 = mantap, 3 = sambil lari, paling besar 5 |
| `"fov": 30` | zoom; kecil = dekat, besar = lebar |

### Orang berjalan atau berlari

`{ "kamera": "orang", "gerak": "jalan" }` atau `"lari"`. Jalurnya dicari sendiri di pinggir jalan. Mau menentukan jalurnya: `"mata": [[-512, -392], [-506, -380]]`.

### bebas: hitung sendiri letaknya

`{ "kamera": "bebas", "pusat": "budi", "sudut": [0, 180], "jarak": 8, "tinggi": [1, 4], "detik": 4 }`

`pusat` boleh pemain, tempat, benda tambahan, atau `[x, y]`. Kalau pusatnya pemain, `sudut` 0 = di depan mobil, 90 = di kanannya, 180 = di belakang. Kalau pusatnya tempat, `sudut` = arah kompas: 0 utara, 90 timur, 180 selatan, 270 barat. Yang dilihat = pusatnya, kecuali `lihat` ditulis. Kamera ini tidak menghindari tembok sendiri; laporan memberi tahu kalau kameranya di dalam tembok.

### Koordinat sendiri

- **Kamera diam**: `{ "kamera": "diam", "mata": [-500, -330, 2], "lihat": "budi" }` (x, y, tinggi)
- **Kamera bergerak bebas**: `{ "kunci": [{ "detik": 0, "mata": [-6, 0, 2] }, { "detik": 4, "mata": [-3, 2, 1] }], "relatif": "budi", "lihat": "budi" }`. Kameranya lewat mulus di tiap titik tanpa berhenti. Dengan `relatif`, angkanya meter dari mobil: depan, kiri, atas. Tanpa itu, koordinat kampus.

Kembali ke [panduan utama](../PANDUAN.md).
