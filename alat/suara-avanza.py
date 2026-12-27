"""
alat/suara-avanza.py: suara mesin Avanza 1.3 bensin dari dua rekaman HP milik pemilik mobilnya.

    python alat/suara-avanza.py --mesin mobil.aac --stater stater_avanza.aac [--periksa <folder>]

Hasilnya aset/suara/avanza/*.mp3 dan info.json. Rekaman mentahnya TIDAK disimpan di repo: di belakang mesinnya
terdengar orang berbicara dan musik. Karena itu putarannya tidak dipotong dari rekaman, tapi dibangun ulang dari ukurannya:
  1. putaran mesin dilacak dari nada pembakarannya (4 silinder 4 langkah: rpm / 30 Hz), lalu waktu diganti sudut engkol
  2. tiap kelipatan setengah putaran diukur kerasnya di tiap rpm, terpisah waktu putaran naik dan waktu gas dilepas.
     Suara yang tidak ikut putaran mesin (orang, musik, angin) jatuh di antara kelipatan itu dan dikurangkan
  3. desisnya diukur sebagai spektrum rata yang halus dan denyutnya menurut sudut engkol, lalu dibuat dari derau acak
  4. bagian di atas 400 Hz diangkat dan semua putaran disamakan kerasnya sesudah saringan permainan (lihat imbang), jadi lebih terang daripada rekamannya
Jadi tidak ada sepenggal pun ucapan yang bisa ikut, sambungannya rata, dan nada tiap putaran pas satu sama lain.
Yang dipotong langsung dari rekaman cuma 1,3 detik putaran staternya.

Yang TIDAK ada di rekaman: putaran di atas sekitar 4050 rpm, dan mesin yang benar-benar memikul beban (cuma digeber di tempat).
Putaran 5400 diperkirakan dari pola yang terukur. HP juga menyamakan keras suaranya sendiri, jadi beda keras menurut rpm ditentukan di js/suara.js.
"""
import argparse
import json
import sys
import tempfile
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.signal import butter, resample_poly, sosfiltfilt, welch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from suara import OUT_DIR, PAD_SEC, SR, add_periodic_pad, extract_wav, read_wav_float, write_mp3  # noqa: E402

KELUAR = OUT_DIR / "avanza"
BLOK = 147                     # panjang putaran kelipatan 147 sampel: tetap bulat waktu browser mengubahnya ke 48 kHz (160 sampel)
TITIK = 1024                   # titik per siklus mesin (dua putaran engkol, empat pembakaran)
RPM = [1150, 1725, 2590, 3900]  # tetangganya selalu 1,5 kali, jadi yang terdengar tidak pernah digeser lebih dari 1,35 kali
ATAS = 5400                    # perkiraan
DIAM = (12.9, 16.8)            # detik: diam yang tidak ada ucapannya
NAIK = [(18.7, 21.7), (23.8, 26.0), (30.0, 34.0)]
TURUN = [(21.75, 23.75), (26.15, 28.4), (34.1, 36.3)]
STATER = (4.82, 6.08)          # detik: klik solenoid 4,85, stater lepas 5,57, mesin menyentak hidup sampai 6,1
rng = np.random.default_rng(13)
db = lambda p: 10 * np.log10(np.maximum(p, 1e-15))


