"""Panel cat: garis potongnya dari kurva ukur, bentuknya dari bodi_bentuk.badan. Separuh kanan (z > 0) dibuat lalu dicerminkan."""
from umum import *
import bodi_bentuk as B
K = B.K; f = B.badan
SISI = Peta('kapsul', .35, 2.35, .80); ATAS = Peta('atas'); DEPAN = Peta('tegak', 2.30, .60, 1); BLK = Peta('tegak', 1.2, .15, -1, 2.7); LURUS = Peta('belakang')
def xy(*p):
    """titik (x,y) di sisi mobil dinaikkan ke kulit"""
    p = A(p, float); return Peta('sisi').kulit(f, p)
def zy(*p): p = A(p, float); return LURUS.kulit(f, p)
def zyd(*p): p = A(p, float); return Peta('depan').kulit(f, p)
def sub(n, a, b, kolom=0):
    """bagian kurva yang nilainya di antara a dan b, searah dari a ke b"""
    q = K[n]; q = q[np.argsort(q[:, kolom])]; t = np.linspace(a, b, max(3, int(abs(b-a)/.012))); return np.stack([np.interp(t, q[:, kolom], q[:, c]) for c in range(3)], 1)
def halusi(P, s=.0012, n=90): return mulus(P, n, s)

def dari_tengah(P):
    """kurva ukur sedikit melewati bidang tengah: dipotong tepat di z=0 supaya tidak terlipat waktu dicerminkan"""
    q = P[P[:, 2] > .002]; return np.r_[[[q[0, 0], q[0, 1], 0]], q]
KISI = dari_tengah(halusi(K['kisi_luar'][::-1], .0010))
ATAS_KISI = dari_tengah(halusi(K['kisi_atas'][::-1], .0010))
LA = halusi(np.r_[[[3.2005, .7125, .3775]], K['lampu_depan_atas'][2:]], .0010); LB = halusi(np.r_[K['lampu_depan_bawah'][:-1], [[3.2005, .7125, .3775]]], .0010) # LA: ujung dalam bawah -> ujung belakang; LB: ujung belakang -> ujung dalam
def _tumpul(r=.026):
    """ujung luar lampu membulat: dua kurva tepinya disambung lengkung, bukan sudut"""
    global LA, LB
    a, b = np.linalg.norm(LA-LA[-1], axis=1), np.linalg.norm(LB-LB[0], axis=1); p, q = LA[a > r], LB[b > r]; t = np.linspace(0, 1, 15)[:, None]; u = (LA[-1]+LB[0])/2; k = Peta('sisi').kulit(f, ((1-t)**2*p[-1]+2*t*(1-t)*u+t*t*q[0])[:, :2]); k = k+(1-t)*(p[-1]-k[0])+t*(q[0]-k[-1]); LA, LB = np.r_[p, k[1:8]], np.r_[k[7:-1], q]
_tumpul()
CUT_A = halusi(np.r_[xy((2.157, 1.128)), K['potong_pintu_A'][2:], xy((2.165, .445), (2.160, .397))], .0008); CUT_B = halusi(np.r_[xy((1.153, 1.572), (1.166, 1.47), (1.180, 1.35), (1.193, 1.23)), K['potong_pintu_B'], xy((1.170, .45), (1.168, .400))], .0010)
CUT_C = halusi(np.r_[xy((.318, 1.590), (.296, 1.50), (.268, 1.38), (.240, 1.27)), K['potong_pintu_C'], xy((.390, .53), (.400, .48), (.404, .402))], .0010, 140)
BINGKAI = halusi(K['bingkai_atas_pintu'], .0010, 120)
def bingkai_dari(a, b): t = np.linspace(a, b, max(3, int(abs(a-b)/.01))); q = BINGKAI[::-1]; return np.stack([np.interp(t, q[:, 0], q[:, c]) for c in range(3)], 1)
def geser_xy(P, d):
    """geser kurva di bidang samping sejauh d ke arah kiri lintasannya"""
    t = satuan(np.gradient(P[:, :2], axis=0)); return Peta('sisi').kulit(f, P[:, :2]+np.c_[-t[:, 1], t[:, 0]]*d)
