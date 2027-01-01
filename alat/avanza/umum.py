"""Perkakas pembuat bodi Avanza: permukaan mulus dari kurva ukur, potongan panel, sapuan, dan penulis GLB.
Sumbu acuan: +X depan, +Y atas, +Z kanan (sisi sopir), x=0 di poros belakang, y=0 tanah. Penulis GLB menggeser x ke tengah wheelbase.
Badan mobil = satu fungsi f(P): negatif di dalam, nol di kulit. Titik jaring ditaruh tepat di f=0 dan arah permukaannya diambil dari turunan f, jadi pantulannya tidak bergantung pada bentuk segitiga."""
import json, struct, numpy as np, scipy.sparse as sp, scipy.sparse.linalg as spl
from scipy.spatial import cKDTree
A = np.asarray

# ---------- medan: permukaan B-spline kubik seragam w(u, v), dicocokkan ke data dengan tenaga lentur sekecil mungkin
def _basis(t, d):
    if d == 0: return np.stack([(1-t)**3, 3*t**3-6*t*t+4, -3*t**3+3*t*t+3*t+1, t**3], -1)/6
    if d == 1: return np.stack([-(1-t)**2, 3*t*t-4*t, -3*t*t+2*t+1, t*t], -1)/2
    if d == 2: return np.stack([1-t, 3*t-2, -3*t+1, t], -1)
    o = np.ones_like(t); return np.stack([-o, 3*o, -3*o, o], -1)
class Medan:
    dua, tiga = .15, .12
    def __init__(s, u, v, hu, hv, simetri=False, lentur=(1, 1)):
        s.u0, s.v0, s.sim, s.lentur = u[0], v[0], simetri, lentur; s.nu = round((u[1]-u[0])/hu); s.nv = round((v[1]-v[0])/hv); s.hu, s.hv = (u[1]-u[0])/s.nu, (v[1]-v[0])/s.nv
        s.n = (s.nu+3)*(s.nv+3); s.c = np.zeros(s.n)
        if simetri: # v = z dan w genap terhadap z: koefisien cermin disamakan
            assert abs(v[0]+v[1]) < 1e-9; J = np.arange(s.n).reshape(s.nu+3, s.nv+3); K = np.minimum(J, J[:, ::-1]); q, k = np.unique(K, return_inverse=True); s.M = sp.csr_matrix((np.ones(s.n), (np.arange(s.n), k.ravel())), (s.n, len(q)))
        else: s.M = sp.identity(s.n, format='csr')
        s.m = s.M.shape[1]
    def _sel(s, u, v, du, dv):
        a = np.clip((A(u, float)-s.u0)/s.hu, 0, s.nu-1e-9); b = np.clip((A(v, float)-s.v0)/s.hv, 0, s.nv-1e-9); i, j = a.astype(int), b.astype(int)
        return i, j, _basis(a-i, du)/s.hu**du, _basis(b-j, dv)/s.hv**dv
    def ev(s, u, v, du=0, dv=0):
        i, j, p, q = s._sel(u, v, du, dv); w = 0
        C = s.c.reshape(s.nu+3, s.nv+3)
        for a in range(4):
            for b in range(4): w = w+C[i+a, j+b]*p[..., a]*q[..., b]
        return w
    def baris(s, u, v, du=0, dv=0):
        i, j, p, q = s._sel(u, v, du, dv); n = len(i); r = np.repeat(np.arange(n), 16); k = ((i[:, None, None]+np.arange(4)[None, :, None])*(s.nv+3)+j[:, None, None]+np.arange(4)[None, None, :]).reshape(n, 16)
        return sp.csr_matrix(((p[:, :, None]*q[:, None, :]).reshape(-1), (r, k.ravel())), (n, s.n))@s.M
    def tenaga(s):
        g = np.array([.21, .79]); U, V = np.meshgrid(s.u0+(np.arange(s.nu)[:, None]+g).ravel()*s.hu, s.v0+(np.arange(s.nv)[:, None]+g).ravel()*s.hv, indexing='ij'); U, V = U.ravel(), V.ravel(); a = (s.hu*s.hv/4)**.5; lu, lv = s.lentur
        L = [s.baris(U, V, d, 3-d)*(a*k*lu**d*lv**(3-d)*s.tiga) for d, k in ((0, 1), (1, 3**.5), (2, 3**.5), (3, 1))]+[s.baris(U, V, d, 2-d)*(a*k*lu**d*lv**(2-d)*s.dua) for d, k in ((0, 1), (1, 2**.5), (2, 1))]
        return sp.vstack(L)
    def isi(s, q): s.c = s.M@q; s.q = q

