# 🚗 NYETIR - 3D Realistic Car Parking Simulator

**Nyetir** adalah game simulasi mengemudi dan parkir mobil 3D berbasis web yang dirancang khusus untuk memberikan **sensasi berkendara yang senyata dan senyaman mungkin**. Proyek ini berfokus pada keakuratan geometri kendaraan asli (Ackermann Steering) dan inersia bobot mobil untuk melatih insting mengemudi dan memarkir kendaraan secara presisi.

---

## 🌟 Apa yang Membuat Kontrolnya Terasa Sangat Realistis & Nyaman?

Untuk menciptakan kenyamanan berkendara profesional, game ini menghindari gaya pergerakan "arcade" instan dan menggantinya dengan simulasi fisika dinamis kustom:

1.  **Kemudi Geometri Ackermann (Ackermann Steering)**:
    *   Mobil berputar pada poros as roda belakang. Saat belok dan mundur, bumper depan akan menyapu melebar secara dinamis. Ini meniru kalkulasi sudut kemudi mekanis mobil asli, sangat melatih insting parkir mundur dan paralel.
2.  **Caster Effect Organik (Self-Centering Dinamis)**:
    *   Ketika tombol belok dilepas, setir kembali lurus secara otomatis. **Kecepatan kembalinya setir sebanding dengan kecepatan mobil**. Jika mobil diam penuh, ban akan tetap berbelok (tidak kembali tengah otomatis), persis seperti memutar setir di dunia nyata.
3.  **Inersia Bobot & Hambatan Gulir (Weight Inertia & Coasting)**:
    *   Mobil memiliki massa. Saat pedal gas dilepas, mobil tidak langsung berhenti, melainkan meluncur bebas (*coasting*) perlahan-lahan akibat hambatan gulir ban (*rolling resistance*) dan rem mesin (*engine brake*).
4.  **Tuas Transmisi Realistis (P - R - N - D)**:
    *   Sistem kontrol memisahkan fungsi pedal gas dengan gigi mundur. Gas selalu menggunakan tombol **W / ↑**, dan Rem selalu menggunakan tombol **S / ↓**. Untuk bergerak mundur, Anda harus memindahkan gigi transmisi secara sadar ke **R (Reverse)**.
    *   Perpindahan gigi ke **P (Park)** akan mengunci roda secara total. Sistem juga memproteksi perpindahan transmisi mendadak (misal dari D langsung ke R saat melaju kencang) demi kenyamanan dan keamanan girboks.
5.  **Audio Sintetik Instan (Web Audio API)**:
    *   Suara deru mesin mobil dinaik-turunkan pitch-nya secara dinamis sesuai kecepatan aktual.
    *   **Sensor Jarak (Proximity Radar)** bumper depan/belakang akan memindai penghalang dan memicu bunyi *beep... beep... beep!* yang temponya semakin rapat dan melengking konstan saat jarak objek sudah di bawah 25 cm.
6.  **Kamera Lerping Halus (Smooth Chase Cam)**:
    *   Kamera pengikut mobil menggunakan peredam elastis (*linear interpolation*), memberikan efek momentum guncangan yang dinamis dan mencegah mabuk darat akibat pergerakan kamera yang kaku.

---

## 🎮 Panduan Kontrol Tombol

| Fungsi | Tombol Keyboard | Detail Kendali |
| :--- | :--- | :--- |
| **Pedal Gas** | `W` / `↑` (Panah Atas) | Menambah tenaga mesin (Maju di gigi **D**, Mundur di gigi **R**) |
| **Pedal Rem** | `S` / `↓` (Panah Bawah) | Deselerasi aktif/Pengereman roda secara bertahap |
| **Kemudi Kiri** | `A` / `←` (Panah Kiri) | Memutar setir ke kiri secara progresif |
| **Kemudi Kanan** | `D` / `→` (Panah Kanan) | Memutar setir ke kanan secara progresif |
| **Rem Tangan** | `SPASI` (Spacebar) | Mengunci roda belakang secara instan (Handbrake) |
| **Ubah Gigi** | Tombol `P`, `R`, `N`, `D` | Memindahkan persneling (Park, Reverse, Neutral, Drive) |
| **Ganti Kamera** | Tombol `C` | Mengganti sudut pandang kamera (Chase Cam, Top-Down 3D, Cabin Cam) |
| **Reset Level** | Tombol `R` | Menata ulang posisi mobil jika tersangkut atau kecelakaan |

---

## ⚡ Cara Menjalankan Game (Sekali Klik)

Karena game ini dibangun menggunakan fitur **ES Modules** bawaan browser modern demi kerapian kode modular, browser memerlukan protokol server (bukan membuka langsung file `index.html` lewat klik ganda biasa).

Untuk pengguna **Windows**, Anda dapat meluncurkannya secara instan dengan **satu langkah mudah**:

1.  Buka folder proyek `e:\Project\Nyetir` di File Explorer Anda.
2.  Klik ganda berkas **`mulai.bat`**.
3.  Browser default Anda akan otomatis terbuka menuju alamat **`http://localhost:5000`** dan siap dimainkan!

---

## 🛠️ Struktur Berkas Proyek (Sangat Modular)

Proyek ini dirancang agar sangat bersih, modular, dan mudah dirawat:

*   [`index.html`](file:///e:/Project/Nyetir/index.html) - Struktur utama antarmuka HUD dashboard kokpit glassmorphic, radar SVG, dan speedometer.
*   [`style.css`](file:///e:/Project/Nyetir/style.css) - Skema warna obsidian-neon, gaya glassmorphism premium, dan micro-animations.
*   [`physics.js`](file:///e:/Project/Nyetir/physics.js) - Otak matematika Ackermann, inersia setir, deteksi tabrakan OBB SAT, dan raycasting sensor.
*   [`sound.js`](file:///e:/Project/Nyetir/sound.js) - Sintesis audio mesin dan alarm sensor mundurnya secara dinamis.
*   [`game.js`](file:///e:/Project/Nyetir/game.js) - Render grafik 3D Three.js, pencahayaan malam, animasi setir/ban berputar, dan alur game loop utama.
