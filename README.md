# Nyetir

Belajar nyetir dan parkir di Telkom University, langsung di browser. Kendaraannya Suzuki Ertiga matic, Toyota Avanza matic, atau motor Suzuki GSX-R150, tempatnya parkiran TULT dan jalan di sekitarnya.

**Main:** https://atiohaidar.github.io/Nyetir/

Yang pertama muncul pilihan kendaraan: Ertiga, Avanza, motor, atau truk kontainer. Sesudah itu layar depannya satu foto besar kendaraan itu dengan empat kotak di bawahnya: **Jalan-jalan**, **Belajar nyetir**, **Balapan**, dan **Main bareng**. Tekan kotaknya (atau panah kiri dan kanan) untuk pindah, lalu tekan tombol merahnya atau kotaknya sekali lagi untuk mulai. Dengan truk cuma Belajar nyetir dan Jalan-jalan. Pengaturan (gambar, pelat, suara, garis bantu, pindah gigi, remote) terpisah. Tombol kembali di browser juga jalan: selagi menyetir ia membuka Menu dulu.

### Mobil

Tekan salah satu kartunya di layar pertama. Yang terakhir dipilih ditandai, dan dipakai di Balapan, Belajar, dan Bebas. Menggantinya lewat **Ganti** di layar depan, **Ganti mobil** di menu jeda, atau lembar Main bareng. Catatan waktu balapannya terpisah.

| Mobil | Roda yang diputar mesin | Rasanya |
| --- | --- | --- |
| Suzuki Ertiga, perak | Depan | Digas penuh di tikungan melebar. Gas menarik mobil lurus lagi |
| Toyota Avanza 1.3 G, hitam | Belakang | Digas penuh di tikungan yang pelan, ban belakangnya bisa selip. Asap dan jejak bannya di belakang. Di rumput, jangan gas penuh sambil belok |
| Suzuki GSX-R150 | Belakang | Rebah di tikungan, lebih gesit dari mobil, dan jatuh kalau ban meluncur menyamping atau menabrak keras. S mengerem depan dan belakang, Spasi rem belakang saja, mundurnya didorong kaki. W + ↑ dari diam bisa wheelie: ditahan terus sampai terjengkang, lepas gas atau Spasi menurunkannya |

Di main bareng tiap orang boleh memakai mobil yang berbeda, dan terlihat sesuai mobilnya. Lawan bot selalu memakai Ertiga.

Suara mesin dan stater Avanza dibuat dari rekaman mobil aslinya (`alat/suara-avanza.py`). Rekamannya sendiri tidak ada di repo. Putaran di atas 4050 rpm dan mesin yang memikul beban tidak terekam, jadi itu perkiraan.

Motor punya latihannya sendiri (`js/latihan-motor.js`): gas dan rem, rem mendadak, keliling menara, slalom, angka 8, putar balik, dan menikung. Di balapan, lawannya campuran Ertiga dan Avanza, dan sekitar sepertiga balapan salah satunya motor. Sekarang motor belum jadi lawan balapan (`PELUANG_MOTOR` di `js/balap.js`). Di Main bareng, campurannya dihitung dari nomor balapan supaya sama di semua layar.

Suara motor dibuat dari satu rekaman jalan yang mesinnya bercampur angin (`alat/suara-motor.py`). Keduanya diukur terpisah lalu dibuat ulang, jadi `aset/suara/motor/angin.mp3` berdiri sendiri dan kerasnya mengikuti laju. Putaran di bawah 5600 rpm dan gas dilepas tidak terekam, jadi itu perkiraan.

| Berkas | Isi |
| --- | --- |
| `js/kendaraan.js` | Ukuran, mesin, ban, dan berat tiap mobil |
| `js/rupa.js` | Bentuk, cat, letak roda dan setir, dan kaca spion tiap mobil |
| `js/ertiga.js` | Pemuat dan penggambar mobil pemain, dipakai kedua mobil |
| `alat/avanza/` | Pembuat bentuk Avanza: `bodi.py`, `kabin.py`, dan `roda.py` (Python dengan `bpy` dan `numpy`) menulis ke satu folder, lalu `node alat/avanza/berkas.mjs <folder>` dan `node alat/lawan.mjs avanza`. `lampu.py` menggambar isi lampunya (`mobil/avanza-lampu*.webp`) dengan rumus |
| `alat/foto-mobil.mjs` | Memotret gambar mobil di layar pilihan (`aset/mobil/*.webp`, termasuk truk) dari bentuk yang dipakai di game. Jalankan lagi tiap bentuk atau cat mobil berubah: `node alat/foto-mobil.mjs avanza`, lalu `node alat/versi.mjs` (butuh `playwright`) |
| `aset/suara/avanza/` | Suara Avanza, baru diunduh kalau mobilnya dipilih |
| `aset/suara/motor/`, `alat/suara-motor.py` | Suara mesin motor dan angin helmnya, baru diunduh kalau motornya dipilih |
| `js/motor.js`, `alat/motor/` | Gambar motor dan pengendaranya, dan pembuat berkasnya (`mobil/motor-*.bin`, `mobil/lawan-motor.bin`) dari model 3D aslinya. Jaket pengendaranya hoodie dari foto (`aset/mobil/sablon.webp`); mengganti pengendaranya saja cukup dengan `alat/motor/jaket.mjs` |

### Belajar

| Kelompok | Latihan | Tempat |
| --- | --- | --- |
| Parkir | Parkir mundur | Petak parkiran TULT |
| | Parkir paralel | Tepi jalan asrama |
| Dasar | Jalan dan berhenti | Lajur barat parkiran |
| | Zigzag | Lajur kosong parkiran |
| | Keliling menara | Jalan lingkar |
| Kendali | Tangkap buntut | Halaman GSG |
| Manuver | Putar balik rem tangan | Halaman GSG |
| | J-turn | Halaman GSG |
| Drift | Donat | Halaman GSG |
| | Angka delapan | Halaman GSG |
| | Drift tikungan | Halaman GSG |
| | Parkir drift | Halaman GSG |

Yang namanya tampil tetapi tidak bisa dipilih belum dibuat.

Latihan Kendali, Manuver, dan Drift jalannya begini:

1. **Contoh dari atas** di layar Belajar: empat langkahnya, tombolnya, dan peringatannya.
2. **Contoh sungguhan** di tempatnya. Mobil yang sama melakukannya lewat rumus gerak yang sama, disetir sopir contoh. Bukan rekaman. Pedal, setir, rem tangan, dan giginya di layar ikut bergerak, dan langkah 2 dan 3 diperlambat. Jalurnya tergambar di aspal: putih = ban menggelinding, kuning = mobil meluncur menyamping. Lewati dengan `Enter`, `Spasi`, atau tombol Lewati.
3. **Peringatan** sebelum mencoba di dunia nyata. Yang pertama kali selalu melihatnya, juga kalau contohnya dilewati.
4. **Giliranmu**, dengan jalur contoh di aspal (ikut pilihan Garis bantu) dan petunjuk selagi menyetir. Ulangi tidak memutar contohnya lagi; **Lihat contoh** ada di Menu dan di kartu hasil.
5. **Ulasan**: jalurmu dan jalur contoh dihimpitkan di tempat manuvernya mulai, dengan angkamu di sebelah angka contohnya dan satu saran. Kalau menabrak pun sarannya tentang manuvernya.

Pandangan contoh dari belakang samping arah jalannya mobil. Di dua latihan yang maju, kiri di layar tetap kirinya sopir; di J-turn mobilnya mundur menghadap kamera, jadi terbalik sampai mobilnya berputar. Pandangan itu juga bisa dipakai waktu giliranmu (kamera Samping). Di Tangkap buntut kameranya mengikuti mobil, karena jalurnya panjang. Kalau perangkatmu diatur mengurangi gerakan, kameranya tidak pernah bergeser: ia diam, lalu berpindah ke tempat diam berikutnya tiap kira-kira 10 m.

Di laptop, setir penuh butuh huruf dan panah bareng. Putar balik rem tangan: `A` + `←` + `Spasi`. J-turn: `S` + `↓`, lalu `A` + `←`, lalu `W` + `↑`. Dengan stik game, dorong stiknya sampai penuh waktu petunjuknya bilang penuh. Di HP giginya dipindah selagi mobil masih jalan, jadi pilihan Injak rem dulu tidak berlaku di latihan itu.

