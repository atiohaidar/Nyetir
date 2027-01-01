"""Perkakas roda.py dan kabin.py: bentuk dasar berwarna palet, arah permukaan menurut sudut lipatan, bayangan celah (AO) lewat BVH, dan penulis GLB.
Sumbu model: +X depan, +Y atas, +Z kanan (sisi sopir), x=0 di tengah wheelbase, y=0 tanah. Tiap bentuk mengembalikan daftar titik dan sisi; yang tertutup diarahkan ke luar sendiri."""
import json, struct, numpy as np, bpy  # bpy membawa mathutils
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
A = lambda v: np.asarray(v, float)
# nomor PALET di js/ertiga.js yang dipakai di sini
KARET, GELAP, PLASTIK, VELG, CAKRAM, PERAK, KROM_GELAP, CERMIN, KOLONG, HITAM = 3, 14, 2, 6, 7, 8, 5, 10, 13, 28
KREM, KABIN_GELAP, TAUPE, ABU, ABU_GELAP, KREM_KABIN, PLAFON, DASBOR, SETIR, JAHIT, PUTIH, MERAH, TOMBOL, SARUNG, KARPET = 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 29, 30, 31, 32
KANCING, HIJAU, TAPAK, BAHU, BOHLAM = 35, 37, 38, 39, 34
def satuan(v): v = A(v); return v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def halus(a, b, x): t = np.clip((A(x)-a)/(b-a), 0, 1); return t*t*(3-2*t)
def lerp(a, b, t): return A(a)+(A(b)-A(a))*t
def putaran(sumbu, rad): a = satuan(sumbu); K = A([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3)+np.sin(rad)*K+(1-np.cos(rad))*K@K
def basis(z, atas=(0, 1, 0)):
    """kolom: kanan, atas, dan arah z yang diminta"""
    z = satuan(z); x = satuan(np.cross(atas, z)); return np.stack([x, np.cross(z, x), z], 1)
def lengkung(P, n, tutup=False):
    """Catmull-Rom lewat titik P, n titik hasil berjarak rata"""
    P = A(P)
    if tutup: P = np.r_[P[-1:], P, P[:2]]
    else: P = np.r_[2*P[:1]-P[1:2], P, 2*P[-1:]-P[-2:-1]]
    t = np.linspace(0, 1, 17)[:-1, None]; O = [.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3) for a, b, c, d in zip(P, P[1:], P[2:], P[3:])]; O = np.concatenate(O+[P[-2:-1]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(O, axis=0), axis=1))]; u = np.linspace(0, s[-1], n+1 if tutup else n); u = u[:-1] if tutup else u
    return np.stack([np.interp(u, s, O[:, c]) for c in range(P.shape[1])], 1)

class Kumpulan:
    """bagian-bagian satu mesh"""
    def __init__(s): s.b = []
    def tambah(s, V, F, w, lipat=38, luar=None, arah=None, uv=None):
        """w: nomor palet, satu atau per sisi. luar: titik dalam, sisi dihadapkan menjauh. arah: sisi dihadapkan ke sana. tanpa keduanya: dari isi bentuk tertutup"""
        V = A(V); T, W = [], []; w = np.broadcast_to(w, len(F))
        for f, k in zip(F, w):
            for i in range(1, len(f)-1): T.append((f[0], f[i], f[i+1])); W.append(k)
        T, W = np.array(T, int).reshape(-1, 3), np.array(W, int); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; n = np.cross(b-a, c-a); k = np.linalg.norm(n, axis=1) > 1e-10; T, W, n, a = T[k], W[k], n[k], a[k]; pusat = (a+V[T[:, 1]]+V[T[:, 2]])/3
        d = (n*A(arah)).sum() if arah is not None else (n*(pusat-A(luar))).sum() if luar is not None else (n*(a-V.mean(0))).sum()
        if d < 0: T = T[:, ::-1]
        s.b.append((V, T, W, lipat, uv)); return s
    def gabung(s, o, R=np.eye(3), t=(0, 0, 0)):
        R = A(R); balik = np.linalg.det(R) < 0
        for V, T, W, l, uv in o.b: s.b.append((V@R.T+A(t), T[:, ::-1] if balik else T, W, l, uv))
        return s
    def cermin(s): o = Kumpulan(); return o.gabung(s, np.diag([1, 1, -1.]))
    def dua(s): return s.gabung(s.cermin())
    def segitiga(s): return sum(len(b[1]) for b in s.b)
    def jadi(s):
        """satu mesh: titik, arah, uv palet, segitiga. Arah dirata-rata antar sisi yang lipatannya lebih kecil dari batasnya"""
        VV, NN, UU, TT, n0 = [], [], [], [], 0
        for V, T, W, lipat, uv in s.b:
            if not len(T): continue
            _, sama = np.unique(np.round(V*1e5).astype(np.int64), axis=0, return_inverse=True); sama = sama.ravel(); a, b, c = (V[T[:, i]] for i in range(3)); n = np.cross(b-a, c-a); u = satuan(n); q = sama[T].ravel(); sisi = np.repeat(np.arange(len(T)), 3)
            e = [satuan(b-a), satuan(c-b), satuan(a-c)]; sud = np.stack([np.arccos(np.clip(-(e[i]*e[i-1]).sum(1), -1, 1)) for i in range(3)], 1).ravel() # bobot = sudut di titik itu
            o = np.argsort(q, kind='stable'); mulai = np.r_[0, np.flatnonzero(np.diff(q[o]))+1, len(q)]; N = np.zeros((len(q), 3)); cb = np.cos(np.radians(lipat))
            for i, j in zip(mulai[:-1], mulai[1:]): k = o[i:j]; m = u[sisi[k]]; N[k] = ((m@m.T > cb)*sud[k][None])@m
            N = satuan(N); P = V[T].reshape(-1, 3); Q = uv[T].reshape(-1, 2) if uv is not None else np.c_[(np.repeat(W, 3)+.5)/64, np.full(len(q), .5)]
            _, i, j = np.unique(np.c_[np.round(P*1e5), np.round(N*200), np.round(Q*4096)].astype(np.int64), axis=0, return_index=True, return_inverse=True); VV.append(P[i]); NN.append(N[i]); UU.append(Q[i]); TT.append(j.ravel().reshape(-1, 3)+n0); n0 += len(i)
        T = np.concatenate(TT); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; return dict(P=np.concatenate(VV), N=np.concatenate(NN), U=np.concatenate(UU), I=T)

