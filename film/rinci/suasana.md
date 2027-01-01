# Suasana: waktu, cuaca, warna

`"waktu": "malam"` di bagian paling atas berlaku untuk seluruh film. Di dalam satu adegan, `"waktu"` hanya untuk adegan itu: `{ "waktu": "sore", "gerak": {...}, "shot": [...] }`.

| waktu | hasilnya |
| --- | --- |
| `terang` | pagi cerah (bawaan) |
| `sore` | matahari jingga, bayangan hangat |
| `senja` | langit jingga ke ungu, lampu mulai menyala |
| `malam` | bulan dan bintang; lampu jalan, jendela gedung, dan lampu mobil menyala. Lampu rem dan strobo polisi memantul di jalan |

Lampu mobil menyala sendiri, tidak perlu ditulis. Di malam hari, warna mobil terang (putih, kuning, perak) paling terbaca, dan `depan`, `belakang`, serta `drone` paling bagus. Arah mataharinya tetap, jadi panjang bayangannya sama di semua waktu.

## Hujan dan kabut

`"hujan": 0.6` dan `"kabut": 0.4`, dari 0 sampai 1, di bagian paling atas naskah atau di satu adegan. Bisa digabung dengan `waktu` apa pun. Hujan menutup matahari, membasahi aspal, dan berbunyi, tetapi tidak membuat bannya licin. Untuk becek dan licin, tambahkan `genangan` (lihat benda.md).

## Warna gambar

`"filter": "hitam_putih"`. Pilihannya: `asli`, `hitam_putih`, `film_lama`, `dingin`, `hangat`, `dramatis`.

Atau atur sendiri: `kecerahan`, `kontras`, `jenuh` (1 = asli), `hangat` (-1 biru sampai 1 jingga), `vinyet` (pinggirnya gelap, 0 sampai 1). Semua boleh ditulis di film, adegan, atau shot; yang paling dalam yang menang. Di sini pun angka boleh bergerak: `"kecerahan": [0.1, 1]` = terang perlahan.

Kembali ke [panduan utama](../PANDUAN.md).