def lacak(m, f_awal=25.3):
    """Nada pembakaran tiap 25 ms: sisir harmonik, jalur terbaik (Viterbi), lalu dirapikan dari fasenya."""
    fs = 2000
    d = resample_poly(m, fs, SR)
    hop, n, nf = 50, 1000, 8192
    w = np.hanning(n)
    S = np.array([np.abs(np.fft.rfft(d[s:s + n] * w, nf)) for s in range(0, len(d) - n, hop)]).T
    T = (np.arange(S.shape[1]) * hop + n / 2) / fs
    W = np.log(S + 1e-4)
    W = np.clip(W - median_filter(W, size=(241, 1)), 0, 2.5)
    c = np.arange(18, 150, 0.15)
    k = np.arange(1, 9)
    q = lambda f: np.minimum((f * nf / fs).round().astype(int), len(W) - 1)
    skor = np.array([(W[q(k * f)] - 0.5 * W[q(k * f - f / 4)] - 0.5 * W[q(k * f + f / 4)]).mean(0) for f in c])
    N = len(c)
    D, balik = skor[:, 0] - 0.05 * np.abs(c - f_awal), []
    for t in range(1, skor.shape[1]):
        best, bi = np.full(N, -1e9), np.zeros(N, int)
        for j in range(-20, 21):
            g = np.full(N, -1e9)
            g[max(0, j):N + min(0, j)] = D[max(0, -j):N - max(0, j)]
            g -= 0.004 * abs(j)
            u = g > best
            best[u], bi[u] = g[u], (np.arange(N) - j)[u]
        D = best + skor[:, t]
        balik.append(bi)
    i = int(D.argmax())
    P = [i]
    for b in balik[::-1]:
        i = int(b[i])
        P.append(i)
    t = np.arange(len(d)) / fs
    f = gaussian_filter1d(np.interp(t, T, c[np.array(P[::-1])]), 0.05 * fs)
    for lebar in (5, 3):       # sisa fase nada pembakaran = kesalahan jalurnya
        z = d * np.exp(-2j * np.pi * np.cumsum(f) / fs)
        z = sosfiltfilt(butter(2, lebar, fs=fs, output="sos"), z)
        sisa = np.gradient(np.unwrap(np.angle(z))) * fs / (2 * np.pi)
        f = f + gaussian_filter1d(np.clip(sisa, -4, 4), 0.04 * fs)
    return t, f


class Sudut:
    """Rekaman yang waktunya sudah diganti siklus mesin."""

    def __init__(self, x, t, f):
        tt = np.arange(len(x)) / SR
        self.f = np.interp(tt, t, f)
        self.siklus = np.cumsum(self.f / 4) / SR
        n = int(self.siklus[-1])
        self.t = np.interp(np.arange(n * TITIK) / TITIK, self.siklus, tt)
        sos = butter(6, 2400, fs=SR, output="sos")
        self.y = [np.interp(self.t, tt, sosfiltfilt(sos, x[:, k])) for k in (0, 1)]
        self.x, self.tt = x, tt

    def jendela(self, a, b, rpm):
        """[siklus awal, banyaknya] di sekitar waktu putarannya melewati rpm."""
        i = np.arange(int(a * SR), int(b * SR))
        j = i[np.abs(self.f[i] * 30 - rpm).argmin()]
        dekat = i[np.abs(self.f[i] * 30 / rpm - 1) < 0.13]
        n = int(np.clip(len(dekat) / SR * rpm / 120, 4, 16))
        n -= n % 2
        c0 = int(np.clip(round(self.siklus[j] - n / 2), np.ceil(self.siklus[i[0]]), self.siklus[i[-1]] - n))
        return c0, n, self.f[int(self.t[c0 * TITIK] * SR):int(self.t[(c0 + n) * TITIK] * SR)].mean() * 30

    def ukur(self, c0, n, kanal):
        """Tenaga tiap kelipatan setengah putaran, lantai derau di antaranya, dan sudutnya."""
        s = self.y[kanal][c0 * TITIK:(c0 + n) * TITIK]
        w = np.hanning(len(s) + 1)[:-1]
        X = np.fft.rfft(s * w)
        P = np.abs(X) ** 2
        k = np.arange(1, 400)
        k = k[(k + 1) * n < len(P)]
        # di antara dua kelipatan: bukan nada mesin. n = 4 siklus: jarak 2 garis, tepat di nol jendela Hann
        h = n // 2
        lantai = np.minimum(np.median([P[k * n - h], P[np.minimum(k * n + h, len(P) - 1)]], 0), P[k * n])
        nada = np.maximum(P[k * n] - lantai, 0) * 2 / w.sum() ** 2          # tenaga gelombang sinus (A^2 / 2)
        rapat = lantai * 2 / (w ** 2).sum() / TITIK                         # per siklus^-1
        return k, nada, rapat, np.angle(X[k * n])


KISI = np.geomspace(40, 11500, 72)


def desis(S, a, b, kanal, k, rapat, rpm):
    """Spektrum derau (per Hz) di KISI: di bawah 900 Hz dari sela-sela nada, di atasnya langsung."""
    F, P = welch(S.x[int(a * SR):int(b * SR), kanal], SR, nperseg=2048)
    f1 = rpm / 120
    bawah = np.exp(np.interp(np.log(KISI), np.log(k * f1), np.log(rapat / f1 + 1e-15)))
    P = median_filter(P, 9)
    atas = np.exp(np.interp(KISI, F, np.log(P + 1e-15)))
    u = np.clip((KISI - 700) / 400, 0, 1)
    return gaussian_filter1d(db(np.exp(np.log(bawah) * (1 - u) + np.log(atas) * u)), 1.6)


