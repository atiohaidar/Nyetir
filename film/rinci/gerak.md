# Gerak: pemain, tujuan, dan kejadian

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

### Mengatur sendiri langkahnya

- **Langkah demi langkah**, "lurus 30 meter, belok kanan": `{ "dari": "gsg", "langkah": [{ "lurus": 30 }, { "belok": "kanan", "derajat": 90, "radius": 9 }, { "berhenti": 2 }, { "mundur": 5 }] }`
- **Jalur sendiri**: `{ "jalur": [[-503, -252], [-503, -330]], "laju": 40 }`
- **Setir dan pedal**: `{ "dari": "gsg", "kendali": [{ "detik": 0, "gas": 1, "setir": 0 }, { "detik": 2, "gas": 1, "setir": -0.6, "tangan": true }] }` (gas dan rem 0 sampai 1; setir -1 sampai 1)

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

Kembali ke [panduan utama](../PANDUAN.md).
