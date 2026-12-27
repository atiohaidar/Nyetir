"""Kulit luar Avanza sebagai satu fungsi f(P), dicocokkan serentak ke kurva ukur (bodi_kurva.json).
S = samping z(x,y), H = kap y(x,z), T = kaca depan dan atap y(x,z), N = hidung x(y,z), M = bumper depan x(y,z), R = pintu belakang x(y,z), Q = bumper belakang x(y,z)."""
import json, os, numpy as np, scipy.sparse as sp, scipy.sparse.linalg as spl
from umum import *
DI = os.path.dirname(os.path.abspath(__file__)); _K = json.load(open(DI+'/bodi_kurva.json')); K = {k: A(v) for k, v in _K['kurva'].items()}; TENGAH = {}
for n, x, y, s in _K['tengah']: TENGAH.setdefault(n, []).append((x, y))
def garis(nama): return K[nama].copy()
def di(nama, kolom, t, ke):
    q = K[nama]; q = q[np.argsort(q[:, kolom])]; return np.interp(t, q[:, kolom], q[:, ke])

F = dict(S=Medan((-1.1, 3.5), (.10, 1.80), .20, .085, lentur=(1.6, 1)), H=Medan((2.0, 3.6), (-1.0, 1.0), .13, .125, True), T=Medan((-.9, 2.9), (-1.0, 1.0), .19, .125, True, (1.2, 1)),
         N=Medan((.15, 1.25), (-1.0, 1.0), .10, .125, True), M=Medan((.10, .95), (-1.0, 1.0), .085, .125, True), R=Medan((.30, 1.85), (-1.0, 1.0), .10, .125, True), Q=Medan((.15, 1.05), (-1.0, 1.0), .085, .125, True))
AR = dict(S=(2, 0, 1, 1), H=(1, 0, 2, 1), T=(1, 0, 2, 1), N=(0, 1, 2, 1), M=(0, 1, 2, 1), R=(0, 1, 2, -1), Q=(0, 1, 2, -1)) # (sumbu nilai, u, v, tanda luar)
XB = lambda z: di('baji_atas_bumper', 2, z, 0)
_b = K['baji_atas_bumper']; _p = np.polyfit(_b[:, 2]**2, _b[:, 0], 3); XB = lambda z: np.polyval(_p, np.minimum(z*z, .72))
_t = K['potong_pintu_blk']

def rusuk(P):
    """jari-jari lengkung rusuk atas menurut letaknya: atap, tiang depan, lalu fender"""
    x = P[:, 0]; return .075+(.040-.075)*halus(1.45, 1.85, x)+(.125-.040)*halus(2.15, 2.62, x)
def jarak(P):
    P = A(P, float); q = P.copy(); q[:, 2] = np.abs(q[:, 2]); D, G = {}, {}
    for k, m in F.items(): a, u, v, s = AR[k]; w = m.ev(q[:, u], q[:, v]); g = np.sqrt(1+m.ev(q[:, u], q[:, v], 1, 0)**2+m.ev(q[:, u], q[:, v], 0, 1)**2); D[k] = s*(q[:, a]-w)/g; G[k] = g
    return q, D, G
def susun(q, D, bagian='badan'):
    x, y, z = q.T; samping = D['S']-tonjol(q)
    atas = gabung(D['H']-punggung(q), D['T'], .02); r = rusuk(q); c = iris(atas, samping, r)
    # birai di bawah lampu: bidang miring yang menghadap langit, berlipat tajam di pertemuannya dengan muka bumper; makin ke sudut makin tegak
    k = 1+.9*halus(.56, .74, z); lipat = .0045+.010*halus(.70, .80, z); birai = (y-.663+k*(x-XB(z)-.010*halus(.58, .72, z)))/np.sqrt(1+k*k); hidung = gabung(D['N']+.012*halus(.722, .690, y)*halus(.56, .70, z), iris(D['M']-.008*halus(.56, .70, z)*halus(.46, .60, y), birai, lipat), .006+.05*(1-halus(.18, .30, z)))+ceruk(q); c = iris(c, hidung, .055)
    bum = _bum(q, D); belakang = D['R']; belakang = belakang if bagian == 'bagasi' else gabung(iris(belakang, .555-y, .004), bum, .006); return iris(c, belakang, .045)
