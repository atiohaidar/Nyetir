# Studio film Nyetir: panduan untuk AI

Kamu menulis satu naskah JSON. Studio menjalankan mobilnya dengan fisika yang sama seperti game, memotretnya, lalu mengekspornya jadi MP4. Alamatnya: https://atiohaidar.github.io/Nyetir/film.html

## Urutan kerja (jangan dilompati)

1. **Tulis naskah.** Mulai dari contoh di bawah, lalu ubah.
2. **Periksa.** Hasilnya teks, selesai dalam hitungan detik setelah kampusnya termuat. Betulkan semua `[SALAH]` dan `[PENTING]`; `[RINGAN]` boleh dibiarkan kalau memang itu maumu. Langkah ini belum tahu pohon dan atap, jadi mobil yang tertutup baru ketahuan di langkah 3.
3. **Lihat gambar.** Hasilnya lembar berisi 3 gambar tiap shot (awal, tengah, akhir). Lihat gambarnya. Mobilnya kelihatan? Tertutup pohon? Ceritanya jelas? Kalau belum pas, ubah naskahnya dan ulangi dari langkah 2.
4. **Video cepat.** MP4 kecil dan kasar, untuk menilai gerak, tempo, dan suaranya. Masih boleh bolak-balik merevisi di sini.
5. **Ekspor versi bagus.** Mutu Ultra, ukuran penuh. Hanya kalau semuanya sudah pas, karena ini yang lama.

Kalau kamu tidak bisa melihat gambar, pakai laporan teksnya: di situ tertulis mobil mana yang terlihat, di sisi mana, sebesar apa, tertutup atau tidak, dan kejadian apa di detik berapa.

## Cara menjalankan

**Di browser (tanpa memasang apa pun).** Buka `film.html`, lalu lewat konsol atau alat yang bisa menjalankan JavaScript di halaman:

```js
await FILM.periksa(naskah)                    // { lolos, bisa, masalah, teks }   baca .teks
await FILM.lihat(naskah)                      // sama, ditambah .lembar = daftar gambar data:image/jpeg
await FILM.lihat(naskah, { shot: '1.0' })     // satu shot saja, lebih cepat dan lebih besar. '1' = semua shot di adegan 1
await FILM.lihat(naskah, { shot: '1.0', gambar: 6 })  // 6 gambar untuk satu shot, untuk melihat kejadiannya
await FILM.pratinjau(naskah)                  // video cepat. Hasilnya di FILM.video.url dan tombol Unduh
FILM.ekspor(naskah)                           // versi bagus. Halamannya dimuat ulang dulu supaya mutunya Ultra, lalu lanjut sendiri
```

`naskah` boleh teks atau objek. Tanpa naskah, yang dipakai adalah isi kotak di halaman. Jangan menunggu `FILM.ekspor` dengan `await`, karena halamannya dimuat ulang: baca `document.body.dataset.status` sampai `selesai`. Kalau alatmu memotong perintah yang lama, panggil tanpa `await`, lalu baca `document.body.dataset.status` sampai isinya `siap`, `selesai`, `perlu dibetulkan`, atau `gagal`; hasilnya ada di `FILM.laporan`, `FILM.lembar`, dan `FILM.video`.

Kalau kamu hanya bisa mengeklik: isi kotak naskah, tekan **Periksa**, **Lihat gambar**, **Video cepat**, lalu **Ekspor versi bagus**. Laporannya tampil di halaman.

**Di terminal (repo ini sudah ada di komputer, perlu Node dan Playwright).**

```
node alat/film.mjs periksa naskahku.json
node alat/film.mjs lihat   naskahku.json --keluar hasil/
node alat/film.mjs lihat   naskahku.json --keluar hasil/ --shot 1.0 --gambar 6
node alat/film.mjs pratinjau naskahku.json --keluar hasil/
node alat/film.mjs ekspor  naskahku.json --keluar hasil/
```

Gambarnya bernama `naskahku-lembar1.jpg`, `naskahku-lembar2.jpg`, atau `naskahku-1.0-lembar1.jpg` kalau memakai `--shot`. Angka di pojok tiap gambar adalah detik filmnya.

