"""
alat/benturan.py - tabrakan, senggolan, dan ban naik kanstin untuk game Nyetir (aset/suara/benturan.mp3).

Semuanya dari dua rekaman HP: badan mobil dan rangka sepeda dipukul tangan, dan kunci jatuh di kap.
Diolah cuma dengan memotong, menurunkan nada (benda yang lebih berat), menumpuk, dan menyaring. Butuh numpy dan ffmpeg.
Semua bunyi ada di satu berkas; letaknya ditulis ke info.json bagian "benturan": { nama: [[mulai, lama], ...] }.

    python alat/benturan.py <rekaman-1.mp4> <rekaman-2.mp4>      1 = 10,6 detik (ada sepedanya), 2 = 21 detik (ada kuncinya)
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


R = {1: baca(sys.argv[1]), 2: baca(sys.argv[2])}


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
}
# keras rata-rata 120 ms pertama disamakan per jenis; tanh menahan puncaknya
RATA = {"tabrak": -11, "senggol": -15, "kanstin": -13}
isi, letak, o = [np.zeros(int(.1 * SR))], {}, .1
for nama, L in BUNYI.items():
    letak[nama] = []
    for x in L:
        x = x * 10 ** (RATA[nama] / 20) / np.sqrt((x[:int(.12 * SR)] ** 2).mean()); x = np.tanh(x / .85) * .85
        letak[nama].append([round(o, 4), round(len(x) / SR, 3)]); isi += [x, np.zeros(int(.12 * SR))]; o += len(x) / SR + int(.12 * SR) / SR
y = np.concatenate(isi).astype("<f4")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "96k", str(OUT / "benturan.mp3")], input=y.tobytes(), check=True)
info = json.loads((OUT / "info.json").read_text(encoding="utf-8")); info["benturan"] = {"file": "benturan.mp3", **letak}
(OUT / "info.json").write_text(json.dumps(info, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print("benturan.mp3", (OUT / "benturan.mp3").stat().st_size, "byte,", round(o, 1), "detik")