| Berkas | Isi |
| --- | --- |
| `js/menu.js` | Pilihan mobil, layar depan, Belajar, dan Pengaturan, dengan peta dan contoh dari atas |
| `js/efek.js` | Efek menu waktu ditunjuk dan ditekan: bunyi, kilat, dan foto yang ikut mouse |
| `js/manuver.js` | Ketiga latihannya: tempat, sopir contoh, petunjuk, penilaian, dan saran. Tanpa gambar, jadi bisa diuji di Node |
| `js/drift.js` | Keempat latihan drift: tempat, sopir contoh per mobil, petunjuk, penilaian, dan saran |
| `js/basah.js` | Gambar aspal basahnya. Licinnya di `js/tanah.js` dan `js/tabrak.js` |
| `js/demo.js`, `js/demo-layar.js` | Contoh sungguhan: masukannya tiap langkah, gerak lambat, dan kameranya; lalu tulisan dan kendali yang bergerak di layar |
| `js/panduan.js` | Jalur contoh dan nomor langkahnya di aspal |
| `js/ulasan.js` | Gambar jalurmu dibanding contohnya di kartu hasil |

**Drift** disusun dari yang paling dasar, dan caranya mengikuti mobilnya:

- **Donat dan Angka delapan** hanya untuk Avanza. Ertiga berpenggerak depan: gasnya menarik mobil lurus lagi, jadi buntutnya tidak bisa ditahan di luar. Menunya bilang begitu, dan tombolnya menjadi Pakai Avanza.
  Mulainya dari diam: setir mentok, gas penuh, lalu setirnya dikembalikan begitu buntutnya keluar. Donat lulus kalau satu putaran penuh ditahan tanpa putus. Kerucutnya cuma penanda tengah, tersenggol tidak menggagalkan.
- **Drift tikungan** untuk keduanya. Avanza masuk 20 km/jam dan membuang buntutnya dengan gas. Ertiga masuk 30 km/jam, menarik rem tangan sebentar, lalu ditarik lurus roda depannya.
- **Parkir drift** untuk keduanya: gas penuh 20 meter, belok sambil menarik rem tangan, dan berhenti di petak menghadap balik. Aspalnya kering, petaknya 10 x 4,2 meter. Masuk pelan-pelan tidak dihitung: mobilnya harus berputar minimal 130 derajat sambil meluncur.

Tiga latihan pertama memakai aspal basah yang terlihat gelap dan mengilap. Di aspal kering mesin 1.500 cc tidak kuat menahan drift. Licinnya 0,55 kali aspal kering untuk semua ban, tanpa bantuan lain. Yang dihitung satu luncuran yang tidak putus. Kerucut yang tersenggol cuma menggagalkan di drift tikungan dan parkir drift. Ulasannya menambah sudut buntut sepanjang waktu dan tanda merah di tempat salahnya.

Dari dalam mobil, pandangannya tetap ke depan waktu mundur dan ketiga spionnya hidup. Spion kiri dan kanan juga tampil lebih besar di layar. Untuk melihat ke belakang di laptop, tahan `C`.

### Balapan

Tiga lawan bot di jalan kampus yang asli, dengan tiga tingkat: Santai, Sedang, dan Jago. Ini pilihan utama di layar depan. Kamu start paling depan, ketiga lawan di belakangmu.

Satu putaran, 3,4 km. Start di parkiran depan TULT: turun ke basemen, mengitari ruang liftnya, naik lagi lewat ramp di sebelahnya, lalu memutari TULT. Sesudah itu keliling kampus: jalan timur, jalan miring di depan gedung kuliah, jalan tengah, bundaran, boulevard gerbang, lalu jalan luar di selatan dan barat sampai kembali ke TULT. Tidak ada jalan yang dilewati dua kali, supaya mobil tidak pernah berpapasan.

Sebelum start ada kamera pembuka 4 detik: dari atas asrama menghadap TULT, lalu di hitungan 3 turun ke belakang barisan start dengan TULT di depannya dan nama di atas tiap mobil, di hitungan 2 menyusuri samping mobil lawan, dan tepat di hitungan 1 sudah di kamera yang kamu pilih. Suara mesin ikut jarak dan arah kamera itu. Hitungannya 5 detik waktu masuk dari layar depan. Balapan yang diulang (Balapan lagi, Mulai balapan lagi, atau `R` di kartu hasil) cuma 3 detik, langsung dari pandangan TULT di hitungan 3. Kalau perangkatmu diatur mengurangi gerakan, pembukanya dilewati.

Supaya ringan, waktu balapan motor dan mobil parkir tidak ada, dan daun pohonnya lebih sedikit.

Mobil lawan adalah Ertiga yang sama dengan yang bisa kamu pilih: mesin, ban, berat, dan remnya tidak ditambah apa-apa. Yang berbeda cuma sopirnya, yaitu seberapa dekat ke batas ban ia berani dan seberapa lambat ia mengerem. Di tingkat Santai dan Sedang, sopirnya sedikit lebih santai kalau jauh di depanmu dan sedikit lebih berani kalau tertinggal (paling banyak 12%), di tingkat Jago tidak sama sekali. Jago juga menyetir liar, lihat di bawah. Panah di aspal menunjukkan garis balapnya: hijau berarti gas, kuning berarti siap-siap, merah berarti rem (bentuknya ikut menjadi palang). Panahnya dihitung dari lajumu sendiri. `R` menaruh mobil lagi di lintasan tanpa mengulang balapan.

Di tingkat **Jago** lawannya liar (`js/liar.js`). Mobilnya tetap tidak ditambah apa-apa; yang berubah cuma cara menyetirnya. Mereka tidak memakai nyetir niat (`W` + `↑`), jadi kecepatannya tidak melebihi sebelum mereka liar:

- **PIT**: menempel di samping roda belakangmu, menyamakan laju, lalu membanting setir ke buntutmu.
- **Serempet**: sudah bersebelahan dan di sisi sana ada pohon, tiang, atau tembok, kamu didorong ke situ.
- **Seruduk**: di depan tikungan remnya diinjak belakangan, lalu pojok belakangmu ditabrak selagi kamu mengerem.
- **Tutup jalur**: yang di depan bergeser menghalangi yang mau menyalip.
- **J-turn dan putar balik rem tangan**: kalau terlempar menghadap ke belakang, mereka berputar sendiri dan lanjut balapan.

Mereka juga saling serang, jadi kadang yang melintir bukan kamu. Serangan baru mulai sesudah 90 m (keluar dari tikungan basemen), yang baru kena dibiarkan 7 detik, yang hampir berhenti dan motor tidak diserang. Angkanya di `LIAR` dan `SETEL`. Di Main bareng, bot Jago juga begitu.

| Berkas | Isi |
| --- | --- |
| `alat/sirkuit.mjs` | Membuat `js/sirkuit.js`: lebar jalan, garis balap, dan letak pembatas, dihitung dari peta tabrakan |
| `js/bot.js` | Sopir lawan |
| `js/patroli.js` | Mobil patroli di jalan bebas: keliling, melihat, mengejar, busted, dan lolos |
| `js/strobo.js` | Strobo dan tulisan mobil patroli |
| `js/patroli-mata.js` | Mata patroli: titik rintangan di sekitarnya, dan pencari jalan di peta jalan |
| `js/jalan-keluar.js` | Mencari jalan yang bisa disetir dari tempat ditangkap ke jalan, maju dan mundur |
| `js/kawal.js` | Sudut-sudut kamera adegan sesudah tertangkap |
| `alat/peta-patroli.mjs` | Membuat `js/peta-patroli.js`, peta jalan yang bisa dilewati patroli |
| `alat/sirine.py` | Membuat suara sirine di `aset/suara` dari dua rekaman CC0 |
| `alat/patroli.mjs` | Membuat `js/rute-patroli.js`: lajur patroli yang menghindari mobil parkir. Jalankan sesudah `sirkuit.mjs` |
| `js/liar.js` | Sopir liar di tingkat Jago: PIT, serempet, seruduk, tutup jalur, J-turn |
| `js/balap.js` | Aturan: susunan start, putaran, posisi, hasil |
| `js/lawan.js`, `alat/lawan.mjs` | Gambar mobil lawan, dan pembuat bentuknya di tiga tingkat jarak (`mobil/lawan.bin`, `mobil/lawan-avanza.bin`, butuh paket `meshoptimizer`) |
| `js/balap-layar.js` | Posisi, putaran, waktu, dan peta kecil di layar |

### Main bareng

Sampai 4 orang di kampus yang sama, tanpa akun. Tekan Main bareng, Buat ruangan, lalu temannya memindai QR, membuka tautannya, atau mengetik kode 6 angkanya. Ada dua cara main: Jalan bebas, dan Balapan (kursi yang kosong diisi bot). Mobilnya bisa saling tabrak.

Yang memilih cara mainnya admin ruangan: yang membuatnya, dan kalau ia keluar, yang masuk sesudahnya. Yang lain ikut otomatis, juga kalau baru masuk di tengah jalan: di jalan bebas mulai di dekat temannya, di balapan menggantikan satu bot dan mulai di belakang pemain terakhir. Yang keluar ke menu tidak ditarik lagi sampai adminnya memilih yang baru, atau menekan tombol Ikut.

Jaringan yang memblokir sambungannya (sering di Wi-Fi kampus dan kantor) diberitahukan di lembar ruangan dan di layar main, dengan saran memakai data seluler atau hotspot.