`periksa` tidak membuka browser sama sekali. Yang lain memakai Chrome tanpa jendela, dan tetap jalan tanpa kartu grafis, hanya lebih lama. `ekspor` mutu Ultra membutuhkan kartu grafis; tanpa itu hasilnya otomatis mutu Super setengah ukuran, dan keterangannya ditulis di akhir. Jalankan `pratinjau` dan `ekspor` di latar belakang kalau alatmu punya batas waktu.

## Contoh paling kecil

```json
{
  "judul": "Kejaran",
  "ukuran": "tegak",
  "musik": "tegang",
  "pemain": {
    "raka": { "mobil": "avanza", "warna": "merah" },
    "polisi": { "mobil": "patroli" }
  },
  "adegan": [
    {
      "gerak": {
        "raka": { "dari": "boulevard", "ke": "danau", "laju": 60 },
        "polisi": { "kejar": "raka", "jarak": 6 }
      },
      "shot": [
        { "kamera": "rendah", "lihat": "raka", "detik": 3, "judul": "KEJARAN" },
        { "kamera": "belakang", "lihat": ["polisi", "raka"], "detik": 4, "teks": { "polisi": "Berhenti!" } }
      ]
    }
  ]
}
```

Contoh yang lebih panjang: `film/contoh-kejaran.json`, `film/contoh-sahabat.json`, dan `film/contoh-malam.json` (drone, senja, malam).

## Susunannya

- **pemain**: siapa saja, mobilnya apa, warnanya apa. Berlaku untuk seluruh film.
- **adegan**: satu tempat dan satu kejadian. Semua mobil mulai dari awal lagi di tiap adegan.
- **gerak**: di dalam adegan, tiap pemain melakukan apa.
- **shot**: potongan kamera, diputar berurutan. Waktu di dalam adegan terus berjalan dari satu shot ke shot berikutnya. Panjang adegan = jumlah `detik` semua shot-nya.

Pilihan paling atas: `judul`, `ukuran` (`tegak` 1080x1920, `datar` 1920x1080, `kotak` 1080x1080), `musik` (`tegang`, `santai`, `sedih`, `megah`, `tanpa`), `fps` (30), `sinema` (`true` = pita hitam bioskop), `halus` (rasa kamera, lihat bagian shot), `waktu` (`terang`, `sore`, `senja`, `malam`).

### waktu: sore, senja, malam

`"waktu": "malam"` di bagian paling atas berlaku untuk seluruh film. Di dalam satu adegan, `"waktu"` hanya untuk adegan itu: `{ "waktu": "sore", "gerak": {...}, "shot": [...] }`.

| waktu | hasilnya |
| --- | --- |
| `terang` | pagi cerah (bawaan) |
| `sore` | matahari jingga, bayangan hangat |
| `senja` | langit jingga ke ungu, lampu mulai menyala |
| `malam` | bulan dan bintang; lampu jalan, jendela gedung, dan lampu mobil menyala. Lampu rem dan strobo polisi memantul di jalan |

Lampu mobil menyala sendiri, tidak perlu ditulis. Di malam hari, warna mobil terang (putih, kuning, perak) paling terbaca, dan `depan`, `belakang`, serta `drone` paling bagus. Arah mataharinya tetap, jadi panjang bayangannya sama di semua waktu.

### pemain

`"budi": { "mobil": "avanza", "warna": "biru" }`

| mobil | isinya |
| --- | --- |
| `ertiga`, `avanza` | mobil biasa |
| `motor` | motor sport dengan pengendaranya |
| `truk` | truk peti kemas, 11 m, paling kencang 60 km/jam. Warna petinya: `"peti": "biru"` |
| `patroli`, `patroli_ertiga` | mobil polisi hitam, strobo biru |

Warna: putih, hitam, abu, perak, merah, marun, biru, biru_muda, navy, hijau, hijau_muda, toska, kuning, emas, oranye, cokelat, krem, ungu, pink, atau kode seperti `"#1746a2"`. Paling banyak 12 kendaraan, 3 di antaranya truk. Jangan memakai pelat nomor orang sungguhan.

### gerak: pilih satu untuk tiap pemain

