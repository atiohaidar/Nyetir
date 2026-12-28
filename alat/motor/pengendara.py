"""Pengendara motor: hoodie, celana, sarung tangan, sepatu, dan helm. Tidak dimodel tangan: tiap ruas = kapsul yang tebalnya berubah, disatukan halus, lalu dijadikan segitiga (marching cubes).
Posenya menurut ukuran motornya: duduk di jok, tangan di grip, kaki di pijakan. Sumbu: x maju dari gandar belakang, y atas, z kanan (meter).
Jalankan: python3 alat/motor/pengendara.py KELUAR.json (butuh numpy dan scikit-image), lalu alat/motor/berkas.mjs"""
import json, sys
import numpy as np
from skimage.measure import marching_cubes
P = np.array
HIP, LUTUT, MATAKAKI = P([.31, .905, .085]), P([.655, .765, .215]), P([.325, .385, .185])
BAHU, SIKU, TANGAN = P([.645, 1.275, .175]), P([.735, 1.015, .345]), P([.945, .862, .272])
def kapsul(X, a, b, ra, rb):  # jarak ke kerucut berujung bulat
    d = b - a; t = np.clip(((X - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(X - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def bulat(X, c, r, putar=0.):  # elipsoid, dimiringkan di bidang x-y
    q = X - P(c); k, s = np.cos(putar), np.sin(putar); q = np.stack([q[..., 0] * k + q[..., 1] * s, -q[..., 0] * s + q[..., 1] * k, q[..., 2]], -1) / P(r); n = np.linalg.norm(q, axis=-1); m = np.linalg.norm(q / P(r), axis=-1); return n * (n - 1) / np.maximum(m, 1e-6)
def satu(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def cermin(X): Y = X.copy(); Y[..., 2] = np.abs(Y[..., 2]); return Y
def kerut(X, kuat, f): return kuat * (np.sin(X[..., 0] * f + 2.1 * np.sin(X[..., 1] * f * .7)) * np.sin(X[..., 1] * f * 1.3 + 1.7 * np.sin(X[..., 2] * f)) )
# ---------- hoodie: longgar, kusut, tudungnya terlipat di punggung. Dicontoh dari foto jaket aslinya; sablonnya di js/motor.js
SUMBU, MUKA = P([.646, .763, 0]), P([.763, -.646, 0])  # sepanjang badan dari pinggang ke leher, dan arah dada
def lipat(f):  # penampang lipatan kain: punggungnya sempit, lembahnya lebar
    return np.exp(2.2 * (np.cos(f) - 1)) - .33
def jendela(t, a, b, l): return np.clip((t - a) / l, 0, 1) * np.clip((b - t) / l, 0, 1)
def gelombang(X, f, s): return np.sin(X[..., 0] * f + s) * np.cos(X[..., 1] * f * .83 + 1.7 * s) + np.sin(X[..., 2] * f * 1.17 + 2.3 * s + X[..., 0] * f * .4)
def lengan_baju(X, Y):
    out = []
    for a, b, ra, rb, no in ((BAHU, SIKU, .083, .068, 0), (SIKU, SIKU + (TANGAN - SIKU) * .86, .068, .047, 1)):
        d = b - a; pj = np.linalg.norm(d); d = d / pj; q = Y - a; t = q @ d; s1 = np.cross(d, P([0, 0, 1.])); s1 /= np.linalg.norm(s1); s2 = np.cross(d, s1); sudut = np.arctan2(q @ s2, q @ s1); g = gelombang(X, 17, no * 2.1 + 1)
        # lipatan melingkar miring, paling rapat di siku dan di pergelangan
        w = (jendela(t, pj * .42, pj * 1.25, .06) if no == 0 else np.maximum(jendela(t, -.06, pj * .38, .05), .8 * jendela(t, pj * .58, pj * .97, .03))); k = kapsul(Y, a, b, ra, rb) - .0110 * w * np.clip(.62 + .55 * np.sin(sudut * 1.0 + t * 19 + no * 2 + .8 * g), .05, 1.1) * lipat(t * 105 + 2.3 * np.sin(sudut + no) + 1.5 * g) - .0028 * g
        if no: k = np.maximum(k, t - pj)  # ujung lengan dipotong lurus
        out.append(k)
    return satu(out[0], out[1], .022)
def jaket(X):
    Y = cermin(X); g = gelombang(X, 11, .7); g2 = gelombang(X, 23, 2.2); s = (X - HIP * P([1, 1, 0])) @ SUMBU; m = (X - HIP * P([1, 1, 0])) @ MUKA
    d = bulat(Y, [.335, .975, 0], [.150, .180, .188], -.70); d = satu(d, bulat(Y, [.485, 1.125, 0], [.148, .200, .204], -.80), .09); d = satu(d, bulat(Y, [.615, 1.238, 0], [.112, .135, .200], -.75), .07); d = satu(d, bulat(Y, [.47, 1.02, 0], [.105, .13, .165], -.6), .06)
    kuat = np.clip(.55 + .45 * gelombang(X, 8, 3.1), 0, 1.2); d = d - .0175 * jendela(s, -.04, .27, .10) * kuat * lipat(s * 62 + 2.2 * g + 9 * X[..., 2] * np.sign(X[..., 2] + .04)) - .0125 * jendela(s, .14, .50, .10) * np.clip(1.1 - kuat, 0, 1) * lipat((s * .75 - Y[..., 2] * 1.15) * 46 + 1.8 * g + 1.2 * np.sin(X[..., 2] * 11)) - .0032 * g - .0012 * g2
    # kantong depan: selapis kain lagi di perut, tepi sampingnya miring
    d = d - .0045 * np.clip((.150 - Y[..., 2] - .28 * np.clip(s - .10, 0, 1)) / .008, 0, 1) * np.clip((s - .05) / .008, 0, 1) * np.clip((.24 - s) / .008, 0, 1) * (m > .02)
    d = np.maximum(d, .838 + .26 * (Y[..., 0] - .20) - Y[..., 1])  # kelim bawah: lurus tanpa karet, belakangnya menutup pinggul
    d = satu(d, lengan_baju(X, Y), .045)
    # kerah dan tudung yang jatuh ke belakang: dua lapis kain dengan lipatan di antaranya
    q = Y - P([.675, 1.318, 0]); h = q @ P([.52, .854, 0]); r = np.hypot(q @ P([.854, -.52, 0]), q[..., 2] * .92); kerah = np.hypot(r - .083, h * .8) - .027 - .003 * g; d = satu(d, kerah, .02)
    tudung = bulat(Y, [.545, 1.338, 0], [.050, .125, .138], -.95) - .006 * np.clip(.6 + .5 * g2, 0, 1) * lipat(((X - P([.545, 1.338, 0])) @ SUMBU) * 48 + 150 * Y[..., 2] ** 2 + 1.4 * g) - .003 * g
    bibir = bulat(Y, [.600, 1.392, 0], [.026, .070, .120], -1.0) - .002 * g2; tudung = satu(tudung, bibir, .012); return satu(d, tudung, .014)
def celana(X):
    Y = cermin(X); d = bulat(Y, [.31, .90, 0], [.14, .10, .165], -.2); d = satu(d, kapsul(Y, HIP, LUTUT, .092, .064), .05); d = satu(d, kapsul(Y, LUTUT, MATAKAKI, .062, .047), .03); return d + kerut(X, .003, 40)
def sarung(X):
    Y = cermin(X); arah = (TANGAN - SIKU) / np.linalg.norm(TANGAN - SIKU); d = kapsul(Y, SIKU + (TANGAN - SIKU) * .74, TANGAN - arah * .012, .041, .038); g0, g1 = P([.963, .838, .238]), P([.945, .832, .315])
    d = satu(d, kapsul(Y, g0 + P([-.012, .022, 0]), g1 + P([-.012, .022, 0]), .030, .027), .02)
    for i in range(4): c = g0 + (g1 - g0) * (.06 + .29 * i); d = satu(d, kapsul(Y, c + P([.022, .024, 0]), c + P([.036, -.014, 0]), .0125, .0115), .006)
    return satu(d, kapsul(Y, g0 + P([-.03, .012, -.004]), g0 + P([.012, -.02, .002]), .0135, .011), .008)
def sepatu(X):
    Y = cermin(X); d = kapsul(Y, MATAKAKI + P([.012, .075, .002]), MATAKAKI, .056, .050); d = satu(d, kapsul(Y, MATAKAKI + P([-.018, -.035, 0]), MATAKAKI + P([.10, -.042, .006]), .040, .037), .03); d = satu(d, kapsul(Y, MATAKAKI + P([.08, -.045, .006]), MATAKAKI + P([.165, -.057, .012]), .038, .030), .03); return np.maximum(d, (MATAKAKI[1] - .083) - Y[..., 1])
KEPALA = P([.80, 1.465, 0])
def helm(X):
    Y = cermin(X); d = bulat(Y, KEPALA, [.150, .138, .125], .10); d = satu(d, bulat(Y, KEPALA + P([.070, -.075, 0]), [.098, .062, .088], -.12), .05); d = satu(d, bulat(Y, KEPALA + P([-.105, .035, 0]), [.075, .040, .055], .25), .03)
    d = np.maximum(d, -(Y[..., 1] - (KEPALA[1] - .142))); q = Y - KEPALA; celah = np.maximum(np.abs(q[..., 1] - .005 + q[..., 0] * .10) - .050, .035 - q[..., 0]); return d + .0045 * np.clip(1 - np.abs(celah) / .004, 0, 1)
def baju(X):  # satu warna; sablon dan jahitannya dilukis shader (js/motor.js) supaya tepinya halus di segitiga yang besar
    return np.full(len(X), 'jaket', object)
def topi(X):
    q = cermin(X) - KEPALA; w = np.full(len(X), 'helm', object); w[q[:, 1] < -.128] = 'karet'; return w
keluar = []
def buat(nama, f, warna, kotak, sel, bobot=None):
    lo, hi = P(kotak[0], float), P(kotak[1], float); n = np.ceil((hi - lo) / sel).astype(int) + 1; G = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * sel for i in range(3)], indexing='ij'), -1); V, F, _, _ = marching_cubes(f(G), 0, spacing=(sel,) * 3); V = V + lo
    e = 1e-3; N = np.stack([f(V + e * np.eye(3)[i]) - f(V - e * np.eye(3)[i]) for i in range(3)], -1); N /= np.linalg.norm(N, axis=1, keepdims=True); T = V[F]; s = np.einsum('ij,ij->i', np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), N[F].mean(1)); F[s < 0] = F[s < 0][:, ::-1]
    # warna per segitiga, jadi batasnya tajam; titik di batas digandakan di berkas.mjs
    keluar.append(dict(nama=nama, P=np.round(V, 5).ravel().tolist(), N=np.round(N, 4).ravel().tolist(), I=F.ravel().tolist(), W=warna(V[F].mean(1)).tolist() if callable(warna) else [warna] * len(F), B=(bobot(V) if bobot else np.zeros(len(V))).round(3).tolist())); print(nama, len(F), 'segitiga')
def lengan(V):  # bagian yang ikut setang: 0 di bahu, 1 di tangan
    Y = cermin(V); t = np.clip(((Y - BAHU) @ (SIKU - BAHU)) / np.sum((SIKU - BAHU) ** 2), 0, 1); u = np.clip(((Y - SIKU) @ (TANGAN - SIKU)) / np.sum((TANGAN - SIKU) ** 2), 0, 1); dekat = np.clip((.125 - np.minimum(kapsul(Y, BAHU, SIKU, 0, 0), kapsul(Y, SIKU, TANGAN, 0, 0))) / .04, 0, 1); return np.where(Y[:, 2] > .15, np.where(u > 0, .35 + .65 * u, .35 * t ** 2), 0) * dekat  # sisi badan hoodie yang longgar tidak ikut
buat('orang', jaket, baju, [[.10, .76, -.48], [1.0, 1.50, .48]], .0065, lengan)
buat('orang', celana, 'celana', [[.12, .30, -.34], [.76, 1.04, .34]], .0095)
buat('orang', sarung, 'sarung', [[.83, .76, -.40], [1.04, .97, .40]], .0055, lambda V: np.ones(len(V)))
buat('orang', sepatu, 'sepatu', [[.22, .28, -.28], [.56, .53, .28]], .0075)
buat('helm', helm, topi, [[.55, 1.28, -.17], [1.02, 1.64, .17]], .0055)
json.dump(keluar, open(sys.argv[1], 'w'))
