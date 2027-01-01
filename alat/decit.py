"""
alat/decit.py - decit ban sungguhan untuk game Nyetir (aset/suara/decit.mp3).

Dari rekaman HP di samping roda: bagian decitnya diambil, suara mesin di bawah 1 kHz dibuang,
kerasnya diratakan, lalu disusun dari potongan-potongan yang saling menyilang jadi putaran 3 detik.
Tidak ada nada buatan di dalamnya. Butuh numpy dan ffmpeg.

    python alat/decit.py <rekaman.mp4> [--dari 36.50] [--sampai 37.13]
"""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parent.parent / "aset" / "suara"
SR, PAD, LAMA, SILANG = 44100, .25, 3.0, .09   # detik: bantalan seperti di suara.py, panjang putaran, persilangan

a = argparse.ArgumentParser()
a.add_argument("rekaman"); a.add_argument("--dari", type=float, default=36.50); a.add_argument("--sampai", type=float, default=37.13)
a = a.parse_args()
mentah = subprocess.run(["ffmpeg", "-v", "error", "-i", a.rekaman, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
x = np.frombuffer(mentah, "<f4").astype(float)[int((a.dari - .3) * SR):int((a.sampai + .3) * SR)]

# buang mesin dan angin: naik mulus dari 1000 ke 1250 Hz
F, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / SR)
t = np.clip((f - 1000) / 250, 0, 1)
x = np.fft.irfft(F * t * t * (3 - 2 * t), len(x))[int(.3 * SR):-int(.3 * SR)]
# ratakan kerasnya, paling banyak 9 dB, supaya putarannya tidak berdenyut
n = int(.06 * SR); k = np.hanning(n); k /= k.sum()
env = np.sqrt(np.convolve(np.pad(x ** 2, n, mode="reflect"), k, "same")[n:-n])
x = x * np.clip(np.sqrt((x ** 2).mean()) / (env + 1e-9), 10 ** (-9 / 20), 10 ** (9 / 20))

# potongan 0,22 sampai 0,48 detik dari letak acak, sebagian diputar terbalik dan nadanya digeser paling banyak 4%,
# supaya telinga tidak menangkap pola yang berulang. Disilang sama kuat, dan melingkar dari ujung ke awal
acak, N, s = np.random.default_rng(7), int(LAMA * SR), int(SILANG * SR)
p = acak.uniform(.22, .48, 9); batas = np.round(np.concatenate([[0], np.cumsum(p)]) / p.sum() * N).astype(int)
y, tadi, naik = np.zeros(N), -1., np.sin(np.linspace(0, np.pi / 2, s))
for o, u in zip(batas, batas[1:]):
    q, laju = u - o + s, acak.uniform(.96, 1.04); perlu = q * laju
    for _ in range(50):
        m = acak.uniform(0, len(x) - 1 - perlu)
        if abs(m - tadi) > .05 * SR: break
    tadi = m; g = np.interp(m + np.arange(q) * laju, np.arange(len(x)), x)
    if acak.random() < .5: g = g[::-1].copy()
    g[:s] *= naik; g[-s:] *= naik[::-1]
    np.add.at(y, (o + np.arange(q)) % N, g)
y *= 10 ** (-17 / 20) / np.sqrt((y ** 2).mean()); y = np.tanh(y / .9) * .9
pad = int(PAD * SR); y = np.concatenate([y[-pad:], y, y[:pad]])
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "96k", str(OUT / "decit.mp3")], input=y.astype("<f4").tobytes(), check=True)
info = json.loads((OUT / "info.json").read_text(encoding="utf-8"))
info["loops"]["decit"] = {"file": "decit.mp3", "dur": LAMA}
(OUT / "info.json").write_text(json.dumps(info, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print("decit.mp3", (OUT / "decit.mp3").stat().st_size, "byte")