# irisan dan gabungan berlengkung: seperti lingkaran berjari-jari r, tetapi kelengkungannya masuk pelan (pangkat 2.5) supaya garis pantulan tidak patah
PG = 2.5
def iris(a, b, r):
    r = np.maximum(r, 1e-6); u, v = np.maximum(r+a, 0), np.maximum(r+b, 0); return np.minimum(np.maximum(a, b), -r)+(u**PG+v**PG)**(1/PG)
def gabung(a, b, r): return -iris(-a, -b, r)
def halus(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*t*(t*(6*t-15)+10)
def gradien(f, P, h=4e-4): return np.stack([f(P+e)-f(P-e) for e in np.eye(3)*h], -1)/(2*h)
def satuan(v): return v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def arah(f, P, h=4e-4): return satuan(gradien(f, P, h))
def tembus(f, O, D, t0=0., n=70, tol=1e-7):
    """berjalan dari luar ke dalam sepanjang sinar sampai f=0"""
    t = np.full(len(O), t0, float); lama = np.full(len(O), np.inf); hid = np.arange(len(O))
    for i in range(n):
        F = f(O[hid]+D[hid]*t[hid, None]); t[hid] += np.clip(F, -.05, .15)*(.95 if i < 40 else .7); hid = hid[np.abs(F) > tol]
        if not len(hid): break
    return O+D*t[:, None], t
def tempel(f, P, n=12):
    """titik terdekat di kulit (langkah Newton searah turunan)"""
    P = A(P, float).copy()
    for _ in range(n):
        F = f(P); g = gradien(f, P); P -= g*(F/np.maximum((g*g).sum(-1), .2))[:, None]
        if np.abs(F).max() < 1e-7: break
    return P

# ---------- kurva
def rapat(P, n=None, jarak=None):
    P = A(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = n or max(2, int(np.ceil(d[-1]/jarak))+1); t = np.linspace(0, d[-1], n); return np.stack([np.interp(t, d, P[:, c]) for c in range(P.shape[1])], 1)
def mulus(P, n=60, s=0., k=3):
    """spline lewat titik P; s = simpangan rata-rata yang boleh (meter)"""
    from scipy.interpolate import splprep, splev
    P = A(P, float); q, _ = splprep(P.T, s=len(P)*s*s, k=min(k, len(P)-1)); return np.stack(splev(np.linspace(0, 1, n), q), 1)
def sudut(P, r, n=6):
    """garis patah tertutup dengan sudut dibulatkan; r satu angka atau per sudut"""
    P = A(P, float); m = len(P); r = np.broadcast_to(r, m); O = []
    for i in range(m):
        a, b, c = P[i-1], P[i], P[(i+1) % m]; u, v = a-b, c-b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); d = min(r[i], .48*lu, .48*lv)
        if d <= 0: O.append(b[None]); continue
        p, q = b+u/lu*d, b+v/lv*d; t = np.linspace(0, 1, n+1)[:, None]; O.append((1-t)**2*p+2*t*(1-t)*b+t*t*q)
    return np.concatenate(O)

# ---------- jaring: P titik, N arah, I segitiga, W nomor palet per titik (hanya trim), U uv (hanya pelat)
class Jaring:
    def __init__(s, P=None, N=None, I=None, W=0, U=None):
        s.P = A(P if P is not None else np.zeros((0, 3)), float).reshape(-1, 3); s.N = A(N if N is not None else np.zeros((0, 3)), float).reshape(-1, 3); s.I = A(I if I is not None else np.zeros((0, 3)), int).reshape(-1, 3)
        s.W = np.broadcast_to(A(W), len(s.P)).astype(int).copy(); s.U = np.zeros((len(s.P), 2)) if U is None else A(U, float)
    def __add__(s, o): return Jaring(np.r_[s.P, o.P], np.r_[s.N, o.N], np.r_[s.I, o.I+len(s.P)], np.r_[s.W, o.W], np.r_[s.U, o.U])
    def cermin(s): k = np.array([1, 1, -1.]); return Jaring(s.P*k, s.N*k, s.I[:, ::-1], s.W, s.U)
    def dua(s): return s+s.cermin()
    def balik(s): return Jaring(s.P, -s.N, s.I[:, ::-1], s.W, s.U)
    def warna(s, w): return Jaring(s.P, s.N, s.I, w, s.U)
    def ubah(s, R=np.eye(3), t=(0, 0, 0)): R = A(R, float); q = Jaring(s.P@R.T+A(t), satuan(s.N@np.linalg.inv(R)), s.I, s.W, s.U); return Jaring(q.P, q.N, q.I[:, ::-1], q.W, q.U) if np.linalg.det(R) < 0 else q
    def hadap(s):
        """balik segitiga yang berlawanan dengan arah titiknya"""
        a, b, c = (s.P[s.I[:, i]] for i in range(3)); g = np.cross(b-a, c-a); m = s.N[s.I].sum(1); k = (g*m).sum(1) < 0; s.I[k] = s.I[k][:, ::-1]; L = np.linalg.norm(g, axis=1); s.I = s.I[L > 1e-11]; return s
    def rapikan(s):
        """satukan titik kembar, buang yang tidak dipakai"""
        k = np.c_[np.round(s.P*2e5), np.round(s.N*300), s.W, np.round(s.U*4096)].astype(np.int64); _, i, j = np.unique(k, axis=0, return_index=True, return_inverse=True); I = j.ravel()[s.I]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]
        u, q = np.unique(I, return_inverse=True); i = i[u]; return Jaring(s.P[i], s.N[i], q.reshape(-1, 3), s.W[i], s.U[i])