BAK = dict(y=[.55, .65, .74, .84, .95], x=[-.790, -.757, -.733, -.717, -.712], yz=[.55, .62, .65, .68, .74, .84, .95], z=[.560, .582, .592, .598, .605, .613, .620])
def bak_(x, y, z): return iris((z-lebar_bak(y)+1.15*np.maximum(x-np.interp(y, BAK['y'], BAK['x']), -.2))/1.52, (.584+.36*(x+.785)-y)/1.063, .028)
def lebar_bak(y): return np.interp(y, BAK['yz'], BAK['z'])
def samakan_bak():
    """dinding bumper di samping pintu bagasi dipaskan ke garis potong pintu yang terukur"""
    q = K['potong_pintu_blk']; q = q[(q[:, 1] > .60) & (q[:, 1] < .90)]; q = q[np.argsort(q[:, 1])]; y = np.arange(.62, .87, .03); z = np.interp(y, q[:, 1], q[:, 2]); y = np.r_[.55, y]; z = np.r_[2*z[0]-z[2], z]; x = Peta('belakang').kulit(bagasi, np.c_[z, y])[:, 0]; BAK.update(y=y, x=x, yz=y, z=z)
def tonjol(q):
    """bibir lengkung roda: naik di garis luar cincinnya, lalu rata sampai bibir"""
    x, y, z = q.T; o = 0
    for xc, yc, rl, rd, t, kx in ((-.045, .300, .600, .520, .016, 1.), (2.650, .285, .588, .510, .014, 1.)):
        r = np.hypot((x-xc)*kx, y-yc); a = np.degrees(np.arctan2(y-yc, x-xc)); k = halus(-12, 30, a)*(1-halus(150, 190, a)); 
        if xc > 1: k = halus(10, 62, a)*(1-halus(165, 185, a))
        o = o+t*(1-halus(rd, rl, r))*k
    return o*(z > .4)
def punggung(q):
    """rusuk kap: dari ujung krom kisi menuju ujung belakang celah kap, makin ke belakang makin hilang"""
    x, y, z = q.T; zr = np.interp(x, [2.40, 2.58, 2.66, 2.79, 2.90, 3.01, 3.08, 3.13, 3.3], [.70, .637, .602, .554, .512, .467, .436, .414, .37]); d = z-zr
    return .0055*halus(2.45, 2.85, x)*(1-np.sqrt((d/.045)**2+.03))*(1-halus(.0, .045, np.abs(d)))
def ceruk(q):
    """cekungan lampu kabut di bumper depan, terbuka ke mulut bumper"""
    x, y, z = q.T; a = np.interp(z, [.30, .42, .60, .70, .76], [.521, .520, .519, .513, .495]); b = np.interp(z, [.30, .42, .52, .62, .70, .76], [.350, .358, .376, .400, .420, .440]); return .016*halus(a+.003, a-.007, y)*halus(b-.006, b+.024, y)*(1-halus(.735, .752, z))*halus(.335, .355, z)*(x > 2.6)
def badan(P): q, D, _ = jarak(P); return susun(q, D)
def _bum(q, D): # bahu bumper di bawah lampu belakang tidak boleh menonjol dari lampunya
    x, y, z = q.T; bahu = D['R']-.45*np.maximum(.842-y, 0)-.25*(1-halus(.52, .63, z)); return iris(iris(D['Q'], bahu, .015), -bak_(x, y, z), .020)
def bumper_blk(P): q, D, _ = jarak(P); return _bum(q, D)
def bagasi(P): q, D, _ = jarak(P); return susun(q, D, 'bagasi')

