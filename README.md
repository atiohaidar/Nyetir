# Nyetir — 3D Indonesian Driving & Parking Simulator

**Nyetir** adalah simulator mengemudi & parkir 3D berbasis WebGL (Three.js r170) dengan **100% kendaraan 3D prosedural setir kanan Indonesia (tanpa GLB eksternal)**, performa **60 FPS**, antarmuka *Soft Monochrome Minimalism*, kontrol simpel fokus di setir (`W` maju, `S` rem & mundur otomatis), dan 5 skenario lapangan nyata khas Indonesia.

---

## Fitur Utama

### 1. Kendaraan 3D Setir Kanan Indonesia (Custom Lofted, Zero GLB)
- **City Hatchback** (ala Honda Brio / Toyota Yaris, 4.02m) — lincah dengan bodi *multi-station lofted* mulus, lampu LED projector + DRL, *fog lamp*, pelek alloy 5-spoke + kaliper rem stasioner, kaca film 60%, dan kokpit 3D **Setir Kanan (RHD)** dengan meter cluster digital & layar navigasi.
- **Family MPV / SUV** (ala Innova Zenix / Xpander, 4.58m) — posisi duduk tinggi khas mobil keluarga Indonesia, *roof rail*, dan kabin lega.
- **Truk Kontainer 40FT** — Tractor *cab-over* setir kanan dengan kopling **recessed fifth-wheel kingpin** realistis, sumbu ganda (*dual rear axle*), dan kontainer 40FT bertekstur penuh (sisi, atap bergelombang, dan pintu belakang pengunci ganda).
- **6 Pilihan Warna Cat Metalik Clearcoat** yang bisa diganti langsung dari Garasi.

### 2. Dunia Lapangan Nyata Indonesia & Engine 60 FPS
- **Single-Pass Shadow Map + Direct Hardware MSAA**: Bayangan dirender sekali per frame (tidak diulang di spion & kamera mundur), spion kiri/kanan GPU-flipped *interleaved* bergantian, dan `UnrealBloomPass` selektif hanya aktif saat malam — menjaga framerate mulus di **60 FPS**.
- **3 Mode Waktu Real-Time**: **Siang Cerah**, **Sore (Golden Hour)**, dan **Malam Pasca Hujan** (aspal basah reflektif + lampu PJU lengkung + sorot lampu utama).
- **7 Skenario Lapangan Khas Indonesia (termasuk Arena SATPAS SIM A Resmi)**:
  1. **Boulevard Ruko: Parkir Paralel** — deretan ruko/cafe 2-lantai modern, zebra cross, pos satpam, trotoar kanstin 15cm.
  2. **Parkiran Mall: Mundur Seri 90°** — area kanopi baja carport mall, paviliun pintu masuk, dan *wheel stopper*.
  3. **SATPAS SIM A: Slalom Zig-Zag (e-Drives)** — lapangan resmi Satpas Polri lengkap dengan Gedung Monitoring Center, Gapura, Mobil Patroli Polantas (rotator biru-biru sesuai UU 22/2009), & patok sensor LED hijau→merah.
  4. **Gang Sempit Perumahan (Tikungan 90°)** — perumahan minimalis 2-lantai beratap genteng limasan, pot warga, dan mobil parkir di pinggir gang.
  5. **Loading Dock Gudang Logistik** — gudang atap pelana 3-pintu dermaga bongkar muat dan kontainer yard.
  6. **SATPAS: Jalur Sempit & Tanjakan 3D** — lorong patok sensor e-Drives menuju Jembatan Uji Tanjakan 3D (*Stop & Go*) dengan gravitasi kemiringan nyata.
  7. **Arena SATPAS: Full Sirkuit SIM A** — lapangan latihan bebas mencakup seluruh 4 materi uji resmi sekaligus (Jalur Sempit, Zig-Zag, Parkir Paralel & Seri, serta Jembatan Tanjakan 3D).

---

## Struktur Modul (`js/`)

```text
js/
├── core/        # game.js, physics.js, renderer.js, camera.js, input.js, sound.js
├── vehicles/    # wheelKit.js, carBuilder.js, policeCar.js, truckBuilder.js, index.js
├── world/       # props.js, satpasProps.js, maps/{index,ruko,mall,satpasArena,perumahan,gudang}.js
├── textures/    # index.js (procedural PBR asphalt, buildings, SATPAS & Polri liveries)
├── data/        # levels.js (7 Indonesian driving & SATPAS scenarios)
└── ui/          # ui.js (Soft Monochrome Minimalism HUD & Garage Drawer)
```

### 3. Realitas Mengemudi & Fokus Setir
- **Kontrol Simpel Fokus Setir (`W` Maju, `S` Rem & Mundur Otomatis)**: Tidak perlu repot pindah gigi `P/R/N/D` — cukup tekan `W` untuk maju, `S` untuk mengerem lalu otomatis mundur (`R`), dan lepas pedal untuk berhenti halus.
- **True Ackermann + Suspensi Dinamis**: Sudut belok ban dalam lebih tajam daripada ban luar, lengkap dengan efek *nose-dive* saat mengerem, *body roll* saat berbelok, dan guncangan suspensi terukur saat menyentuh kanstin.
- **Kamera Mundur Live + Spion GPU-Flipped**: Monitor kamera mundur muncul otomatis saat mundur (`R`) dengan garis panduan melengkung dinamis mengikuti sudut setir, ditambah pita proyeksi AR 3D di atas aspal.
- **Antarmuka Soft Monochrome Minimalism**: Menggunakan tipografi *Instrument Serif*, *Inter*, dan *IBM Plex Mono* dengan tata letak bersih tanpa efek blur berat.

---

## Panduan Kontrol

| Fungsi | Tombol |
| :--- | :--- |
| **Maju / Rem & Mundur Otomatis** | `W` / `S` atau Panah `↑` / `↓` |
| **Putar Setir Kiri / Kanan** | `A` / `D` atau Panah `←` / `→` |
| **Rem Instan (Handbrake)** | `Spasi` |
| **Lampu Sein & Hazard** | `Q` (Kiri), `E` (Kanan), `Z` (Hazard) |
| **Lampu Utama** | `L` |
| **Ganti Kamera (4 Mode)** | `C` (Chase → Kabin RHD → Kap Mesin → Drone) |
| **Orbit Kamera / Tengok Kabin** | Klik Kanan + Geser Mouse (`V` untuk tengok belakang) |
| **Menu Garasi & Skenario** | `M` |
| **Reset Posisi** | `Backspace` |
| **Garis Panduan AR / Hide HUD** | `T` / `H` |

---

## Cara Menjalankan

1. Klik ganda [`mulai.bat`](file:///e:/Project/Nyetir/mulai.bat) di folder `e:\Project\Nyetir` (menjalankan `server.js` bebas-cache di `http://localhost:5000`), **atau**
2. Jalankan `node server.js 5000` dari terminal di folder proyek.