# ---------- bentuk dasar: (titik, sisi)
def sisi_kisi(a, b, ta=False, tb=False): return [(i*b+j, (i+1) % a*b+j, (i+1) % a*b+(j+1) % b, i*b+(j+1) % b) for i in range(a if ta else a-1) for j in range(b if tb else b-1)]
def kisi(G, ta=False, tb=False): G = A(G); return G.reshape(-1, 3), sisi_kisi(*G.shape[:2], ta, tb)
def lofi(G, ujung=(True, True)):
    """cincin-cincin tertutup G[i][j] disambung, ujungnya ditutup kipas"""
    G = A(G); a, b = G.shape[:2]; V, F = kisi(G, tb=True); V = list(V)
    for e, i in zip(ujung, (0, a-1)):
        if e: V.append(G[i].mean(0)); k = len(V)-1; F += [(k, i*b+j, i*b+(j+1) % b) if i == 0 else (k, i*b+(j+1) % b, i*b+j) for j in range(b)]
    return np.array(V), F
def bubut(profil, n, c=(0, 0, 0), z=(0, 0, 1), putaran_penuh=2*np.pi, awal=0.):
    """profil [(jari, tinggi)] diputar mengelilingi sumbu z"""
    q = A(profil); B = basis(z, (0, 1, 0) if abs(satuan(z)[1]) < .9 else (1, 0, 0)); penuh = putaran_penuh > 6.28; t = awal+np.arange(n if penuh else n+1)/n*putaran_penuh; G = A(c)+q[:, None, :1]*(np.cos(t)[None, :, None]*B[:, 0]+np.sin(t)[None, :, None]*B[:, 1])+q[:, None, 1:]*B[:, 2]; return kisi(G, tb=penuh)
def tabung(P, r, n=8, ujung=True, tutup=False, pipih=1., atas=None):
    """r: jari-jari, satu atau per titik; pipih: perbandingan tinggi terhadap lebar penampang"""
    P = A(P); m = len(P); T = satuan(np.roll(P, -1, 0)-np.roll(P, 1, 0)) if tutup else satuan(np.gradient(P, axis=0)); r = np.broadcast_to(r, m); u = A(atas) if atas is not None else (A([0, 1, 0]) if abs(T[0][1]) < .9 else A([1, 0, 0])); G = []; t = np.arange(n)/n*2*np.pi
    for i in range(m):
        u = satuan(u-T[i]*(u@T[i])) if atas is None else satuan(A(atas)-T[i]*(A(atas)@T[i])); s = np.cross(T[i], u); G.append(P[i]+r[i]*(np.cos(t)[:, None]*s+np.sin(t)[:, None]*u*pipih))
    return lofi(np.array(G), (ujung, ujung)) if not tutup else kisi(np.array(G), True, True)