def data():
    """(titik, bobot) yang terletak di kulit; bobot kira-kira 1/simpangan"""
    L = []; t = lambda n, w, s=slice(None): L.append((K[n][s], w))
    for n in ('potong_pintu_A', 'potong_pintu_B', 'potong_pintu_C', 'bingkai_atas_pintu', 'garis_sabuk'): t(n, 1.)
    t('list_krom_atas', .8); t('list_krom_bawah', .5); t('lengkung_roda_dpn', .25); t('lampu_blk_luar', .7, slice(2, None)); t('lampu_blk_dalam', .8); t('lampu_blk_atas', .7); t('lampu_blk_bawah', .5)
    t('lampu_depan_atas', .8); t('lampu_depan_bawah', .8); t('kisi_atas', .8); t('kisi_luar', .8); t('baji_atas_bumper', .8); t('celah_kap', 1.); t('kap_blk', .8); t('kaca_depan_sisi', .8); t('kaca_depan_atas', .8, slice(6, None)); t('talang_atap', 1.); t('sambung_spoiler', .6)
    t('kaca_belakang_sisi', .7); t('krom_pintu_blk', .7); t('potong_pintu_blk', .7, slice(0, 16)); t('mulut_bumper', .5, slice(0, 5)); t('bibir_bumper_dpn', .5); t('bumper_dpn_bawah', .4); t('injakan_depan', .4); t('bumper_blk_bawah', .6); t('sambung_bumper_fender', .15)
    g = [(n, i) for n in TENGAH for i in range(len(TENGAH[n]))]; w = dict(bumper_bawah=.4, bumper_paling_depan=.7, mulut_atas=.7, krom_kisi_bawah=.7, sayap_krom_atas=.6, kap=.5, kap_tepi_belakang=.5, kaca_depan_atas=.7, atap=.5, kaca_belakang_atas=.3, kaca_belakang_tengah=.4, pelat_atas=.6, pelat_bawah=.6, bumper_paling_belakang=.7, bumper_bawah_belakang=.6)
    for n, i in g:
        if n in w: L.append((A([[*TENGAH[n][i], 0.]]), w[n]*4))
    L.append((A([[x, .30, z] for x, z in ((.45, .782), (.8, .785), (1.2, .785), (1.6, .780), (2.0, .772))]), .5))
    return L
def awal():
    """dugaan lunak per medan di tempat yang tidak punya kurva: (medan, u, v, nilai, bobot)"""
    L = []; a = lambda m, u, v, w, b: L.append((m, u, v, w, b))
    for x in np.arange(-.6, 3.2, .2): a('S', x, .25, np.interp(x, [-.9, -.4, .4, 1.4, 2.2, 2.8, 3.2], [.70, .775, .785, .785, .775, .755, .68]), .15); a('S', x, 1.68, np.interp(x, [-.6, 0, .8, 1.4, 2.2], [.545, .578, .603, .592, .54]), .15)
    for x in (2.4, 2.6, 2.8, 2.95): a('S', x, 1.02, np.interp(x, [2.2, 2.6, 3.], [.765, .755, .715]), .1)
    for y in (.4, .6, .8, 1., 1.2): a('S', 3.2, y, .665, .1); a('S', -.85, y, np.interp(y, [.4, .6, .9, 1.2], [.715, .73, .705, .67]), .15)
    for y, z in ((.42, .752), (.5, .767), (.6, .791), (.7, .804), (.76, .800)): a('S', -.45, y, z, 1.2); a('S', -.6, y, z-.012, 1.2)
    for z in (.85,): 
        for x in np.arange(-.3, 1.8, .3): a('T', x, z, di('talang_atap', 0, x, 1)-.10, .1)
        for x in (2.4, 2.7, 3.): a('H', x, z, di('celah_kap', 0, x, 1)-.09, .1)
    for z in (0, .3, .5): a('T', 2.6, z, 1.1-.61*(2.6-(2.42-.30*z*z)), .15); a('H', 2.3, z, 1.17-.18*z*z, .1)
    for z, x in ((.0, 2.425), (.2, 2.415), (.4, 2.385), (.55, 2.345)): a('T', x, z, 1.100+.004*(z > .5), .6)
    for z in (0, .3, .6): a('M', .80, z, 3.26-.30*z*z, .05); a('N', 1.0, z, 3.02-.3*z*z, .1); a('N', .55, z, 3.285-.35*z*z-.02*(z > .2), .1)
    for q in np.r_[K['potong_pintu_blk'][11:18], K['injakan_atas'][::4]]: a('R', q[1], q[2], q[0], 1.2)
    for z, x in ((0, -.79), (.3, -.772), (.6, -.770)): a('R', .5, z, x, .3)
    for z, x in ((0, -.46), (.3, -.445), (.5, -.415)): a('R', 1.65, z, x, .2)
    for y in (.62, .68, .75, .82): a('Q', y, .66, np.interp(y, [.62, .82], [-.768, -.722]), .4); a('Q', y, .3, -.85+.1*(y-.6), .1)
    for z, x in ((0, -.850), (.3, -.832), (.5, -.806), (.62, -.782)): a('Q', .47, z, x, .4)
    return L

