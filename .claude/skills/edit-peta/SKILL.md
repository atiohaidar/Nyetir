---
name: edit-peta
description: Pakai SEBELUM mengubah apa pun di maps/telyu/ atau tampilan kampus di game Nyetir, misalnya gedung, jalan, tanjakan, pohon, rumput, danau, lampu, langit, warna, atau tekstur, juga kalau diminta "benerin map" atau "gedungnya beda sama aslinya". Mengarahkan perubahan ke repo maps-telyu dan meminta izin dulu.
---

# Mengubah peta kampus

Patokan peta ada di repo **Masjid-Syamsul-Ulum/maps-telyu**. Nyetir hanya mengambil hasilnya. Kalau peta diedit di sini, kedua peta jadi berbeda lagi dan perubahannya tertimpa waktu peta diambil ulang.

## Yang dilakukan

1. **Jangan ubah `maps/telyu/` di repo ini.** Tentukan dulu perubahannya milik siapa, lihat tabel di bawah.
2. Kalau itu perubahan peta, **berhenti dan minta izin pemiliknya**. Sebutkan apa yang diubah, di tempat mana, dan bahwa mengubahnya berarti mengubah repo maps-telyu. Jangan mulai sebelum dijawab boleh.
3. Sesudah diizinkan, kerjakan di maps-telyu. Ikuti `CLAUDE.md` di sana: `npm run rapi`, lalu `npm run uji`. Kalau repo itu tidak ada di sesi ini, minta supaya ditambahkan. Periksa juga cabang yang sedang dikerjakan orang lain sebelum mulai.
4. Sesudah masuk ke `main` di sana, ambil hasilnya ke Nyetir. Caranya di `README.md`, bagian "Susunan peta".
5. Sebutkan kalau jalan, tanjakan, atau benda yang bergeser mengenai latihan parkir, balapan, patroli, atau main bareng.

## Milik siapa

| Yang diubah | Tempatnya |
| --- | --- |
| Gedung, jalan, tanjakan, pohon, air, langit, tekstur, cahaya, mutu gambar peta | maps-telyu |
| Peta tabrakan: `data/jalur/mobil.bin`, `mobil.json`, `mobil/` | Nyetir, dihitung oleh `alat/`, jangan diedit dengan tangan |
| Rute balapan, patroli, letak latihan dan kerucut | Nyetir (`js/`, `alat/`) |
| Mobil, motor, truk, kamera, menu, suara | Nyetir (`js/`, `mobil/`, `aset/`) |

## Kalau mendesak

Peta yang membuat game macet atau tidak bisa dibuka boleh diperbaiki di sini dulu, tetap dengan izin. Pindahkan perbaikannya ke maps-telyu di hari yang sama, supaya tidak hilang waktu peta diambil lagi.
