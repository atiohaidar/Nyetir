# Menjalankan studionya

**Di browser (tanpa memasang apa pun).** Buka `film.html`, lalu lewat konsol atau alat yang bisa menjalankan JavaScript di halaman:

```js
await FILM.periksa(naskah)                    // { lolos, bisa, masalah, ringkas, teks }   baca .ringkas; .teks = lengkap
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

## Mengubah sepotong

Terminal: tulis perubahannya sesudah nama berkas, di perintah apa pun. Berkasnya ikut tersimpan, dan `lihat` hanya memotret shot yang berubah.

```
node alat/film.mjs lihat naskahku.json 1.0.kamera=orang 1.0.tinggi=[1,8]
```

Browser: `FILM.ubah('1.0.kamera=orang')`, lalu `await FILM.lihat(undefined, { shot: '1.0' })`.

| tulis | artinya |
| --- | --- |
| `judul=Pulang` | bagian paling atas |
| `budi.warna=merah` | pemain |
| `1.waktu=malam` | adegan 1 |
| `1.budi.laju=60` | gerak budi di adegan 1 |
| `1.benda.0.maju=40` | benda pertama di adegan 1 |
| `1.0.kamera=orang` | shot 0 di adegan 1 |
| `1.0.sudut=` | menghapus satu isian |
| `1.0=` | membuang shot 1.0 |
| `1.0+={"kamera":"atas"}` | shot baru sesudah 1.0 |
| `1+={"kamera":"atas"}` | shot baru di akhir adegan 1 |
| `+={"gerak":{},"shot":[]}` | adegan baru di akhir |

Salah mengubah? Versi sebelumnya selalu disimpan.

Terminal: `node alat/film.mjs riwayat naskahku.json`, lalu `node alat/film.mjs mundur naskahku.json 2` (tanpa nomor = versi terakhir). Browser: lihat di bawah.

Nomor adegan dan shot mulai dari 0. Kalau isinya memakai spasi atau kurung kurawal, apit dengan kutip satu: `'1.0.teks=Ayo cepat!'`.

## Banyak film, riwayat, dan berkas

Di browser, tiap film tersimpan sendiri di browser itu, lengkap dengan riwayat dan video terakhirnya. Mulai film yang benar-benar baru dengan `FILM.baru`, supaya tidak tercampur dengan film yang sedang dibuka.

```js
await FILM.daftar()          // [{ id, nama, diubah, versi, sekarang }]
await FILM.baru(naskah)      // film baru, langsung dibuka
await FILM.buka('Kejaran')   // melanjutkan film lama, dengan nama atau id
await FILM.riwayat()         // [{ no, kapan, kenapa, berubah }]
await FILM.kembali(2)        // memakai lagi versi nomor 2
FILM.berkas()                // teks naskah untuk disimpan atau diberikan ke AI lain
```

**Diberi berkas naskah oleh orang atau AI lain?** Berkasnya naskah biasa, jadi langsung bisa dijalankan: `node alat/film.mjs lihat berkas.json`, atau `await FILM.baru(isiBerkas)` lalu `await FILM.lihat()`. Model dan gambar yang ditulis sebagai letak berkas di komputer tidak ikut terbawa; pakai alamat https kalau filmnya mau dibagikan.

Kembali ke [panduan utama](../PANDUAN.md).