def putar_h(H, G, acuan=None):
    """Denyut digeser supaya nada pembakaran mulai dari sudut nol, sama seperti nadanya. Silinder mana yang pertama tidak ketahuan: diambil yang paling mirip acuan."""
    G = np.array(G)
    g = np.angle(np.exp(4j * G).sum()) / 4
    calon = [np.array([np.interp(np.arange(64) - (g / (2 * np.pi) + q / 4) * 64, np.arange(64), h, period=64) for h in H]) for q in range(4)]
    return calon[0] if acuan is None else max(calon, key=lambda c: (c[1:] * acuan[1:]).sum())


BIDANG = [(300, 1800), (1800, 5000), (5000, 11500)]


def denyut(S, siklus, kanal=1):
    """Keras desis menurut sudut engkol, rata-rata 1. Tiap siklus dibagi 64."""
    H = []
    for lo, hi in BIDANG:
        e = sosfiltfilt(butter(3, [lo, hi], "band", fs=SR, output="sos"), S.x[:, kanal]) ** 2
        cs = np.concatenate([[0], np.cumsum(e)])
        M = []
        for c0, n in siklus:
            tepi = (np.interp(c0 + np.arange(n * 64 + 1) / 64, S.siklus, S.tt) * SR).astype(int)
            q = np.diff(cs[tepi]) / np.maximum(1, np.diff(tepi))
            q = q.reshape(n, 64)
            M.append(q / q.mean(1, keepdims=True))
        q = np.median(np.concatenate(M), 0)       # median: klik dan ketukan sesaat tidak ikut
        q = gaussian_filter1d(q, 1.2, mode="wrap")
        H.append(q / q.mean())
    return np.array(H)


def derau_putar(n, spek_db, H, siklus):
    """Derau acak sepanjang n sampel yang ujungnya menyambung, berspektrum spek_db, berdenyut H tiap siklus."""
    F = np.fft.rfftfreq(n, 1 / SR)
    A = 10 ** (np.interp(np.log(np.maximum(F, 1)), np.log(KISI), spek_db, left=-150, right=-150) / 20)
    A *= np.clip((11500 - F) / 1500, 0, 1)
    fase = np.arange(n) / n * siklus % 1 * 64
    out = np.zeros(n)
    batas = [40] + [b for _, b in BIDANG]
    for i, h in enumerate(H):
        X = (rng.standard_normal(len(F)) + 1j * rng.standard_normal(len(F))) / np.sqrt(2)
        lf = np.log(np.maximum(F, 1))
        naik = 1 if i == 0 else np.clip((lf - np.log(batas[i])) / 0.25 + 0.5, 0, 1)
        turun = 1 if i == 2 else np.clip((np.log(batas[i + 1]) - lf) / 0.25 + 0.5, 0, 1)
        y = np.fft.irfft(X * A * np.sqrt(naik * turun) * np.sqrt(n * SR / 2), n)
        out += y * np.sqrt(np.interp(fase, np.arange(65), np.append(h, h[0])))
    return out