Truk belum ikut: dari undangan yang ditawarkan cuma Ertiga dan Avanza, dan kalau sebelumnya memilih truk, pilihan itu tetap ditandai di layar pertama.

Tidak ada server game. Perantara umum Nostr hanya dipakai untuk mempertemukan browser (Trystero), sesudah itu letak mobil dikirim langsung dari HP ke HP (WebRTC), sekitar 1,2 KB per detik untuk tiap orang. Sebelum "Buat ruangan" atau "Gabung" ditekan tidak ada sambungan keluar. Yang terhubung bisa saling mengetahui alamat internetnya, jadi bagikan kodenya ke teman saja.

Supaya tidak terasa telat, tiap layar menjalankan fisika mobil teman dari setir dan pedal terakhirnya, lalu membetulkannya pelan-pelan tiap kabar datang. Tabrakan dihitung di layar kedua orang yang terlibat. Kalau kabar seseorang berhenti hampir setengah detik, mobilnya jadi tembus; sesudah 4 detik disembunyikan.

Batasnya: ini saling percaya, jadi tidak ada penjaga curang. Beberapa jaringan (sebagian seluler dan Wi-Fi kantor) menolak sambungan langsung; tidak ada server penerus untuk itu, jadi coba Wi-Fi yang sama. Jam HP yang telat lebih dari semenit juga membuatnya tidak ketemu temannya. Mobil parkir yang sudah tergeser sebelum seseorang masuk masih terlihat di tempat lamanya di layar dia.

| Berkas | Isi |
| --- | --- |
| `js/bareng.js` | Lembar Main bareng dan nama di atas mobil teman |
| `js/jaring.js` | Ruangan, QR, sambungan langsung, dan penyamaan jam |
| `js/arena.js` | Siapa di mana, ajakan balapan, kursi, dan siapa yang mengurus bot |
| `js/rekan.js` | Mobil teman: isi paketnya, tebakan geraknya, dan tabrakannya |

### Truk trailer

Pilih kartu **Truk** di layar pertama: kepala 4x2 dengan ekor peti 20 kaki, panjang 10,9 m.

| Latihan | Tempat |
| --- | --- |
| Belok siku | Gerbang asrama ke jalan timur |
| Mundur lurus | Jalan asrama, 24 meter |
| Mundur masuk petak | Simpang timur parkiran |
| Keliling menara | Jalan lingkar |

Tombolnya sama dengan mobil. Waktu mundur, dua spion dan sudut bengkoknya muncul, dan garis putih menunjukkan jalur ban ekor. Setir yang dilepas menahan bengkoknya, jadi `A` dan `D` cukup untuk koreksi. Waktu maju, setir yang dilepas langsung pulang ke lurus seperti di mobil: makin kencang makin cepat, dan diam waktu berhenti. Dari kamera kabin, tahan `C` untuk menoleh ke kanan.

## Studio film

Kameranya melayang seperti drone dan boleh membidik bangunan; yang menempel kaku tetap bisa diminta. Waktunya bisa terang, sore, senja, atau malam, dengan hujan atau kabut. Hampir semua angka kamera boleh bergerak selama shot, dan jalannya boleh diisi benda: becek, peti, papan, salinan benda kampus, rakitan sendiri, atau model .glb.

**Buka:** https://atiohaidar.github.io/Nyetir/film.html

Membuat film pendek di kampus: kejar-kejaran, cerita, atau pertemanan. Naskahnya satu berkas JSON berisi siapa naik mobil apa, pergi ke mana, melakukan apa, dan kameranya di mana. Mobilnya dikemudikan sopir otomatis di fisika yang sama seperti game, jadi yang mustahil ditolak dengan alasannya. Dibuat untuk AI, termasuk yang murah: semua petunjuknya ada di [`film/PANDUAN.md`](film/PANDUAN.md) yang pendek, dan rinciannya per topik di `film/rinci/`.

1. **Periksa** menghitung geraknya saja dan membalas laporan teks: siapa terlihat di shot mana, kejadian apa di detik berapa, dan apa yang harus dibetulkan.
2. **Lihat gambar** membuat lembar contoh, tiga gambar tiap shot.
3. **Video cepat** membuat MP4 kecil untuk menilai gerak, tempo, dan suaranya. Revisi di sini.
4. **Ekspor versi bagus** memakai mutu Ultra dan ukuran penuh. Direkam gambar demi gambar bersama suara mesin, sirine, tabrakan, dan musiknya. Tidak pernah tersendat, karena waktunya tidak ikut jam.

Di halamannya, tiap film tersimpan sendiri di browser (Film saya) bersama riwayat dan video terakhirnya; `js/film/proyek.js` yang mengurusnya. **Simpan berkas** atau **Salin untuk AI** memberikan naskahnya ke orang atau AI lain, dan **Buka berkas** menerimanya.

Dari terminal: `node alat/film.mjs periksa|lihat|pratinjau|ekspor naskah.json`. Mengubah cukup sepotong: `node alat/film.mjs lihat naskah.json 1.0.kamera=orang`. Kodenya di `js/film/`: `naskah.js` membaca naskah, `jalan.js` mencari rute, `sutradara.js` menyetir, `kamera.js` membingkai, `periksa.js` menulis laporan, `panggung.js` menggambar, `cahaya.js` mengatur waktu dan cuaca, `rasa.js` warna gambar dan garis hujannya, `benda.js` dan `benda-gambar.js` benda tambahannya, `kurva.js` angka yang bergerak, `ubah.js` mengubah sepotong naskah, `suara.js` dan `rekam.js` membuat MP4. Musiknya dibuat dari rumus, jadi bebas dipakai. Tesnya `uji/film.mjs`, `uji/film-browser.mjs` untuk gambar dan videonya, dan `uji/film-proyek.mjs` untuk film yang tersimpan.

## Patroli

Di Jalan bebas (main sendiri) selalu ada mobil patroli hitam doff (Avanza dan Ertiga, selang-seling kalau yang datang lebih dari satu) yang berkeliling pelan. Ia mengejar kalau melihatmu di atas 40 km/jam, atau kalau kamu menabraknya. Terhalang gedung berarti tidak kelihatan.

- **Busted**: berhenti di dekatnya sekitar 2,5 detik. Muncul catatan lama pengejaran, laju tertinggi, dan bintangnya.
- **Cara mengejarnya**: mesinnya 2,3 kali lebih kuat dan bannya lebih menggigit, selebihnya fisika yang sama dengan mobilmu. Ia menyenggol buntutmu supaya melintir (PIT), menghadang yang merayap, J-turn, putar balik rem tangan, dan membuang buntut di tikungan tajam. Kalau kamu hilang dari pandangan, paling banyak dua kali ia muncul lagi di belakangmu, seperti mobil patroli lain yang meneruskan.
- **Bintang 2**: sesudah 20 detik belum berhenti, atau menabrak patrolinya. Patroli kedua muncul dari luar pandangan, diutamakan dari jalan samping, lalu ikut memepet.
- **Bintang 3**: sesudah 55 detik, atau menabrak lagi. Patroli ketiga melintang memblokade jalan (selalu ada celah), atau mengintai di jalan samping dengan lampu mati lalu keluar waktu kamu lewat.
- **Membaca rintangan**: tiang, pohon, rambu, bangku, dan mobil parkir dicatat sebagai titik tiap 10 cm (`js/patroli-mata.js`), lalu lengkungan setir dipilih yang kosong. Jalannya dicari di peta jalan `js/peta-patroli.js`, dibuat `alat/peta-patroli.mjs`; jalankan lagi kalau jalan, benda, atau mobil parkir di map berubah.
- **Sirine**: nada panjang di bintang 1, nada cepat mulai bintang 2 atau waktu sudah menempel. Dibuat `alat/sirine.py` dari dua rekaman CC0.
- **Sesudah tertangkap**: mobilnya dikitari kamera, lalu menyetir sendiri keluar dari tempat itu ke jalan (boleh mundur dulu; jalannya dicari `js/jalan-keluar.js`, dan kalau tidak ketemu baru mulai dari jalan terdekat) dan dikawal keliling kampus (patroli di depan, mobil pemain di belakangnya, patroli lain di belakang lagi) dan disorot bergantian dari enam sudut. **Lanjut** meneruskan dari letak terakhirnya. Sudut kameranya di `js/kawal.js`; yang memilih gerak dikurangi cuma mendapat satu sudut. Truk tidak dikawal.
- **Lolos**: tidak kelihatan selama 15 detik oleh semua patroli.

Patroli di main bareng belum ada.

## Kendali