LIP_B = halusi(K['lengkung_roda_blk'][:, :2], .0025, 90); LIP_D = halusi(K['lengkung_roda_dpn'][:, :2], .0015, 90) # belakang: dari depan ke belakang; depan: dari depan ke belakang
SEAM_B = xy((-.603, .824), (-.55, .807), (-.49, .787), (-.40, .757), (-.33, .725), (-.275, .680), (-.243, .632)); SEAM_B = halusi(SEAM_B, .0008, 40)
SEAM_T = halusi(A([[-.605, 1.272, .709], [-.575, 1.335, .694], [-.547, 1.392, .675], [-.510, 1.452, .649], [-.467, 1.51, .62], [-.408, 1.585, .582], [-.375, 1.615, .562]]), .0015, 50) # lampu belakang -> atap
CUT_T = halusi(K['potong_pintu_blk'][::-1][1:], .0015, 80) # injakan -> atas lampu
KACA_B = halusi(K['kaca_belakang_sisi'], .0008, 40)
PILAR = K['kaca_depan_sisi']
def bagi(P, titik): return int(np.linalg.norm(P[:, :len(titik)]-A(titik), axis=1).argmin())

def lubang_jendela():
    """bukaan kaca pintu depan, pintu belakang, dan kaca seperempat"""
    atas = geser_xy(bingkai_dari(1.95, 1.21), .034); k = atas[:, 0] > 1.212; atas = atas[k]
    bawah = halusi(K['kaca_pintu_depan_bawah'], .001, 40); d = np.r_[bawah[bawah[:, 0] > 1.24][:, :2], [[1.232, 1.135]], atas[::-1][:, :2]]; d = np.r_[d, [[1.945, 1.21]]]
    q = geser_xy(bingkai_dari(1.085, .375), .034); b = np.r_[[[.268, 1.170], [.29, 1.262], [.315, 1.356], [.337, 1.448], [.358, 1.545]], q[::-1][:, :2], [[1.090, 1.522], [1.106, 1.318], [1.119, 1.217], [1.130, 1.128]], K['kaca_pintu_belakang'][9:12, :2][::-1]]
    c = K['kaca_seperempat'][:, :2]; return d, b, c
def bulatkan(P, r):
    """garis patah tertutup di bidang samping jadi mulus"""
    P = rapat(np.r_[P, P[:1]], jarak=.01)[:-1]; n = len(P); k = np.exp(-.5*(np.arange(-12, 13)*.01/r)**2); k /= k.sum(); return np.stack([np.convolve(np.r_[P[-12:, c], P[:, c], P[:12, c]], k, 'valid') for c in range(P.shape[1])], 1)
