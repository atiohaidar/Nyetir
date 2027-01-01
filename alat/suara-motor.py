"""
alat/suara-motor.py: suara motor 150 cc satu silinder dan angin helmnya, dari satu rekaman jalan milik pengendaranya.

    python alat/suara-motor.py MOTOR.wav [--periksa <folder>]

Hasilnya aset/suara/motor/: putaran mesin (diam, turun-*, naik-*), angin.mp3, dan info.json. Bentuk berkasnya sama dengan aset/suara/avanza/.
Di rekamannya mesin dan angin bercampur, dan di bawah 600 Hz anginnya jauh lebih keras. Jadi keduanya tidak dipotong, tapi diukur lalu dibuat ulang:
  1. putaran mesin dilacak dari jarak antar nadanya (satu silinder 4 langkah: rpm / 120 Hz). Terbaca 5600 sampai 10200 rpm, pindah gigi di detik 10
  2. kerasnya tiap nada diukur pas di kelipatannya, dikurangi angin yang diukur tepat di antara dua kelipatan. Hasilnya warna suara knalpotnya
  3. warna itu jadi bunyi satu letupan, lalu letupannya diulang menurut putaran mesin dengan sedikit tidak rata, seperti mesin sungguhan
  4. angin: derau acak yang warnanya dan embusannya mengikuti rekaman (detik 13 ke atas, waktu motornya paling cepat), diputar menurut laju di js/suara.js
Yang TIDAK ada di rekaman: putaran di bawah 5600 rpm, mesin diam, dan gas dilepas. Itu perkiraan dari warna suara yang terukur.
"""
import argparse
import json
import sys
import tempfile
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.signal import resample_poly, welch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from suara import OUT_DIR, PAD_SEC, SR, add_periodic_pad, extract_wav, read_wav_float, write_mp3  # noqa: E402

KELUAR = OUT_DIR / "motor"
BLOK = 147                                  # lihat suara-avanza.py
RPM = [2300, 3450, 5200, 7800, 11700]       # tetangganya 1,5 kali
MESIN = (1.5, 13.2)                         # detik: nada mesinnya masih kedengaran di atas anginnya
ANGIN = (13.0, 27.0)
rng = np.random.default_rng(150)


def lacak(m):
    """Nada letupan tiap 50 ms: sisir harmonik lalu jalur terbaik (Viterbi). Hasil: waktu, Hz, skor."""
    fs = 8000
    d = resample_poly(m, 80, 441)
    n, hop, nf = 2048, 400, 16384
    w = np.hanning(n)
    W = np.log(np.array([np.abs(np.fft.rfft(d[s:s + n] * w, nf)) for s in range(0, len(d) - n, hop)]).T + 1e-5)
    W = np.clip(W - median_filter(W, size=(301, 1)), -1, 2.5)
    c = np.arange(18, 115, 0.1)
    q = lambda f: np.minimum((f * nf / fs).round().astype(int), len(W) - 1)
    skor = []
    for f in c:
        k = np.arange(np.ceil(330 / f), np.floor(1950 / f) + 1)
        skor.append((W[q(k * f)] - W[q((k + 0.5) * f)]).mean(0))
    skor = np.array(skor)
    N, D, balik = len(c), skor[:, 0].copy(), []
    for t in range(1, skor.shape[1]):
        best, bi = np.full(N, -1e9), np.zeros(N, int)
        for j in range(-12, 13):
            g = np.full(N, -1e9)
            a, b = max(0, j), N + min(0, j)
            g[a:b] = D[a - j:b - j] - 0.006 * abs(j)
            u = g > best
            best[u], bi[u] = g[u], (np.arange(N) - j)[u]
        D = best + skor[:, t]
        balik.append(bi)
    P = [int(D.argmax())]
    for b in balik[::-1]:
        P.append(int(b[P[-1]]))
    P = np.array(P[::-1])
    return (np.arange(len(P)) * hop + n / 2) / fs, c[P], skor[P, np.arange(len(P))]