| | Komputer | HP (dimiringkan) |
| --- | --- | --- |
| Maju | `W` |  Tombol Gas |
| Rem, lalu mundur | `S` | Tombol Rem, gigi R untuk mundur |
| Setir | `A` dan `D` | Putar setir di kanan bawah |
| Nyetir niat: lebih ngebut, rem lebih dalam, belok lebih cepat dan tajam | Tombol dan panah yang searah bareng: `W` + `↑`, `S` + `↓`, `A` + `←`, `D` + `→` | |
| Gigi | Pindah sendiri | Persneling di kanan atas |
| Rem tangan (ditahan) | `Spasi` | Tuas di kanan gas |
| Ngegas ditahan rem (waktu berhenti) | `W` + `S` | Gas dan rem bareng |
| Burnout | `W` + `Spasi` | Gas penuh dan rem tangan |
| Ganti kamera (belakang, kap mesin, dalam mobil, samping, atas) | `V` | Menu |
| Lihat belakang | Tahan `C` | |
| Klakson | `E` | |
| Ulangi, atau taruh lagi di jalan (Jalan bebas dan balapan) | `R` | Menu |
| Menu | `Esc` | Tombol Menu |

Tata tombolnya mengikuti GTA V. Ketuk `A` atau `D` untuk koreksi kecil, tahan untuk belok penuh. Mulai 50 km/jam, tombol yang ditahan membelokkan mobil sekuat bannya (sekitar 0,7 g), dan `S` di tengah tikungan mempertajamnya. Di jalan kampus yang pelan beloknya lebih kalem. Tombol dan panah ditekan bareng = sopirnya mengerahkan tenaga: gas dan rem diinjak lebih cepat, matic menahan gigi sampai putaran tinggi, mesinnya diperas 30 persen lebih kuat (setelan permainan, bukan angka Ertiga: 0 ke 100 km/jam dari 14 jadi 10 detik), mundur bisa 46 km/jam, dan setir dibanting sampai batas ban. Berat mobil dan gesek bannya tetap, jadi di tikungan kencang tambahannya memang kecil, dan buntut lebih gampang dibuang untuk drift atau J-turn. Kalau buntut meluncur, setir laptop ikut membalas sendiri sedikit ke arah luncurnya, juga waktu rem tangan ditarik. Di HP tidak ada balasan itu: setirnya persis jari, jadi mobil lebih mudah berputar penuh. Lepas gas, mobil meluncur lalu berhenti sendiri. Stik game juga bisa: picu kanan gas, picu kiri rem. Di HP, setir mengikuti jari persis, tanpa ditahan, dan pulang ke lurus kalau dilepas waktu mobil jalan. Waktu mundur pulangnya sedikit lebih pelan. Pedal makin dalam kalau jari digeser ke atas, dan jempol boleh digeser dari gas ke rem atau ke tuas rem tangan tanpa diangkat. Persneling diketuk hurufnya, diseret tuasnya, atau dijentik ke atas dan ke bawah (D ke R, R ke D). Tidak perlu injak rem, dan boleh selagi masih jalan: D menahan mobil yang mundur, dan R waktu masih maju membuat mobil mengerem sendiri lalu langsung mundur. Truk juga begitu, ke dua arah. Yang mau seperti mobil asli bisa memilih Injak rem dulu di Menu, Pindah gigi. Lepas rem di D atau R, mobilnya merayap seperti mobil matic asli.

### Remote DJI

| Di remote | Di mobil dan truk |
| --- | --- |
| Stik kiri ke atas | Gas, sedalam stiknya |
| Stik kiri ke bawah | Rem, lalu mundur |
| Stik kanan ke samping | Setir |
| Roda | Menoleh, mentok = lihat belakang |
| Foto (ditahan) | Rem tangan |
| Rekam atau Fn | Ganti kamera |
| Pulang | Ulangi, atau taruh lagi di jalan |
| Jeda | Menu |
| Sakelar C, N, S | Pelan untuk parkir (10 km/jam), biasa, ngebut |

Di menu: stik ke atas dan bawah memilih, foto menekan, jeda atau rekam kembali.

**Mode dua stik**, untuk melatih jempol menerbangkan drone. Nyalakan di Menu: **Setir remote**, pilih **Dua stik**.

- Kiri dan kanan di kedua stik = setir, langsung mengikuti letak stik: mentok = belok penuh, di laju berapa pun. Tidak ada bantuan, jadi belok mentok sambil ngebut membuat bannya selip.
- Atas dan bawah di kedua stik = gas dan rem. Dua-duanya ke atas = ngebut, seperti `W` + `↑`.
- Kedua stik searah: dipakai yang paling dalam. Berlawanan: saling mengurangi, sisanya condong ke yang lebih besar.