def jumlah(L): return sum(L[1:], L[0]) if L else Jaring()
def lembar(G, tutup=(False, False), N=None, W=0, balik=False):
    """kisi titik G[i][j] jadi jaring; arah dari turunan kisi"""
    G = A(G, float); a, b = G.shape[:2]
    if N is None:
        beda = lambda G, k, t: (np.roll(G, -1, k)-np.roll(G, 1, k)) if t else np.gradient(G, axis=k); N = satuan(np.cross(beda(G, 0, tutup[0]), beda(G, 1, tutup[1])))
        if balik: N = -N
    i, j = np.meshgrid(np.arange(a if tutup[0] else a-1), np.arange(b if tutup[1] else b-1), indexing='ij'); i, j = i.ravel(), j.ravel(); p, q, r, s = i*b+j, (i+1) % a*b+j, (i+1) % a*b+(j+1) % b, i*b+(j+1) % b
    return Jaring(G.reshape(-1, 3), N.reshape(-1, 3), np.r_[np.c_[p, q, r], np.c_[p, r, s]], W).hadap()
def datar(P, tepi, W=0, luar=False):
    """P titik unik, tepi daftar segitiga atau segi empat: tiap sisi punya arah sendiri"""
    O = []
    for f in tepi: q = A([P[i] for i in f], float); n = satuan(np.cross(q[1]-q[0], q[2]-q[0])); n, q = (-n, q[::-1]) if luar and n@(q.mean(0)-A(P, float).mean(0)) < 0 else (n, q); O.append(Jaring(q, np.repeat(n[None], len(q), 0), [[0, i, i+1] for i in range(1, len(q)-1)], W))
    return jumlah(O)
def kotak(c, s, W=0, R=np.eye(3)):
    s = A(s, float)/2; P = [A([x, y, z])*s for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; j = datar(P, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], W); return j.ubah(R, c)
def bingkai(P, atas=None, tutup=False):
    """arah maju, samping, dan atas di tiap titik lintasan"""
    P = A(P, float); T = (np.roll(P, -1, 0)-np.roll(P, 1, 0)) if tutup else np.gradient(P, axis=0); T = satuan(T)
    if atas is None: # bingkai yang paling sedikit berputar
        u = np.cross(T[0], [0, 1, 0]); u = np.cross(T[0], [1, 0, 0]) if np.linalg.norm(u) < .1 else u; U = [satuan(u)]
        for t in T[1:]: U.append(satuan(U[-1]-t*(U[-1]@t)))
        U = A(U)
    else: atas = np.broadcast_to(A(atas, float), P.shape); U = satuan(atas-T*(atas*T).sum(1, keepdims=True))
    return T, satuan(np.cross(T, U)), U