def warna(m, T, F, K):
    """Tenaga nada mesin menurut frekuensi (dikurangi angin), di kisi 25 Hz sampai 6 kHz."""
    n, nf = int(0.12 * SR), 1 << 16
    w = np.hanning(n)
    kisi = np.arange(0, 6000, 25.0)
    atas, bobot = np.zeros(len(kisi)), np.full(len(kisi), 1e-9)
    for t, f, s in zip(T, F, K):
        a = int(t * SR) - n // 2
        if not (MESIN[0] < t < MESIN[1]) or s < 0.6 or a < 0 or a + n > len(m):
            continue
        X = np.abs(np.fft.rfft(m[a:a + n] * w, nf)) ** 2
        r = lambda g: X[max(0, int((g - 5) * nf / SR)):int((g + 5) * nf / SR) + 1].mean()
        for k in range(1, int(5900 / f)):
            i = int(round(k * f / 25))
            atas[i] += r(k * f) - 0.5 * (r((k - 0.5) * f) + r((k + 0.5) * f))
            bobot[i] += 1
    E = gaussian_filter1d(np.maximum(atas, 0), 2.2) / gaussian_filter1d(bobot, 2.2)
    E = np.where(kisi < 300, np.minimum(E, np.median(E[(kisi >= 300) & (kisi < 600)])), E)     # di bawah 300 Hz yang tersisa cuma angin
    return kisi, np.maximum(E, E.max() * 1e-5)


def letupan(kisi, E, gas):
    """Bunyi satu letupan (fase minimum) dengan warna terukur."""
    n = 1 << 14
    f = np.fft.rfftfreq(n, 1 / SR)
    A = np.sqrt(np.interp(f, kisi, E))
    A = np.maximum(A, A.max() * 0.16 * np.minimum(1, (f / 90) ** 2) / (1 + (f / 1500) ** 2))     # badan suara di bawah 400 Hz tertutup angin, jadi dasarnya diisi rata
    A *= 1 / (1 + (f / 5200) ** 4)
    if not gas:
        A *= 1 / (1 + (f / 900) ** 2) ** 0.75
    A = np.maximum(A, A.max() * 1e-4)
    L = np.fft.irfft(np.log(A), n)
    L[1:n // 2] *= 2
    L[n // 2 + 1:] = 0
    x = np.fft.irfft(np.exp(np.fft.rfft(L)), n)[: int(0.09 * SR)]
    return x * np.hanning(2 * len(x))[len(x):]


def putaran(x, rpm, detik, goyah, desis):
    """Letupan diulang melingkar selama kelipatan BLOK sampel, dengan kerasnya dan waktunya sedikit tidak rata."""
    n = round(detik * SR / BLOK) * BLOK
    siklus = max(1, round(rpm / 120 * n / SR))
    T = n / siklus
    k = np.arange(siklus)
    saat = k * T + rng.normal(0, goyah * 0.012 * T, siklus)
    saat[0] = 0
    y = np.zeros(n)
    kuat = 1 + rng.normal(0, goyah * 0.09, siklus)
    for s, g in zip(saat, kuat):
        a = int(np.floor(s))
        sisa = s - a
        for geser, b in ((0, 1 - sisa), (1, sisa)):
            np.add.at(y, (a + geser + np.arange(len(x))) % n, x * g * b)
    # rantai, klep, dan hisapan: desis tipis yang berdenyut menurut putaran
    H = np.fft.rfft(rng.normal(size=n))
    f = np.fft.rfftfreq(n, 1 / SR)
    H *= (f / 2600) ** 2 / (1 + (f / 2600) ** 2) / (1 + (f / 7000) ** 4)
    z = np.fft.irfft(H, n)
    fasa = np.arange(n) / T
    z *= 0.6 + 0.4 * np.cos(2 * np.pi * (fasa * 2 - 0.2))
    y += z / z.std() * y.std() * desis
    return y - y.mean(), n / SR, siklus * 120 / (n / SR)


def telinga(y):
    """Keras menurut telinga (bobot A)."""
    f, P = welch(np.tile(y, 3), SR, nperseg=8192)
    f2 = f ** 2
    A = 12194 ** 2 * f2 ** 2 / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2) + 1e-9) * 1.2589
    return np.sqrt((P * A ** 2).sum() * f[1])