- **Laptop:** sambungkan dengan kabel USB, nyalakan remotenya, lalu tekan **Sambungkan** di Pengaturan atau di Menu (Chrome atau Edge). Kunjungan berikutnya tersambung sendiri. Tutup dulu tab simulator drone, karena kabelnya hanya bisa dibaca satu tab.
- **HP Android:** lewat aplikasi [Remote Kabel](https://github.com/atiohaidar/drone/tree/main/aplikasi) dari proyek drone, lalu buka Nyetir dari menu di dalamnya. Pedal dan setir di layar hilang selama remote dipakai, dan muncul lagi kalau layarnya disentuh. Sakelar dan tombol jeda mungkin tidak terbaca di HP.
- **iPhone:** tidak bisa.

Kalau sakelarnya sudah di S waktu disambungkan, geser dulu ke N lalu kembali ke S. Remote yang tidak punya sakelar terbaca sama dengan S, jadi dianggap N. Kodenya di `js/remote.js`. Yang diuji baru remote tiruan (`uji/remote.mjs`).

## Menu yang ringan

Layar depannya satu foto besar dari game, dan kendaraan di fotonya selalu yang dipilih pemain. Tiap kendaraan punya fotonya sendiri di `aset/menu/<pilihan>-<kendaraan>`, AVIF paling besar sekitar 90 KB dan WebP untuk browser lama. Layar pilihan kendaraan memakai foto yang sama sebagai latar, mengikuti kartu yang ditunjuk. Yang diunduh cuma foto kendaraan yang dipilih, dan foto besar pilihan lain baru diambil waktu kotaknya ditekan. Kalau kendaraan atau kampusnya berubah, potret ulang dengan `node alat/foto-menu.mjs [kendaraan] [pilihan]` (butuh `playwright` dan Pillow).

Pilihan kendaraannya ada di `index.html`, jadi tampil sebelum kodenya selesai diunduh, dan tombol yang ditekan terlalu cepat diingat. `alat/versi.mjs` juga menuliskan daftar kode yang diminta bersamaan.

Efek waktu ditunjuk dan ditekan ada di `js/efek.js` dan bagian akhir `gaya.css`. Bunyinya dibuat langsung tanpa berkas dan mengikuti setelan Suara. Gerakannya mati kalau perangkatnya diatur mengurangi gerakan.

## Tips nyetir

Selama map disiapkan, layar muat menampilkan satu kartu tips yang cocok dengan latihannya: satu pertanyaan, pilihannya berjajar, dan satu kalimat. Kartu rem tangan membandingkan FWD (Ertiga) dan RWD (Avanza), digas atau tanpa gas. Kartu yang sudah dilihat tidak diulang sampai semuanya kebagian. **Tips berikutnya** (atau panah kanan) menggantinya selagi memuat. Tekan **Mulai kalau aku siap** kalau gamenya jangan mulai dulu. Semua kartu bisa dibaca lagi lewat **Tips nyetir** di layar awal dan menu jeda.

Gerakan mobil di kartu bukan gambar karangan: dihitung dengan fisika game ini, lalu disimpan. Isinya dicocokkan dengan sumber ini:

- Mobil mulai berputar. Setirnya ke mana? [Panduan SIM komersial Georgia](https://dds.georgia.gov/node/34306)
- Terlalu ngebut masuk tikungan. Harus apa? [Panduan SIM komersial Georgia](https://dds.georgia.gov/node/34231)
- Seberapa jauh jarak aman? [Buku panduan California DMV](https://www.dmv.ca.gov/portal/handbook/california-driver-handbook/safe-driving/)
- Kena genangan air. Harus apa? [AAA, Amerika](https://magazine.northeast.aaa.com/daily/life/cars-trucks/what-is-hydroplaning/)
- Rem blong. Gimana berhentinya? [RACV, Australia](https://www.racv.com.au/royalauto/transport/cars/what-to-do-if-your-brakes-fail.html)
- J-turn: mundur, lalu berbalik maju [Driving Fast](https://drivingfast.net/j-turn/)
- Parkir mundur: kapan mulai belok? [Buku panduan Manitoba](https://apps.mpi.mb.ca/comms/drivershandbook/reverse-angle-parking.html)
- Parkir paralel: kapan setir dibalas? [Buku panduan Saskatchewan](https://sgi.sk.ca/handbook/-/knowledge_base/drivers/parking)
- Zigzag: kapan mulai belok? [Jaguar Clubs of North America](https://www.jcna.com/node/1495)
- Truk belok kiri: kapan setir diputar? [Panduan SIM komersial Georgia](https://dds.georgia.gov/section-6)
- Truk mundur: setirnya ke mana? [Panduan SIM komersial Georgia](https://dds.georgia.gov/section-6)
- Mesin kepanasan. Boleh buka radiator? [Buku manual Honda](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3V02323IOM/enu/details/131237047-15886.html)

| Berkas | Isi |
| --- | --- |
| `js/tips.js` | Isi 12 kartu, pemilihannya, dan pemutar gerakannya |
| `js/layar-tips.js` | Layar muat, garis kemajuan, dan lembar Tips nyetir |
| `alat/tips.mjs` | Menghitung gerakannya ke `aset/tips/`. Jalankan lagi tiap `js/gerak.js` atau `js/truk.js` berubah |

## Pelat nomor

Bawaannya `D 2021 THH`. Ubah lewat Pengaturan atau **Pelat** di Menu: huruf, angka, dan spasi, paling banyak 11 tanda. `D2021THH` dirapikan sendiri jadi `D 2021 THH`, dan kosong berarti kembali ke bawaan. Mobil memakai pelat hitam, truk memakai pelat kuning. Angka kecil di bawahnya bulan dan tahun waktu game dibuka. Tulisannya disimpan di browser itu saja, tidak dikirim ke mana pun.

Huruf dan pelatnya digambar di `js/pelat.js`, tanpa font atau gambar unduhan. Lembar isiannya di `js/isi-pelat.js`.

## Hitungannya

Rumus geraknya ada di `js/gerak.js`. Radius putar 5,2 m, jarak sumbu 2,74 m, jejak roda, dan ukuran bodi memakai data Ertiga 2015 (Avanza: 4,7 m dan 2,655 m). Jarak remnya mengikuti uji jalan Ertiga (sekitar 45 m dari 100 km/jam). Jumlah putaran setir, laju merayap, dan cengkeram ban ke samping (sekitar 0,75 g) masih perkiraan. Tabrakan memakai peta 10 cm yang dihitung dari bentuk map.

- **Kanstin:** tiap ban punya pegas dan memanjat bentuk kanstinnya. Pelan tertahan, cukup kencang naik, dan badannya ikut miring.
- **Tabrakan:** momentum dan putaran berpindah ke mobil yang ditabrak (`js/tabrak.js`). Mobil parkir terdorong dengan ban terkunci, kerucut terpental.
- **Ban:** punya batas cengkeram. Ban berdecit dulu, lalu mobil melebar pelan. Di Ertiga tenaganya di roda depan: digas penuh di tikungan melebar, dan gas dilepas hidungnya masuk lagi. Tidak ada ESP, jadi setir yang dibanting kiri lalu kanan mulai membuang buntut di 70 km/jam (masih pulih sendiri), dan di 80 km/jam ke atas bisa melintir.
- **Di luar jalan:** rumput dan tanah punya kekasaran sendiri (`js/tanah.js`), menurut jarak yang ditempuh: makin kencang makin terasa, berhenti berarti diam. Bannya juga lebih licin dan lebih berat menggelinding di sana. Badan mobil bergerak halus di atas pegasnya, tetapi kameranya tidak ikut bergetar di pandangan mana pun (`js/tenang.js`). Jenis permukaannya disimpan per 50 cm di peta tabrakan. Kelas kekasaran dan angka gesek rumput diambil dari ISO 8608 dan pengukuran, sisanya perkiraan.
- **Rem tangan** (`js/rem-tangan.js`): menarik dua teromol belakang. Ban belakang baru terkunci kalau torsinya melebihi gesek ban, lalu menggesek melawan arah luncurnya, jadi tidak ada lagi yang menahan buntut. Lurus, perlambatannya sekitar 3,1 m/s² (20 m dari 40 km/jam). Untuk memutar mobil di 40 sampai 50 km/jam: tarik sambil belok, balas setirnya, lepas tuasnya, lalu gas. Ertiga berpenggerak roda depan, jadi gas menarik mobil lurus lagi dan drift tidak bisa ditahan lama. Di Avanza gasnya memutar ban belakang, jadi ikut menahan buntut tetap keluar. Torsi dan waktu tariknya perkiraan. Di truk, tombolnya menarik rem parkir angin.
- **Melesat dari diam (`W` + `↑`):** gas dibuka penuh dalam sepersepuluh detik tanpa ditahan di batas ban. Dengan matic standar, ban depan Ertiga cuma berdecit sekitar 0,2 detik, dan Avanza hampir tidak selip karena bebannya pindah ke roda penggeraknya. 0-40 km/jam: Ertiga 3,5 jadi 2,8 detik, Avanza 3,8 jadi 2,9. Selama `W` + `↑` ditahan tenaga mesinnya 30% di atas mesin aslinya, jadi yang mendekati mobil asli itu `W` saja. Burnout panjang: `W` + `Spasi`. Motor memakai kopling, jadi seluruh tenaganya sampai ke roda.
- **Wheelie:** motor berputar di tapak ban belakangnya. Percepatan mengangkat, berat menurunkan, dan makin mendongak makin sedikit gas yang perlu. Ditahan `W` + `↑` terus, terjengkang sekitar 2,6 detik sejak berangkat. Selama terangkat, roda depannya hampir tidak bisa membelokkan. Condongnya badan pengendara perkiraan.
- **Rem motor sambil rebah** (`remRebah`, `kakiBelakang`, dan `imbangkan` di `js/gerak.js`): seperti ABS menikung. Mengerem mengangkat beban dari ban belakang, jadi remnya dibatasi sebesar yang masih menyisakan pegangan untuk rebahnya, dan motornya ditegakkan. Dari 60 km/jam: rem lurus 17 m, rem sambil terus belok sekitar 33 m. Rem belakang (`Spasi`) masih membuang buntut. Masih bisa jatuh karena menabrak keras, wheelie kelebihan, atau `Spasi` sambil rebah waktu sangat kencang di jalan licin. GSX-R150 aslinya tidak punya ABS menikung, jadi ini bantuan. Angkanya perkiraan.
- **Badan dan kaki pengendara** (`js/teknik.js`): berhenti, kaki kiri turun dan kanan di rem belakang. Tikungan biasa, dua lutut menjepit tangki dan kepala melihat ke ujung tikungan. Rebah dalam (mulai sekitar 22 derajat), gaya sirkuit: pinggul ke dalam dan lutut dalam membuka. Putar balik pelan, badan ke sisi luar. Di latihan motor dan Jalan bebas, tiap teknik diterangkan sekali di layar. Ini gambar dan pelajaran saja, tidak mengubah hitungan geraknya.
- **Truk:** kepala dan ekor dua benda yang tersambung di king pin (`js/truk.js`), dengan rem angin yang terlambat, delapan gigi, dan ekor yang memotong ke dalam. Berat dan pegasnya perkiraan.
- Berat mobil lain, titik berat, dan pegas masih perkiraan. Bodi belum bisa penyok, dan pohon, tiang, serta motor tidak bisa roboh.

```bash
node uji/latihan.mjs      # sopir otomatis menyelesaikan semua latihan, lalu rumus dasarnya dicek
node uji/fisika.mjs        # kanstin, benturan, momentum, selip
node uji/grip.mjs          # jarak rem, batas tikungan, dan sifat penggerak roda depan dibanding mobil sungguhan
node uji/tangan.mjs        # rem tangan: jarak berhenti, putar 90 dan 180 derajat, slalom kon, beda penggerak depan dan belakang
node uji/avanza.mjs        # Avanza: tenaga, rem, tikungan, dan selip penggerak belakang, latihan, balapan, dan main bareng dengan mobil campuran
node uji/ertiga-tetap.mjs  # Ertiga tidak berubah sedikit pun: lintasan rekaman dibandingkan angka demi angka
node uji/ganti-mobil.mjs   # memilih mobil di layar pertama dan menggantinya tanpa memuat ulang, tombol kembali, menu jeda, rekor terpisah, kedua layarnya muat, bentuk mobil teman (butuh playwright)
node uji/suara-avanza.mjs  # suara Avanza: putaran menyambung rata, nada pas dengan rpm, terang dan keras yang merata, stater, Ertiga dan truk tidak berubah, ganti mobil, berkas gagal (butuh playwright)
node uji/motor.mjs          # motor: tenaga, rem, rebah, jatuh, dan kabar main bareng
node uji/motor-latihan.mjs  # semua latihan motor diselesaikan pengendara tiruan, dan campuran lawan balapan
node uji/motor-balap.mjs    # balapan penuh memakai motor melawan Ertiga, Avanza, dan motor
node uji/kawal.mjs          # adegan sesudah tertangkap: iring-iringan tanpa benturan, kamera tidak di dalam tembok, lanjut dengan aman (juga: hp)
node uji/sirine.mjs         # sirine patroli: menyambung, mengecil menurut jarak, diam waktu dijeda, berkas gagal (butuh playwright)
node uji/suara-motor.mjs    # suara motor dan anginnya (butuh playwright)
node uji/lintasan.mjs      # lintasan balapan bersih: tidak ada benda di jalur, jalan tidak bolong, tidak ada undakan
node uji/pemain.mjs        # pemain tiruan dengan keyboard: melenceng berapa, berapa kali menekan
node uji/orang.mjs         # pemain mirip orang keliling menara, jalan lurus, dan zigzag: melenceng, ketukan, tabrakan
node uji/tanah.mjs         # rumput, tanah, paving, aspal, dan kanstin: jenisnya di seluruh peta, cengkeram, getaran badan, dan kamera yang tenang
node uji/teknik.mjs        # badan dan kaki pengendara motor mengikuti teknik yang benar
node uji/sentak.mjs        # W + panah dari diam: burnout di roda penggerak, wheelie motor, dan cara menurunkannya
node uji/ganti-mutu.mjs    # kualitas gambar diganti sambil main, lewat Chromium
node uji/bareng-motor.mjs  # dua pemain motor dalam satu ruangan dan balapan dengan bot motor, lewat Chromium
node uji/rasa.mjs          # rasa kendali: jawaban setir, pedal, ban, dan kamera, dengan batasnya
node uji/ngebut.mjs        # belok sambil ngebut dengan WASD: berapa persen batas ban, secepat apa masuknya, tikungan S dan slalom
node uji/dobel.mjs         # tombol dan panah ditekan bareng: lebih cepat dan tajam, J-turn, drift, tidak pernah melebihi gesek ban
node uji/truk.mjs          # rumus gerak truk
node uji/batas.mjs         # tidak ada batas yang tidak kelihatan: tiap tempat jalan habis ada pembatasnya, semua jalan terjangkau, mobil dan truk melaju acak
node uji/menu.mjs          # menu: tampil sebelum kodenya datang, ukuran gambarnya, muat di semua layar, dan tips berikutnya
node uji/tips.mjs          # kartu tips: cara yang benar selamat, yang salah gagal, tulisan hasilnya sesuai, dan gerakan tersimpannya masih sama dengan fisikanya
node uji/periksa.mjs       # saran mutu gambar untuk perangkat rekaan
node uji/parkir.mjs        # warna mobil parkir tetap miliknya dari sudut kamera mana pun
node uji/lepas.mjs         # setir yang dilepas, mobil dan truk: langsung bergerak, laju pulangnya, selip, J-turn
node uji/jari.mjs          # setir HP = jari: putarannya sama persis, di laju berapa pun
node uji/benda.mjs         # bangku, rambu, pohon kecil, dan perdu: terdorong, roboh, atau diterobos menurut beratnya, tidak seperti dinding
node uji/basemen.mjs       # basemen TULT: lantai gambar = lantai fisika, mobil turun, memutar, dan naik sendiri, ban memanjat trotoar ramp, jalan atas tertutup pembatas
node uji/pelat.mjs         # pelat nomor: perapian teks, lebar susunannya, dan gas yang tidak tersangkut sesudah lembarnya
node uji/patroli.mjs       # patroli: keliling, mengejar, busted, lolos (tambah hp untuk map HP)
node uji/patroli-browser.mjs  # patroli di layar: strobo, bintang, kartu BUSTED
node uji/lancar.mjs        # irama gambar di HP: kuat, lemah, naik turun, panas, layar 60/90/120 Hz
node uji/lancar-komputer.mjs  # pengatur gambar di komputer: mengejar 60, tidak bolak-balik
node uji/remote.mjs        # remote DJI tiruan: paket kabelnya, lalu menyetir di laptop dan HP (butuh playwright)
node uji/memori.mjs        # memori HP tidak menumpuk waktu keliling bolak-balik antar daerah (butuh playwright)
node uji/putar.mjs        # J-turn, putar balik, dan putar balik tiga langkah dengan tangan orang di HP, dan setir yang dilepas waktu mundur
node uji/manuver.mjs       # putar balik rem tangan, J-turn, tangkap buntut: tempatnya kosong, contohnya lulus, orang yang hanya menurut petunjuk juga lulus, dan yang salah mendapat saran yang sesuai
node uji/drift.mjs         # latihan drift: contohnya lulus untuk tiap mobil, pemain tiruan di papan tik dan HP bisa lulus, yang tidak meluncur gagal, dan Ertiga memang tidak bisa menahan donat. Tambah `rinci` untuk alasan tiap yang gagal
node uji/contoh.mjs        # contoh sungguhan: sama di kelancaran berapa pun, sempat dibaca, kameranya halus dan tidak terhalang. Tambah `layar` untuk mencobanya di permainan sungguhan (butuh playwright)
node uji/latihan-truk.mjs  # sopir tiruan membaca petunjuk dan menyelesaikan latihan truk
node uji/pembuka.mjs       # kamera pembuka balapan: halus, tidak menembus apa-apa, mendarat di kamera pemain, dan hitungan yang lebih pendek waktu diulang
node uji/beban.mjs         # beban gambar di Super ringan waktu empat mobil berkumpul (butuh playwright)
node uji/balap.mjs         # lima balapan sampai garis akhir: lawannya finis sendiri, tingkatnya berbeda, tidak ada yang mencuri start
node uji/bareng.mjs        # main bareng lewat jaringan tiruan (Wi-Fi sampai sinyal jelek): beda letak mobil, tabrakan, empat orang saling seruduk
node uji/liar.mjs          # lawan Jago: J-turn, PIT, serempet, yang tidak boleh diserang, dan balapan penuh tanpa ada yang terkunci
node uji/bareng-balap.mjs  # balapan bareng: mulai serempak, hasil sama, sinyal putus, teman keluar, pesan rusak
node uji/bareng-lancar.mjs # beban hitungan main bareng (jalankan sendirian)
node uji/shader-gagal.mjs  # shader yang ditolak kartu grafis: bahannya diganti versi polos, rodanya tetap tergambar (butuh playwright)
node uji/bareng-browser.mjs # dua browser, sambungan langsung sungguhan, dari undangan sampai kartu hasil (butuh playwright)
node uji/patuh.mjs         # pemain yang hanya menurut petunjuk, dengan reaksi lambat sampai cepat, keyboard dan HP
node alat/jalur-truk.mjs   # gambar jalan yang muat untuk truk
node server.js 5000       # buka di http://localhost:5000
```

Kalau peta di maps-telyu berubah, ambil dengan `node alat/ambil-peta.mjs`. Hitung ulang, tes, dan pemasangannya sudah termasuk, lihat [Susunan peta](#susunan-peta).

## Mutu gambar

Map dan grafisnya berasal dari Maps Tel-U (`maps/telyu/`), lihat [Susunan peta](#susunan-peta). Ada empat mutu: Super ringan, Ringan, Tinggi, dan Ultra (ditambah kabur gerak di luar mobilmu).

Super ringan untuk HP dengan kartu grafis kecil, misalnya vivo Y19s. Titik gambarnya lebih sedikit, dan hitungan cahaya, bayangan, tanah, dan daun di tiap titik diganti dengan yang jauh lebih sederhana. Bangunan, mobil, dan yang bisa ditabrak tetap sama. Tanpa kartu grafis di komputer uji, satu gambar perlu sekitar 0,17 kali waktu Ringan. Di HP yang dicoba, versi pertamanya masih tersendat (kira-kira 13 gambar per detik dari rekaman); versi sekarang belum dicoba di HP itu. Kalau masih berat, benda jauh ikut disederhanakan bertahap (`rinci` di `js/irama.js`), bukan cuma ketajamannya. HP yang memilih Ringan lalu tetap tersendat pindah sendiri ke sini, dan hitungan sederhananya dipakai mulai kunjungan berikutnya.

Waktu pertama dibuka, yang tampil cuma layar pilihan gambar. Map, mobil, dan Three.js baru diunduh sesudah kamu memilih. Sambil menunggu, perangkatmu diuji kira-kira satu detik dengan gambar kecil yang tidak terlihat, lalu pilihan yang cocok diberi tanda. Hasil ujinya tidak dikirim ke mana pun. Pilihannya diingat; mengubahnya lewat Pengaturan atau **Kualitas gambar** di Menu. Turun, atau naik lagi sampai mutu waktu dimuat, langsung berubah. Naik lebih tinggi dari itu memuat ulang halaman sendiri, lalu meneruskan: jalan bebas di tempat yang tadi, latihan dan balapan dari awal. Di ruangan main bareng tidak dimuat ulang sendiri, supaya ruangannya tidak putus.

Di HP, gambar dijaga rata: 60 per detik kalau HP-nya sanggup dengan sisa, kalau tidak dikunci di 30. Setir di layar tetap mengikuti jari di setiap bingkai layar (`js/irama.js`). Kalau masih tersendat, ketajaman diturunkan bertahap. Tingkat terakhir diingat untuk kunjungan berikutnya.

**Mode developer** di Pengaturan (atau alamat berakhiran `?dev`) membuka statistik Info kinerja, perekam, dan motor. Selama nyala, `js/rekaman.js` mencatat letak, laju, FPS, beban perangkat, waktu fisika, detail benda jauh, dan bintang patroli tiap detik, serta tiap patah-patah dengan dugaan sebabnya. Rekamannya tetap di browser pemain, paling banyak 3 jam terakhir, tanpa nama, pelat, atau kode ruangan. Tekan **Unduh**, lalu berkas JSON-nya bisa langsung diberikan ke AI karena penjelasan kolomnya ada di dalam. Ujinya `node uji/dev.mjs`.

**Info kinerja** di Mode developer menampilkan angka langsung waktu main: gambar per detik, jeda terlama, waktu kerja prosesor dan kartu grafis, titik gambar, segitiga, memori, dan kuota internet sejak dibuka (`js/info.js`, `js/kuota.js`). Semuanya terukur. Yang tidak disediakan browser, seperti persen CPU, suhu, dan RAM terpakai, tidak ditampilkan.

Di laptop, gambar diturunkan sampai dapat 60 per detik: ketajamannya dulu, lalu mutunya (`maps/telyu/tampilan/grafis/lancar.js`). Kalau ternyata tidak menolong, misalnya karena layarnya memang 50 Hz atau yang lambat bukan kartu grafisnya, gambarnya dikembalikan. Tingkat terakhir diingat enam jam. Kalau 60 tetap tidak tercapai (sekitar 45 ke bawah selama empat detik), iramanya dikunci rata di pecahan laju layar, misalnya 30 di layar 60 Hz (`buatDetak` di `js/irama.js`), dan 60 dicoba lagi begitu kerjanya longgar. Baris **Irama** di Info kinerja menulis berapa persen gambar yang jaraknya rata: 30 FPS yang jaraknya melompat 17, 33, 50 ms terasa lebih tersendat dari 30 yang rata. Waktu mutunya turun, muncul pemberitahuan dengan tombol untuk tetap di mutu semula. `?mutu=ultra` di alamat melewati layar pilihan dan mengunci mutunya. `?uji` juga melewatinya.

| Berkas | Isi |
| --- | --- |
| `maps/telyu/tampilan/grafis/periksa.js` | Pengukur dan aturan saran. Batasnya masih perkiraan, belum disetel di banyak perangkat |
| `js/layar-mutu.js`, `maps/telyu/tampilan/grafis/pilihan.js` | Layar pilihan milik game, dan ingatannya |
| `js/susul.js` | Laptop: kapan bagian yang berat boleh diunduh |
| `aset/mutu/` | Gambar contoh dan besar unduhan. Buat ulang dengan `node alat/pratinjau.mjs` tiap warna atau isi map berubah (butuh `playwright`) |

Hanya ada satu pengolah gambar, `maps/telyu/tampilan/grafis/pasca.js`: naungan celah, pendar, sinar matahari, dan warna. Kabur gerak dan latar lembut di `maps/telyu/tampilan/grafis/lensa.js` cuma menyala kalau diminta lewat `map.gambar(adegan, kamera, opsi)`. Langit yang besar baru diunduh sesudah gambar pertama tampil. Foto tanah 1k, cahaya dalam gedung, dan pohon dari foto (sekitar 27 MB) hanya untuk Tinggi dan Ultra di laptop: diunduh satu per satu sesudah gambarnya lancar beberapa detik, berhenti kalau mutunya diturunkan, dan tidak diunduh waktu hemat data menyala (`js/susul.js`).

Warnanya mengikuti rekaman di kampus aslinya pada hari kemarau yang berkabut tipis: langit abu sejuk yang memutih ke arah matahari, jalan abu hangat sampai ke tempat teduh, hijau zaitun, dan kejauhan yang pelan-pelan larut di udara. Terang matahari dan langit diatur di `SKALA` (`maps/telyu/tampilan/cahaya.js`), warna udara di `gfHambur` dan lengkung nadanya di `gfNada` (`maps/telyu/tampilan/grafis/inti.js`). Tidak ada lapisan warna tambahan di atas gambar.

Mobil bisa keliling seluruh kampus. Peta tabrakan di sekitar menara ada di `mobil.bin`; sisanya dipotong jadi ubin 40 m yang dimuat waktu mobil mendekat. Di tempat lantainya habis selalu ada pembatas yang kelihatan, letaknya dihitung otomatis.

| Berkas | Isi |
| --- | --- |
| `maps/telyu/tempat/basemen/denah.js` | Basemen TULT: denahnya satu, dibaca bersama oleh gambar, tabrakan (`js/tabrak.js`), kamera, dan jalan kaki (`jelajah.js`) |
| `maps/telyu/tempat/basemen/gambar.js`, `bahan.js` | Bentuk basemen, dan bahannya: beton, cat, lantai mengilap, juga cahaya lampu basemen di mobil yang lewat (`kenaCahaya`) |
| `maps/telyu/tempat/elektro/`, `maps/telyu/tempat/pelengkap.js` | Kawasan Fakultas Elektro di selatan, dan bangunan kecil di tepi jalan (pos jaga, kios, kanopi, marka) |
| `alat/petak.mjs` | Membangun peta dan memotong segitiganya ke petak, dipakai semua alat tabrakan. `PILIHAN` di sini harus sama dengan panggilan `muat()` di `js/dunia.js` |
| `maps/telyu/tempat/basemen/pembatas-air.js` | Pembatas jalan plastik merah putih, satu bentuk untuk mulut basemen, lintasan balapan, dan ujung jalan |
| `alat/benda.mjs` | Memilih benda ringan yang bisa terdorong atau roboh (`maps/telyu/data/jalur/mobil/benda.json`), dibaca `js/benda.js` dan digambar `js/benda-gambar.js` |
| `alat/ubin.mjs` | Membuat ubin peta tabrakan seluruh kampus (`maps/telyu/data/jalur/mobil/`) dan letak pembatasnya (`daftar.json`) |
| `js/peta-luas.js` | Memuat ubin di sekitar mobil dan menjadikan garis pembatas padat |
| `js/pembatas.js` | Gambarnya: pagar panel beton di tepi kampus, pagar pengaman di tepi air, pembatas plastik dengan papan belang dan kerucut di ujung jalan |

Format satu ubin, `data/jalur/mobil/{a}_{b}.bin` (dimampatkan dengan deflate, sudutnya di x = -700 + 40a dan z = -260 + 40b, baris demi baris menurut z):

| Bagian | Ukuran | Isi |
| --- | --- | --- |
| Jenis petak | 400 x 400 byte, petak 10 cm | 0 lantai, 1 permukaan naik seperti kanstin, 2 tertutup, 3 tidak ada lantai |
| Tinggi jalan | 40 x 40 byte, per meter | Tinggi lantai dalam cm (byte bertanda, 127 = tidak ada) |
| Tinggi permukaan | 400 x 400 byte, petak 10 cm | Tinggi puncak petak berjenis 1, dalam 5 mm (byte bertanda) |
| Jenis permukaan | 80 x 80 byte, petak 50 cm | 0 rata, 1 paving, 2 rumput, 3 tanah: dua bit untuk petak berjenis 0, dua bit berikutnya untuk petak berjenis 1 |

Ditulis di akhir `alat/ubin.mjs`, dibaca di `js/peta-luas.js`. `daftar.json` berisi ubin yang ada (`ada`), garis pembatas (`pembatas`), dan sisi jalan di tiap penutup (`ujung`). Kotak sekitar menara tetap dibaca dari `mobil.bin`, jadi lapisan baru harus ditambahkan di dua tempat: `alat/mobil.mjs` dan `alat/ubin.mjs`. Jenis permukaan dibaca dari bahan lantainya di `alat/lantai.mjs`, dipakai keduanya.

Kalau hanya alat tabrakannya yang diubah, urutannya `mobil.mjs`, `ubin.mjs`, `benda.mjs`, `hp.mjs`, `sirkuit.mjs`, `patroli.mjs`, `peta-patroli.mjs`, lalu `versi.mjs`. `node alat/ambil-peta.mjs --paksa` menjalankan semuanya berikut tesnya.

## Susunan peta

```
maps/telyu/
├── index.js      menyusun semuanya
├── jelajah.js    daftar tempat dan batas jalan
├── tempat/       tult, plaza, danau, asrama, selatan, basemen, ...
├── benda/        tanah, tanaman, benda kecil, mobil dan motor parkir
├── tampilan/     cahaya, bayangan, bahan, noda, mutu gambar, detail menurut jarak
├── perkakas/     alat bantu bersama: lereng, jaring, simpang, gedung
└── data/         foto, siluet, cahaya panggang, jalur pijak, peta tabrakan
```

Patokannya [Maps Tel-U](https://github.com/Masjid-Syamsul-Ulum/maps-telyu). Isi `maps/telyu/` di sini sama persis dengan di sana, kecuali peta tabrakan milik game: `data/jalur/mobil.bin`, `mobil.json`, dan folder `mobil/`. Jadi jangan mengedit peta di sini; perubahannya hilang waktu peta diambil lagi. Commit yang sedang dipakai dicatat di `maps/asal.json`.

### Mengambil peta

```
npm i --no-save @napi-rs/canvas playwright
node alat/ambil-peta.mjs                              # ../maps-telyu kalau ada, kalau tidak dari GitHub
node alat/ambil-peta.mjs ../maps-telyu --cabang coba  # folder atau alamat git lain, cabang lain
```

Butuh Node 22.15 ke atas. Yang diambil isi commit, bukan perubahan yang belum di-commit. Repo maps-telyu hanya dibaca. Urutannya:

1. Berkas peta disalin ke salinan game sementara. Yang dihapus di patokan ikut hilang.
2. Bentuk peta lama dan baru dibandingkan (`alat/sidik-peta.mjs`), termasuk segitiga, memori bentuk, dan unduhannya. Di HP, kenaikan lebih dari 3% diberi peringatan.
3. Kalau yang bisa ditabrak, jalan, parkir, basemen, atau tanjakan berubah, peta tabrakan, lintasan balapan, dan rute patroli dihitung ulang. Kalau cuma warna atau tekstur, langkah ini dilewati.
4. Balapan, patroli, dan latihan yang bergeser disebut beserta meternya (`alat/geser.mjs`).
5. Tes di `uji/daftar.txt` dijalankan. Yang terakhir memakai browser: `uji/buka.mjs` membuka gamenya di semua mutu, termasuk bagian berat Tinggi, dan `uji/memori.mjs` memeriksa memori HP waktu keliling. Tanpa playwright keduanya dilewati.
6. Peta baru dipasang hanya kalau semuanya lolos. Kalau ada yang gagal, peta lama tidak berubah dan yang rusak dicetak.

`--periksa` tidak memasang, `--paksa` menghitung dan mengetes semuanya, `--serentak 4` menjalankan empat tes sekaligus. Hasilnya belum di-commit. Kalau warnanya jelas berubah, perbarui juga gambar contoh mutu dengan `node alat/pratinjau.mjs`.

Tanpa laptop: di GitHub buka tab Actions, pilih **Ambil peta**, lalu Run workflow (`.github/workflows/ambil-peta.yml`). Hasilnya masuk cabang baru, tidak langsung ke `master`.

Jalur pijak pejalan kaki dan siluet daerah tidak dihitung di sini. Keduanya dibuat di maps-telyu dan diambil apa adanya.

### Yang diatur dari game

Pilihan khusus game diberikan waktu memanggil `muat()` di `js/dunia.js`, bukan dengan mengubah berkas petanya:

| Pilihan | Isi |
| --- | --- |
| `permainan` | Pemuatan bertahap: bagian berat menunggu diminta lewat `map.perkaya()`, dan mutu boleh turun sampai Super ringan |
| `kendaraan` | Mobil dan motor parkir ikut tampil |
| `rincian: { gedung: 'selalu' }` | Bentuk gedung di laptop selalu lengkap, jadi peta tabrakan laptop cukup satu untuk semua mutu |
| `mutu`, `hp`, `bergerak`, `tahap` | Mutu gambar, versi HP, bayangan benda bergerak, dan kabar kemajuan memuat |

Nama yang dipakai game dan tidak boleh diganti di sana tercatat di `README.md` maps-telyu, bagian "Dipakai Nyetir". Rumput liar di tepi aspal (`gulma`) sengaja tidak masuk peta tabrakan mobil, lihat `padat` di `alat/petak.mjs`.

## Kredit

- Map: [Maps Tel-U](https://github.com/Masjid-Syamsul-Ulum/maps-telyu), denah dari rekaman drone Tio Haidar. Letak kompleks asrama dan Jl. Sukapura © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL. Tinggi tanah dari foto, sebagian ditahan Copernicus DEM GLO-30: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- Langit dan cahayanya: ["Sunflowers (Pure Sky)"](https://polyhaven.com/a/sunflowers_puresky), Sergej Majboroda dan Jarod Guest, Poly Haven, [CC0](https://polyhaven.com/license). Disiapkan dengan `alat/langit/langit.py`.
- Foto daun, rumput, dan kulit pohon, semuanya CC0, disusun jadi satu atlas dengan `alat/tanaman/atlas.py`: Poly Haven [Pachira Aquatica 01](https://polyhaven.com/a/pachira_aquatica_01) (Rob Tuytel dan Rico Cilliers), [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) (Rob Tuytel dan Rico Cilliers), [Island Tree 01](https://polyhaven.com/a/island_tree_01) (Rob Tuytel dan Rico Cilliers), [Anthurium Botany 01](https://polyhaven.com/a/anthurium_botany_01) (Rob Tuytel dan Rico Cilliers), [Fern 02](https://polyhaven.com/a/fern_02) (Rob Tuytel dan Rico Cilliers), [Searsia Lucida](https://polyhaven.com/a/searsia_lucida) (James Ray Cock dan Jenelle van Heerden), [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) (Rico Cilliers), [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant) (Amal Kumar), [Japanese Camphor Bark](https://polyhaven.com/a/japanese_camphor_bark) (Charlotte Baglioni), [Tree Bark 03](https://polyhaven.com/a/tree_bark_03) (Rob Tuytel); ambientCG (Lennart Demes) [LeafSet002](https://ambientcg.com/view?id=LeafSet002), [LeafSet011](https://ambientcg.com/view?id=LeafSet011), [LeafSet013](https://ambientcg.com/view?id=LeafSet013), [LeafSet018](https://ambientcg.com/view?id=LeafSet018), [LeafSet022](https://ambientcg.com/view?id=LeafSet022), [Foliage001](https://ambientcg.com/view?id=Foliage001), [Foliage005](https://ambientcg.com/view?id=Foliage005), [Foliage008](https://ambientcg.com/view?id=Foliage008).
- Foto aspal, paving, rumput, tembok, dan atap, semuanya CC0 dari Poly Haven, disiapkan dengan `alat/bahan/bahan.py`: [Herringbone Pavement 03](https://polyhaven.com/a/herringbone_pavement_03) (Rob Tuytel), [Interlocking Concrete Pavers](https://polyhaven.com/a/interlocking_concrete_pavers) (Amal Kumar), [Forest Ground 03](https://polyhaven.com/a/forrest_ground_03) (Rob Tuytel), [Grass Ground](https://polyhaven.com/a/grass_ground) (Charlotte Baglioni), [Asphalt Pit Lane](https://polyhaven.com/a/asphalt_pit_lane) (Dimitrios Savva), [Brushed Concrete 2](https://polyhaven.com/a/brushed_concrete_2) (Dario Barresi, Dimitrios Savva), [Painted Concrete](https://polyhaven.com/a/painted_concrete) (Dario Barresi, Dimitrios Savva), [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) (Amal Kumar), [Corrugated Iron 02](https://polyhaven.com/a/corrugated_iron_02) (Jenelle van Heerden, Sergej Majboroda), [Clay Roof Tiles 03](https://polyhaven.com/a/clay_roof_tiles_03) (Amal Kumar).
- Bentuk Suzuki Ertiga dibuat khusus untuk proyek ini dan dipadatkan dengan `alat/ertiga.mjs`. Acuan bentuknya foto di Wikimedia Commons oleh [Alex Neman](https://commons.wikimedia.org/wiki/User:Alex_Neman) dan オーバードライブ83, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), ditambah foto mobil sendiri. Fotonya cuma dilihat dan diukur, tidak ada yang ikut di dalam berkas. Baret, bercak bemper, dan tulisan tipe di belakang mengikuti foto mobil sendiri itu, digambar ulang. Logo merek tidak dipasang, dan proyek ini tidak terkait dengan Suzuki.
- Bentuk Toyota Avanza dibuat khusus untuk proyek ini dengan `alat/avanza/`. Bodinya diukur dari foto mobil aslinya, yang tidak ikut di dalam repo; kabinnya mengikuti Avanza 2006 sampai 2011 pada umumnya karena hampir tidak terlihat di foto. Tanpa lambang pabrik.
- Sirine patroli: [SS2000_wail_seamless](https://freesound.org/s/800708/) (ThePeasantJoe) dan [Whelen Yelp](https://freesound.org/s/157866/) (Jefflix), Freesound, keduanya [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Three.js r170, MIT (`lib/LICENSE-three.txt`).
- mp4-muxer 5.2.2, MIT (`lib/LICENSE-mp4-muxer.txt`).
- Trystero 0.27.0, MIT (`lib/LICENSE-trystero.txt`).

## Log keputusan

Ada di [KEPUTUSAN.md](KEPUTUSAN.md).