def lambat(n, detik, sigma):
    """Naik turun pelan yang berputar tepat satu loop: siklus mesin asli tidak pernah persis sama."""
    m = max(2, int(detik * 5))
    X = np.zeros(n // 2 + 1, complex)
    X[1:m] = rng.standard_normal(m - 1) + 1j * rng.standard_normal(m - 1)
    y = np.fft.irfft(X, n)
    return np.clip(y / (y.std() + 1e-9), -2.2, 2.2) * sigma


def telinga(F):
    """Kepekaan telinga (bobot K, ITU-R BS.1770): nada rendah dikurangi, nada tinggi dinaikkan."""
    return (F ** 2 / (F ** 2 + 60 ** 2)) * np.sqrt((1 + (F / 1500) ** 2 * 1.585) / (1 + (F / 1500) ** 2))


def jalur(F, rpm, gas):
    """Saringan yang dilewati putaran ini di js/suara.js (_bunyiAvanza, dilihat dari belakang mobil): dieselBodyEQ, loadFilter, cabinFilter. Kalau di sana diubah, di sini ikut."""
    lengkung = np.clip((rpm - 750) / 5750, 0, 1) ** 0.78
    z = np.exp(-2j * np.pi * F / 48000)
    H = np.ones(len(F), complex)
    for f, q in ((2600 + 3400 * lengkung + 3700 * gas, 0.9), (7500, 0.7)):
        w = 2 * np.pi * f / 48000
        al, c = np.sin(w) / 2 / 10 ** (q / 20), np.cos(w)
        H *= (1 - c) / 2 * (1 + z) ** 2 / (1 + al - 2 * c * z + (1 - al) * z ** 2)
    A, w = 10 ** (-6 / 40), 2 * np.pi * 330 / 48000
    al, c = 2 * np.sqrt(A) * np.sin(w) / np.sqrt(2), np.cos(w)
    H *= A * (A + 1 - (A - 1) * c + al + 2 * (A - 1 - (A + 1) * c) * z + (A + 1 - (A - 1) * c - al) * z ** 2)
    H /= A + 1 + (A - 1) * c + al - 2 * (A - 1 + (A + 1) * c) * z + (A + 1 + (A - 1) * c - al) * z ** 2
    return np.abs(H)


def bobot(x, rpm=None, gas=0):
    """Keras menurut telinga, dB. Dengan rpm: sesudah lewat saringan permainan."""
    F = np.fft.rfftfreq(len(x), 1 / SR)
    return 20 * np.log10(np.fft.irfft(np.fft.rfft(x) * telinga(F) * (1 if rpm is None else jalur(F, rpm, gas)), len(x)).std() + 1e-12)


PITA = 400 * 2 ** np.arange(0, 5, 0.5)         # tepi pita setengah oktaf, 400 Hz sampai 9 kHz


def imbang(ruas):
    """Di rekaman, dari diam ke 1500 rpm nada rendahnya naik sekitar 17 dB, desis dan nada di atas 400 Hz cuma 4 sampai 10 dB. Dalam permainan kenaikan
    sebesar itu dimampatkan (semua putaran disamakan kerasnya), jadi bagian atasnya malah tenggelam begitu mobil jalan, dan di speaker HP, yang cuma
    mengeluarkan bagian itu, mesinnya mengecil. Karena itu bagian di atas 400 Hz, nada dan desis bersama, diangkat sampai porsinya sama dengan waktu diam."""
    F = np.arange(20, 11500, 2.0)
    tengah = np.sqrt(PITA[1:] * PITA[:-1])

    def porsi(r, gas):
        f = np.arange(1, len(r["nada"]) + 1) * r["rpm"] / 120
        T, D = 10 ** (r["nada"] / 10), 10 ** (np.interp(np.log(F), np.log(KISI), r["desis"]) / 10) * 2
        T, D = T * (f < 1500) * (telinga(f) * jalur(f, r["rpm"], gas)) ** 2, D * (telinga(F) * jalur(F, r["rpm"], gas)) ** 2
        return np.array([db(T[(f >= a) & (f < b)].sum() + D[(F >= a) & (F < b)].sum()) for a, b in zip(PITA, PITA[1:])]) - db(T.sum() + D.sum())

    # gas dibuka: saringannya ikut membuka, jadi acuannya di tengah antara diam tanpa gas dan diam dengan gas
    acuan = [porsi(ruas["diam"], 0), (porsi(ruas["diam"], 0) + porsi(ruas["diam"], 1)) / 2]
    for n, r in ruas.items():
        if n == "diam":
            continue
        gas = int(n.startswith("naik"))
        # makin tinggi putarannya makin banyak nada mesin (400 sampai 1600 Hz) dan makin sedikit desis, searah dengan rekamannya
        condong = np.interp(np.log(r["rpm"]), np.log([1150, 2590]), [0, 1]) * np.interp(np.log(tengah), np.log([900, 2300]), [2, -6])
        jumlah = 0
        for _ in range(8):
            g = np.clip(acuan[gas] + condong - porsi(r, gas), -12, 14) * 0.7
            jumlah = jumlah + g
            naik = lambda f: np.interp(np.log(f), np.log(np.concatenate([[330], tengah])), np.concatenate([[0], g]))
            r["nada"] = r["nada"] + naik(np.arange(1, len(r["nada"]) + 1) * r["rpm"] / 120)
            r["desis"] = r["desis"] + naik(KISI)
        print(f"  {n:10s} diangkat", " ".join(f"{v:5.1f}" for v in jumlah), "dB")


def buat(rpm, detik, nada_db, sudut, spek_db, H, goyang):
    siklus = max(8, round(detik * rpm / 120))
    n = round(siklus * 120 / rpm * SR / BLOK) * BLOK
    tepat = 120 * siklus * SR / n
    y = np.zeros(n)
    p = 2 * np.pi * np.arange(n) * siklus / n
    gerak = lambat(n, n / SR, 0.012)                 # putaran tidak rata sedikit, dalam siklus pembakaran
    for k, a in enumerate(nada_db, 1):
        if a < -110 or k * tepat / 120 > 1500:
            continue
        y += np.sqrt(2) * 10 ** (a / 20) * (1 + lambat(n, n / SR, goyang)) * np.cos(k * (p + gerak * 2 * np.pi / 4) + sudut[k - 1])
    return y + derau_putar(n, spek_db, H, siklus), tepat


def main():
    ap = argparse.ArgumentParser(description="Suara mesin Avanza untuk Nyetir")
    ap.add_argument("--mesin", type=Path, required=True)
    ap.add_argument("--stater", type=Path, required=True)
    ap.add_argument("--periksa", type=Path, default=None, help="folder untuk hasil ukur (.npz) dan WAV pembanding, di luar repo")
    ar = ap.parse_args()
    KELUAR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        for nama, asal in (("m", ar.mesin), ("s", ar.stater)):
            extract_wav(asal, Path(td) / f"{nama}.wav", channels=2)
        x, st = read_wav_float(Path(td) / "m.wav"), read_wav_float(Path(td) / "s.wav")

    # kanal kanan (1) lebih penuh dan lebih sedikit ucapannya. Kiri (0) dipakai memisahkan angin yang meniup satu mikrofon saja
    t, f = lacak(x[:, 1])
    S = Sudut(x, t, f)
    print("diam terukur", round(float(np.median(S.f[int(DIAM[0] * SR):int(DIAM[1] * SR)])) * 30), "rpm, puncak", round(float(S.f[int(18 * SR):int(37 * SR)].max()) * 30), "rpm")
    ruas = {}

    # ---- diam: beberapa jendela 8 siklus, mediannya. Klik dan nada musik sesaat tersisih
    c0, c1 = int(np.interp(DIAM[0], S.tt, S.siklus)) + 1, int(np.interp(DIAM[1], S.tt, S.siklus))
    J = [(c, 8) for c in range(c0, c1 - 8, 4)]
    U = [S.ukur(c, n, 1) for c, n in J]
    k = U[0][0]
    rpm0 = float(np.mean(S.f[int(DIAM[0] * SR):int(DIAM[1] * SR)]) * 30)
    nada = np.median([u[1] for u in U], 0)
    besar = np.sqrt([u[1] for u in U])
    goyang = float(np.clip(np.median((besar.std(0) / (besar.mean(0) + 1e-9))[np.argsort(nada)[-10:]]), 0.05, 0.2))
    # sudut nada terhadap nada pembakaran, dipakai semua putaran supaya pindah putaran tidak saling meniadakan
    fz = np.array([u[3] for u in U])
    geser = fz[:, 3:4] / 4                               # nada pembakaran (k = 4) digeser ke sudut nol
    # empat kemungkinan seperempat siklus: ambil yang paling cocok dengan jendela pertama
    beres = []
    for z, g in zip(fz, geser):
        c = [np.exp(1j * (z - k * (g[0] + q * np.pi / 2))) for q in range(4)]
        beres.append(c[0] if not beres else max(c, key=lambda v: np.real((v * np.conj(beres[0]) * np.sqrt(nada)).sum())))
    sudut = np.angle(np.sum(beres, 0))
    ruas["diam"] = dict(rpm=rpm0, nada=db(nada), desis=desis(S, 13.0, 13.7, 1, k, np.median([u[2] for u in U], 0), rpm0), H=putar_h(denyut(S, J), [geser[0, 0]]))

    # ---- putaran naik (gas dibuka) dan turun (gas dilepas)
    acuan = ruas["diam"]["H"]
    for rpm in RPM:
        hasil = {}
        for nama, R in (("turun", TURUN), ("naik", NAIK)):
            N, Dk, Dn, J, G = [], [], [], [], []
            for a, b in R:
                if S.f[int(a * SR):int(b * SR)].max() * 30 < rpm * 0.93:
                    continue
                c, n, r = S.jendela(a, b, rpm)
                J.append((c, n))
                kk, p1, d1, z = S.ukur(c, n, 1); G.append(z[3] / 4)
                _, p0, d0, _ = S.ukur(c, n, 0)
                if n < 8:
                    # Putaran lewat terlalu cepat: nada-nada rapat di bawah 450 Hz belum terpisah dan terbaca sebagai derau. Di putaran diam, yang terpisah baik, tempat itu hampir semuanya nada
                    for p_, d_ in ((p1, d1), (p0, d0)):
                        q = 0.8 * np.clip((600 - kk * r / 120) / 150, 0, 1)
                        p_ += q * d_; d_ *= 1 - q
                skala = 1 / p1.sum()                    # keras otomatis HP dibuang
                ta, tb = S.t[c * TITIK], S.t[(c + n) * TITIK]
                p = np.zeros(399); p[:len(p1)] = p1 * skala
                N.append(p)
                Dn.append(desis(S, ta, tb, 1, kk, d1, r) + db(skala))
                Dk.append(desis(S, ta, tb, 0, kk, d0, r) + db(skala))
            hasil[nama] = [db(np.median(N, 0) if len(N) > 2 else np.mean(N, 0)), np.median(Dn, 0), np.median(Dk, 0), J, G]
        # Waktu gas dibuka, mikrofon kanan ditiup angin: derau 0,2 sampai 2 kHz di kanan naik 10 sampai 20 dB, di kiri tidak. Itu bukan suara mesin.
        # Derau mesinnya diambil dari kiri, dibawa ke kanan memakai selisih kanan dan kiri waktu gas dilepas
        tn, nk = hasil["turun"], hasil["naik"]
        nk[1] = np.minimum(nk[1], np.maximum(nk[2] + tn[1] - tn[2], tn[1] - 3))
        for nama in hasil:
            d = hasil[nama]
            ruas[f"{nama}{rpm}"] = dict(rpm=rpm, nada=d[0], desis=d[1], H=putar_h(denyut(S, d[3]), d[4], acuan))
            acuan = ruas[f"{nama}{rpm}"]["H"]

    # ---- HP menekan nada tingginya sejak 19,1 detik (4 sampai 8 dB dalam sekejap, di tengah gas pertama, di dua kanal). Dikembalikan sebagian
    angkat = 6 * np.clip((np.log(KISI) - np.log(900)) / (np.log(2500) - np.log(900)), 0, 1)
    for n, r in ruas.items():
        if n != "diam":
            r["desis"] = r["desis"] + angkat

    # ---- 5400 rpm, perkiraan: keras tiap nada = sifat kelipatannya + gema badan mobil di frekuensinya, dicocokkan ke semua yang terukur
    simpul = np.geomspace(30, 1500, 18)
    for nama in ("turun", "naik"):
        A, B = [], []
        for i, rpm in enumerate(RPM):
            v = ruas[f"{nama}{rpm}"]["nada"]
            for kk in range(1, 49):
                fr = kk * rpm / 120
                if v[kk - 1] < -70 or fr > 1500:
                    continue
                q = np.interp(np.log(fr), np.log(simpul), np.arange(18))
                b = np.zeros(48 + 18 + 4); b[kk - 1] = 1; j = min(16, int(q)); b[48 + j] = 1 - (q - j); b[48 + j + 1] = q - j; b[66 + i] = 1
                A.append(b); B.append(v[kk - 1])
        A = np.vstack([A, 0.35 * np.eye(70), 1.5 * np.pad(np.diff(np.eye(18), axis=0), ((0, 0), (48, 4)))])
        rata = float(np.mean(B))
        p = np.linalg.lstsq(A, np.concatenate([np.array(B) - rata, np.zeros(70 + 17)]), rcond=None)[0]
        kk = np.arange(1, 49)
        v = np.full(399, -120.0)
        fr = kk * ATAS / 120
        v[:48] = np.where(fr < 1500, rata + p[:48] + np.interp(np.log(fr), np.log(simpul), p[48:66]) + p[69], -120)
        atas = ruas[f"{nama}{RPM[-1]}"]
        v[:48] = np.minimum(v[:48], atas["nada"][:48] + 5)      # jangan mengarang nada yang di 3900 rpm hampir tidak ada
        v += db(np.sum(10 ** (atas["nada"] / 10))) - db(np.sum(10 ** (v / 10)))
        ruas[f"{nama}{ATAS}"] = dict(rpm=ATAS, nada=v, desis=atas["desis"] + 1.5, H=atas["H"], kira=True)

    # ---- susun, samakan keras sesudah saringan permainan, simpan
    imbang(ruas)
    info = {"pad": PAD_SEC, "sampleRate": SR, "loops": [], "stater": {}}
    total, wav = 0, {}
    for nama, r in ruas.items():
        a = r["nada"]
        s = np.resize(sudut, len(a)) if len(sudut) < len(a) else sudut
        y, tepat = buat(r["rpm"], 2.6 if nama == "diam" else 1.45, a, s, r["desis"], r["H"], goyang if nama == "diam" else goyang * 0.7)
        y -= y.mean()
        y *= 10 ** ((-22.2 - bobot(y, r["rpm"], int(nama.startswith("naik")))) / 20)
        wav[nama] = y
        berkas = f"{nama}.mp3" if nama == "diam" else f"{nama[:5].rstrip('0123456789')}-{r['rpm']}.mp3"
        write_mp3(add_periodic_pad(y[:, None]), KELUAR / berkas, bitrate="56k")
        total += (KELUAR / berkas).stat().st_size
        info["loops"].append({"file": berkas, "dur": round(len(y) / SR, 8), "rpm": round(tepat, 4), **({} if nama == "diam" else {"gas": int(nama.startswith("naik"))}), **({"perkiraan": True} if r.get("kira") else {})})
        print(f"  {berkas:15s} {tepat:8.2f} rpm  {len(y) / SR:.3f} dtk  rms {20 * np.log10(y.std()):6.1f}  puncak {20 * np.log10(np.abs(y).max()):5.1f} dB  pembakaran {a[3] - db(np.sum(10 ** (a / 10))):5.1f} dB  desis/nada {bobot(derau_putar(len(y), r['desis'], r['H'], 8)) - db(np.sum(10 ** (a / 10))):5.1f} dB")

    # ---- stater: satu-satunya potongan asli. Dua kanal dirata-rata, di bawah 55 Hz (tangan yang memegang HP) dibuang, ujungnya memudar ke mesin yang sudah hidup
    a, b = (int(v * SR) for v in STATER)
    y = sosfiltfilt(butter(3, 55, "high", fs=SR, output="sos"), st, axis=0)[a:b].mean(1)
    # musik di 110 Hz ikut di sini: ditekan 12 dB, sempit
    X = np.fft.rfft(y); F = np.fft.rfftfreq(len(y), 1 / SR); X *= 1 - 0.75 * np.exp(-((F - 110) / 9) ** 2); y = np.fft.irfft(X, len(y))
    n1, n2 = int(0.012 * SR), int(0.42 * SR)
    y[:n1] *= np.sin(np.linspace(0, np.pi / 2, n1)) ** 2
    y[-n2:] *= np.cos(np.linspace(0, np.pi / 2, n2)) ** 2
    y *= 10 ** ((-18 - bobot(y)) / 20)
    y = 0.8 * np.tanh(y / 0.8)
    write_mp3(np.concatenate([y, np.zeros(int(0.05 * SR))])[:, None], KELUAR / "stater.mp3", bitrate="80k")
    total += (KELUAR / "stater.mp3").stat().st_size
    info["stater"] = {"file": "stater.mp3", "dur": round(len(y) / SR, 4), "hidup": round(5.57 - STATER[0], 3)}
    (KELUAR / "info.json").write_text(json.dumps(info, indent=1) + "\n", encoding="utf-8")
    print(f"goyangan siklus {goyang:.3f} | total {total / 1024:.1f} KB")
    if ar.periksa:
        ar.periksa.mkdir(parents=True, exist_ok=True)
        np.savez(ar.periksa / "ukuran.npz", t=t, f=f, kisi=KISI, sudut=sudut, **{f"{n}_{q}": r[q] for n, r in ruas.items() for q in ("nada", "desis", "H")})
        np.savez(ar.periksa / "loop.npz", stater=y, **wav)


if __name__ == "__main__":
    main()