def kotak(c, s, r=0., n=1, R=np.eye(3)):
    """kotak bersudut bulat: r jari-jari, n ruas lengkungnya"""
    h = A(s)/2; R = A(R); r = min(r, h.min()*.999)
    if r <= 0: V = A([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)])*h; return V@R.T+A(c), [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    a = np.arange(n+1)/n*np.pi/4; ax = lambda d: np.r_[-(d-r)-r*np.tan(a[::-1]), (d-r)+r*np.tan(a)]; V, F, o = [], [], 0
    for k in range(3):
        i, j = (k+1) % 3, (k+2) % 3; U, W = np.meshgrid(ax(h[i]), ax(h[j]), indexing='ij'); m = U.shape
        for g in (-1, 1):
            P = np.zeros((U.size, 3)); P[:, i], P[:, j], P[:, k] = U.ravel(), W.ravel(), g*h[k]; q = np.clip(P, -(h-r), h-r); V.append(q+satuan(P-q)*r); f = sisi_kisi(*m); F += [tuple(o+x for x in (t if g > 0 else t[::-1])) for t in f]; o += U.size
    return np.concatenate(V)@R.T+A(c), F
def bulat2(P, r, n=4):
    """sudut poligon tertutup 2D dibulatkan"""
    P = A(P); O = []; m = len(P); r = np.broadcast_to(r, m)
    for i in range(m):
        a, b, c = P[i-1], P[i], P[(i+1) % m]; u, v = a-b, c-b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); d = min(r[i], .48*lu, .48*lv)
        if d <= 0: O.append(b[None]); continue
        t = np.linspace(0, 1, n+1)[:, None]; p, q = b+u/lu*d, b+v/lv*d; O.append((1-t)**2*p+2*t*(1-t)*b+t*t*q)
    return np.concatenate(O)
def di_dalam(Q, L):
    a, b = L, np.roll(L, -1, 0); y = Q[:, 1:2]; k = (a[None, :, 1] > y) != (b[None, :, 1] > y); d = b[:, 1]-a[:, 1]; d = np.where(np.abs(d) < 1e-15, 1e-15, d); x = a[None, :, 0]+(y-a[None, :, 1])*((b[:, 0]-a[:, 0])/d)[None]; return ((k & (Q[:, :1] < x)).sum(1) % 2).astype(bool)
def jarak_garis(Q, L):
    a = L; d = np.roll(L, -1, 0)-L; q = Q[:, None]-a[None]; t = np.clip((q*d).sum(2)/np.maximum((d*d).sum(1), 1e-15), 0, 1); return np.linalg.norm(q-t[..., None]*d, axis=2).min(1)
def bidang(luar, lubang=(), isi=None, jauh=0.):
    """segitiga di dalam garis tepi luar tanpa lubangnya, dengan titik isi yang berjarak paling dekat 'jauh' dari garis"""
    lup = [A(luar), *map(A, lubang)]; B = np.concatenate(lup); E, o = [], 0
    for L in lup: E += [(o+i, o+(i+1) % len(L)) for i in range(len(L))]; o += len(L)
    dalam = lambda Q: di_dalam(Q, lup[0]) & ~np.any([di_dalam(Q, l) for l in lup[1:]] or [np.zeros(len(Q), bool)], axis=0)
    if isi is not None and len(isi): Q = A(isi); Q = Q[dalam(Q)]; Q = Q[np.min([jarak_garis(Q, l) for l in lup], axis=0) > jauh] if len(Q) else Q; B = np.r_[B, Q]
    V, _, F, *_ = delaunay_2d_cdt([tuple(b) for b in B], E, [], 0, 1e-7); V = A([tuple(v) for v in V]); F = np.array([f for f in F if len(f) == 3]); return V, F[dalam(V[F].mean(1))]
def lempeng(P2, tebal, O=(0, 0, 0), B=np.eye(3), miring=0.):
    """poligon 2D (sumbu kolom 0 dan 1 dari B) setebal 'tebal' ke arah kolom 2; tepi mukanya dimiringkan selebar 'miring'"""
    P = A(P2); n = len(P); B = A(B); d = np.roll(P, -1, 0)-P; l = (P[:, 0]*np.roll(P[:, 1], -1)-np.roll(P[:, 0], -1)*P[:, 1]).sum(); m = satuan(np.c_[-d[:, 1], d[:, 0]])*np.sign(l); k = m+np.roll(m, 1, 0); k = k/np.maximum((k*k).sum(1)/2, .3)[:, None]; L = [(P, 0.)]+([(P, tebal-miring), (P+k*miring, tebal)] if miring else [(P, tebal)]); V = np.concatenate([np.c_[p, np.full(n, h)] for p, h in L]); F = [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(len(L)-1) for j in range(n)]
    v, f = bidang(L[-1][0]); i = [int(np.argmin(((L[-1][0]-q)**2).sum(1))) for q in v]; F += [tuple(i[c]+(len(L)-1)*n for c in t) for t in f]+[tuple(i[c] for c in t[::-1]) for t in f] ; return V@B.T+A(O), F
