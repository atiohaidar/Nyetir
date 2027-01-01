# Studio film Nyetir: panduan untuk AI

Kamu menulis satu naskah JSON. Studio menjalankan mobilnya dengan fisika game, memotretnya, lalu mengekspornya jadi MP4. Halaman ini cukup untuk kebanyakan film. Rinciannya dibuka kalau perlu saja:

| butuh | baca |
| --- | --- |
| kamera bebas, angka bergerak, POV, fokus bangunan, miring, goyang | `film/rinci/kamera.md` |
| aksi, belok, pit, drift, langkah demi langkah, daftar warna | `film/rinci/gerak.md` |
| semua nama tempat | `film/rinci/tempat.md` |
| malam, hujan, kabut, hitam putih, kecerahan | `film/rinci/suasana.md` |
| becek, peti, papan, benda buatan sendiri, model .glb | `film/rinci/benda.md` |
| di browser lewat `FILM`, banyak film dan riwayatnya, semua cara mengubah sepotong | `film/rinci/alat.md` |

Alamat webnya https://atiohaidar.github.io/Nyetir/film.html. Tanpa repo ini, baca `film/rinci/alat.md` di alamat yang sama.

## Urutan kerja

1. Tulis naskah dari contoh di bawah.
2. `node alat/film.mjs periksa naskah.json` : laporan teks, beberapa detik. Betulkan `[SALAH]` dan `[PENTING]`; `[RINGAN]` boleh dibiarkan.
3. `node alat/film.mjs lihat naskah.json` : gambar contoh tiap shot. Letak berkasnya ditulis di akhir laporan. **Buka dan lihat gambarnya.** Mobilnya kelihatan? Ceritanya jelas?
4. Belum pas? **Ubah sepotong, jangan menulis ulang semuanya:**
   `node alat/film.mjs lihat naskah.json 0.1.kamera=samping 0.1.tinggi=[1,6]`
   Berkas naskahnya langsung ditimpa dengan perubahannya, dan hanya shot yang berubah yang dipotret.
5. `node alat/film.mjs pratinjau naskah.json` : video cepat, mutunya kasar.
6. `node alat/film.mjs ekspor naskah.json` : versi bagus. Lama, jadi sekali saja, di akhir.

Alamat untuk mengubah: `adegan.shot.isian=nilai`, nomornya mulai dari 0. Salah ubah: `node alat/film.mjs mundur naskah.json`. Contoh: `0.1.detik=4`, `0.waktu=malam`, `0.raka.laju=70`, `raka.warna=biru`, `0.1.sudut=` (hapus), `'0.1+={"kamera":"atas","detik":2}'` (shot baru sesudah 0.1).

## Contoh

```json
{
  "judul": "Kejaran",
  "ukuran": "tegak",
  "musik": "tegang",
  "waktu": "sore",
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
        { "kamera": "belakang", "lihat": ["polisi", "raka"], "detik": 4, "teks": { "polisi": "Berhenti!" } },
        { "kamera": "bebas", "pusat": "raka", "sudut": [150, 210], "jarak": 9, "tinggi": [1, 5], "detik": 3 }
      ]
    }
  ]
}
```

Lebih panjang: `film/contoh-kejaran.json`, `film/contoh-sahabat.json`, `film/contoh-malam.json`, `film/contoh-becek.json`.

## Isinya

- **Paling atas**: `judul`, `ukuran` (`tegak`, `datar`, `kotak`), `musik` (`tegang`, `santai`, `sedih`, `megah`, `tanpa`), `waktu` (`terang`, `sore`, `senja`, `malam`), `hujan` dan `kabut` (0 sampai 1), `filter` (`hitam_putih`, `film_lama`, `dingin`, `hangat`, `dramatis`), `sinema` (pita hitam), `benda`. Semuanya boleh kosong.
- **pemain**: siapa naik apa. Mobil: `ertiga`, `avanza`, `motor`, `truk`, `patroli`, `patroli_ertiga`. Warna: nama biasa (merah, biru, kuning) atau `"#1746a2"`.
- **adegan**: satu tempat, satu kejadian. Mobilnya mulai dari awal lagi di tiap adegan. `waktu`, `hujan`, `kabut`, `filter`, dan `benda` boleh per adegan.
- **shot**: potongan kamera berurutan, 2 sampai 5 detik paling enak. Waktu adegan terus berjalan antar shot.

**gerak**, satu untuk tiap pemain:

| mau | tulis |
| --- | --- |
| pergi | `{ "dari": "rektorat", "ke": "danau", "laju": 40 }` |
| diam | `{ "dari": "danau", "diam": true }` |
| mengikuti, mengejar | `{ "ikuti": "budi", "jarak": 7 }`, `{ "kejar": "budi", "jarak": 5 }` |
| berdampingan | `{ "ikuti": "budi", "posisi": "kiri" }` |
| mulai lebih jauh di rutenya | tambah `"maju": 30` |
| kejadian | tambah `"aksi": [{ "detik": 3, "lakukan": "rem_mendadak" }]` |

Aksi: `berhenti`, `rem_mendadak`, `jalan`, `laju`, `belok`, `ke`, `putar_balik`, `geser`, `drift`, `donat`, `klakson`, `sirine`; untuk yang mengejar juga `pepet`, `tabrak`, `pit`, `hadang`.

**Tempat** yang enak: `boulevard` ke `rektorat` (lebar), `tult` ke `rektorat` (kencang), `danau` (tenang), `gku`, `masjid`, `gsg` dan `parkiran_motor` (lapang, untuk drift). Yang lain di tempat.md.

**kamera**: `belakang`, `depan`, `samping`, `rendah`, `roda`, `kap`, `drone`, `udara`, `atas`, `putar`, `pinggir`, `orang` (mata orang di pinggir jalan; `"gerak": "jalan"` atau `"lari"`), `derek`, `berdua`, `bebas`. Bawaannya sudah natural seperti drone.

Isian shot: `lihat` (pemain, tempat, atau dua sekaligus), `detik`, `jarak`, `tinggi`, `sisi`, `sudut`, `fov`, `lambat` (0.4 = gerak lambat), `goyang`, `miring`, `bingkai` (`kiri`, `kanan`), `halus` (`"kaku"` = nempel di mobil), `judul`, `teks`, `transisi` (`"pudar"`).

**Angka di shot boleh bergerak**: `"tinggi": [1, 12]` naik selama shot, `"lambat": [1, 0.2, 1]` melambat di tengah.

**Becek**: `"benda": [{ "benda": "genangan", "di": "raka", "maju": 20 }]` di adegannya. Tambah `"hujan": 0.6` kalau mau hujan. Benda lain, juga buatan sendiri, bisa ditaruh dan dibidik kamera dengan namanya: benda.md.

## Kalau bermasalah

| masalah | obatnya |
| --- | --- |
| mobil tertutup pohon | ganti `sisi`, atau kamera `belakang`, `rendah`, `udara` |
| aksi tidak terjadi | pemicunya terlalu jauh: kecilkan `detik`, tambah `maju` |
| dua mobil tidak muat | kecilkan `jarak` di gerak, atau pakai `udara` |
| mobil sudah lewat waktu shot mulai | kurangi `maju`, atau mulai adegan baru |
| menabrak benda tambahan | sopir tidak menghindarinya; geser dengan `"kiri": 4` |

Mobilnya taat fisika: tidak bisa menembus tembok atau berhenti seketika. Yang mustahil ditolak, dan laporannya menulis alasan serta sarannya. Jangan memakai pelat nomor orang sungguhan.