# tempat yang di mobil aslinya satu lengkung tenang: (medan, rentang u, rentang v, turunan u, turunan v, bobot[, nilai tujuan]). Kurva ukur berderau 2-5 mm, dan di cat hitam derau itu jadi pantulan bergelombang;
# yang dibatasi hanya PERUBAHAN lengkungnya, jadi letak kulitnya tetap mengikuti ukuran
TENANG = [('S', (.36, 2.24), (.40, 1.16), 2, 1, .30), ('S', (.36, 2.24), (.40, 1.16), 2, 0, .06), ('S', (.36, 2.24), (.40, 1.16), 0, 3, .02),
          ('R', (.60, 1.18), (-.38, .38), 0, 2, .10, .26), ('R', (.66, 1.16), (-.40, .40), 0, 3, .0025), ('R', (.66, 1.16), (-.44, .44), 1, 2, .012), ('R', (.62, 1.16), (-.50, .50), 3, 0, .006), ('R', (.62, 1.16), (-.40, .40), 2, 1, .02)]
def tenang(k):
    """baris tambahan untuk medan k"""
    m = F[k]; L = []
    for n, a, b, i, j, w, *t in TENANG:
        if n != k: continue
        u, v = np.meshgrid(np.arange(*a, m.hu/2), np.arange(*b, m.hv/2), indexing='ij'); w = w/.004*(m.hu*m.hv/4)**.5; L.append((m.baris(u.ravel(), v.ravel(), i, j)*w, np.full(u.size, w*(t[0] if t else 0))))
    return L