def angin(m):
    """Derau 9 detik yang warnanya dan embusannya mengikuti rekaman, melingkar. Embusannya dirapikan 0,25 detik: tidak ada ucapan yang bisa ikut."""
    x = m[int(ANGIN[0] * SR):int(ANGIN[1] * SR)]
    n = 9 * SR // BLOK * BLOK
    batas = np.geomspace(60, 9000, 13)
    f = np.fft.rfftfreq(n, 1 / SR)
    fx = np.fft.rfftfreq(len(x), 1 / SR)
    X = np.fft.rfft(x)
    y = np.zeros(n)
    for a, b in zip(batas[:-1], batas[1:]):
        p = np.fft.irfft(X * ((fx >= a) & (fx < b)), len(x)) ** 2
        q = gaussian_filter1d(p[: len(p) // 441 * 441].reshape(-1, 441).mean(1), 25)     # kerasnya tiap 10 ms
        e = np.sqrt(np.interp(np.arange(n + SR), np.arange(len(q)) * 441 + 220, np.maximum(q, 0)))
        r = np.linspace(0, 1, SR)
        e[:SR] = e[:SR] * r + e[n:n + SR] * (1 - r)             # ujungnya dileburkan ke awalnya
        d = np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * ((f >= a) & (f < b)), n)
        y += d / d.std() * e[:n]
    return y, n / SR


def utama():
    p = argparse.ArgumentParser()
    p.add_argument("rekaman")
    p.add_argument("--periksa")
    a = p.parse_args()
    with tempfile.TemporaryDirectory() as d:
        w = Path(d) / "m.wav"
        extract_wav(Path(a.rekaman), w)
        m = read_wav_float(w)
    m = m.mean(axis=1) if m.ndim > 1 else m
    T, F, K = lacak(m)
    kisi, E = warna(m, T, F, K)
    puncak = kisi[np.argsort(E)[::-1][:1]][0]
    print(f"nada terbaca {F[(K > .6) & (T < MESIN[1])].min() * 120:.0f} sampai {F[(K > .6) & (T < MESIN[1])].max() * 120:.0f} rpm, warna paling keras di {puncak:.0f} Hz")
    KELUAR.mkdir(parents=True, exist_ok=True)
    loops = []

    def simpan(nama, y, dur, keras=0.1, **ket):
        y = y * keras / telinga(y)
        if np.abs(y).max() > 0.93:
            y = np.tanh(y / 0.93) * 0.93
        write_mp3(add_periodic_pad(y[:, None]), KELUAR / nama, "80k")
        loops.append({"file": nama, "dur": round(dur, 8), **ket})

    y, dur, r = putaran(letupan(kisi, E, False), 1500, 2.4, 1.0, 0.12)
    simpan("diam.mp3", y, dur, rpm=round(r, 4))
    for rpm in RPM:
        for gas in (0, 1):
            y, dur, r = putaran(letupan(kisi, E, gas), rpm, 1.45, 0.5 if gas else 0.8, 0.1 if gas else 0.14)
            simpan(f"{'naik' if gas else 'turun'}-{rpm}.mp3", y, dur, rpm=round(r, 4), gas=gas)
    mesin = list(loops)
    loops.clear()
    y, dur = angin(m)
    simpan("angin.mp3", y, dur, keras=0.08)
    (KELUAR / "info.json").write_text(json.dumps({"pad": PAD_SEC, "sampleRate": SR, "loops": mesin, "angin": loops[0]}, indent=1) + "\n")
    if a.periksa:
        np.savez(Path(a.periksa) / "motor.npz", T=T, F=F, K=K, kisi=kisi, E=E)


if __name__ == "__main__":
    utama()