JD, JB, JQ = lubang_jendela()
def tutup(P): return np.r_[P, P[:1]]
LUB_D, LUB_B, LUB_Q = [tutup(xy(*bulatkan(p, r))) for p, r in ((JD, .010), (JB, .009), (JQ, .012))]
TUTUP_BENSIN = tutup(xy(*sudut([[.030, 1.060], [-.106, 1.077], [-.148, .911], [.026, .882]], .028)))
MULUT = zyd((0, .5485), (.08, .549), (.162, .548), (.244, .546), (.318, .545), (.337, .532), (.340, .506), (.335, .458), (.328, .413), (.322, .378), (.300, .366), (.15, .362), (0, .361))
MULUT = np.r_[MULUT[:4], halusi(MULUT[3:-2], .001, 40)[1:-1], MULUT[-2:]]
CERUK = tutup(zyd(*sudut([[.408, .500], [.612, .500], [.600, .410], [.428, .394]], .016)))
KABUT = (.674, .460); t_ = np.linspace(0, 2*np.pi, 60)
LUB_KABUT = zyd(*np.c_[KABUT[0]+.053*np.cos(t_), KABUT[1]+.053*np.sin(t_)])
TEPI['ceruk'] = (0, .0022, .010, 0); LIP_DEPAN = xy(*LIP_D); SAMBUNG = xy((2.981, .781), (2.955, .766), (2.92, .746), (2.88, .723), (2.84, .700), (2.80, .678), (2.772, .660))
i_lip = bagi(LIP_D, (2.772, .660)); BAWAH_D = halusi(np.r_[K['bumper_dpn_bawah'][::-1], [[3.238, .299, 0]]], .001, 60); BAWAH_D[-1, 2] = 0
def _rel():
    """pertemuan pintu bagasi dengan injakan bumper: dari tengah bawah ke sudut lampu (z, y)"""
    t = np.r_[np.linspace(0, .60, 22), np.linspace(.66, 1.30, 40), np.linspace(1.34, 1.48, 10)]; O = A([0, .90]); D = np.c_[np.sin(t), -np.cos(t)]; a, b = np.zeros(len(t))+.05, np.zeros(len(t))+1.
    for _ in range(40):
        m = (a+b)/2; q = O+D*m[:, None]; P = LURUS.kulit(B.bagasi, q); P[:, 2] = np.abs(P[:, 2]); k = B.bak_(*P.T) < 0; a, b = np.where(k, m, a), np.where(k, b, m)
    P = LURUS.kulit(B.bagasi, O+D*a[:, None]); P = P[P[:, 1] < .822]; P[0, 2] = 0; return P
REL = _rel()
iA = bagi(LA, (3.121, .832, .457)); iB = bagi(LB, (2.985, .778, .757))

def lipatan(M, dasar=9.):
    """ukuran segitiga di lipatan tajam: lebih kecil di bibir lengkung roda dan rusuk tiang depan supaya tepi pantulannya tidak bergerigi"""
    k = .024 if M.bulat > 1 else .07
    def u(P):
        x, y, z = np.abs(P[:, 2])*0+P[:, 0], P[:, 1], np.abs(P[:, 2]); o = np.full(len(P), dasar)
        for xc, yc, a, b in ((-.045, .300, .50, .625), (2.650, .285, .495, .605)): r = np.hypot(x-xc, y-yc); o = np.where((r > a) & (r < b) & (z > .45) & (y > .30), k, o)
        o = np.where((x > 2.86) & (z > .30) & (np.abs(y-.663) < .022), k*.6, o) # lipatan birai di bawah lampu
        o = np.where((x > 2.74) & (x < 3.03) & (z > .62) & (y > .62) & (y < .92), np.minimum(o, max(k*.3, .012)), o) # sudut bumper dan fender di ujung lampu: pantulannya patah-patah kalau segitiganya besar
        return np.where((x > 1.70) & (x < 2.42) & (y > 1.13) & (z > .5), k, o)
    return u
