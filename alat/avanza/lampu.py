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
    # isinya sedikit segi yang besar dan halus: satu cermin cekung lebar di tengah bawah, satu dua tangga tegak di kiri kanannya, dan kubah polos di atas bohlam. Pantulannya bergelombang lembut (ombak)
    ombak = lambda su, sv, k: (lambda z: z/np.abs(z).max()*k)(gl(r.standard_normal((N//2, N)), (sv, su)))
    by = BOHLAM[1]; du, dy = u-BOHLAM[0], y-by; q = np.hypot(du, dy); busur = .8315-.55*(u+.615)**2 # batas atas cermin bawah: lengkung landai
    ko = A([-.83, -.785, -.748, -.712, -.528, -.497, -.462, -.42, -.30]); kipas = BOHLAM[0]+du/(1+1.1*np.clip(.834-y, 0, .12)); i = np.clip(np.searchsorted(ko, kipas)-1, 0, len(ko)-2); ru = (kipas-ko[i])/(ko[i+1]-ko[i])*2-1; rv = np.clip((busur-y)/.125, 0, 1)*2-1
    bawah = utama & (y <= busur); tengah = bawah & (i == 3); t = sel(bawah, i, ru, rv, (.06, .05), (-.15, -.20), [.90, .95, 1, 1]); W[bawah] = t[:, None]*A([.97, 1, 1.03]); T[tengah] = np.c_[-ru[tengah]*.17, -rv[tengah]*.24-.02]; v = rv[tengah]*.5+.5; W[tengah] = A([.80, .92, 1.04])+(A([.78, .86, .70])-A([.80, .92, 1.04]))*(np.exp(-((v-.07)/.07)**2)*.75)[:, None]+A([.20, .10, 0])*hal(.45, .95, v)[:, None] # langit biru di tengah, berkas hijau tipis di atas, pucat di bawah: seperti yang dipantulkan cermin cekung
    # baji miring dari bohlam ke pojok luar bawah: berkas pantulan yang lebarnya tidak sama
    s = np.degrees(np.arctan2(-dy, du)); bs = A([4, 15, 22, 34, 40, 55, 61, 76]); n = np.clip(np.searchsorted(bs, s)-1, 0, 6); f = (s-bs[n])/(bs[n+1]-bs[n]); m = utama & (s > 4) & (s < 76); k = (hal(.030, .055, q)*hal(4, 9, s)*hal(76, 70, s))[m]; ti = A([[.10, -.14], [-.16, .08], [.05, -.10], [-.12, -.16], [.14, .06], [-.05, -.12], [.10, -.02]]); T[m] += (ti[n[m]]+np.c_[(f[m]*2-1)*.10, 0*f[m]])*k[:, None]*.85
    # alur halus cuma di pinggir bawah
    n = np.floor(kipas/.0050); f = kipas/.0050-n; k = hal(.752, .735, y+.010*np.sin(kipas*45)); m = utama & (y < .755); T[m] += np.c_[(f[m]*2-1)*.10*k[m], 0*f[m]]; W[m] *= (1-(.10*(n[m] % 3 == 1)+.16*hal(.80, 1, f[m]))*k[m])[:, None]
    # kubah atas polos, dengan belasan serpih lengkung di dekat bohlam
    m = utama & (y > busur); T[m] = np.c_[du[m], -(dy[m]-.03)]*[1.1, 1.6]; W[m] = A([.98, 1, 1.03])-A([.20, .09, 0])*np.exp(-((u[m]+.555)/.075)**2-((y[m]-.892)/.030)**2)[:, None]
    m = h & (y > .5); T[:N//2] += np.stack([ombak(34, 26, .10), ombak(34, 26, .13)], -1)*utama[:N//2, :, None]
    for _ in range(34): # serpih: juring gelang yang pendek, melengkung, miringnya sendiri
        a0, q0 = r.uniform(-.35, 3.0), r.uniform(.026, .078); a1, q1 = r.uniform(.16, .42), r.uniform(.0035, .0085); w = np.arctan2(dy, du)-a0; e = np.maximum(np.abs(w)/a1, np.abs(q-q0-.004*np.sin(w*5))/q1); k = np.zeros((N, N)); m = utama & (e < 1); k[m] = hal(1, .7, e[m]); T += k[..., None]*r.uniform(-.34, .34, 2); W *= (1-k*r.choice([-.06, .05, .22, .34]))[..., None]
    for _ in range(46): # kilau tegak tipis di dekat bohlam ke bawah: serpih sempit terang dan gelap yang memudar ke tengah cermin
        a0 = r.uniform(-1, 1)*.085; b0 = r.uniform(.765, .822); l, w = r.uniform(.006, .020), r.uniform(.0007, .0020); e = np.maximum(np.abs(kipas-BOHLAM[0]-a0-.003*np.sin((y-b0)*170))/w, np.abs(y-b0)/l); m = bawah & (e < 1); k = np.zeros((N, N)); k[m] = hal(1, .5, e[m])*(1-.6*(np.abs(a0) < .02)); T += k[..., None]*A([r.uniform(-.34, .34), r.uniform(-.25, .1)]); W *= (1+k*r.choice([.22, .16, -.22, -.34]))[..., None]
    # batas segi: garis tipis setengah gelap berpasangan dengan garis terang
    for a, m in ((busur-y, u < -.445), *((kipas-c, y < busur) for c in (-.712, -.528, -.462))): a = np.abs(a-.0002); m = utama & m; W[m & (a < .0007)] *= .78; W[m & (a >= .0007) & (a < .0016)] = 1.06
    for k in (0, 1): T[:N//2, :, k] = gl(T[:N//2, :, k], 4.2)
    m = h & (q < .0170); W[m] = (.60+.22*hal(.0095, .0125, q[m])-.10*hal(.0125, .0150, q[m])+.14*hal(.0150, .0168, q[m]))[:, None]; T[m] = np.c_[du[m], -dy[m]]/.0170*.30; m = h & (np.abs(q-.0170) < .0008); W[m] *= .62
    W[:N//2] = gl(W[:N//2], (1.0, 1.0, 0))
    # sisi luar di bawah sein: rusuk panjang mengikuti tepi mika
    m = h & G & (dalam <= 0) & (u > -.50) & (y < .87); n = np.floor(d/.0058); f = d/.0058-n; T[m] = np.c_[gx[m], gy[m]]*((f[m]*2-1)*.40)[:, None]; W[m] = (A([.96, .84, 1., .90])[(n[m] % 4).astype(int)]*(1-.45*hal(.84, 1, f[m])))[:, None]*A([.98, 1, 1.0])
    m = h & G & (np.abs(dalam) < .0008) & (p > 1.03); W[m] = .55
    m = h & G & (dalam > .0009) & (dalam < .0024) & (p > 1.03); W[m] = 1.05
    # mangkuk sein: gelang krom, lalu rusuk mendatar; warnanya memantulkan lempeng kuning di dalamnya
    m = h & (p < 1); k = np.floor(pb*8.5+.8*pa); f = pb*8.5+.8*pa-k; T[m] = np.c_[pa[m]*.10, (f[m]*2-1)*.20]; blok = lambda a, b, c, e: hal(a-.16, a+.12, pa+.12*pb)*hal(b+.03, b-.03, pa)*hal(c-.05, c+.05, pb)*hal(e+.05, e-.05, pb); kuning = np.maximum(blok(-.20, .36, -.80, .74), blok(.26, .80, -.62, .36)); su = np.hypot((pa-.30)/.55, pb/.8); W[m] = (A([.95, .84, 1., .88])[(k[m] % 4).astype(int)]*(1-.24*hal(.80, 1, f[m])))[:, None]*(1-kuning[m][:, None]*(.80+.12*np.cos(pa[m]*22))[:, None]*A([.02, .52, .72]))
    m = h & G & (p >= .90) & (p < 1.0); a = (p[m]-.95)/.05; T[m] = np.c_[pa[m], -pb[m]]*(a*.8)[:, None]; W[m] = .96
    m = h & G & (p >= 1.0) & (p < 1.040); W[m] = (.34+.45*hal(-.5, .4, pa[m]+.6*pb[m]))[:, None]
    m = h & (d < .0021); W[m] = .10; T[m] = 0
    E[h] = np.where(utama, .16+.95*np.exp(-(q/.052)**2)+.30*np.exp(-(q/.13)**2), .10)[h]*np.clip(W[h].mean(1), .2, 1); m = h & (p < 1); E[m] = (.06+1.0*kuning*np.exp(-(su/.95)**2))[m]
    T[h, 1] -= .16*(d[h] > .0021) # segi-seginya condong ke atas: yang dipantulkan kebanyakan langit
    # ---------- lampu belakang
    h = (V >= .5) & (V < .86); y, u = AWAL[1][0]-U*SKALA[1], AWAL[1][1]+(V-.5)*SKALA[1]; px = SKALA[1]/N; terang, tua = A([.93, .018, .028]), A([.23, .004, .010]); campur = lambda k: tua+(terang-tua)*np.clip(k, 0, 1.25)[:, None]
    def alur_u(P, geser=0): n = np.floor((u+geser)/P); return n, (u+geser)/P-n
    def alur_y(P, geser=0): n = np.floor((y+geser)/P); return n, (y+geser)/P-n
    # dasar: ruang merah berisi prisma kecil, lebih terang di atas dan di luar
    nu, fu = alur_u(.0056); ny, fy = alur_y(.0180, .0045*(np.floor(u/.0056) % 3)); t = sel(h, nu*512+ny, fy*2-1, fu*2-1, (.07, .07), (.10, .18), [.36, .44, .52, .60, .72]); atas = hal(1.205, 1.245, y); W[h] = campur((t*.58+.04+.55*atas[h]*t+.30*atas[h]*hal(.28, .36, u[h]))*(1-.24*hal(.80, 1, fu[h]))*(1-.14*hal(.90, 1, fy[h])))
    # dinding luar polos, makin ke bawah makin terang
    m = h & (u > .3725) & (y < 1.215); T[m] = np.c_[0*u[m], np.full(m.sum(), .22)]; fl = (u[m]/.0062) % 1; W[m] = campur((.34+.44*hal(1.14, .98, y[m])-.22*hal(.95, .84, y[m]))*(1-.16*hal(.7, 1, fl))*(1-.35*hal(.392, .402, u[m]))); m2 = h & (np.abs(u-.3725) < .0010) & (y < 1.215); W[m2] = tua*.5
    # gelang merah mengilap di sekeliling dua kaca bundar
    for K in (KACA1, KACA2):
        # lebarnya berubah: tipis di sisi dalam, lebar dan terang di sisi luar bawah, dan pinggirnya larut ke merah di sebelahnya
        du, dy = u-K['c'][0], y-K['c'][1]; q = np.hypot(du, dy)-K['r']; s = np.arctan2(dy, du); le = .0065+.0095*(.5+.5*np.cos(s+.65)); a = q/le; m = h & (q > 0) & (a < 1.6); k = hal(1.6, .75, a[m]); T[m] = T[m]*(1-k[:, None])+np.c_[-dy[m], du[m]]/K['r']*((np.minimum(a[m], 1)-.45)*.8*k)[:, None]
        w = campur(.36+.54*np.exp(-((s[m]+.65)/.85)**2)+.46*np.exp(-((s[m]-1.7)/.40)**2)+.14*np.exp(-((a[m]-.25)/.18)**2)); W[m] = W[m]*(1-k[:, None])+w*k[:, None]
    # blok prisma gelap di bawah: tempat bohlam rem dan lampu kecil
    kolom = (u > .262) & (u < .3725); m = h & kolom & (y < .966) & (y > .8795); nu, fu = alur_u(.0040); ny, fy = alur_y(.0155, .004); t = sel(m, nu*512+ny, fy*2-1, fu*2-1, (.10, .16), (.06, .30), [.08, .13, .19, .26, .34]); W[m] = campur((t+.05)*(1-.40*hal(.78, 1, fu[m]))*(1-.65*hal(.34, .372, u[m])*hal(.925, .960, y[m])))
    for a, b, c, e, k in ((.3085, .332, .899, .9165, .95), (.297, .331, .8835, .8935, .62), (.318, .334, .922, .932, .30)): g_ = .0012; w = hal(a-g_, a+g_, u)*hal(b+g_, b-g_, u)*hal(c-g_, c+g_, y+.0011*np.sin(u*1571))*hal(e+g_, e-g_, y+.0014*np.sin(u*1571+1)); m = h & (w > 0); W[m] = W[m]*(1-w[m][:, None])+w[m][:, None]*campur(k*(1-.45*hal(.70, 1, fu[m])))
    m = h & (y > .9655) & (y < .9675) & kolom; W[m] = tua*.35
    # pemantul merah muda di dasar: alur tegak halus
    nu, fu = alur_u(.0030); m = h & kolom & (y <= .8795); t = r.choice([.55, .66, .78, .86], 200)[(nu[m] % 200).astype(int)]; T[m] = np.c_[0*fu[m], (fu[m]*2-1)*.34]; W[m] = campur(t*(1-.45*hal(.66, 1, fu[m]))*(1-.18*hal(.86, .835, y[m]))); m = h & (np.abs(y-.8795) < .0008) & kolom; W[m] = terang*.95
    # garis tepi mika: pinggiran gelap
    L = np.r_[B.K['lampu_blk_luar'], B.K['lampu_blk_atas'][1:-1], B.K['lampu_blk_dalam'], B.K['lampu_blk_bawah'][1:-1]]; L = PB.ke(L); G = np.zeros((N, N), bool); G[h] = di_dalam(np.c_[u[h], y[h]], [L]); d = edt(G)*px; m = h & G & (d < .0022); W[m] *= (.62+.38*hal(.0006, .0022, d[m]))[:, None]; W[h & ~G] = campur(A([.42]))[0]
    # kaca bundar bening: anak tangga mendatar di sisi dalam, alur tegak di sisi luar, bohlam gelap
    for K, bo, tp in ((KACA1, (.323, 1.178), .0052), (KACA2, (.3225, 1.046), .0103)):
        du, dy = u-K['c'][0], y-K['c'][1]; q = np.hypot(du, dy)/K['r']; M = h & (q <= 1.0) & (u > K['kiri']-.0005); kiri = u < .3035-.006*(tp < .006); W[M] = .62
        n, f = alur_y(tp); m = M & kiri; T[m] = np.c_[(f[m]*2-1)*.30, 0*f[m]]; W[m] = (.60+.16*(n[m] % 2)+.30*hal(.12, 0, f[m])-.34*hal(.86, 1, f[m]))[:, None]
        nu, fu = alur_u(.0048); ny, fy = alur_y(.0195, .006); m = M & ~kiri; t = sel(m, nu*512+ny, fy*2-1, fu*2-1, (.22, .26), (.16, .30), [.30, .48, .70, .92, 1.05]); W[m] = (t*(1-.45*hal(.80, 1, fu[m])))[:, None]
        m = M & ~kiri & (y > bo[1]-.026) & (y < bo[1]-.008); W[m] = np.clip(W[m]*1.35+.12, 0, 1.08); e = np.hypot(u-bo[0], y-bo[1]); m = M & (e < .0165); W[m] = W[m]*(.50+.50*hal(.007, .0165, e[m]))[:, None]; m = M & (np.abs(e-.0165) < .0009); W[m] = .30
        m = M & (q > .93); W[m] *= .45; W[M] = (W[M]*1.10+.04)*A([1.02, .99, 1.05]); E[M] = (.35+1.1*np.exp(-(e[M]/(K['r']*.62))**2))*np.clip(W[M].mean(1)*1.3, .25, 1)
    # terang waktu menyala: rem dan lampu kecil di blok bawah, merambat ke gelang dan prisma di atasnya
    # rem: bohlamnya di blok prisma, meredup halus ke tepi bloknya; pemantul dan dinding luar cuma ikut merona, dan di atas .967 habis perlahan
    m = h & (E == 0); lum = np.clip(W[..., 0]*1.15, .16, 1); e = np.hypot((u-.318)/.040, (y-.908)/.030); blok = np.where(kolom, .07+.86*np.exp(-(e*1.15)**2)+.16*np.exp(-(e/1.9)**2), .035+.09*np.exp(-(e/2.4)**2)); blok = np.where(y < .8795, 0.07+.22*np.exp(-(np.hypot((u-.318)/.05, (y-.8795)/.022))**2), blok); blok = gl(blok, 5)
    E[m] = np.where(y < .992, blok*hal(.990, .955, y), .30*hal(.992, 1.02, y))[m]*(.25+.75*lum[m])
    # ---------- petak polos dan bergaris
    h = V >= .86; W[h] = .5
    for k, w in dict(perak=.93, gelap=.05, abu=.24, merah=(.46, .010, .016)).items(): m = h & (np.abs(U-PETAK[k][0]) < .036); W[m] = w; E[m] = {'perak': 1., 'abu': .15}.get(k, 0)
    q = np.hypot(U-BURAM[0], V-BURAM[1])/BURAM[2]; m = h & (U < .14); W[m] = (.76-.20*hal(.88, 1.0, q[m])+.02*np.clip((BURAM[1]-V[m])/BURAM[2], -1, 1))[:, None]*A([1, 1, .985]); E[m] = np.clip(1.1-.6*q[m], 0, 1)
    return np.clip(W, 0, 1), np.clip(T, -.95, .95), np.clip(E, 0, 1)
if __name__ == '__main__':
    from PIL import Image
    W, T, E = buat(); KE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../mobil'); kecil = lambda a, k: a.reshape(a.shape[0]//k, k, a.shape[1]//k, k, -1).mean((1, 3))
    for nama, k in (('avanza-lampu.webp', 2), ('avanza-lampu-ringan.webp', 4)):
        w, t, e = kecil(W, k), kecil(T, k), kecil(E[..., None], k); b = np.concatenate([t*.5+.5, e], 2); G = np.round(np.concatenate([w, b])*255).clip(0, 255).astype('uint8'); G[len(w):] = G[len(w):]//3*3; Image.fromarray(G).save(os.path.join(KE, nama), lossless=False, quality=88 if k == 2 else 90, method=6); print(nama, os.path.getsize(os.path.join(KE, nama)))
        if len(sys.argv) > 1: Image.fromarray(G).save(os.path.join(sys.argv[1], nama[:-4]+'png'))
