"""Gambar isi lampu Avanza: segi pemantul, alur, gelang, dan prisma, semuanya digambar rumus di sini (bukan dari foto).
Jalankan: python alat/avanza/lampu.py. Hasilnya mobil/avanza-lampu.webp dan mobil/avanza-lampu-ringan.webp (setengah ukuran). Butuh numpy, scipy, pillow, bpy.
Tiap berkas dua petak bersusun: atas = warna, bawah = R dan G kemiringan permukaan (searah u dan v gambar), B = terangnya waktu menyala.
Bidang gambar: lampu depan memakai (u, y) dengan u mendatar tegak lurus arah DEPAN_, lampu belakang memakai (y, u) menurut BELAKANG_. Meter, sisi kanan mobil; sisi kiri cerminnya."""
import os, sys, numpy as np
A = np.asarray
def _s(v): v = A(v, float); return v/np.linalg.norm(v)
DEPAN_, BELAKANG_ = _s([.93, 0, .36]), _s([-.90, 0, .43]); SKALA = .52, .47; AWAL = (-.82, .957), (1.275, .235)
def _e(n): e = np.cross([0, 1., 0], n); e /= np.linalg.norm(e); return e*np.sign(e[2])
class PetaUV:
    """titik 3D <-> (u, y) lampu; dipakai panel() seperti Peta di umum.py"""
    def __init__(s, n, mulai): s.n, s.e, s.mulai = n, _e(n), mulai
    def ke(s, P): P = A(P, float); return np.c_[P@s.e, P[:, 1]]
    def kulit(s, f, Q): from umum import tembus; Q = A(Q, float); O = s.e*Q[:, :1]+A([0, 1., 0])*Q[:, 1:]+s.n*s.mulai; return tembus(f, O, np.tile(-s.n, (len(O), 1)))[0]
PD, PB = PetaUV(DEPAN_, 3.7), PetaUV(BELAKANG_, 1.5)
def uv_depan(q): return np.c_[(q[:, 0]-AWAL[0][0])/SKALA[0], (AWAL[0][1]-q[:, 1])/SKALA[0]]
def uv_belakang(q): return np.c_[(AWAL[1][0]-q[:, 1])/SKALA[1], np.clip(.5+(q[:, 0]-AWAL[1][1])/SKALA[1], .503, .853)]
# petak polos: perak, gelap, abu, merah tua dan petak kaca buram lampu kabut (tengah, setengah ukuran)
PETAK = dict(perak=(.30, .93), gelap=(.38, .93), abu=(.46, .93), merah=(.54, .93)); BURAM = (.075, .928, .058)
def titik(nama, n): return np.tile(PETAK[nama], (n, 1))
# ---------- letak bagiannya, dipakai juga bodi_bagian.py
BOHLAM = (-.580, .855); POD = dict(c=(-.408, .873), r=(.075, .0385), a=np.radians(15)); KACA1, KACA2 = dict(c=(.3145, 1.1705), r=.0375, kiri=.2775), dict(c=(.3075, 1.032), r=.0535, kiri=.2675)
def pod(u, y): d, e = u-POD['c'][0], y-POD['c'][1]; c, s = np.cos(POD['a']), np.sin(POD['a']); a, b = (d*c+e*s)/POD['r'][0], (e*c-d*s)/POD['r'][1]; return np.hypot(a, b), a, b
def hal(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)