def lingkar(r, n, f=0., c=(0, 0), ry=None): t = np.arange(n)/n*2*np.pi+f; return np.c_[c[0]+r*np.cos(t), c[1]+(ry or r)*np.sin(t)]

# ---------- bayangan celah: sinar pendek ke setengah bola di atas tiap titik, makin dekat yang ditabrak makin gelap
def ao(J, lain=(), jauh=.3, sinar=48, pangkat=1., lantai=0., geser=.0012, abaikan=()):
    """J: mesh yang dihitung. lain: mesh lain yang ikut menghalangi. Kembalinya 0..1 per titik"""
    rng = np.random.default_rng(7); V = [J['P']]+[m['P'] for m in lain]; I, o = [], 0
    for m in [J, *lain]: I.append(m['I']+o); o += len(m['P'])
    pohon = BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(I).tolist(), all_triangles=True); i = np.arange(sinar); z = np.sqrt(1-(i+.5)/sinar); f = i*2.399963; D = np.c_[np.sqrt(1-z*z)*np.cos(f), np.sqrt(1-z*z)*np.sin(f), z]
    kunci, balik = np.unique(np.c_[np.round(J['P']*2e3), np.round(J['N']*8)].astype(np.int64), axis=0, return_index=True, return_inverse=True)[1:]; H = np.zeros(len(kunci)); sin = pohon.ray_cast
    for a, v in enumerate(kunci):
        n = J['N'][v]; p = J['P'][v]+n*geser; u = satuan(np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0])); w = np.cross(n, u); t = rng.random()*6.283; c, s = np.cos(t), np.sin(t); E = D@np.stack([c*u+s*w, c*w-s*u, n]); q = 0.
        for d in E.tolist():
            h = sin(p.tolist(), d, jauh)[3]
            if h is not None: q += (1-h/jauh)**pangkat
        H[a] = 1-q/sinar
    return np.clip(lantai+(1-lantai)*H[balik.ravel()], 0, 1)

def tulis_glb(berkas, isi):
    """isi: daftar (nama mesh, mesh, terang 0..1 per titik, nama bahan, pakai uv)"""
    J = dict(asset=dict(version='2.0', generator='alat/avanza'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[]); B = bytearray()
    def tambah(D, jenis, tipe, batas=False, norm=False):
        J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=D.nbytes)); a = dict(bufferView=len(J['bufferViews'])-1, componentType=jenis, count=len(D), type=tipe)
        if batas: a['min'], a['max'] = D.min(0).tolist(), D.max(0).tolist()
        if norm: a['normalized'] = True
        B.extend(D.tobytes()); B.extend(b'\0'*(-len(B) % 4)); J['accessors'].append(a); return len(J['accessors'])-1
    for nama, m, c, bahan, uv in isi:
        q = np.clip(np.round(c*255), 0, 255).astype('B'); a = dict(POSITION=tambah(m['P'].astype('<f4'), 5126, 'VEC3', True), NORMAL=tambah(m['N'].astype('<f4'), 5126, 'VEC3'), COLOR_0=tambah(np.stack([q, q, q, np.full_like(q, 255)], 1), 5121, 'VEC4', norm=True))
        if uv: a['TEXCOORD_0'] = tambah(m['U'].astype('<f4'), 5126, 'VEC2')
        k = next((i for i, x in enumerate(J['materials']) if x['name'] == bahan), None)
        if k is None: k = len(J['materials']); J['materials'].append(dict(name=bahan, pbrMetallicRoughness=dict(baseColorFactor=[.5, .5, .5, 1], metallicFactor=0., roughnessFactor=.6)))
        J['meshes'].append(dict(name=nama, primitives=[dict(attributes=a, indices=tambah(m['I'].astype('<u4').ravel(), 5125, 'SCALAR'), material=k)])); J['nodes'].append(dict(name=nama, mesh=len(J['meshes'])-1)); J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
    J['buffers'].append(dict(byteLength=len(B))); h = json.dumps(J, separators=(',', ':')).encode(); h += b' '*(-len(h) % 4)
    with open(berkas, 'wb') as o: o.write(struct.pack('<III', 0x46546C67, 2, 28+len(h)+len(B))+struct.pack('<II', len(h), 0x4E4F534A)+h+struct.pack('<II', len(B), 0x004E4942)+bytes(B))
