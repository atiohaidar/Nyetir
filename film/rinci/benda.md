# Benda tambahan: genangan, peti, papan, atau buatan sendiri

Tulis di satu adegan, atau di bagian paling atas naskah supaya ada di semua adegan:

```
"benda": [
  { "benda": "genangan", "di": "budi", "maju": 20 },
  { "benda": "kerucut", "di": "budi", "maju": 30, "jumlah": 5, "jarak": 2 },
  { "benda": "papan", "teks": "AWAS LICIN", "di": "danau", "kiri": 4 }
]
```

## Letaknya

| isian | artinya |
| --- | --- |
| `di` | pemain (dihitung dari tempat ia mulai, mengikuti rutenya), tempat, atau `[x, y]`. Kosong = pemain pertama, 15 m di depannya |
| `maju`, `kiri`, `kanan` | geser berapa meter, dilihat dari arah mobilnya melaju |
| `tinggi` | diangkat dari tanah, meter |
| `putar`, `hadap` | diputar (derajat), atau menghadap utara, barat, atau nama tempat. Muka tulisannya menghadap ke arah mobil melaju, jadi `"putar": 180` menghadap mobil yang datang; `papan` dan `spanduk` bertulisan di dua sisi |
| `jumlah`, `jarak`, `deret` | berderet: `maju` (bawaan) atau `samping` |
| `ukuran` | `[panjang, lebar, tinggi]` meter, atau satu angka = berapa kali ukuran aslinya |
| `warna`, `teks` | warna dan tulisannya |
| `berat` | kg; benda berberat terdorong kalau ditabrak, tanpa berat = kokoh seperti tembok |
| `padat` | `false` = ditembus mobil |

`maju`, `kiri`, `tinggi`, dan `putar` boleh bergerak selama adegan: `"putar": [0, 360]`. Benda yang bergerak ditembus mobil.

Sopir **tidak** menghindari benda sendiri. Taruh di pinggir (`"kiri": 4`), atau memang untuk ditabrak. Kamera juga tidak menghindarinya, jadi lihat gambarnya.

## Membidiknya dengan kamera

Nama benda boleh dipakai di `lihat`, `fokus`, dan `pusat`, seperti nama pemain. Benda yang sejenis dibedakan dengan `"nama"`.

| mau | tulis |
| --- | --- |
| bendanya jelas, mobil lewat | `{ "kamera": "bebas", "pusat": "warung", "sudut": 30, "detik": 3 }` (0 = dari muka bendanya, 90 = dari kanannya; jaraknya otomatis) |
| ikut mobil, benda jadi latarnya | `{ "kamera": "samping", "lihat": ["budi", "warung"] }` |

Laporan menulis benda mana yang masuk layar dan sebesar apa; yang dibidik juga ditulis berapa persen tertutupnya. Mengubah benda ke-0 di adegan 0: `0.benda.0.maju=40`, dan menambah: `'0.benda+={"benda":"peti"}'`.

## Siap pakai

| benda | isinya |
| --- | --- |
| `genangan` | aspal becek dengan genangan air; "licin": true supaya bannya benar-benar licin |
| `air` | air tergenang rata, misalnya banjir; "tinggi" = dalamnya |
| `kerucut` | kerucut jalan, roboh kalau ditabrak |
| `pembatas` | pembatas plastik merah putih |
| `penghalang` | papan belang penutup jalan |
| `peti` | peti kayu |
| `kardus` | kardus ringan |
| `drum` | drum besi |
| `ban` | tumpukan tiga ban bekas |
| `meja` | meja kayu |
| `tenda` | tenda lipat 3 x 3 m |
| `gerobak` | gerobak jualan dengan atap dan tulisan |
| `papan` | papan bertulisan di dua sisi: "teks" |
| `spanduk` | spanduk melintang di atas jalan: "teks" |
| `lampu` | lampu sorot bertiang, menerangi sekitarnya waktu senja dan malam |
| `balon` | balon bertali |
| `bangku` | bangku taman (salinan benda kampus) |
| `tong_sampah` | tiga tong sampah pilah (salinan benda kampus) |
| `tong_besar` | tong sampah beroda besar (salinan benda kampus) |
| `dilarang_parkir` | rambu dilarang parkir (salinan benda kampus) |
| `lampu_taman` | lampu taman bertiang hitam (salinan benda kampus) |
| `rak_sepeda` | rak dengan sepeda (salinan benda kampus) |
| `meja_piknik` | meja piknik dengan bangkunya (salinan benda kampus) |
| `meja_batu` | meja dan bangku batu (salinan benda kampus) |
| `pagar_besi` | pagar besi putih pendek (salinan benda kampus) |
| `tanaman` | tanaman lidah buaya besar (salinan benda kampus) |
| `bola_kaki` | bola sepak |

Genangan dan air memantulkan mobil dan pohonnya. `{ "benda": "genangan", "licin": true }` membuat bannya benar-benar licin.

## Membuat sendiri dari bentuk

Simpan sekali di `cetakan` (bagian paling atas naskah), pakai berkali-kali:

```
"cetakan": { "warung": { "berat": 200, "bagian": [
  { "bentuk": "kotak", "ukuran": [2, 1.5, 2], "warna": "cokelat" },
  { "bentuk": "limas", "ukuran": [2.4, 2, 0.8], "di": [0, 0, 2], "warna": "merah" },
  { "bentuk": "tulisan", "teks": "KOPI", "ukuran": [0, 1.4, 0.5], "di": [1.02, 0, 0.3] } ] } },
"adegan": [{ "benda": [{ "benda": "warung", "di": "budi", "maju": 24, "kiri": -5 }], ... }]
```

`bentuk`: `kotak`, `tabung`, `bola`, `limas`, `kerucut`, `cincin`, `bidang`, `tulisan`, `gambar`. `di` = [ke depan, ke kiri, tinggi alasnya]. Tulisan dan gambar menghadap ke depan; `"putar": 180` di bagiannya membuatnya menghadap ke belakang. Boleh ditambah `putar`, `tembus` (0 sampai 1, kaca), `kasar` (0 = mengilap), `logam`, `nyala` (bercahaya), `lampu` (menerangi sekitar waktu malam, radius meter).

## Model dan salinan

- Model 3D: `{ "file": "model/patung.glb", "ukuran": [1, 1, 2], "di": "rektorat" }`. Di terminal boleh berkas di komputer (dihitung dari letak naskahnya); di browser pakai alamat https. Muka depan modelnya +Z. Tanpa `ukuran`, modelnya ditembus mobil. Pakai model yang boleh dipakai bebas.
- Gambar: bagian `{ "bentuk": "gambar", "gambar": "poster.png", "ukuran": [0, 2, 1] }`.
- Menyalin benda yang sudah ada di kampus: `{ "salin": [x, y], "di": "budi" }`, yaitu koordinat benda aslinya. Daftarnya di `maps/telyu/data/jalur/mobil/benda.json`.

Kembali ke [panduan utama](../PANDUAN.md).
