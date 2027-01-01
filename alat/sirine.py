#!/usr/bin/env python3
"""Sirine mobil patroli dari dua rekaman CC0 di Freesound, dijadikan putaran yang menyambung.
  python3 alat/sirine.py <wail 800708.mp3> <yelp 157866.mp3>
Hasil: aset/suara/sirine-panjang.mp3 (satu ayunan 5,195 detik) dan sirine-cepat.mp3 (8 ayunan, 3,033 detik), masing-masing dengan bantalan .25 detik di kedua ujung. Butuh ffmpeg dan numpy."""
import subprocess, sys
import numpy as np
SR = 44100
def baca(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def tulis(nama, x, n):
    """x = satu putaran utuh sepanjang n sampel. Bantalannya putaran itu sendiri, jadi jeda awal mp3 tidak jadi soal"""
    b = int(.25 * SR); y = np.take(x, np.arange(-b, n + b), mode='wrap')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '96k', nama], input=y.astype('<f4').tobytes(), check=True)
def ratakan(x):
    """kerasnya diratakan sepanjang putaran (rekaman panjangnya naik turun 9 dB), lalu disamakan ke -17 dB"""
    n, w = len(x), int(.12 * SR); e = np.convolve(np.tile(x * x, 3), np.hanning(w) / np.hanning(w).sum(), 'same')[n:2 * n] ** .5
    x = x * (e.max() / np.maximum(e, e.max() * .1)) ** .8; x *= .141 / np.sqrt((x * x).mean()); return np.tanh(x * 1.2) / 1.2
wail, yelp = baca(sys.argv[1]), baca(sys.argv[2])
# wail: rekamannya memang satu putaran; ujungnya disambung silang 8 milidetik
n = int(5.195 * SR); s = int(.008 * SR); x = wail[:n].copy(); k = np.linspace(0, 1, s); x[-s:] = x[-s:] * (1 - k) + x[0] * k; tulis('aset/suara/sirine-panjang.mp3', ratakan(x), n)
# yelp: satu ayunan .3791 detik dan persis berulang (korelasi 1,000). Diambil 8 ayunan dari tengah rekaman, panjangnya dicari yang paling cocok
a = 3 * SR; pola = yelp[a:a + 8000]; calon = range(int(3.02 * SR), int(3.045 * SR)); n = max(calon, key=lambda d: float(pola @ yelp[a + d:a + d + 8000])); tulis('aset/suara/sirine-cepat.mp3', ratakan(yelp[a:a + n]), n)
print('panjang', round(5.195, 4), 'cepat', round(n / SR, 6))