def sapu(P, penampang, atas=None, tutup=False, W=0, skala=None, ujung=True, tajam=False):
    """penampang [(samping, atas)] tertutup ditarik sepanjang P. tajam = tiap sisi penampang punya arah sendiri"""
    P = A(P, float); T, S, U = bingkai(P, atas, tutup); Q = A(penampang, float); k = np.ones(len(P)) if skala is None else np.broadcast_to(skala, len(P)); luas = .5*sum(Q[i-1, 0]*Q[i, 1]-Q[i, 0]*Q[i-1, 1] for i in range(len(Q))); Q = Q[::-1] if luas < 0 else Q
    G = P[:, None]+k[:, None, None]*(S[:, None]*Q[None, :, :1]+U[:, None]*Q[None, :, 1:]); m = len(Q)
    if tajam:
        L = []
        for i in range(m): a, b = Q[i], Q[(i+1) % m]; d = b-a; n = satuan(A([d[1], -d[0]])); N = S*n[0]+U*n[1]; L.append(lembar(np.stack([G[:, i], G[:, (i+1) % m]], 1), (tutup, False), np.stack([N, N], 1), W))
        j = jumlah(L)
    else: j = lembar(G, (tutup, True), None, W); c = P[np.minimum(np.arange(len(j.P))//m, len(P)-1)]; k = ((j.P-c)*j.N).sum() < 0; j = j.balik() if k else j
    if ujung and not tutup:
        for e, s in ((0, -1), (-1, 1)): c = G[e].mean(0); n = T[e]*s; j = j+Jaring(np.r_[c[None], G[e]], np.repeat(n[None], m+1, 0), [[0, i+1, (i+1) % m+1] for i in range(m)], W).hadap()
    return j
def bundar(r, n=10, r2=None, f=0): t = np.arange(n)/n*2*np.pi+f; return np.c_[np.cos(t)*r, np.sin(t)*(r2 or r)]
def putar(profil, n, c=(0, 0, 0), sumbu=(1, 0, 0), W=0, tajam=22, skala=(1, 1), atas=(0, 1, 0)):
    """profil [(jari, maju)] diputar mengelilingi sumbu; sudut yang lebih tajam dari 'tajam' derajat dibelah arahnya"""
    Q = A(profil, float); Q = Q[::-1] if Q[0, 0] == 0 and Q[0, 1] >= Q[-1, 1] else Q; a = satuan(A(sumbu, float)); v = satuan(A(atas, float)-a*(A(atas, float)@a)); u = np.cross(v, a); t = np.arange(n)/n*2*np.pi; L = []; d = np.diff(Q, axis=0); n2 = satuan(np.c_[d[:, 1], -d[:, 0]]); ruas = [[0]]
    for i in range(1, len(Q)-1):
        ruas[-1].append(i)
        if n2[i-1]@n2[i] < np.cos(np.radians(tajam)): ruas.append([i])
    ruas[-1].append(len(Q)-1)
    for r in ruas:
        q = Q[r]; nn = n2[r[0]:r[-1]]; m = satuan(np.r_[nn[:1], nn[:-1]+nn[1:], nn[-1:]]); G = A(c)+(q[:, None, :1]*(np.cos(t)[None, :, None]*u*skala[0]+np.sin(t)[None, :, None]*v*skala[1])+q[:, None, 1:]*a); N = satuan(m[:, None, :1]*(np.cos(t)[None, :, None]*u/skala[0]+np.sin(t)[None, :, None]*v/skala[1])+m[:, None, 1:]*a); L.append(lembar(G, (False, True), N, W))
    return jumlah(L)

# ---------- segitiga di dalam garis tepi
def di_dalam(Q, lup):
    c = np.zeros(len(Q), bool)
    for L in lup:
        a, b = L, np.roll(L, -1, 0)
        for s in range(0, len(Q), 4000):
            q = Q[s:s+4000]; y = q[:, 1:2]; k = (a[None, :, 1] > y) != (b[None, :, 1] > y); d = b[:, 1]-a[:, 1]; d = np.where(np.abs(d) < 1e-15, 1e-15, d); x = a[None, :, 0]+(y-a[None, :, 1])*((b[:, 0]-a[:, 0])/d)[None]; c[s:s+4000] ^= ((k & (q[:, :1] < x)).sum(1) % 2).astype(bool)
    return c
def segitiga(lup, isi=None):
    import bpy; from mathutils.geometry import delaunay_2d_cdt as cdt
    B = np.concatenate(lup); E = []; o = 0
    for L in lup: n = len(L); E += [(o+i, o+(i+1) % n) for i in range(n)]; o += n
    if isinstance(isi, tuple): isi, sisi = isi; E += [(o+int(a), o+int(b)) for a, b in sisi]
    Q = B if isi is None or not len(isi) else np.r_[B, isi]; V, _, F, asal, _, _ = cdt([tuple(q) for q in Q], E, [], 0, 1e-9); V = A([tuple(v) for v in V]); F = A([f for f in F if len(f) == 3]); F = F[di_dalam(V[F].mean(1), lup)]; return V, F, asal

# ---------- peta: titik 3D <-> bidang gambar 2D, dan sinar dari luar menuju kulit
class Peta:
    """atas (x,z), sisi (x,y), belakang/depan (z,y): sejajar. kapsul: mengelilingi ruas sumbu x. tegak: mengelilingi titik (x0,y0) seperti bola"""
    def __init__(s, jenis, *a): s.j, s.a = jenis, a
    def ke(s, P):
        x, y, z = A(P, float).T
        if s.j == 'atas': return np.c_[x, z]
        if s.j == 'sisi': return np.c_[x, y]
        if s.j in ('depan', 'belakang'): return np.c_[z, y]
        if s.j == 'kapsul': xa, xb, yc = s.a; c = np.clip(x, xa, xb); r = np.hypot(y-yc, z); return np.c_[c+np.arctan2(x-c, r)*.75, np.arctan2(z, y-yc)*.75]
        if s.j == 'tegak': x0, y0, k = s.a[:3]; r = np.hypot((x-x0), z); return np.c_[np.arctan2(z, (x-x0)*k)*.75, np.arctan2(y-y0, r)*.8]
    def sinar(s, Q):
        u, v = Q.T; o = np.zeros_like(u); e = o+1
        if s.j == 'atas': return np.c_[u, e*2.3, v], np.c_[o, -e, o]
        if s.j == 'sisi': return np.c_[u, v, e*1.3], np.c_[o, o, -e]
        if s.j == 'depan': return np.c_[e*3.8, v, u], np.c_[-e, o, o]
        if s.j == 'belakang': return np.c_[-e*1.4, v, u], np.c_[e, o, o]
        if s.j == 'kapsul': xa, xb, yc = s.a; c = np.clip(u, xa, xb); t = (u-c)/.75; p = v/.75; D = np.c_[np.sin(t), np.cos(t)*np.cos(p), np.cos(t)*np.sin(p)]; return np.c_[c, e*yc, o]+D*1.9, -D
        if s.j == 'tegak': x0, y0, k = s.a[:3]; t = u/.75; p = v/.8; D = np.c_[np.cos(t)*np.cos(p)*k, np.sin(p), np.sin(t)*np.cos(p)]; return np.c_[e*x0, e*y0, o]+D*(s.a[3] if len(s.a) > 3 else 1.9), -D
    def kulit(s, f, Q): O, D = s.sinar(A(Q, float)); return tembus(f, O, D)[0]

class Mutu:
    """kerapatan: beda = sudut arah permukaan terbesar per sel (derajat), besar dan kecil = ukuran sel (m), tepi = simpangan garis tepi (m)"""
    def __init__(s, beda, besar, kecil, tepi, ruas, bulat): s.beda, s.besar, s.kecil, s.tepi, s.ruas, s.bulat = beda, besar, kecil, tepi, ruas, bulat
RINGAN = Mutu(12, .16, .0065, .0013, .13, 1); LENGKAP = Mutu(4.5, .08, .004, .00028, .06, 2)

def isi_panel(f, peta, lup, M, kunci=None):
    """titik dalam: sel dibelah dua ke arah yang permukaannya masih berubah banyak, jadi rusuk panjang memakai sel yang panjang juga"""
    lo, hi = lup[0].min(0), lup[0].max(0); s = M.besar; nx, ny = np.maximum(1, np.ceil((hi-lo)/s)).astype(int); C = np.stack(np.meshgrid(lo[0]+(np.arange(nx)+.5)*(hi[0]-lo[0])/nx, lo[1]+(np.arange(ny)+.5)*(hi[1]-lo[1])/ny, indexing='ij'), -1).reshape(-1, 2); H = np.tile((hi-lo)/[nx, ny]/2, (len(C), 1)); semua = []
    g = np.array([-1., 0, 1]); K = np.stack(np.meshgrid(g, g, indexing='ij'), -1).reshape(-1, 2); sudut_ = lambda a, b: np.degrees(np.arccos(np.clip((a*b).sum(-1), -1, 1)))
    while len(C):
        P = peta.kulit(f, (C[:, None]+K[None]*H[:, None]).reshape(-1, 2)); N = arah(f, P, 6e-4).reshape(-1, 3, 3, 3); P = P.reshape(-1, 3, 3, 3); bel = []
        for d in (0, 1):
            n, p = (N, P) if d == 0 else (N.swapaxes(1, 2), P.swapaxes(1, 2)); a = np.maximum(sudut_(n[:, 0], n[:, 1])+sudut_(n[:, 1], n[:, 2]), sudut_(n[:, 0], n[:, 2])).max(1); L = np.linalg.norm(p[:, 1]-p[:, 0], axis=2).max(1)+np.linalg.norm(p[:, 2]-p[:, 1], axis=2).max(1); bel.append((a, L))
        (a0, L0), (a1, L1) = bel; k = np.full(len(C), M.besar*1.3) if kunci is None else np.minimum(M.besar*1.3, kunci(P.reshape(-1, 3)).reshape(-1, 9).min(1)); b0 = ((a0 > M.beda) & (L0 > M.kecil*1.4)) | (L0 > k); b1 = ((a1 > M.beda) & (L1 > M.kecil*1.4)) | (L1 > k); b0 |= (L0/2**b0 > 5*L1/2**b1); b1 |= (L1/2**b1 > 5*L0/2**b0); b0 &= H[:, 0] > M.kecil*.45; b1 &= H[:, 1] > M.kecil*.45
        ya = ~(b0 | b1); semua.append((C[ya], H[ya])); Cn, Hn = [], []
        for m, k in ((b0 & b1, ((-1, -1), (1, -1), (1, 1), (-1, 1))), (b0 & ~b1, ((-1, 0), (1, 0))), (b1 & ~b0, ((0, -1), (0, 1)))):
            h = H[m]/[2 if k[0][0] else 1, 2 if k[0][1] else 1]
            for q in k: Cn.append(C[m]+h*A(q)); Hn.append(h)
        C, H = np.concatenate(Cn), np.concatenate(Hn)
        if not len(C): break
        ok = di_dalam((C[:, None]+K[None]*H[:, None]*1.02).reshape(-1, 2), lup).reshape(-1, 9).any(1); C, H = C[ok], H[ok]
        if len(C) > 100000: raise RuntimeError('sel terlalu banyak')
    C = np.concatenate([c for c, _ in semua]); H = np.concatenate([h for _, h in semua]); Q = np.concatenate([C+H*A(k) for k in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); q = np.round(Q*2e5).astype(int); _, i, j = np.unique(q, axis=0, return_index=True, return_inverse=True); hh = np.tile(H, (4, 1))[i]; Q = Q[i]; n = len(C); j = j.ravel(); S = np.concatenate([np.c_[j[a*n:a*n+n], j[b*n:b*n+n]] for a, b in ((0, 1), (1, 2), (2, 3), (3, 0))]); S = np.unique(np.sort(S, 1), axis=0)
    k = di_dalam(Q, lup); B = np.concatenate([rapat(np.r_[l, l[:1]], jarak=M.kecil*.7) for l in lup]); d, _ = cKDTree(B).query(Q); k &= d > np.maximum(hh.min(1)*.6, M.kecil*.35); ke = np.cumsum(k)-1; S = S[k[S].all(1)]; m = di_dalam(np.concatenate([Q[S[:, 0]]*(1-t)+Q[S[:, 1]]*t for t in (.25, .5, .75)]), lup).reshape(3, -1).all(0); return Q[k], ke[S[m]]

def ringkas(P, tol, besar, wajib=()):
    """buang titik garis yang simpangannya di bawah tol; ruas paling panjang = besar"""
    n = len(P); pakai = {0, n-1, *[w for w in wajib if 0 <= w < n]}; tumpuk = list(zip(sorted(pakai)[:-1], sorted(pakai)[1:]))
    while tumpuk:
        a, b = tumpuk.pop()
        if b-a < 2: continue
        d = P[b]-P[a]; L = np.linalg.norm(d); q = P[a+1:b]-P[a]; e = np.linalg.norm(q-np.outer(q@d/max(L*L, 1e-12), d), axis=1) if L > 1e-9 else np.linalg.norm(q, axis=1); k = a+1+int(e.argmax()); pj = np.linalg.norm(np.diff(P[a:b+1], axis=0), axis=1).sum()
        if e.max() > tol or pj > besar:
            if e.max() <= tol: k = (a+b)//2
            pakai.add(k); tumpuk += [(a, k), (k, b)]
    return A(sorted(pakai))

# jenis tepi: (setengah celah, jari-jari lipatan, dalam lipatan, lantai celah ke luar)
TEPI = dict(celah=(.0019, .0016, .013, .006), rapat=(.0012, .0012, .010, .005), jendela=(0, .0022, .014, 0), roda=(0, .004, .030, 0), bawah=(0, .005, .020, 0), lampu=(.0014, .0018, .020, .004), simetri=None, polos=(0, 0, 0, 0))
def panel(f, peta, tepi, M, lubang=(), kunci=None, W=0):
    """tepi: daftar (kurva 3D, jenis) berurutan membentuk garis tertutup. lubang: daftar yang serupa. Hasilnya lembar cat berikut lipatan tepinya"""
    lup2, lup3, lipat = [], [], []
    for no, garis in enumerate([tepi, *lubang]):
        R, J = [], []
        for k, (K, jenis) in enumerate(garis):
            K = A(K, float); K = rapat(K, jarak=.004) if len(K) > 1 else K; P = peta.kulit(f, peta.ke(K))
            if jenis == 'simetri': P[:, 2] = 0; P = rapat(P, jarak=.004)
            i = ringkas(P, M.tepi, M.ruas)
            if kunci is not None: # tepi yang lebih jarang dari isinya membuat pantulan patah-patah: ruas panjang dibagi menurut kunci
                i = np.unique(np.concatenate([np.linspace(a, b, 1+max(1, int(np.ceil(np.linalg.norm(P[b]-P[a])/(1.5*kunci(P[(a+b)//2][None])[0]))))).round().astype(int) for a, b in zip(i[:-1], i[1:])]))
            R.append(P[i][:-1]); J += [jenis]*(len(i)-1)
        R = np.concatenate(R); n = len(R); pj = np.linalg.norm(R-np.roll(R, 1, 0), axis=1); ok = pj > .0012; R, J = R[ok], [j for j, o in zip(J, ok) if o]; n = len(R); N = arah(f, R)
        Q = peta.ke(R); luas = .5*np.sum(Q[:, 0]*np.roll(Q[:, 1], -1)-np.roll(Q[:, 0], -1)*Q[:, 1]); d = np.roll(R, -1, 0)-R; mid = arah(f, (R+np.roll(R, -1, 0))/2); D = satuan(np.cross(mid, d)) # D: ke dalam panel, per ruas
        q2 = peta.ke((R+np.roll(R, -1, 0))/2+D*.002); q1 = peta.ke((R+np.roll(R, -1, 0))/2); e2 = np.roll(Q, -1, 0)-Q; tanda = np.sign(np.median(np.sign((e2[:, 0]*(q2-q1)[:, 1]-e2[:, 1]*(q2-q1)[:, 0])))); tanda *= np.sign(luas)*(1 if no == 0 else -1); D *= tanda
        G = A([TEPI[j] if TEPI[j] else (0, 0, 0, 0) for j in J]); Da, Db, Ga, Gb = np.roll(D, 1, 0), D, np.roll(G, 1, 0), G
        def geser(a, b): # titik pojok: geser a dari ruas sebelum dan b dari ruas sesudah
            c = (Da*Db).sum(1); s = np.maximum(1-c*c, .02); p = (a-b*c)/s; q = (b-a*c)/s; lurus = c > .985; return np.where(lurus[:, None], satuan(Da+Db)*((a+b)/2)[:, None], Da*p[:, None]+Db*q[:, None])
        sim = A([j == 'simetri' for j in J]); simv = sim | np.roll(sim, 1); g0, r0 = G[:, 0], G[:, 1]; X0 = R+geser(Ga[:, 0]+Ga[:, 1], Gb[:, 0]+Gb[:, 1]); X0[simv, 2] = 0; X0 = peta.kulit(f, peta.ke(X0)); X0[simv, 2] = 0; N0 = arah(f, X0); lup2.append(peta.ke(X0)); lup3.append((X0, N0))
        X2 = R+geser(Ga[:, 0], Gb[:, 0]); X2[simv, 2] = 0; X2 = peta.kulit(f, peta.ke(X2)); X4 = R+geser(-Ga[:, 3], -Gb[:, 3]); X4[simv, 2] = 0
        for i in range(n):
            if J[i] in ('simetri', 'polos'): continue
            k = (i+1) % n; g, r, h, l = G[i]; o = -D[i]; pasang = []; na, nb = N0[i], N0[k]
            for v, nn in ((i, na), (k, nb)):
                on = satuan(o-nn*(o@nn)); baris = [(X0[v], nn)]
                if M.bulat > 1: baris.append((X0[v]*.35+X2[v]*.65-nn*r*.28, satuan(nn+on)))
                baris.append((X2[v]-nn*r, on if M.bulat > 1 else satuan(on+nn*.55))); baris.append((X2[v]-nn*h, on))
                if l: baris += [(X2[v]-nn*h, nn), (X4[v]-nn*h, nn)]
                pasang.append(baris)
            p = A([[b[0] for b in q] for q in pasang]); m = A([[b[1] for b in q] for q in pasang]); potong = [slice(0, len(pasang[0])-2), slice(len(pasang[0])-2, None)] if l else [slice(None)]
            for s in potong: lipat.append(lembar(p[:, s], N=m[:, s], W=W))
    isi = isi_panel(f, peta, lup2, M, kunci); V, F, asal = segitiga(lup2, isi); nb = sum(map(len, lup2)); B, BN = np.concatenate([a for a, _ in lup3]), np.concatenate([b for _, b in lup3]); P = np.zeros((len(V), 3)); N = np.zeros((len(V), 3)); tepi_ = A([min(a) if len(a) else 10**9 for a in asal]); t = tepi_ < nb; P[t], N[t] = B[tepi_[t]], BN[tepi_[t]]
    if (~t).any(): P[~t] = peta.kulit(f, V[~t]); N[~t] = arah(f, P[~t])
    return jumlah([Jaring(P, N, F, W).hadap(), *lipat])

# ---------- GLB
def tulis_glb(berkas, isi, geser=(0, 0, 0)):
    """isi: {nama: (Jaring, warna 0..1 per titik atau None, pakai uv)}. Nama jaring = nama bahan"""
    J = dict(asset=dict(version='2.0', generator='alat/avanza'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[]); B = bytearray()
    def tambah(D, jenis, tipe, kecil=False, norm=False):
        D = np.ascontiguousarray(D); J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=D.nbytes)); a = dict(bufferView=len(J['bufferViews'])-1, componentType={'f': 5126, 'I': 5125, 'B': 5121}[D.dtype.char], count=len(D) if tipe != 'SCALAR' else D.size, type=tipe)
        if kecil: a['min'], a['max'] = D.min(0).tolist(), D.max(0).tolist()
        if norm: a['normalized'] = True
        B.extend(D.tobytes()); B.extend(b'\0'*(-len(B) % 4)); J['accessors'].append(a); return len(J['accessors'])-1
    W = dict(paint=(.02, .02, .022), trim=(.05, .05, .05), chrome=(.8, .8, .8), plate=(.6, .6, .6), glass_clear=(.05, .06, .06), glass_tint=(.02, .025, .025), lens_clear=(.8, .8, .8), lens_red=(.5, .01, .01), lamp_tail=(.3, .01, .01), lamp_brake=(.3, .01, .01), lamp_stop3=(.4, .01, .01), lamp_turn=(.8, .3, .03))
    for nama, (j, w, uv) in isi.items():
        if not len(j.I): continue
        a = dict(POSITION=tambah((j.P+A(geser)).astype('f'), 'f', 'VEC3', True), NORMAL=tambah(satuan(j.N).astype('f'), 'f', 'VEC3'))
        if w is not None: q = np.clip(np.round(w*255), 0, 255).astype('B'); a['COLOR_0'] = tambah(np.stack([q, q, q, np.full_like(q, 255)], 1), 'B', 'VEC4', norm=True)
        if uv: a['TEXCOORD_0'] = tambah(j.U.astype('f'), 'f', 'VEC2')
        J['materials'].append(dict(name=nama, pbrMetallicRoughness=dict(baseColorFactor=[*W.get(nama, (.7, .7, .7)), .3 if nama in ('glass_clear', 'lens_clear') else .6 if nama == 'lens_red' else 1], metallicFactor=1. if nama == 'chrome' else 0., roughnessFactor=.08 if nama in ('chrome', 'paint') or 'glass' in nama or 'lens' in nama else .5), **(dict(alphaMode='BLEND') if nama in ('glass_clear', 'lens_clear', 'lens_red') else {})))
        J['meshes'].append(dict(name=nama, primitives=[dict(attributes=a, indices=tambah(j.I.astype('I').ravel(), 'I', 'SCALAR'), material=len(J['materials'])-1)])); J['nodes'].append(dict(name=nama, mesh=len(J['meshes'])-1)); J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
    J['buffers'].append(dict(byteLength=len(B))); h = json.dumps(J, separators=(',', ':')).encode(); h += b' '*(-len(h) % 4)
    with open(berkas, 'wb') as o: o.write(struct.pack('<III', 0x46546C67, 2, 12+8+len(h)+8+len(B))+struct.pack('<II', len(h), 0x4E4F534A)+h+struct.pack('<II', len(B), 0x004E4942)+bytes(B))