| mau apa | tulis |
| --- | --- |
| pergi dari A ke B | `{ "dari": "rektorat", "ke": "danau", "laju": 40 }` |
| lewat tempat tertentu | tambah `"lewat": ["gku"]` |
| diam dulu, lalu jalan | `{ "dari": "danau", "ke": "gku", "diam": true, "aksi": [{ "detik": 3, "lakukan": "jalan" }] }` |
| diam | `{ "dari": "danau", "diam": true, "hadap": "barat" }` |
| mengikuti dengan santai | `{ "ikuti": "budi", "jarak": 7 }` |
| mengejar | `{ "kejar": "budi", "jarak": 5 }` (polisi otomatis menyalakan sirine) |
| berdampingan | `{ "ikuti": "budi", "posisi": "kiri" }` (kiri, kanan, belakang, depan) |
| dua mobil diam di satu tempat | yang kedua `{ "dari": "danau", "maju": 8, "diam": true }` |

Tambahan: `laju` (km/jam), `gaya` (`santai`, `normal`, `ngebut`), `mulai` (detik mulai jalan), `maju` (mulai sekian meter lebih jauh di rutenya, supaya mobilnya sudah dekat ketika adegan dimulai).

Mobil yang punya `ke` sudah melaju sejak awal adegan. Mobil yang mengikuti otomatis mulai di belakang sasarannya, jadi tidak perlu `dari`.

### aksi: kejadian di tengah jalan

Di dalam gerak: `"aksi": [ { kapan, "lakukan": "..." } ]`.

Kapan, pilih satu: `"detik": 3` (detik adegan), `"meter": 40` (setelah jalan 40 m), `"di": "gku"` atau `"di": [-503, -330]` (ketika sampai di situ), `"dekat": "budi", "jarak": 10` (ketika sudah sedekat itu).

| lakukan | artinya | tambahan |
| --- | --- | --- |
| `berhenti` | berhenti halus | `selama` (detik; tanpa ini berhenti terus) |
| `rem_mendadak` | rem sekuatnya | `selama` |
| `jalan` | jalan lagi | |
| `laju` | ganti kecepatan | `"laju": 60` |
| `belok` | ambil jalan ke kiri atau kanan di tempat itu | `arah` |
| `ke` | ganti tujuan | `"ke": "danau"` |
| `putar_balik` | putar balik | `ke` |
| `geser` | pindah ke kiri atau kanan jalan | `arah`, `sejauh` (meter) |
| `drift`, `donat` | buang buntut, berputar di tempat | `arah`, `selama` |
| `pepet`, `tabrak`, `pit`, `hadang` | hanya untuk yang `kejar` atau `ikuti`: menempel di samping, menabrak dari belakang, menyenggol sampai melintir, menyalip lalu melintang di depan | `arah` |
| `klakson`, `sirine` | klakson, strobo | `selama`, `nyala` |

Contoh: `{ "dari": "rektorat", "ke": "danau", "aksi": [{ "detik": 3, "lakukan": "belok", "arah": "kanan" }] }`

Baris `detik 3.9: budi belok kanan` berarti beloknya berhasil. Kalau simpangnya tidak ada, laporan menulis "tidak jadi belok" dan angka yang harus kamu pasang. "menikung ke kiri 67 derajat" di baris shot hanya arah mobilnya selama shot itu, termasuk mengikuti jalan yang melengkung.

**Mau adegan tertangkap?** Setelah `hadang` atau `pit`, sopir yang dikejar tetap berusaha jalan. Suruh ia menyerah: `{ "detik": 4, "lakukan": "rem_mendadak" }` di gerak yang dikejar. Jangan diberi `selama`, karena sesudah itu ia jalan lagi.

### shot: kamera

`{ "kamera": "samping", "lihat": "budi", "detik": 4 }`

| kamera | hasilnya | cocok untuk |
| --- | --- | --- |
| `belakang` | mengikuti dari belakang | kejaran |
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

### Tempat

Di kampus Telkom University. Utara ke TULT, selatan ke gerbang depan.

