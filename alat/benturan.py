"""
alat/benturan.py - bunyi sekali jadi untuk game Nyetir (aset/suara/benturan.mp3): tabrakan, senggolan, ban naik kanstin, rem tangan, tuas gigi.

Semuanya dari tiga rekaman HP: badan mobil dan rangka sepeda dipukul tangan, kunci jatuh di kap, dan isi kabin (pintu, rem tangan, gigi).
Diolah cuma dengan memotong, menurunkan nada (benda yang lebih berat), menumpuk, dan menyaring. Butuh numpy dan ffmpeg.
Semua bunyi ada di satu berkas; letaknya ditulis ke info.json bagian "benturan": { nama: [[mulai, lama], ...] }.
Potongan yang belum dipakai game disimpan di aset/suara/simpan/ (tidak ikut dimuat); isinya ditulis di SIMPAN di bawah.

    python alat/benturan.py <rekaman-1.mp4> <rekaman-2.mp4> <rekaman-3.mp4>      1 = 10,6 detik (ada sepedanya), 2 = 21 detik (ada kuncinya), 3 = 49 detik (kabin)
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

OUT, SR = Path(__file__).resolve().parent.parent / "aset" / "suara", 44100


def baca(f):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(b, "<f4").astype(float)


R = {1: baca(sys.argv[1]), 2: baca(sys.argv[2]), 3: baca(sys.argv[3])}


def ambil(no, t, lama, laju=1.0, keras=1.0, sampai=None, dari=None):
    """Satu bunyi mulai detik t; laju < 1 = lebih rendah dan lebih panjang. Puncaknya disamakan, lalu dikali keras. sampai / dari = batas frekuensi (Hz)."""
    a = int((t - .008) * SR); x = R[no][a:a + int(lama * SR)]
    n = int(len(x) / laju); y = np.interp(np.arange(n) * laju, np.arange(len(x)), x)
    if sampai or dari:
        F, f = np.fft.rfft(y, 2 * n), np.fft.rfftfreq(2 * n, 1 / SR)
        if sampai: F = F / np.sqrt(1 + (f / sampai) ** 6)
        if dari: F = F * np.sqrt((f / dari) ** 6 / (1 + (f / dari) ** 6))
        y = np.fft.irfft(F, 2 * n)[:n]
    m, k = int(.002 * SR), int(.4 * n)
    y[:m] *= np.linspace(0, 1, m); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return y / np.abs(y).max() * keras


def tumpuk(lama, *isi):
    y = np.zeros(int(lama * SR))
    for t, x in isi:
        o = int(t * SR); n = min(len(x), len(y) - o); y[o:o + n] += x[:n]
    k = int(.12 * SR); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return y


BUNYI = {
    # pukulan berat dulu, badan mobil lain menyusul, lalu yang gemerincing
    "tabrak": [
        tumpuk(.95, (0, ambil(2, 7.235, .30, .50, 1)), (0, ambil(2, 9.880, .25, .62, .9)), (.022, ambil(2, 5.085, .28, .70, .7)), (.065, ambil(2, 17.505, .25, .72, .5)), (.15, ambil(2, 19.660, .28, .6, .3)),
               (.03, ambil(1, 9.070, .20, .5, .28)), (.09, ambil(2, 3.285, .85, .85, .3, dari=500)), (.21, ambil(1, 8.885, .18, .45, .14))),
        tumpuk(.95, (0, ambil(1, 1.480, .30, .52, 1)), (0, ambil(2, 10.975, .25, .58, .9)), (.03, ambil(2, 13.115, .20, .62, .7)), (.08, ambil(2, 9.880, .25, .80, .45)), (.18, ambil(1, 5.970, .28, .55, .3)),
               (.02, ambil(1, 9.295, .20, .55, .28)), (.12, ambil(2, 3.285, .85, .72, .28, dari=500)), (.26, ambil(1, 9.070, .18, .42, .14))),
    ],
    "senggol": [ambil(2, 5.085, .30, .85), ambil(2, 11.915, .28, .82), ambil(2, 19.660, .28, .85), ambil(1, 6.905, .30, .85)],
    "kanstin": [ambil(2, 7.235, .28, .68, sampai=520), ambil(1, 1.480, .28, .72, sampai=520), ambil(1, 7.780, .28, .62, sampai=520)],
    "remTarik": [ambil(3, t, .30) for t in (14.080, 22.810, 24.390, 25.765)],
    # tombolnya dipencet, lalu tuasnya jatuh; jeda aslinya sekitar setengah detik, di sini dirapatkan
    "remLepas": [tumpuk(.42, (0, ambil(3, a, .12, keras=.6)), (.13, ambil(3, b, .26))) for a, b in ((14.770, 15.255), (23.340, 23.885), (24.890, 25.385))],
    "gigi": [ambil(3, t, .24) for t in (28.170, 32.395, 40.575, 44.735, 46.465)],
}
# belum dipakai game: nama berkas -> (rekaman, mulai, lama)
SIMPAN = {
    "pintu-buka": (3, .80, 1.15), "pintu-tutup": (3, 20.76, .9), "kabin-klik": (3, 19.52, .5),
    "kunci-gemerincing": (2, .6, 2.4), "kunci-jatuh-di-kap": (2, 3.28, 1.1), "rangka-sepeda-diketuk": (1, 8.33, 1.3),
    "gigi-digeser-pelan": (3, 41.9, .9), "gigi-keluar-masuk": (3, 43.3, .8),
}
# keras rata-rata 120 ms pertama disamakan per jenis; tanh menahan puncaknya
RATA = {"tabrak": -11, "senggol": -15, "kanstin": -13, "remTarik": -23, "remLepas": -30, "gigi": -25}
isi, letak, o = [np.zeros(int(.1 * SR))], {}, .1
for nama, L in BUNYI.items():
    letak[nama] = []
    for x in L:
        x = x * 10 ** (RATA[nama] / 20) / np.sqrt((x[:int(.12 * SR)] ** 2).mean()); x = np.tanh(x / .85) * .85
        letak[nama].append([round(o, 4), round(len(x) / SR, 3)]); isi += [x, np.zeros(int(.12 * SR))]; o += len(x) / SR + int(.12 * SR) / SR
y = np.concatenate(isi).astype("<f4")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "96k", str(OUT / "benturan.mp3")], input=y.tobytes(), check=True)
(OUT / "simpan").mkdir(exist_ok=True)
for nama, (no, t, lama) in SIMPAN.items():
    x = ambil(no, t, lama, keras=.8).astype("<f4")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "128k", str(OUT / "simpan" / f"{nama}.mp3")], input=x.tobytes(), check=True)
info = json.loads((OUT / "info.json").read_text(encoding="utf-8")); info["benturan"] = {"file": "benturan.mp3", **letak}
(OUT / "info.json").write_text(json.dumps(info, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print("benturan.mp3", (OUT / "benturan.mp3").stat().st_size, "byte,", round(o, 1), "detik")