def buat():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import bodi_bentuk as B; B.cocokkan(); import bodi_panel as Q; from umum import di_dalam, rapat; from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gl
    N = 2048; r = np.random.default_rng(5); W = np.zeros((N, N, 3)); T = np.zeros((N, N, 2)); E = np.zeros((N, N)); V, U = np.meshgrid((np.arange(N)+.5)/N, (np.arange(N)+.5)/N, indexing='ij')
    def isi(m, w): W[m] = w
    def sel(m, id_, ramp_u, ramp_v, miring, lengkung, terang):
        """tiap sel (nomor id_) satu segi: miring acak, sedikit cembung, terangnya acak"""
        k = id_[m].astype(np.int64); _, k = np.unique(k, return_inverse=True); n = k.max()+1; a = r.uniform(-1, 1, (n, 2))*miring; T[m] = a[k]+np.c_[ramp_u[m]*lengkung[0], ramp_v[m]*lengkung[1]]; return r.choice(terang, n)[k]
    # ---------- lampu depan
    h = V < .5; u, y = U*SKALA[0]+AWAL[0][0], AWAL[0][1]-V*SKALA[0]; L = PD.ke(rapat(np.r_[Q.LA, Q.LB[1:]], 400)); G = np.zeros((N, N), bool); G[:N//2] = di_dalam(np.c_[u[:N//2].ravel(), y[:N//2].ravel()], [L]).reshape(N//2, N); d = edt(G)*SKALA[0]/N; px = SKALA[0]/N
    gy, gx = np.gradient(gl(d, 6)); g = np.maximum(np.hypot(gx, gy), 1e-9); gx, gy = gx/g, gy/g # arah menjauhi tepi
    p, pa, pb = pod(u, y); lebar = .0085+.013*hal(-.66, -.76, u)+.020*hal(-.47, -.42, u)*(y < .87); dalam = d-lebar; utama = h & G & (dalam > 0) & (p > 1.03)
    isi(h, .72); T[h] = np.c_[-gx[h], -gy[h]]*.30
    W[h] = (.70+.22*hal(.002, .006, d[h]))[:, None]*A([.98, 1, 1.02]) # bibir bening keperakan
    by = BOHLAM[1]; du, dy = u-BOHLAM[0], y-by; q = np.hypot(du, dy); bw = np.clip((.834-y)/.115, 0, 1); kipas = BOHLAM[0]+du/(1+.34*bw*bw+.10*bw)+.0009*np.sin(y*80+u*60)+.0003*np.sin(y*230-u*130) # kolomnya melebar ke bawah dan tidak lurus benar, seperti pantulan di segi yang cembung
    ko = A([-.83, -.79, -.757, -.728, -.704, -.684, -.667, -.652, -.639, -.626, -.612, -.598, -.584, -.569, -.553, -.536, -.518, -.499, -.479, -.458, -.436, -.41, -.38, -.30]); i = np.clip(np.searchsorted(ko, kipas)-1, 0, len(ko)-2); ru = (kipas-ko[i])/(ko[i+1]-ko[i])*2-1
    baris = A([[.834, *sorted(r.uniform(.728, .800, 2))[::-1], .60] for _ in ko]); j = np.zeros((N, N), int); rv = np.zeros((N, N))
    for k in range(3): a, b = baris[i, k], baris[i, k+1]; yy = y+.25*(u-BOHLAM[0])*np.sin(i*2.4)*.5; m = (yy <= a) & (yy > b); j[m] = k; rv[m] = ((a-y)/(a-b))[m]*2-1
    m = utama & (y <= .834+.10*du*(du > 0)); t = sel(m, i*8+j, ru, rv, (.11, .15), (.09, .10), [.62, .78, .90, .96, 1, 1, 1]); t = t*(1-.32*hal(.86, .99, np.abs(ru[m]))*(ru[m] > 0))+.10*hal(.80, .95, -ru[m]); W[m] = t[:, None]*A([.97, 1, 1.03])
    # alur halus di bagian bawah
    n = np.floor((kipas+.07*(.77-y))/.0052); f = (kipas+.07*(.77-y))/.0052-n; m = utama & (y < .768-.012*np.sin(kipas*70)); T[m] += np.c_[(f[m]*2-1)*.18, 0*f[m]]; t = r.choice([.76, .90, 1, 1.06], 400)[(n[m] % 400).astype(int)]; W[m] *= (t*(1-.35*hal(.82, 1, f[m])))[:, None]
    # kubah atas: petak kecil dekat bohlam, lalu makin polos
    n1, n2 = np.floor(np.arctan2(dy, du)/.21), np.floor(q/.013); m = utama & (y > .834+.10*du*(du > 0)); ra = np.arctan2(dy, du)/.21; t = sel(m, n1*64+n2+4096, (ra-n1)*2-1, (q/.013-n2)*2-1, (.13, .13), (.09, .07), [.74, .86, .95, 1, 1]); k = hal(.10, .035, q[m]); W[m] = (t*k+.97*(1-k))[:, None]*A([.97, 1, 1.03]); T[m] *= (.25+.75*k)[:, None]
    # garis batas mendatar dan dua tangga tegak
    for a, b, c in ((np.abs(y-.834-.10*du*(du > 0)), .0012, .45), (np.abs(kipas+.667), .0011, .40), (np.abs(kipas+.612), .0010, .45), (np.abs(kipas+.479), .0012, .40)): m = utama & (a < b) & (y < .836+.10*du*(du > 0)); W[m] *= c
    for a in (.6645, .6095, .4765): m = utama & (np.abs(kipas+a) < .0011) & (y < .834); W[m] = 1.08
    m = h & (q < .0215); W[m] = (.74+.26*hal(.012, .021, q[m]))[:, None]; T[m] = np.c_[du[m], -dy[m]]/.0215*.45; m = h & (np.abs(q-.0215) < .0011); W[m] *= .35
    for k in (0, 1): T[:N//2, :, k] = gl(T[:N//2, :, k], 2.2)
    W[:N//2] = gl(W[:N//2], (1.0, 1.0, 0))
    # sisi luar di bawah sein: rusuk panjang mengikuti tepi mika
    m = h & G & (dalam <= 0) & (u > -.50) & (y < .87); n = np.floor(d/.0058); f = d/.0058-n; T[m] = np.c_[gx[m], gy[m]]*((f[m]*2-1)*.40)[:, None]; W[m] = (A([.95, .66, 1., .80])[(n[m] % 4).astype(int)]*(1-.45*hal(.84, 1, f[m])))[:, None]*A([.98, 1, 1.0])
    m = h & G & (np.abs(dalam) < .0009) & (p > 1.03); W[m] = .30
    m = h & G & (dalam > .0009) & (dalam < .0024) & (p > 1.03); W[m] = 1.05
    # mangkuk sein: gelang krom, lalu rusuk mendatar; warnanya memantulkan lempeng kuning di dalamnya
    m = h & (p < 1); k = np.floor(pb*8.5+.8*pa); f = pb*8.5+.8*pa-k; T[m] = np.c_[pa[m]*.10, (f[m]*2-1)*.20]; su = (np.abs((pa+.02-.10*pb)/.60)**4+np.abs((pb-.02)/.68)**4)**.25; kuning = hal(1.10, .93, su); W[m] = (A([.95, .84, 1., .88])[(k[m] % 4).astype(int)]*(1-.24*hal(.80, 1, f[m])))[:, None]*(1-kuning[m][:, None]*(A([.04, .60, .74])+.10*np.cos(pa[m]*26)[:, None]*A([.6, 1, .8])))
    m = h & G & (p >= .90) & (p < 1.0); a = (p[m]-.95)/.05; T[m] = np.c_[pa[m], -pb[m]]*(a*.8)[:, None]; W[m] = 1.0
    m = h & G & (p >= 1.0) & (p < 1.055); W[m] = (.10+.50*hal(-.2, .6, pa[m]))[:, None]
    m = h & (d < .0021); W[m] = .055; T[m] = 0
    E[h] = np.where(utama, .16+.95*np.exp(-(q/.052)**2)+.30*np.exp(-(q/.13)**2), .10)[h]*np.clip(W[h].mean(1), .2, 1); m = h & (p < 1); E[m] = (.06+1.0*kuning*np.exp(-(su/.95)**2))[m]
    T[h, 1] -= .16*(d[h] > .0021) # segi-seginya condong ke atas: yang dipantulkan kebanyakan langit
    # ---------- lampu belakang
    h = (V >= .5) & (V < .86); y, u = AWAL[1][0]-U*SKALA[1], AWAL[1][1]+(V-.5)*SKALA[1]; px = SKALA[1]/N; terang, tua = A([.93, .018, .028]), A([.23, .004, .010]); campur = lambda k: tua+(terang-tua)*np.clip(k, 0, 1.25)[:, None]
    def alur_u(P, geser=0): n = np.floor((u+geser)/P); return n, (u+geser)/P-n
    def alur_y(P, geser=0): n = np.floor((y+geser)/P); return n, (y+geser)/P-n
    # dasar: ruang merah berisi prisma kecil, lebih terang di atas dan di luar
    nu, fu = alur_u(.0056); ny, fy = alur_y(.0088); t = sel(h, nu*512+ny, fy*2-1, fu*2-1, (.12, .12), (.12, .22), [.30, .42, .55, .70, .85]); atas = hal(1.205, 1.245, y); W[h] = campur((t*.60+.08+.45*atas[h]*t+.30*atas[h]*hal(.28, .36, u[h]))*(1-.45*hal(.80, 1, fu[h]))*(1-.35*hal(.86, 1, fy[h])))
    # dinding luar polos, makin ke bawah makin terang
    m = h & (u > .3725) & (y < 1.215); T[m] = np.c_[0*u[m], np.full(m.sum(), .22)]; fl = (u[m]/.0062) % 1; W[m] = campur((.50+.34*hal(1.12, .95, y[m])-.14*hal(.93, .84, y[m]))*(1-.16*hal(.7, 1, fl))*(1-.35*hal(.392, .402, u[m]))); m2 = h & (np.abs(u-.3725) < .0010) & (y < 1.215); W[m2] = tua*.5
    # gelang merah mengilap di sekeliling dua kaca bundar
    for K in (KACA1, KACA2):
        du, dy = u-K['c'][0], y-K['c'][1]; q = np.hypot(du, dy)-K['r']; m = h & (q > 0) & (q < .0135); a = q/.0135; s = np.arctan2(dy, -du); T[m] = np.c_[-dy[m], du[m]]/K['r']*((a[m]-.45)*.9)[:, None]; W[m] = campur(.42+.80*np.exp(-((s[m]-1.25)/.50)**2)+.16*np.exp(-((a[m]-.25)/.14)**2)-.30*hal(.75, 1, a[m])); m = h & (np.abs(q-.0138) < .0008); W[m] = tua*.6
        m = h & (q > .0135) & (q < .021) & (y > K['c'][1]); W[m] *= .72
    # blok prisma gelap di bawah: tempat bohlam rem dan lampu kecil
    kolom = (u > .262) & (u < .3725); m = h & kolom & (y < .966) & (y > .8795); nu, fu = alur_u(.0040); ny, fy = alur_y(.0155, .004); t = sel(m, nu*512+ny, fy*2-1, fu*2-1, (.10, .16), (.06, .30), [.03, .08, .16, .28, .46]); W[m] = campur((t+.06)*(1-.5*hal(.78, 1, fu[m])))
    for a, b, c, e, k in ((.3085, .332, .899, .9165, 1.05), (.297, .331, .8835, .8935, .80), (.318, .334, .922, .932, .42)): m = h & (u > a) & (u < b) & (y > c) & (y < e); W[m] = campur(k*(1-.55*hal(.70, 1, fu[m])))
    m = h & (y > .9655) & (y < .9675) & kolom; W[m] = tua*.35
    # pemantul merah muda di dasar: alur tegak halus
    nu, fu = alur_u(.0030); m = h & kolom & (y <= .8795); t = r.choice([.55, .66, .78, .86], 200)[(nu[m] % 200).astype(int)]; T[m] = np.c_[0*fu[m], (fu[m]*2-1)*.34]; W[m] = campur(t*(1-.45*hal(.66, 1, fu[m]))*(1-.18*hal(.86, .835, y[m]))); m = h & (np.abs(y-.8795) < .0008) & kolom; W[m] = terang*1.15
    # garis tepi mika: pinggiran gelap
    L = np.r_[B.K['lampu_blk_luar'], B.K['lampu_blk_atas'][1:-1], B.K['lampu_blk_dalam'], B.K['lampu_blk_bawah'][1:-1]]; L = PB.ke(L); G = np.zeros((N, N), bool); G[h] = di_dalam(np.c_[u[h], y[h]], [L]); d = edt(G)*px; m = h & (d < .0055); W[m] *= (.25+.75*hal(.0015, .0055, d[m]))[:, None]; W[h & ~G] = tua*.5
    # kaca bundar bening: anak tangga mendatar di sisi dalam, alur tegak di sisi luar, bohlam gelap
    for K, bo, tp in ((KACA1, (.323, 1.178), .0052), (KACA2, (.3225, 1.046), .0103)):
        du, dy = u-K['c'][0], y-K['c'][1]; q = np.hypot(du, dy)/K['r']; M = h & (q <= 1.0) & (u > K['kiri']-.0005); kiri = u < .3035-.006*(tp < .006); W[M] = .62
        n, f = alur_y(tp); m = M & kiri; T[m] = np.c_[(f[m]*2-1)*.30, 0*f[m]]; W[m] = (.60+.16*(n[m] % 2)+.30*hal(.12, 0, f[m])-.34*hal(.86, 1, f[m]))[:, None]
        nu, fu = alur_u(.0048); ny, fy = alur_y(.0195, .006); m = M & ~kiri; t = sel(m, nu*512+ny, fy*2-1, fu*2-1, (.22, .26), (.16, .30), [.30, .48, .70, .92, 1.05]); W[m] = (t*(1-.45*hal(.80, 1, fu[m])))[:, None]
        m = M & ~kiri & (y > bo[1]-.026) & (y < bo[1]-.008); W[m] = np.clip(W[m]*1.35+.12, 0, 1.08); e = np.hypot(u-bo[0], y-bo[1]); m = M & (e < .0165); W[m] = W[m]*(.50+.50*hal(.007, .0165, e[m]))[:, None]; m = M & (np.abs(e-.0165) < .0009); W[m] = .30
        m = M & (q > .93); W[m] *= .45; W[M] = (W[M]*1.10+.04)*A([1.02, .99, 1.05]); E[M] = (.35+1.1*np.exp(-(e[M]/(K['r']*.62))**2))*np.clip(W[M].mean(1)*1.3, .25, 1)
    # terang waktu menyala: rem dan lampu kecil di blok bawah, merambat ke gelang dan prisma di atasnya
    m = h & (E == 0); e = np.hypot((u-.318)/.042, (y-.915)/.036); lum = W[..., 0]; E[m] = ((np.where(y < .967, .30+1.0*np.exp(-e*e), .30))*(.40+.85*lum))[m]
    # ---------- petak polos dan bergaris
    h = V >= .86; W[h] = .5
    for k, w in dict(perak=.93, gelap=.05, abu=.24, merah=(.25, .008, .012)).items(): m = h & (np.abs(U-PETAK[k][0]) < .036); W[m] = w; E[m] = {'perak': 1., 'abu': .15}.get(k, 0)
    q = np.hypot(U-BURAM[0], V-BURAM[1])/BURAM[2]; m = h & (U < .14); W[m] = (.80-.22*hal(.72, 1.0, q[m])+.05*np.clip((BURAM[1]-V[m])/BURAM[2], -1, 1))[:, None]*A([1, 1, .985]); E[m] = np.clip(1.1-.6*q[m], 0, 1)
    return np.clip(W, 0, 1), np.clip(T, -.95, .95), np.clip(E, 0, 1)
if __name__ == '__main__':
    from PIL import Image
    W, T, E = buat(); KE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../mobil'); kecil = lambda a, k: a.reshape(a.shape[0]//k, k, a.shape[1]//k, k, -1).mean((1, 3))
    for nama, k in (('avanza-lampu.webp', 2), ('avanza-lampu-ringan.webp', 4)):
        w, t, e = kecil(W, k), kecil(T, k), kecil(E[..., None], k); b = np.concatenate([t*.5+.5, e], 2); G = np.round(np.concatenate([w, b])*255).clip(0, 255).astype('uint8'); G[len(w):] = G[len(w):]//3*3; Image.fromarray(G).save(os.path.join(KE, nama), lossless=False, quality=88 if k == 2 else 90, method=6); print(nama, os.path.getsize(os.path.join(KE, nama)))
        if len(sys.argv) > 1: Image.fromarray(G).save(os.path.join(sys.argv[1], nama[:-4]+'png'))