| nama | tempatnya |
| --- | --- |
| `tult` | Simpang di depan TULT |
| `parkiran_tult` | Parkiran TULT, sempit |
| `lingkar_tult` | Jalan melingkar di TULT |
| `jalan_utara` | Jalan utara, dari TULT ke Convention Hall |
| `asrama` | Jalan asrama putra, lurus 200 m |
| `convention_hall` | Convention Hall |
| `feb` | Fakultas Ekonomi dan Bisnis |
| `fik` | Fakultas Industri Kreatif |
| `danau_utara` | Jalan taman di utara parkiran besar |
| `parkiran_besar` | Parkiran besar di depan GKU |
| `gku` | Gedung Kuliah Umum |
| `asrama_putri` | Jalan asrama putri |
| `danau` | Jalan dekat danau dan GKU |
| `rektorat` | Rektorat (Gedung Bangkit) |
| `simpang_rektorat` | Bundaran kecil di timur rektorat |
| `boulevard` | Boulevard gerbang depan |
| `gerbang_depan` | Jalan dekat gerbang depan |
| `fit` | Fakultas Ilmu Terapan |
| `lapangan` | Jalan utama di barat lapangan |
| `gerbang_tengah` | Simpang jalan lapangan dan lingkar |
| `masjid` | Masjid Syamsul Ulum |
| `parkiran_motor` | Lapangan parkir luas dekat masjid (enak untuk drift) |
| `gsg` | Halaman GSG, lapang (enak untuk drift) |
| `parkiran_rektorat` | Parkiran di selatan rektorat |
| `informatika` | Jalan lingkar selatan, Fakultas Informatika |
| `kedokteran` | Fakultas Kedokteran, sisi barat lingkar |
| `jalan_barat` | Jalan utama barat, panjang dan lurus |
| `simpang_barat` | Simpang barat |

Arah (`hadap`): utara, timur, selatan, barat, atau nama tempat.

Jalan yang enak: `boulevard` ke `rektorat` (lebar, pohon palem), `tult` ke `rektorat` (paling kencang, sampai 80 km/jam), `parkiran_motor` dan `gsg` (lapang, untuk drift dan donat), `danau` (tenang, untuk cerita).

## Kalau mau mengatur lebih jauh

Semua tempat boleh diganti koordinat `[x, y]` dalam meter: x makin besar ke utara, y makin besar ke barat. Laporan menulis koordinat awal dan akhir tiap mobil.

- **Langkah demi langkah**, "lurus 30 meter, belok kanan": `{ "dari": "gsg", "langkah": [{ "lurus": 30 }, { "belok": "kanan", "derajat": 90, "radius": 9 }, { "berhenti": 2 }, { "mundur": 5 }] }`
- **Jalur sendiri**: `{ "jalur": [[-503, -252], [-503, -330]], "laju": 40 }`
- **Setir dan pedal**: `{ "dari": "gsg", "kendali": [{ "detik": 0, "gas": 1, "setir": 0 }, { "detik": 2, "gas": 1, "setir": -0.6, "tangan": true }] }` (gas dan rem 0 sampai 1; setir -1 sampai 1)
- **Kamera diam**: `{ "kamera": "diam", "mata": [-500, -330, 2], "lihat": "budi" }` (x, y, tinggi)
- **Kamera bergerak bebas**: `{ "kunci": [{ "detik": 0, "mata": [-6, 0, 2] }, { "detik": 4, "mata": [-3, 2, 1] }], "relatif": "budi", "lihat": "budi" }`. Kameranya lewat mulus di tiap titik tanpa berhenti. Dengan `relatif`, angkanya meter dari mobil: depan, kiri, atas. Tanpa itu, koordinat kampus.

## Fisikanya sungguhan

Mobil tidak bisa menembus tembok, berbelok tajam sambil ngebut, atau berhenti seketika. Yang kamu tulis adalah keinginan sopirnya. Kalau tidak bisa terjadi, laporan menulis alasannya dan sarannya. Tabrakan yang disengaja ditandai `(sengaja)`; yang tidak disengaja masuk daftar masalah.

Yang sering terjadi:

| masalah | obatnya |
| --- | --- |
| mobil tertutup pohon (di atas 70% jadi masalah, di bawah 30% biasanya masih bagus) | ganti `sisi`, atau kamera `belakang`, `rendah`, `udara` |
| aksi tidak pernah terjadi | pemicunya terlalu jauh; pakai `detik` lebih kecil, tambah `maju`, atau panjangkan shot |
| dua mobil tidak muat di layar | kecilkan `jarak`, atau pakai `udara` |
| mobil sudah lewat ketika shot mulai | waktunya terus berjalan antar shot; kurangi `maju` atau mulai adegan baru |
| truk menyenggol | pakai jalan besar: `boulevard`, `rektorat`, `jalan_barat`, `gerbang_depan` |