def semua(M):
    """{nama: Jaring}; panel tengah sudah dua sisi"""
    O = {}; g = 'celah'
    # kap: tengah depan -> sepanjang krom kisi -> lampu -> celah kap -> tepi belakang
    pojok = A([[3.130, .850, .425]]); LAb = LA[iA:bagi(LA, (2.951, .944, .656))+1]; celah = halusi(K['celah_kap'], .0008, 60)[::-1]; blk = halusi(np.r_[K['kap_blk'][1:-1], [[2.557, 1.110, 0]]], .0015, 50); blk[-1, 2] = 0
    O['kap'] = panel(f, ATAS, [(ATAS_KISI, 'rapat'), (np.r_[ATAS_KISI[-1:], pojok, LA[iA:iA+1]], g), (LAb, 'lampu'), (np.r_[LAb[-1:], celah], g), (np.r_[celah[-1:], blk], 'lampu'), (A([blk[-1], ATAS_KISI[0]]), 'simetri')], M).dua()
    # fender
    tiang = A([[2.386, 1.099, .672], [2.33, 1.128, .690], [2.285, 1.150, .693], [2.243, 1.172, .692]]); seam = np.r_[tiang[-1:], [[2.205, 1.153, .710]], CUT_A[:1]]
    O['fender'] = panel(f, SISI, [(celah, g), (tiang, 'rapat'), (seam, 'rapat'), (CUT_A, g), (np.r_[CUT_A[-1:], xy((2.150, .300), (2.285, .296), (2.300, .34), (2.306, .40), (2.312, .467))], 'bawah'), (LIP_DEPAN[i_lip:][::-1], 'roda'), (SAMBUNG[::-1], g), (np.r_[SAMBUNG[:1], LB[:iB+1][::-1], LA[bagi(LA, (2.951, .944, .656)):][::-1]], 'lampu')], M, kunci=lipatan(M))
    # pintu depan dan belakang
    bw = lambda a, b: xy(*np.c_[np.linspace(a, b, 40), np.interp(np.linspace(a, b, 40), K['list_krom_bawah'][::-1, 0], K['list_krom_bawah'][::-1, 1])+.006])
    O['pintu_depan'] = panel(f, SISI, [(CUT_A, g), (bw(2.160, 1.168), 'bawah'), (CUT_B[::-1], g), (np.r_[CUT_B[:1], bingkai_dari(1.165, 2.150), CUT_A[:1]], g)], M, [[(LUB_D, 'jendela')]])
    O['pintu_belakang'] = panel(f, SISI, [(CUT_B, g), (bw(1.168, .404), 'bawah'), (CUT_C[::-1], g), (np.r_[CUT_C[:1], bingkai_dari(.330, 1.145), CUT_B[:1]], g)], M, [[(LUB_B, 'jendela')]])
    # samping badan: tiang depan, rel atap, tiang belakang, panel seperempat
    tl = halusi(K['talang_atap'], .001, 90)+[0, 0, .007]; kd = PILAR[1:-3][::-1]; a = [(np.r_[CUT_A[:1], [[2.205, 1.153, .710]], tiang[-1:]], 'rapat'), (np.r_[tiang[-1:], kd], 'lampu'), (np.r_[kd[-1:], [[1.735, 1.519, .569], [1.722, 1.525, .553], [1.700, 1.534, .540]], tl[2:]], 'rapat'), (np.r_[tl[-1:], [[-.33, 1.622, .515]], SEAM_T[::-1]], 'rapat'), (np.r_[SEAM_T[:1], halusi(K['lampu_blk_luar'], .001, 50)[::-1][3:], SEAM_B[:1]], 'lampu'), (SEAM_B, 'rapat')]
    ib = bagi(LIP_B, (-.243, .632)); lb = xy(*LIP_B); a += [(lb[:ib+1][::-1], 'roda'), (np.r_[lb[:1], xy((.394, .44), (.396, .397)), CUT_C[-1:]], 'bawah'), (CUT_C[::-1], g), (np.r_[CUT_C[:1], bingkai_dari(.335, 2.150), CUT_A[:1]], g)]
    O['samping_kiri'] = panel(f, SISI, a, M, [[(LUB_Q, 'jendela')]], kunci=lipatan(M)).cermin(); O['samping_kanan'] = panel(f, SISI, a, M, [[(LUB_Q, 'jendela')], [(TUTUP_BENSIN, g)]], kunci=lipatan(M)); O['tutup_bensin'] = panel(f, SISI, [(TUTUP_BENSIN, g)], M)
    # ambang bawah pintu, melengkung ke kolong
    am = lambda a, b, d: np.c_[np.linspace(a, b, 40), np.interp(np.linspace(a, b, 40), K['list_krom_bawah'][::-1, 0], K['list_krom_bawah'][::-1, 1])+d]; bb = lambda a, b: np.c_[np.linspace(a, b, 40), np.interp(np.linspace(a, b, 40), K['bawah_ambang'][::-1, 0], K['bawah_ambang'][::-1, 1])]
    O['ambang'] = panel(f, SISI, [(xy(*am(2.156, .400, -.002)), 'bawah'), (xy((.400, .394), (.396, .318)), 'bawah'), (xy(*bb(.396, 2.105)), 'bawah'), (xy((2.105, .262), (2.135, .300), (2.156, .383)), 'bawah')], M)
    # atap
    ta = halusi(K['talang_atap'], .001, 90)-[0, 0, .007]; ka = K['kaca_depan_atas'][3:-1][::-1]; ka[0, 2] = 0; sp_ = K['sambung_spoiler'][4:]
    O['atap'] = panel(f, ATAS, [(ka+[-.006, 0, 0], 'rapat'), (np.r_[ka[-1:]+[-.006, 0, 0], ta[1:]], 'rapat'), (np.r_[ta[-1:], sp_], 'rapat'), (A([sp_[-1]*[1, 1, 0], (ka+[-.006, 0, 0])[0]]), 'simetri')], M).dua()
    # bumper depan
    O['bumper_depan'] = panel(f, DEPAN, [(KISI, 'rapat'), (np.r_[KISI[-1:], pojok, LA[iA:iA+1]], g), (LA[:iA+1][::-1], 'lampu'), (np.r_[LA[:1], LB[iB:][::-1]], 'lampu'), (np.r_[LB[iB:iB+1], SAMBUNG], g), (LIP_DEPAN[:i_lip+1][::-1], 'roda'), (np.r_[LIP_DEPAN[:1], BAWAH_D], 'bawah'), (A([BAWAH_D[-1], MULUT[-1]]), 'simetri'), (MULUT[::-1], 'bawah'), (A([MULUT[0], KISI[0]]), 'simetri')], M, [[(CERUK, 'ceruk')], [(LUB_KABUT, 'jendela')]], kunci=lambda P: np.where((np.abs(P[:, 2]) > .32) & (np.abs(P[:, 2]) < .77) & (P[:, 1] < .53) & (P[:, 1] > .33), np.where(np.abs(P[:, 1]-np.interp(np.abs(P[:, 2]), [.30, .42, .52, .62, .70, .76], [.360, .368, .386, .410, .430, .450])) < .027, .012, .035), lipatan(M)(P))).dua()
    # bumper belakang
    lbw = K['lampu_blk_bawah']; bb_ = np.r_[xy((-.392, .43), (-.41, .385), (-.52, .390)), K['bumper_blk_bawah'][:-2], [[-.8055, .402, 0]]]; bb_ = halusi(bb_, .0015, 70); bb_[-1, 2] = 0; tg = np.r_[REL, [[-.717, .832, .610]]]
    O['bumper_belakang'] = panel(f, BLK, [(tg, g), (np.r_[tg[-1:], lbw], 'lampu'), (np.r_[lbw[-1:], SEAM_B[1:]], 'rapat'), (lb[ib:], 'roda'), (np.r_[lb[-1:], bb_], 'bawah'), (A([bb_[-1], tg[0]]), 'simetri')], M, kunci=lipatan(M)).dua()
    # pintu belakang mobil, dengan bukaan kaca
    sa = K['lampu_blk_atas'][::-1]; at = np.r_[SEAM_T[:-6], [[-.42, 1.592, .50], [-.44, 1.60, .3], [-.45, 1.605, 0]]]; kb = np.r_[[[-.545, 1.560, 0], [-.540, 1.560, .2], [-.522, 1.559, .4], [-.500, 1.553, .485], [-.498, 1.538, .520]], KACA_B[1:-1], [[-.699, 1.1695, .618]], K['krom_pintu_blk'][2:-1], [[-.742, 1.172, 0]]]
    ct = np.r_[tg, CUT_T[bagi(CUT_T, (-.717, .845, .609)):-1], K['lampu_blk_dalam'][:6][::-1]]
    O['pintu_bagasi'] = panel(B.bagasi, Peta('tegak', .60, 1.0, -1, 2.4), [(ct, g), (np.r_[ct[-1:], sa[1:], SEAM_T[:1]], 'lampu'), (at, g), (A([at[-1], kb[0]]), 'simetri'), (kb, 'jendela'), (A([kb[-1], tg[0]]), 'simetri')], M).dua()
    for n in ('fender', 'pintu_depan', 'pintu_belakang', 'ambang'): O[n] = O[n].dua()
    return O