def cocokkan(lam=dict(S=.032, H=.05, T=.05, N=.022, M=.009, R=.018, Q=.0072), putaran=30, cerita=False):
    """Gauss-Newton: semua medan sekaligus, supaya kulit SESUDAH rusuknya dibulatkan yang lewat di kurva ukur"""
    nm = list(F); off = np.r_[0, np.cumsum([F[k].m for k in nm])]; PW = [(p, np.full(len(p), w)) for p, w in data()]; P = np.concatenate([p for p, _ in PW]); W = np.concatenate([w for _, w in PW])/.004
    kap = np.concatenate([np.full(len(p), len(p)) for p, _ in PW]); W = W/np.sqrt(np.maximum(kap/25, 1)); E = sp.block_diag([F[k].tenaga()*(lam[k]/.004) for k in nm]).tocsr(); AW = awal(); rows, rh = [], []
    for k in nm:
        q = [a for a in AW if a[0] == k]; m = F[k]; B = sp.lil_matrix((len(q), off[-1])).tocsr()
        if q: b = m.baris(A([a[1] for a in q]), A([a[2] for a in q])); B = sp.hstack([sp.csr_matrix((len(q), off[nm.index(k)])), b, sp.csr_matrix((len(q), off[-1]-off[nm.index(k)+1]))]).tocsr(); w = A([a[4] for a in q])/.02; rows.append(sp.diags(w)@B); rh.append(w*A([a[3] for a in q]))
        for t, tujuan in tenang(k): i = nm.index(k); rows.append(sp.hstack([sp.csr_matrix((t.shape[0], off[i])), t, sp.csr_matrix((t.shape[0], off[-1]-off[i+1]))]).tocsr()); rh.append(tujuan)
    Pr = sp.vstack(rows).tocsr(); rp = np.concatenate(rh); x = np.zeros(off[-1])
    TB, TR = [], []; asal = dict(S='potong_pintu_A potong_pintu_B potong_pintu_C bingkai_atas_pintu garis_sabuk list_krom_atas list_krom_bawah lampu_blk_luar', H='celah_kap kap_blk kisi_atas', T='kaca_depan_sisi kaca_depan_atas talang_atap sambung_spoiler', N='kisi_atas kisi_luar lampu_depan_bawah', M='baji_atas_bumper bibir_bumper_dpn bumper_dpn_bawah mulut_bumper', R='lampu_blk_dalam kaca_belakang_sisi krom_pintu_blk potong_pintu_blk', Q='injakan_depan bumper_blk_bawah')
    tt = dict(H=['kap', 'kap_tepi_belakang'], T=['kaca_depan_atas', 'atap'], N=['bumper_paling_depan', 'mulut_atas', 'krom_kisi_bawah'], M=['bumper_bawah', 'bumper_paling_depan', 'mulut_atas'], R=['kaca_belakang_tengah', 'kaca_belakang_atas', 'pelat_atas', 'pelat_bawah'], Q=['bumper_paling_belakang', 'bumper_bawah_belakang'])
    for i, k in enumerate(nm):
        p = np.concatenate([K[n][:16] if n == 'potong_pintu_blk' else K[n] for n in asal[k].split()]+[A([[*q, 0.] for n in tt.get(k, []) for q in TENGAH[n]]).reshape(-1, 3)]); a, u, v, _ = AR[k]; b = F[k].baris(p[:, u], p[:, v])/.01; TB.append(sp.hstack([sp.csr_matrix((len(p), off[i])), b, sp.csr_matrix((len(p), off[-1]-off[i+1]))]).tocsr()); TR.append(p[:, a]/.01)
    TB = sp.vstack(TB).tocsr(); TR = np.concatenate(TR)
    x = spl.spsolve((E.T@E+TB.T@TB+Pr.T@Pr+1e-6*sp.identity(off[-1])).tocsc(), Pr.T@rp+TB.T@TR)
    for i, k in enumerate(nm): F[k].isi(x[off[i]:off[i+1]])
    for it in range(putaran):
        q, D, G = jarak(P); f0 = susun(q, D); J = []
        for k in nm: D2 = dict(D); D2[k] = D[k]+1e-5; g = (susun(q, D2)-f0)/1e-5; a, u, v, s = AR[k]; J.append(sp.diags(-s*g/G[k])@F[k].baris(q[:, u], q[:, v]))
        J = sp.hstack(J).tocsr(); r = f0; hu = 1/np.sqrt(1+(r/(.05 if it < 8 else .012))**2) # penyimpang jauh (kurva yang tidak cocok) diberi bobot kecil
        w = W*np.sqrt(hu); JW = sp.diags(w)@J; H = (JW.T@JW+E.T@E+Pr.T@Pr+(1e-3 if it < 6 else 1e-6)*sp.identity(off[-1])).tocsc(); g = JW.T@(w*r)+E.T@(E@x)+Pr.T@(Pr@x-rp); d = spl.spsolve(H, -g); d = np.clip(d, -.06, .06); x = x+d
        for i, k in enumerate(nm): F[k].isi(x[off[i]:off[i+1]])
        if cerita: print(it, 'rms mm', round(1e3*np.sqrt((r*r).mean()), 2), 'langkah mm', round(1e3*np.abs(d).max(), 2))
    samakan_bak()
    if cerita:
        i = 0; f0 = badan(P)*1e3
        nama = []
        for p, _ in PW: s = f0[i:i+len(p)]; print(np.round(p[0], 2), len(p), 'rms', round(np.sqrt((s*s).mean()), 1), 'min', round(s.min(), 1), 'maks', round(s.max(), 1)); i += len(p)
if __name__ == '__main__': cocokkan(cerita=True)
