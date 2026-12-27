"""Kabin Avanza generasi pertama (setir kanan, tiga baris, matic). Jalankan: python alat/avanza/kabin.py <folder keluar>. Hasilnya kabin_ringan.glb, kabin_lengkap.glb, dan nilai_kabin.json.
Mesh: kabin (warna palet), panel (muka jarum, layar, dan radio; petaknya sama dengan gambarPanel di js/ertiga.js), steering_wheel (asal di pusat setir, +Z ke arah sopir).
Bentuknya mengikuti Avanza 2006-2011 pada umumnya: foto mobil aslinya hampir tidak memperlihatkan kabin. Sambungan ke bodi (kaca, garis sabuk, pilar) memakai kurva ukur dari foto."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bantu import *
MATA = A([.035, 1.352, .335]); PUSAT = A([.435, 1.014, .335]); MIRING = np.radians(24); SUMBU = A([-np.cos(MIRING), np.sin(MIRING), 0]); R_SETIR = .185
# panel jarum: bidangnya menghadap ke mata sopir. LAJU di kiri dan PUTARAN di kanan, seperti Avanza asli
N_JAM = satuan(A([-.905, .425, 0])); C_JAM = A([.800, .968, .335]); B_JAM = basis(N_JAM); R_JAM = .0510; JARAK_JAM = .0572 # kolom 0 = kanan sopir (+Z)
N_CERMIN = satuan(A([-.60, -.055, .225])); C_CERMIN = A([.425, 1.432, .020]); B_CERMIN = basis(N_CERMIN)
DAS_, STR_ = SETIR, SARUNG # dasbor abu 110,108,106 dan setir cokelat tua 98,89,79: di permainan warna yang lebih muda jadi pucat
# kurva dari acuan.json, x sudah digeser ke tengah wheelbase
SABUK = A([(1.02, 1.03, .745), (.75, 1.05, .755), (.54, 1.07, .75), (.13, 1.10, .75), (-.28, 1.12, .75), (-.70, 1.14, .745), (-1.11, 1.16, .74), (-1.52, 1.19, .725), (-1.95, 1.20, .68)])
ATAP_TEPI = A([(1.00, 1.10, .682), (.89, 1.18, .674), (.75, 1.29, .660), (.60, 1.40, .64), (.45, 1.49, .605), (.36, 1.525, .60), (.12, 1.55, .61), (-.30, 1.58, .615), (-.93, 1.595, .61), (-1.34, 1.585, .595), (-1.60, 1.56, .585), (-1.86, 1.50, .56)])
def z_badan(x, y):
    """sisi dalam kulit samping: garis lurus dari sabuk ke tepi atap, di bawah sabuk hampir tegak"""
    x, y = A(x), A(y); o = np.argsort(SABUK[:, 0]); yb, zb = np.interp(x, SABUK[o, 0], SABUK[o, 1]), np.interp(x, SABUK[o, 0], SABUK[o, 2]); o = np.argsort(ATAP_TEPI[:, 0]); ya, za = np.interp(x, ATAP_TEPI[o, 0], ATAP_TEPI[o, 1]), np.interp(x, ATAP_TEPI[o, 0], ATAP_TEPI[o, 2])
    ya = np.maximum(ya, 1.50); za = np.where(x > .36, .597, za); t = (y-yb)/(ya-yb); return np.where(t > 0, zb+(za-zb)*np.clip(t, 0, 1.1), zb+.015*np.clip((yb-y)/.3, 0, 1))
def y_plafon(x, z):
    t = np.interp(x, [-1.90, -1.60, -1.30, -.90, -.55, -.20, .12, .36, .40], [1.479, 1.577, 1.625, 1.655, 1.660, 1.640, 1.583, 1.511, 1.494]); e = np.interp(x, [-1.90, -1.60, -1.34, -.93, -.30, .12, .36, .40], [1.425, 1.532, 1.565, 1.580, 1.565, 1.535, 1.500, 1.485]); return t-(t-e)*np.abs(z/.60)**2.6

def bantal(K, P, U, lebar, tebal, w, q, tepi=.35, sayap=.0, jahit=(), garis=(), pusat=(0, 0, 0), warna_sisi=None, n=None, bulat=(.45, 1.)):
    """bantal jok: ditarik sepanjang garis tengah muka P (x, y) dengan arah tebal U; lebar dan tebal per titik, sayap = tepi kiri kanan yang naik, jahit = parit melintang (0..1), garis = parit memanjang (0..1 dari setengah lebar)"""
    P, U = A(P), satuan(A(U)); m = len(P); t0 = np.linspace(0, 1, m); t1 = lerp(t0, (1-np.cos(t0*np.pi))/2, .75); P, U = (np.stack([np.interp(t1, t0, v[:, c]) for c in range(2)], 1) for v in (P, U)); lebar, tebal = (np.interp(t1, t0, np.broadcast_to(v, m)) for v in (lebar, tebal)); lebar, tebal = np.broadcast_to(lebar, m), np.broadcast_to(tebal, m); k = n or (5, 13)[q]; s = t1
    a = np.linspace(-1, 1, k); nt = (2, 4)[q]; h = np.linspace(0, np.pi, nt+2)[1:-1]; G = []
    ds = np.minimum(s, 1-s)*np.linalg.norm(np.diff(P, axis=0), axis=1).sum()
    for i in range(m):
        r = tebal[i]*tepi; e = min(1, ds[i]/.060); cc = 1-np.sqrt(max(0, 1-(1-e)**2)); ce = 1-cc; lw = lebar[i]/2-cc*.050; tb = tebal[i]*(1-.25*cc); x = a*(lw-r*.35); f = sayap*np.clip((np.abs(a)-.55)/.35, 0, 1)**1.5*np.where(np.abs(a) > .93, .72, 1)-cc*tb*.40-r*.45*np.clip((np.abs(a)-.86)/.14, 0, 1)**2
        if q: f = f-.0055*np.exp(-((s[i]-A(jahit)[:, None])*22)**2).sum(0) if len(jahit) else f; f = f-(.0050*np.exp(-((np.abs(a)[:, None]-A(garis))*16)**2).sum(1) if len(garis) else 0)
        atas = np.c_[x, f]; samping = [(lw-r*.10, -r*.9), (lw-.004, -tb+r)] if nt == 2 else [(lw-r*.10, -r*.75), (lw, -r*1.35), (lw-.002, -tb+r*.9), (lw-r*.4, -tb+r*.2)]; kn = A(samping); ki = kn[::-1]*[-1, 1]; bawah = [(0, -tb)] if not q else [(lw*.5, -tb), (0, -tb-.002), (-lw*.5, -tb)]; C = np.r_[atas, kn, A(bawah), ki]
        G.append([(P[i][0]+U[i][0]*v, P[i][1]+U[i][1]*v, z) for z, v in C])
    G = A(G)+A(pusat); V, F = lofi(G); b = len(G[0]); wf = np.full(len(F), w if warna_sisi is None else warna_sisi); na = (m-1)*b; j = np.arange(len(F)) % b
    atas_ = (np.arange(len(F)) < na) & (j < k-1); wf[atas_] = w
    if warna_sisi is not None and q: tengah = atas_ & (np.abs((a[np.minimum(j, k-1)]+a[np.minimum(j+1, k-1)])/2) < .62); wf[atas_ & ~tengah] = warna_sisi
    K.tambah(V, F, wf, 62); return K
def busur(P, n): return lengkung(A(P), n)

def jok_depan(q, z0):
    K = Kumpulan(); n = (6, 18)[q]
    # dudukan: muka atas dari lutut ke pinggul
    P = busur([(.335, .635), (.325, .690), (.27, .712), (.10, .700), (-.08, .682), (-.20, .672)], n); d = satuan(np.gradient(P, axis=0)); U = np.c_[-d[:, 1], d[:, 0]]*-1; U = np.where(U[:, 1:] < 0, -U, U); U = satuan(U*[.45, 1]); bantal(K, P, U, lerp(.47, .50, halus(0, .4, np.linspace(0, 1, n))), np.linspace(.11, .16, n), KREM, q, sayap=.022, jahit=(.62,), garis=(.58,), pusat=(0, 0, z0))
    # sandaran
    P = busur([(-.155, .700), (-.205, .80), (-.245, .93), (-.300, 1.07), (-.355, 1.18), (-.385, 1.222)], n); U = np.tile(satuan(A([.95, .30])), (n, 1)); t = np.linspace(0, 1, n); bantal(K, P, U, np.interp(t, [0, .25, .6, .85, 1], [.45, .495, .485, .43, .36]), np.interp(t, [0, .5, 1], [.13, .125, .085]), KREM, q, sayap=.030, jahit=(.45,), garis=(.56,), pusat=(0, 0, z0))
    kepala(K, q, (-.405, 1.335, z0), .27, .185, .105, .20, (-.390, 1.215))
    # rel, engsel, dan tuas geser
    for g in (-1, 1): K.tambah(*kotak((.05, .478, z0+g*.185), (.48, .035, .045), .004 if q else 0, 1), KABIN_GELAP)
    K.tambah(*kotak((.04, .525, z0), (.40, .07, .40), .01 if q else 0, 1), KABIN_GELAP); luar = np.sign(z0)
    K.tambah(*lempeng(bulat2([(.20, .52), (.20, .575), (-.12, .60), (-.26, .72), (-.30, .70), (-.25, .52)], .03, (1, 3)[q]), .022, (0, 0, z0+luar*.238-(.022 if luar < 0 else 0)), np.eye(3), 0), KREM_KABIN, 40)
    # kancing sabuk merah di sisi tengah
    K.tambah(*kotak((-.10, .715, z0-luar*.262), (.032, .085, .022), .006, (1, 2)[q], putaran((0, 0, 1), .35)), KREM_KABIN); K.tambah(*kotak((-.1155, .7575, z0-luar*.262), (.022, .008, .014), 0, 1, putaran((0, 0, 1), .35)), MERAH)
    if q: # kantong di punggung sandaran
        P = busur([(-.300, .80), (-.345, .93), (-.395, 1.05)], 8); V = [[(x-.012-.006*np.cos(a*1.5)*(.3+i/9), y, z0+a*.19) for a in np.linspace(-1, 1, 9)] for i, (x, y) in enumerate(P)]; K.tambah(*kisi(V), KREM, 60, arah=(-1, -.2, 0)); K.tambah(*tabung([V[-1][j] for j in range(9)], .0045, 6), JAHIT, 60)
    return K
def kepala(K, q, c, lebar, tinggi, tebal, miring, bawah):
    """sandaran kepala dan dua tiangnya"""
    n = (6, 12)[q]; m = (8, 20)[q]; t = np.linspace(-1, 1, n+1); G = []; R = putaran((0, 0, 1), miring)
    for s in t:
        e = (1-abs(s)**3.2)**(1/2.6) if abs(s) < 1 else .02; f = np.arange(m)/m*2*np.pi; cx, sy = np.cos(f), np.sin(f); p = lambda v, k: np.sign(v)*np.abs(v)**k; G.append(np.c_[tebal/2*p(sy, .75)*e, tinggi/2*s*np.ones(m)-.012*np.abs(cx)**3*max(s, 0), lebar/2*p(cx, .62)*(.55+.45*e)*(1-.07*max(s, 0))]@R.T+A(c))
    K.tambah(*lofi(G), KREM, 62)
    for g in (-1, 1): a = A(c)+R@A([0, -tinggi*.45, g*.055]); K.tambah(*tabung([a, (bawah[0], bawah[1]-.02, c[2]+g*.055)], .0055, (4, 8)[q]), KROM_GELAP if not q else CAKRAM)
def bangku(q, z0, l, depan, atas_duduk, pinggul, sandar, nk, baris):
    """bangku baris dua atau tiga selebar l"""
    K = Kumpulan(); n = (5, 14)[q]; g = (.60,) if l > .5 else (.62,)
    P = busur([(depan-.005, atas_duduk-.085), (depan-.012, atas_duduk-.025), (depan-.07, atas_duduk), (lerp(depan, pinggul, .6), atas_duduk-.012), (pinggul, atas_duduk-.030)], n); d = satuan(np.gradient(P, axis=0)); U = np.c_[-d[:, 1], d[:, 0]]; U = np.where(U[:, 1:] < 0, -U, U); U = satuan(U*[.45, 1]); bantal(K, P, U, l, np.linspace(.10, .15, n), KREM, q, sayap=.012, jahit=(.62,), garis=g, pusat=(0, 0, z0), n=(5, 13)[q])
    s = A(sandar); u = satuan(A([s[-1][1]-s[0][1], s[0][0]-s[-1][0]])); P = busur(s, n); bantal(K, P, np.tile(u, (n, 1)), l*np.interp(np.linspace(0, 1, n), [0, .7, 1], [1, .99, .93]), np.interp(np.linspace(0, 1, n), [0, .6, 1], [.13, .11, .075]), KREM, q, sayap=.014, jahit=(.48,), garis=g, pusat=(0, 0, z0), n=(5, 13)[q])
    for z in nk: kepala(K, q, (s[-1][0]-.012, s[-1][1]+.075, z), .235, .135, .085, .16, (s[-1][0]-.01, s[-1][1]))
    return K

def irisan_dasbor(z, q):
    """garis samping dasbor di satu z: dari kaca depan, bibir atas, muka, sampai lutut"""
    a = abs(z); m = 1.055-.10*halus(.30, .72, a)-.02*(a/.7)**2; mu = .055*halus(.52, .72, a); 
    P = [(m, 1.083-.030*halus(.45, .72, a)), (.94, 1.093-.012*halus(.4, .7, a)), (.86, 1.092-.012*halus(.4, .7, a)), (.795, 1.080-.012*halus(.4, .7, a)), (.748+mu, 1.052), (.722+mu, 1.010), (.712+mu, .955), (.716+mu, .912), (.728+mu, .880), (.722+mu, .840), (.722+mu, .780), (.736+mu, .715), (.775+mu, .660), (.86, .625), (.98, .615)]
    return lengkung(P, (22, 58)[q])
def kisi_angin(K, q, c, B, w, h, n, bingkai=ABU_GELAP, r=.012, dalam=.016):
    """kisi AC: bingkai menonjol, lubang gelap, dan bilah mendatar. B kolom: kanan, atas, keluar"""
    c, B = A(c), A(B); L0 = bulat2(A([(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)]), r, (1, 4)[q]); s = lambda P, a: P*[(w/2-a)/(w/2), (h/2-a)/(h/2)]; ke = lambda P, t: c+np.c_[P, np.full(len(P), t)]@B.T
    G = [ke(L0, -.012), ke(L0, .004)]+([ke(s(L0, .0015), .0062)] if q else [])+[ke(s(L0, .0055), .0062), ke(s(L0, .0070), -.010)]; V, F = kisi(G, tb=True); K.tambah(V, F, bingkai, 40, luar=c-B[:, 2]*.02); b = K.b[-1]; L1 = s(L0, .0070); V, F = bidang(L1); K.tambah(ke(V, -.010), F, GELAP, arah=B[:, 2])
    for i in range(n): y = -h/2+.009+(h-.018)*(i+.5)/n; K.tambah(*kotak(c+B[:, 1]*y-B[:, 2]*.002, (w-.014, .0022 if q else .003, .013), 0, 1, B@putaran((1, 0, 0), .35)), PLASTIK)
    if q:
        for i in range(max(2, int(w/.028))): x = -w/2+.014+(w-.028)*i/(max(2, int(w/.028))-1); K.tambah(*kotak(c+B[:, 0]*x-B[:, 2]*.0075, (.0018, h-.016, .008), 0, 1, B), GELAP)
        K.tambah(*kotak(c+B[:, 2]*.004, (.018, .007, .010), .002, 1, B), HITAM)
def tombol_putar(K, q, c, B, r):
    c = A(c); n = (10, 30)[q]; z = B[:, 2]; K.tambah(*bubut([(r*1.42, 0), (r*1.40, .004), (r*1.18, .0055), (r*1.12, .002)] if q else [(r*1.4, 0), (r*1.2, .005), (r, .002)], n, c, z), PERAK, 35, arah=z); K.tambah(*bubut([(r*1.02, .001), (r, .010), (r*.93, .0175), (r*.86, .019), (0, .0185)] if q else [(r, .001), (r*.92, .018), (0, .018)], n, c, z), HITAM, 35, luar=c); K.tambah(*kotak(c+z*.021, (r*.30, r*1.72, .010), .003 if q else 0, 1, B@putaran((0, 0, 1), -.7)), PLASTIK); K.tambah(*kotak(c+z*.0264+B@(putaran((0, 0, 1), -.7)@A([0, r*.55, 0])), (r*.07, r*.45, .0008), 0, 1, B@putaran((0, 0, 1), -.7)), PUTIH)

def dasbor(q, K, J):
    """J: mesh panel"""
    xm = lambda y, z: float(np.interp(-y, -irisan_dasbor(z, 1)[24:, 1], irisan_dasbor(z, 1)[24:, 0]))
    nz = (17, 57)[q]; zz = np.sort(np.r_[np.linspace(-.715, .715, nz), (.134, .155, .175, .20, .47, .495, .515, .536) if not q else (.108, .120, .130, .136, .148, .16, .18, .49, .51, .522, .534, .54, .55, .562, .575)]); G = A([[(x, y, z) for x, y in irisan_dasbor(z, q)] for z in zz])
    # di balik kerudung jarum muka dasbor didorong ke depan supaya ruangnya kosong; batasnya tersembunyi di tebal kerudung
    for r in G:
        i = 11+int(np.argmin(np.abs(r[11:, 1]-.900))) if not q else 28+int(np.argmin(np.abs(r[28:, 1]-.900))); r[i, 1] = .900; w = .1835*np.sqrt(np.clip(1-np.clip((r[:, 1]-.902)/.158, 0, 1)**(2/.42), 0, 1))**.62; k = (np.abs(r[:, 2]-.335) <= w) & (r[:, 1] > .9005) & (r[:, 0] < .80) & (np.arange(len(r)) < i); r[k, 0] = .90
    K.tambah(*kisi(G), DAS_, 40, luar=(.95, .85, 0))
    # tepi lipatan antara bagian atas dan laci: garis gelap tipis
    P = [(xm(.8715, z)-.0014, .8715, z) for z in np.linspace(-.64, -.15, (6, 40)[q])]; K.tambah(*tabung(P, .0026, 4), GELAP)
    # laci depan penumpang: panel bersudut bulat sedikit menonjol dengan gagang cekung
    L = bulat2([(-.575, .845), (-.205, .845), (-.215, .690), (-.52, .690), (-.565, .74)], .035, (1, 5)[q]); isi = [(z, y) for z in np.linspace(-.55, -.22, (3, 12)[q]) for y in np.linspace(.70, .84, (2, 6)[q])]; V, F = bidang(L, isi=isi, jauh=.012); D = np.array([(xm(y, z)-.009, y, z) for z, y in V]); K.tambah(D, F, DAS_, 40, arah=(-1, 0, 0)); V, F = kisi([[(xm(y, z)-.009, y, z) for z, y in L], [(xm(y, z)+.004, y, z) for z, y in L]], tb=True); K.tambah(V, F, KABIN_GELAP, 40, luar=(.8, .78, -.41))
    x = xm(.825, -.41); B = basis(satuan(A([-1, -.05, 0]))); K.tambah(*kotak((x-.010, .822, -.41), (.105, .030, .012), .005, (1, 2)[q], B), ABU_GELAP); K.tambah(*kotak((x-.0165, .817, -.41), (.085, .013, .003), 0, 1, B), GELAP)
    # menara tengah: AC, radio, tombol, dua kenop
    n = (3, 9)[q]; prof = busur([(.80, 1.088), (.735, 1.082), (.690, 1.060), (.676, 1.02), (.664, .93), (.655, .84), (.654, .76), (.672, .69), (.72, .645), (.79, .62)], (12, 34)[q]); G = []
    for x, y in prof:
        w = np.interp(y, [.62, .75, .95, 1.09], [.125, .139, .143, .138]); G.append([(x+.060*abs(t)**6+.004*t*t, y-.010*abs(t)**6, w*np.sign(t)*abs(t)**.8*(1-.0*abs(t))) for t in np.linspace(-1, 1, 2*n+1)]+[(x+.14, y-.03, w*1.02)]); G[-1] = [(x+.14, y-.03, -w*1.02)]+G[-1]
    K.tambah(*kisi(G), DAS_, 42, luar=(.90, .85, 0))
    at = lambda y: A([np.interp(-y, -prof[:, 1], prof[:, 0]), y, 0]); arah = lambda y: basis(satuan(A([-(at(y+.03)-at(y-.03))[1], (at(y+.03)-at(y-.03))[0], 0])))
    B = arah(1.022); c = at(1.018)+B[:, 2]*.004
    for g in (-1, 1): kisi_angin(K, q, c+B[:, 0]*g*.0635, B, .117, .058, (3, 4)[q])
    # bingkai radio dua tingkat
    B = arah(.905); c = at(.905)+B[:, 2]*.001; K.tambah(*lempeng(bulat2([(-.112, -.066), (.112, -.066), (.116, .068), (-.116, .068)], .012, (1, 4)[q]), .008, c-B[:, 2]*.002, B, .003), ABU_GELAP, 35); K.tambah(*lempeng(bulat2([(-.093, -.052), (.093, -.052), (.093, .052), (-.093, .052)], .004, (1, 2)[q]), .006, c+B[:, 2]*.004, B, .0015), HITAM, 35); f = c+B[:, 2]*.0102
    layar = A([(-.056, .010), (.056, .010), (.056, .046), (-.056, .046)]); J.tambah(f+np.c_[layar, np.full(4, .0006)]@B.T, [(0, 1, 2, 3)], 0, arah=B[:, 2], uv=A([(0, 486), (255, 486), (255, 385), (0, 385)])/512)
    K.tambah(*kotak(f+B[:, 1]*-.005, (.118, .0055, .0012), 0, 1, B), GELAP) # celah cakram
    for g in (-1, 1): K.tambah(*bubut([(.0125, -.001), (.012, .010), (.0105, .012), (0, .012)], (8, 24)[q], f+B@A([g*.076, .030, 0]), B[:, 2]), KANCING, 35, luar=f+B@A([g*.076, .03, 0]))
    if q:
        for g in (-1, 1): K.tambah(*kotak(f+B@A([g*.076, .0375, .0125]), (.0014, .005, .0006), 0, 1, B), PUTIH)
        for i in range(6): K.tambah(*kotak(f+B@A([-.0575+i*.023, -.0215, .001]), (.0205, .0095, .004), .0015, 1, B), TOMBOL); K.tambah(*kotak(f+B@A([-.0575+i*.023, -.0215, .0033]), (.0024, .0036, .0004), 0, 1, B), PUTIH)
        for i in range(4): K.tambah(*kotak(f+B@A([-.0465+i*.031, -.0375, .001]), (.028, .0095, .004), .0015, 1, B), TOMBOL); K.tambah(*kotak(f+B@A([-.0465+i*.031, -.0375, .0033]), (.010, .0014, .0004), 0, 1, B), PUTIH)
        for g in (-1, 1): K.tambah(*kotak(f+B@A([g*.079, -.005, .001]), (.016, .017, .004), .002, 1, B), TOMBOL)
    else:
        for y in (-.0215, -.0375): K.tambah(*kotak(f+B@A([0, y, .001]), (.135, .0095, .004), 0, 1, B), TOMBOL)
    # baris tombol: kabut belakang, hazard merah, AC, jam kecil
    B = arah(.812); c = at(.812)+B[:, 2]*.003; K.tambah(*kotak(c, (.196, .032, .008), .003 if q else 0, 1, B), HITAM)
    for i, w in enumerate((TOMBOL, MERAH, TOMBOL, TOMBOL)): K.tambah(*kotak(c+B@A([-.072+i*.048, 0, .003]), (.040, .022, .007), .002 if q else 0, 1, B), KANCING if w == MERAH else w)
    if q: K.tambah(*lempeng([(-.0065, -.0052), (.0065, -.0052), (0, .0062)], .0006, c+B@A([-.024, 0, .0065]), B), MERAH); K.tambah(*lempeng([(-.0034, -.0032), (.0034, -.0032), (0, .0026)], .0004, c+B@A([-.024, 0, .0070]), B), KANCING); [K.tambah(*kotak(c+B@A([x, 0, .0067]), (.012, .0016, .0004), 0, 1, B), PUTIH) for x in (-.072, .024, .072)]
    # kenop kipas dan suhu, penggeser di atasnya
    B = arah(.738); c = at(.742)+B[:, 2]*.001
    for g in (-1, 1): tombol_putar(K, q, c+B[:, 0]*g*.066, B, .0225)
    for y in (.034,): K.tambah(*kotak(c+B@A([0, y, .001]), (.098, .009, .004), 0, 1, B), GELAP); K.tambah(*kotak(c+B@A([.012, y, .006]), (.010, .015, .010), .002 if q else 0, 1, B), PLASTIK)
    if q:
        for g in (-1, 1):
            for i in range(7): t = np.radians(210-40*i); K.tambah(*kotak(c+B[:, 0]*g*.066+B@A([.0352*np.cos(t), .0352*np.sin(t), .0006]), (.0045, .0014, .0008), 0, 1, B@putaran((0, 0, 1), t)), PUTIH)
        K.tambah(*bubut([(.0145, 0), (.0135, .003), (.0105, .003), (.0100, -.004), (0, -.004)], 20, at(.690)+arah(.690)@A([-.045, 0, .002]), arah(.690)[:, 2]), KANCING, 35, arah=arah(.690)[:, 2])
    # kisi samping kiri dan kanan
    for z, s in ((-.622, -1), (.622, 1)): B = basis(satuan(A([-.93, .22, -s*.30]))); x = float(np.interp(-1.005, -irisan_dasbor(z, 1)[:, 1], irisan_dasbor(z, 1)[:, 0])); kisi_angin(K, q, (x-.004, 1.005, z), B, .108, .062, (4, 5)[q], DAS_)
    # panel tombol di kanan setir: spion listrik, lalu kotak terbuka
    B = basis(satuan(A([-1, .10, -.05]))); x = xm(.900, .615); c = A([x-.004, .905, .608]); K.tambah(*lempeng(bulat2([(-.044, -.030), (.052, -.030), (.052, .028), (-.044, .028)], .008, (1, 3)[q]), .007, c, B, .002), HITAM, 35)
    for dx, dy, w, h in ((-.020, 0, .034, .046), (.026, .013, .042, .020), (.026, -.013, .042, .020)): K.tambah(*kotak(c+B@A([dx, dy, .007]), (w, h, .006), .002 if q else 0, 1, B), TOMBOL)
    if q: K.tambah(*bubut([(.0085, .010), (.008, .0125), (0, .0125)], 16, c+B@A([-.020, -.004, 0]), B[:, 2]), KANCING, 35, luar=c); [K.tambah(*kotak(c+B@A([-.020+a, -.004+b, .0128]), (.002, .002, .0004), 0, 1, B), PUTIH) for a, b in ((.006, 0), (-.006, 0), (0, .006), (0, -.006))]
    c = A([xm(.800, .600)-.002, .792, .600]); L0 = bulat2([(-.070, .052), (.072, .052), (.066, -.058), (-.052, -.058)], .022, (2, 6)[q]); B = basis((-1, 0, 0)); ke = lambda s, t: c+np.c_[L0*s, np.full(len(L0), t)]@B.T; V, F = kisi([ke(1.09, -.003), ke(1.06, .006), ke(1., .006), ke(.95, -.006)], tb=True); K.tambah(V, F, DAS_, 40, arah=(-1, 0, 0)); V, F = bidang(L0*.95); K.tambah(c+np.c_[V, np.full(len(V), .0008)]@B.T, F, GELAP, arah=(-1, 0, 0))
    # rumah panel jarum: kerudung melengkung yang menyatu ke atas dasbor
    m = (11, 33)[q]; t = np.linspace(-1, 1, m); se = lambda a, w, h, y0: np.c_[w*np.sign(np.sin(a*np.pi/2))*np.abs(np.sin(a*np.pi/2))**.62, y0+h*np.maximum(np.cos(a*np.pi/2), 0)**.42]; G = []
    for x, w, h, y0 in [(.985, .150, .115, .930), (.90, .185, .158, .920), (.80, .200, .1810, .912), (.735, .2035, .1860, .906), (.708, .2025, .1840, .903)]+([(.701, .2000, .1815, .902)] if q else [])+[(.7005, .1950, .1760, .902), (.712, .1780, .1540, .902)]: q2 = se(t, w, h, y0); G.append(np.c_[np.full(m, x)+.050*halus(1.03, .905, q2[:, 1])*(x < .75), q2[:, 1], q2[:, 0]+.335])
    K.tambah(*kisi(G), DAS_, 42, luar=(.85, 1.0, .335))
    G2 = [G[-1]]; 
    for x, w, h, y0 in ((.76, .176, .150, .902), (.830, .170, .136, .902)): q2 = se(t, w, h, y0); G2.append(np.c_[np.full(m, x)+.020*halus(1.03, .905, q2[:, 1])*(x < .8), q2[:, 1], q2[:, 0]+.335])
    V, F = kisi(G2); K.tambah(V, F, PLASTIK, 42, luar=(.85, 1.0, .335)); b = K.b[-1]; K.b[-1] = (b[0], b[1][:, ::-1], *b[2:])
    # alas hitam di bawah dan pelat muka jarum
    K.tambah(*kisi([[(.712+.050, .902, .335-.190), (.712+.050, .902, .335+.190)], [(.80, .910, .335-.178), (.80, .910, .335+.178)], [(.845, .915, .335-.17), (.845, .915, .335+.17)]]), PLASTIK, arah=(0, 1, 0)); ke = lambda P, t=0.: C_JAM+np.c_[A(P), np.full(len(P), t)]@B_JAM.T
    a = .5*JARAK_JAM*2; L = bulat2([(-.168, -.066), (.168, -.066), (.158, .055), (.060, .082), (-.060, .082), (-.158, .055)], .03, (1, 5)[q]); V, F = bidang(L); K.tambah(ke(V, -.004), F, HITAM, arah=N_JAM)
    # jam laju (kiri), putaran (kanan), bensin (kiri luar), suhu (kanan luar). Petak gambar: putaran (128,128), laju (384,128), suhu (64,320), bensin (192,320)
    n = (24, 48)[q]
    def jam(cx, cy, r, ux, uy, ur, t, cincin):
        P = np.r_[[[0, 0]], lingkar(1, n)]; J.tambah(ke(P*r+[cx, cy], t), [(0, 1+i, 1+(i+1) % n) for i in range(n)], 0, arah=N_JAM, uv=(P*[1, -1]*ur+[ux, uy])/512); p0 = C_JAM+B_JAM@A([cx, cy, t]); K.tambah(*bubut([(r*1.005, -.001), (r*1.0+.001, .003), (r+cincin*.6, .0042), (r+cincin, .003), (r+cincin, -.006)] if q else [(r, .000), (r+cincin*.5, .004), (r+cincin, -.004)], n, p0, N_JAM), PERAK, 40, arah=N_JAM)
    jam(-JARAK_JAM, 0, R_JAM, 384, 128, 126, .001, .0052); jam(JARAK_JAM, 0, R_JAM, 128, 128, 126, .001, .0052); jam(-.1255, -.026, .0265, 192, 320, 62, -.001, .0020); jam(.1255, -.026, .0265, 64, 320, 62, -.001, .0020)
    P = A([(-.0165, -.0245), (.0165, -.0245), (.0165, -.0165), (-.0165, -.0165)])+[-JARAK_JAM, 0]; J.tambah(ke(P, .0016), [(0, 1, 2, 3)], 0, arah=N_JAM, uv=A([(286, 406), (482, 406), (482, 370), (286, 370)])/512) # jarak tempuh
    for g in (-1, 1): K.tambah(*bubut([(.0062, .001), (.0058, .006), (0, .0066)], (8, 16)[q], C_JAM+B_JAM@A([g*JARAK_JAM, 0, 0]), N_JAM), HITAM, 40, luar=C_JAM)
    # kolom setir dan tuas lampu serta wiper
    d = -SUMBU; c0 = PUSAT-SUMBU*.045; P = [c0, c0+d*.02, c0+d*.10, c0+d*.20, c0+d*.31]; n = (8, 22)[q]; V, F = tabung(P, [.044, .052, .056, .056, .056], n, atas=(0, 1, 0), pipih=.98); K.tambah(V-[0, .012, 0], F, DAS_, 45); K.tambah(*bubut([(.030, -.018), (.030, .012)], (8, 16)[q], c0, SUMBU), PLASTIK, 45, luar=c0)
    for g, w in ((1, 1), (-1, 1)): e = c0+d*.040; P = busur([e+A([0, .004, g*.045]), e+A([.004, .016, g*.10]), e+A([.0, .024, g*.150]), e+A([-.008, .027, g*.185])], (4, 9)[q]); K.tambah(*tabung(P, np.interp(np.linspace(0, 1, len(P)), [0, .5, .72, .8, 1], [.0060, .0065, .0085, .0100, .0092]), (6, 12)[q], pipih=.8), HITAM, 45)
    if q: e = c0+d*.040; [K.tambah(*kotak(e+A([-.0115, .0265, g*.170]), (.0006, .005, .010), 0, 1), PUTIH) for g in (-1, 1)]
    K.tambah(*bubut([(.016, 0), (.0145, .008), (0, .008)], (8, 18)[q], c0+d*.10+A([-.020, -.02, .052]), (-.35, -.05, 1)), CAKRAM, 35, luar=c0+d*.1) # lubang kunci
    # corong AC di pangkal kaca depan
    for z in (-.36, .36): K.tambah(*kotak((.985, 1.0880, z*.94), (.022, .003, .38), 0, 1, putaran((0, 0, 1), -.09)), GELAP)
    return K

def huruf(K, teks, c, B, h):
    """huruf garis: P R N D dari batang tipis, untuk tanda tuas"""
    G = dict(P=[((0, 0), (0, 1)), ((0, 1), (.55, 1)), ((.55, 1), (.55, .5)), ((.55, .5), (0, .5))], R=[((0, 0), (0, 1)), ((0, 1), (.55, 1)), ((.55, 1), (.55, .5)), ((.55, .5), (0, .5)), ((.2, .5), (.55, 0))], N=[((0, 0), (0, 1)), ((0, 1), (.55, 0)), ((.55, 0), (.55, 1))], D=[((0, 0), (0, 1)), ((0, 1), (.38, 1)), ((.38, 1), (.55, .75)), ((.55, .75), (.55, .25)), ((.55, .25), (.38, 0)), ((.38, 0), (0, 0))])[teks]
    for a, b in G: a, b = A(a)*h, A(b)*h; d = b-a; l = np.linalg.norm(d); t = np.arctan2(d[1], d[0]); m = (a+b)/2-[.275*h, .5*h]; K.tambah(*kotak(A(c)+B@A([*m, 0]), (l+.12*h, .15*h, .0006), 0, 1, B@putaran((0, 0, 1), t)), PUTIH)
def konsol(q, K):
    """nampan di bawah menara tengah, tuas matic, tuas rem tangan, tempat gelas"""
    n = (3, 9)[q]; P = busur([(.80, .635), (.66, .600), (.58, .575), (.46, .582), (.36, .585), (.22, .560), (.05, .545), (-.15, .540), (-.26, .535)], (9, 26)[q]); G = []
    for x, y in P: w = np.interp(x, [-.26, .1, .45, .8], [.080, .083, .096, .118]); G.append([(x, .43, -w-.006)]+[(x, y-.018*abs(t)**6, w*np.sign(t)*abs(t)**.75) for t in np.linspace(-1, 1, 2*n+1)]+[(x, .43, w+.006)])
    V, F = lofi(G, (False, False)); F = [f for f in F if not (f[0] % (2*n+3) == 2*n+2)]; K.tambah(V, F, ABU_GELAP, 42, luar=(.2, .45, 0)); K.tambah(*lempeng([(.43, -.085), (.43, .085), (.535, .085), (.535, -.085)], .01, (-.262, 0, 0), np.stack([(0, 1, 0), (0, 0, 1), (1, 0, 0)], 1).astype(float)), ABU_GELAP)
    y = lambda x: float(np.interp(x, P[::-1, 0], P[::-1, 1])); B = basis((0, 1, 0), (1, 0, 0)); B = np.stack([A([0, 0, 1]), A([1, 0, 0]), A([0, 1, 0])], 1) # kolom: kanan, maju, atas
    # cekungan nampan depan
    L = bulat2([(-.062, -.055), (.062, -.055), (.072, .055), (-.072, .055)], .015, (1, 4)[q]); c = A([.605, y(.605)+.004, 0]); V, F = kisi([c+np.c_[L*s, np.full(len(L), h)]@B.T for s, h in ((1.08, -.004), (1.05, .004), (.98, .003), (.92, -.014))], tb=True); K.tambah(V, F, ABU_GELAP, 40, arah=(0, 1, 0)); V, F = bidang(L*.93); K.tambah(c+np.c_[V, np.full(len(V), -.0005)]@B.T, F, GELAP, arah=(0, 1, 0))
    # tuas matic: pelat, celah lurus, huruf P R N D dari depan ke belakang, batang dan kenop
    c = A([.40, y(.40)+.002, 0]); K.tambah(*lempeng(bulat2([(-.058, -.088), (.058, -.088), (.058, .090), (-.058, .090)], .016, (1, 4)[q]), .010, c-[0, .004, 0], B, .004), HITAM, 35); K.tambah(*kotak(c+[0, .0065, .012], (.150, .0016, .020), 0, 1), GELAP)
    X = (.062, .022, -.018, -.058)
    for k, x in zip('PRND', X):
        if q: huruf(K, k, c+[x, .0068, -.026], B, .0125)
        else: K.tambah(*kotak(c+[x, .0068, -.026], (.010, .0008, .006), 0, 1), PUTIH)
    K.tambah(*kotak(c+[X[0], .0068, -.0405], (.013, .0008, .004), 0, 1), MERAH) # tanda di P: mobil dimulai diam
    b = c+[X[0], .006, .012]; u = satuan(A([-.16, 1, .0])); K.tambah(*tabung([b, b+u*.045, b+u*.105], [.0068, .0062, .0062], (6, 14)[q]), KROM_GELAP if q else PERAK, 45); K.tambah(*kotak(b+[0, .0025, 0], (.030, .003, .026), .0012 if q else 0, 1), GELAP); m = (8, 20)[q]; f = np.arange(m)/m*2*np.pi; G = []
    for h, a, w in ((.088, .010, .011), (.096, .0165, .0150), (.112, .0215, .0175), (.132, .0245, .0185), (.150, .0235, .0180), (.163, .0170, .0140), (.1675, .0080, .0070)): G.append(b+u*h+np.c_[np.cos(f)*a-.003, 0*f, np.sin(f)*w])
    K.tambah(*lofi(G), SARUNG, 60); K.tambah(*kotak(b+u*.140+[.0, 0, .0185], (.016, .016, .004), .0015, 1), PERAK) # kancing tuas di sisi sopir
    # rem tangan di kiri sopir (antara dua jok): turun, dengan ujung kancing
    p0, p1 = A([-.06, .575, .020]), A([.165, .640, .020]); d = p1-p0; m = (8, 16)[q]; K.tambah(*kotak((-.02, .563, .020), (.17, .040, .050), .010, (1, 2)[q]), ABU_GELAP); K.tambah(*tabung([p0, p0+d*.42, p0+d*.44, p0+d*.55, p0+d*.75, p0+d*.95, p0+d*1.], [.0105, .0105, .0135, .0150, .0148, .0140, .0115], m, pipih=1.12), SARUNG, 45); K.tambah(*tabung([p0+d*.99, p0+d*1.055, p0+d*1.065], [.0062, .0062, .0045], m), PERAK, 45); K.tambah(*tabung([(-.085, .56, .020), p0, p0+d*.2], [.030, .022, .014], m), GELAP, 45)
    # tempat gelas di ujung belakang konsol
    c = A([-.20, y(-.20), 0]); K.tambah(*kotak(c+[0, .012, 0], (.11, .060, .150), .012, (1, 3)[q]), ABU_GELAP)
    for g in (-1, 1): e = c+[0, .0425, g*.035]; K.tambah(*bubut([(.0325, .0), (.0305, .0018), (.0285, .0006)] if q else [(.0325, 0), (.029, .001)], (10, 26)[q], e, (0, 1, 0)), PLASTIK, 40, arah=(0, 1, 0)); K.tambah(*bubut([(.0290, .0006), (0, .0006)], (10, 26)[q], e, (0, 1, 0)), GELAP, 40, arah=(0, 1, 0))

def lubang_kaca(q):
    n = (2, 5)[q]; D = [(.835, 1.118), (.620, 1.105), (.35, 1.105), (.12, 1.112), (-.105, 1.122), (-.118, 1.30), (-.135, 1.505), (.01, 1.488), (.09, 1.475), (.25, 1.458), (.405, 1.400), (.545, 1.332), (.680, 1.246)]
    B = [(-.200, 1.135), (-.41, 1.150), (-.63, 1.165), (-.85, 1.172), (-1.065, 1.182), (-1.035, 1.30), (-1.005, 1.42), (-.965, 1.545), (-.79, 1.538), (-.45, 1.528), (-.245, 1.528), (-.225, 1.36)]
    S = [(-1.165, 1.190), (-1.35, 1.198), (-1.52, 1.230), (-1.62, 1.290), (-1.655, 1.385), (-1.595, 1.475), (-1.525, 1.556), (-1.29, 1.570), (-1.045, 1.568), (-1.075, 1.49), (-1.105, 1.36)]
    return [bulat2(D, [.0, 0, 0, 0, .03, 0, .04, 0, 0, 0, 0, 0, 0], n), bulat2(B, [.03, 0, 0, 0, .03, 0, 0, .04, 0, 0, .04, 0], n), bulat2(S, [.03]*11, n)]
def dinding(q, K):
    """satu sisi (z positif): rangka jendela beserta pilar A B C D, kartu pintu, sisi baris ketiga"""
    o = np.argsort(-ATAP_TEPI[:, 0]); at = [(x, y) for x, y, z in ATAP_TEPI[o] if x < .43]; xs = np.linspace(.36, -1.86, (12, 30)[q]); sb = lambda x: np.interp(x, SABUK[::-1, 0], SABUK[::-1, 1])
    kaca = [(1.10, 1.04), (1.075, 1.065), (1.00, 1.104), (.89, 1.189), (.75, 1.297), (.60, 1.405), (.45, 1.492), (.40, 1.515)]; atas = kaca+[(x, float(y_plafon(x, .60))+.012) for x in xs]; bawah = [(x, float(sb(x))+.004) for x in np.linspace(-1.93, 1.09, (12, 30)[q])]; luar = A(atas+bawah); LK = lubang_kaca(q); z = lambda P: z_badan(P[:, 0], P[:, 1])-.031
    isi = [(x, y) for x in np.arange(-1.88, 1., (.16, .06)[q]) for y in np.arange(1.13, 1.6, (.12, .055)[q])]; V, F = bidang(luar, LK, isi, (.03, .016)[q]); K.tambah(np.c_[V, z(V)], F, KREM_KABIN, 40, arah=(0, 0, -1))
    for L in LK: # sisi tebal jendela, lalu karet hitamnya
        c = L.mean(0); s = lambda k: c+(L-c)*k; r = lambda P, d: P-satuan(P-c)*d; G = [np.c_[L, z(L)], np.c_[r(L, .003), z(L)+.003], np.c_[r(L, .004), z(L)+.014]]; b = Kumpulan(); b.tambah(*kisi(G, tb=True), 0, 40, luar=(*c, z(L).mean())); v, t, w, l, u = b.b[0]; w = np.where(t.min(1) >= len(L), HITAM, KREM_KABIN); K.b.append((v, t[:, ::-1], w, l, u))
    # kartu pintu: medan tinggi z(x, y) dengan sandaran tangan, lekuk, dan kantong
    def kartu(x0, x1, tepi_blk, blk):
        nx, ny = (12, 40)[q], (13, 34)[q]; xm, h = (x0+x1)/2, (x0-x1)/2; yy = np.interp(np.linspace(0, 1, ny), [0, .30, .62, 1], [.36, .66, .90, 1]) if not q else np.linspace(.36, 1, ny); G, W = [], []
        def zp(x, y):
            t = (xm-x)/h; yb = sb(x); u = y; b = z_badan(x, y)-.030; lengan = .068*np.exp(-np.abs((u-(.865+.018*t))/.052)**2.4)*halus(-.98, -.55, t)*halus(1.02, .80, t); atas_ = .020*halus(1.02, 1.09, u); kantong = .040*halus(.60, .52, u)*halus(.38, .44, u)*halus(-.95, -.6, t)*halus(.95, .5, t); return b-lengan-atas_-kantong-.010*halus(.80, .74, u)*0
        X = lambda i, j: lerp(x0, tepi_blk(lerp(.36, 1.1, j/(ny-1))), i/(nx-1))
        for i in range(nx):
            r = []
            for j in range(ny): x = float(X(i, j)); y = float(lerp(.36, sb(x)+.006, (yy[j]-.36)/.64)); r.append((x, y, float(zp(x, y))))
            G.append(r)
        V, F = kisi(G); cy = [np.mean([V[k][1] for k in f]) for f in F]; w = [KREM_KABIN]*len(F); K.tambah(V, F, w, 50, arah=(0, 0, -1)); ztepi = [G[i][-1] for i in range(nx)]
        K.tambah(*kisi([ztepi, [(x, y+.006, z+.018) for x, y, z in ztepi]]), HITAM, 40, arah=(0, 1, -.2)) # karet kaca di garis sabuk
        # sisipan kain lonjong di atas sandaran tangan, dan ceruk gagang pembuka
        c, ew, eh = A([xm-.02*(not blk), .990]), h*.80, .058; f = np.arange((14, 44)[q])/(14, 44)[q]*2*np.pi; e = lambda s: c+np.c_[ew*s*np.sign(np.cos(f))*np.abs(np.cos(f))**.75, eh*s*np.sign(np.sin(f))*np.abs(np.sin(f))**.75]; ke = lambda P, d: np.c_[P, zp(P[:, 0], P[:, 1])-d]; V, F = bidang(e(.965), isi=np.concatenate([e(.5), e(.75)]), jauh=.004); K.tambah(ke(V, .0035), F, KREM, 50, arah=(0, 0, -1)); V, F = kisi([ke(e(1), -.002), ke(e(1), .0045), ke(e(.965), .0035)], tb=True); K.tambah(V, F, TAUPE, 50, arah=(0, 0, -1))
        g = c+[h*.42, .002]; zz = float(zp(*g)); R = np.stack([(1, 0, 0), (0, 1, 0), (0, 0, -1)], 1).astype(float); L = bulat2([(-.045, -.023), (.045, -.023), (.045, .023), (-.045, .023)], .014, (1, 4)[q]); K.tambah(*lempeng(L, .007, (*g, zz-.002), R, .002), KREM_KABIN, 40); K.tambah(*lempeng(L*.80, .001, (*g, zz-.0098), R), KABIN_GELAP, 40); K.tambah(*kotak((g[0]-.004, g[1], zz-.013), (.044, .017, .006), .0025 if q else 0, 1), TAUPE)
        # sakelar kaca di atas sandaran tangan
        s = A([xm+h*.10, .905]); zz = float(zp(*s)); R = basis(satuan(A([0, .80, -.60])), (1, 0, 0)); R = np.stack([A([1, 0, 0]), satuan(np.cross(satuan(A([0, .80, -.60])), [1, 0, 0])), satuan(A([0, .80, -.60]))], 1); lw = .135 if not blk else .080; K.tambah(*lempeng(bulat2([(-lw, -.015), (lw, -.012), (lw, .012), (-lw, .015)], .010, (1, 4)[q]), .007, (*s, zz-.002), R, .002), HITAM, 40)
        for i in range(4 if not blk else 1): K.tambah(*kotak(A([*s, zz])+R@A([(.075-i*.040) if not blk else 0, 0, .007]), (.026, .013, .008), .002 if q else 0, 1, R@putaran((0, 1, 0), .12)), KANCING)
        # pengeras suara di bawah depan
        if not blk:
            c3 = A([x0-.130, .705]); zz = float(zp(*c3)); lekat = lambda V, F: (V-np.c_[np.zeros((len(V), 2)), zz-zp(V[:, 0], V[:, 1])], F) # mengikuti lengkung panel pintunya, jadi tidak ada bagian yang tenggelam
            K.tambah(*lekat(*bubut([(.078, -.004), (.077, .004), (.071, .0055), (.069, .003), (0, .0045)] if q else [(.078, -.004), (.074, .005), (0, .005)], (12, 32)[q], (*c3, zz-.006), (0, 0, -1))), KABIN_GELAP if q else TAUPE, 40, arah=(0, 0, -1))
            if q: [K.tambah(*lekat(*bubut([(r, .0050), (r-.002, .0062), (r-.004, .0050)], 32, (*c3, zz-.006), (0, 0, -1))), GELAP, 60, arah=(0, 0, -1)) for r in (.060, .048, .036, .024)]
    kartu(.860, -.115, lambda y: -.125, False); kartu(-.200, -1.12, lambda y: np.interp(y, [.36, .62, .78, .95, 1.2], [-.93, -.99, -1.10, -1.155, -1.135]), True)
    # pilar B bagian bawah, sabuk pengaman, dan pengait atasnya
    K.tambah(*kisi([[(-.105, y, float(z_badan(-.1, y))-.028), (-.125, y, float(z_badan(-.13, y))-.052), (-.195, y, float(z_badan(-.19, y))-.052), (-.215, y, float(z_badan(-.21, y))-.028)] for y in np.linspace(.36, 1.13, (3, 7)[q])]), KREM_KABIN, 50, arah=(0, 0, -1)); K.tambah(*kotak((-.17, 1.455, float(z_badan(-.17, 1.455))-.043), (.032, .066, .020), .006, (1, 2)[q]), KREM_KABIN)
    s = [(-.175, 1.45, float(z_badan(-.17, 1.45))-.056), (-.18, 1.1, float(z_badan(-.17, 1.1))-.062), (-.18, .75, float(z_badan(-.17, .75))-.062)]; K.tambah(*kisi([[A(p)+[.022, 0, 0], A(p)-[.022, 0, 0]] for p in s]), ABU, arah=(0, 0, -1)); K.tambah(*kotak((-.17, .70, float(z_badan(-.17, .7))-.060), (.07, .10, .022), .006, 1), KREM_KABIN)
    # sisi baris ketiga: dinding dan rumah roda
    G = []
    for x in np.linspace(-1.12, -1.97, (6, 18)[q]): G.append([(x, y, float(z_badan(x, y))-.034-.012*halus(1.0, 1.12, y)) for y in np.linspace(.62, float(sb(x))-.004, (4, 10)[q])]+[(x, float(sb(x))+.009, float(z_badan(x, sb(x)))-.026)])
    K.tambah(*kisi(G), KREM_KABIN, 50, arah=(0, 0, -1))
    for x in (-1.62,): c = A([x, .86, float(z_badan(x, .86))-.036]); K.tambah(*bubut([(.062, 0), (.060, .006), (0, .008)], (10, 24)[q], c, (0, 0, -1)), TAUPE, 40, arah=(0, 0, -1))
    K.tambah(*kisi([[(x, y, float(z_badan(min(x, 1.0), y))-.036-.02*halus(.95, 1.12, x)-.13*halus(.90, 1.0, x)*halus(.96, .78, y)) for y in np.linspace(.36, float(sb(x))+.012, (3, 6)[q])] for x in np.linspace(.835, 1.13, (3, 7)[q])]), KREM_KABIN, 50, arah=(0, 0, -1)) # dinding kaki depan
    # ambang pintu
    for x0, x1 in ((.80, -.13), (-.20, -.93)): K.tambah(*kotak(((x0+x1)/2, .388, .690), (x0-x1, .045, .085), .010, 1), KREM_KABIN)
    # pegangan plafon di atas pintu
    for x, l in (((-.60), .20),)+(((.16), .19),)*0: y = float(y_plafon(x, .52)); P = busur([(x+l/2, y+.006, .545), (x+l/2-.015, y-.030, .530), (x, y-.038, .526), (x-l/2+.015, y-.030, .530), (x-l/2, y+.006, .545)], (6, 14)[q]); K.tambah(*tabung(P, .0085, (5, 10)[q]), PLAFON, 60)

def cangkang(q, K):
    """lantai, dinding api, plafon, pelindung matahari, spion tengah, pintu belakang, penyejuk baris dua"""
    X = np.sort(np.r_[np.linspace(1.12, -2.07, (12, 34)[q]), -1.05, -1.15]); Z = np.linspace(-.72, .72, (11, 27)[q]); y0 = lambda x, z: .385+.38*halus(.86, 1.12, x)+.215*halus(-1.03, -1.17, x)+.075*halus(.13, .10, abs(z))*halus(-1.0, -.7, x); K.tambah(*kisi([[(x, float(y0(x, z)), z*(1-.21*halus(.90, 1.0, x)-.10*halus(-1.90, -2.07, x))) for z in Z] for x in X]), KARPET, 40, arah=(-.2, 1, 0)); K.tambah(*kisi([[(1.12, y, z*w) for z in (-1, 0, 1)] for y, w in ((.70, .58), (.96, .72), (1.045, .72))]), KABIN_GELAP, arah=(-1, 0, 0))
    for z in (-.33, .33): K.tambah(*lempeng(bulat2([(-.225, -.02), (.225, -.02), (.225, .50), (-.225, .50)], .04, (1, 4)[q]), .010, (.36, .388, z), np.stack([(0, 0, 1), (1, 0, 0), (0, 1, 0)], 1).astype(float), .003), KABIN_GELAP, 40) # keset
    # pedal gas dan rem, injakan kaki kiri
    for z, w, h, x, y in ((.415, .050, .135, .835, .500), (.285, .115, .062, .800, .560)): B = basis(satuan(A([-.80, .60, 0]))); K.tambah(*kotak((x, y, z), (w, h, .014), .005, (1, 2)[q], B), HITAM); K.tambah(*tabung(busur([A([x, y, z])-B[:, 2]*.008, (x+.045, y+.05, z), (x+.09, y+.20, z)], (3, 7)[q]), .0065, (4, 8)[q]), GELAP)
    if q:
        for z, w, h, x, y in ((.415, .044, .120, .835, .500), (.285, .104, .052, .800, .560)): B = basis(satuan(A([-.80, .60, 0]))); [K.tambah(*kotak(A([x, y, z])+B@A([0, t*h, .0078]), (w, .004, .002), 0, 1, B), PLASTIK) for t in np.linspace(-.42, .42, 9 if h > .1 else 5)]
    K.tambah(*kotak((.86, .50, .175), (.075, .22, .012), .006, 1, basis(satuan(A([-.80, .60, 0])))), KABIN_GELAP)
    # plafon beralur
    X, Z = np.linspace(.402, -1.868, (14, 60)[q]), np.linspace(-.60, .60, (11, 25)[q]); alur = lambda x: (.004*np.sin(x*2*np.pi/.115)*halus(-.70, -.80, x)*halus(-1.6, -1.45, x) if q else 0); K.tambah(*kisi([[(x, float(y_plafon(x, z))+alur(x)*halus(.60, .45, abs(z)), z*(1-.11*halus(-1.45, -1.80, x))) for z in Z] for x in X]), PLAFON, 40, arah=(0, -1, 0)); K.tambah(*tabung([(.402, float(y_plafon(.402, z))+.006, z) for z in np.linspace(-.60, .60, (5, 13)[q])], .011, (4, 8)[q]), PLAFON, 60)
    # pelindung matahari dan engselnya
    for g in (-1, 1):
        S = bulat2([(-.185, -.080), (.185, -.080), (.185, .070), (-.185, .070)], .025, (1, 5)[q]); x = .295; e = A([x, float(y_plafon(x, .34))-.021, g*.345]); u = satuan(A([.40-.21, float(y_plafon(.40, .34)-y_plafon(.21, .34)), 0])); B = np.stack([A([0, 0, 1]), u, np.cross([0, 0, 1], u)], 1); B[:, 2] *= 1 if B[1, 2] < 0 else -1; K.tambah(*lempeng(S, .016, e-B[:, 2]*.004, B, .005), PLAFON, 45); K.tambah(*tabung([e+B@A([-.19, .066, 0]), e+B@A([.19, .066, 0])], .0055, (5, 8)[q]), KREM_KABIN)
        if q and g < 0: K.tambah(*lempeng(bulat2([(-.07, -.035), (.07, -.035), (.07, .03), (-.07, .03)], .006, 3), .0014, e+B@A([0, 0, .0115]), B), KREM_KABIN, 40)
    # lampu baca dan dudukan spion
    y = float(y_plafon(.27, 0)); K.tambah(*kotak((.255, y-.008, 0), (.14, .030, .19), .010, (1, 2)[q]), PLAFON); K.tambah(*kotak((.255, y-.0245, 0), (.075, .003, .12), 0, 1), BOHLAM)
    r = lambda P, t: C_CERMIN+np.c_[A(P), np.full(len(P), t)]@B_CERMIN.T; K.tambah(*tabung(busur([(.383, 1.505, .01), (.428, 1.482, .015), C_CERMIN-N_CERMIN*.030], (3, 7)[q]), .0085, (5, 10)[q]), PLASTIK, 50); L = bulat2(A(CERMIN_TEPI)*1.0, .008, (1, 3)[q]); s = lambda a: L*[(.110+a)/.110, (.030+a)/.030]
    G = [r(s(-.004), -.028), r(s(.001), -.020), r(s(.0035), -.004), r(s(.0035), .0035), r(s(.0005), .0050), r(s(-.0005), .0030)]; V, F = lofi(G, (True, False)); K.tambah(V, F, HITAM, 45, luar=C_CERMIN-N_CERMIN*.012); K.tambah(r(L, .0032), [tuple(range(len(L)))], CERMIN, arah=N_CERMIN)
    # penyejuk baris dua di plafon
    y = float(y_plafon(-.42, 0)); G = []
    for x, h in ((-.295, -.014), (-.310, .024), (-.35, .054), (-.41, .064), (-.50, .058), (-.60, .024), (-.64, -.014)): G.append([(x, float(y_plafon(x, z))-h*(1-abs(z/.50)**6)+.004, z) for z in np.linspace(-.50, .50, (7, 21)[q])])
    K.tambah(*kisi(G), PLAFON, 42, luar=(-.45, y+.1, 0))
    for z in (-.28, -.10, .10, .28): B = basis(satuan(A([-.86, -.50, 0]))); e = A([-.553, float(y_plafon(-.553, z))-.0485, z]); kisi_angin(K, q, e, B, .105, .036, (2, 4)[q], PLAFON, .006)
    # pintu belakang: rangka kaca dan kartu bawah
    xb = lambda y: np.interp(y, [.55, .85, 1.00, 1.16, 1.32, 1.50, 1.56], [-2.055, -2.070, -2.055, -2.010, -1.940, -1.850, -1.80])+.012; L = [(-.62, 1.10), (-.52, 1.492), (0, 1.525), (.52, 1.492), (.62, 1.10), (.66, .62), (-.66, .62)]; H = bulat2([(-.575, 1.175), (-.500, 1.448), (0, 1.474), (.500, 1.448), (.575, 1.175), (0, 1.165)], [.05, .05, 0, .05, .05, 0], (2, 5)[q]); isi = [(z, y) for z in np.linspace(-.55, .55, (5, 13)[q]) for y in np.linspace(.66, 1.12, (3, 9)[q])]; V, F = bidang(L, [H], isi, .02); K.tambah(np.c_[xb(V[:, 1])+.02*halus(1.12, 1.0, V[:, 1]), V[:, 1], V[:, 0]], F, KREM_KABIN, 45, arah=(1, 0, 0)); c = H.mean(0); V, F = kisi([np.c_[xb(H[:, 1]), H[:, 1], H[:, 0]], np.c_[xb(H[:, 1])-.022, H[:, 1]*.995+c[1]*.005, H[:, 0]*.99]], tb=True); K.tambah(V, F, HITAM, 45, luar=(-1.96, c[1], 0)); b = K.b[-1]; K.b[-1] = (b[0], b[1][:, ::-1], *b[2:])
    for s in (-1, 1): K.tambah(*kisi([[(xb(y)+.02*halus(1.12, 1.0, y), y, s*np.interp(y, [.62, .85, 1.10, 1.49], [.595, .585, .590, .505])), (-1.86, y, s*(float(z_badan(-1.86, y))-.040))] for y in np.linspace(.60, 1.490, (5, 12)[q])]), KREM_KABIN, 45, luar=(-1.90, 1.3, s*.9))
CERMIN_TEPI = [(-.108, -.030), (.108, -.030), (.114, .000), (.110, .029), (-.110, .029), (-.114, .000)]

def setir(q):
    """setir tiga palang: asal di pusat, +Y ke atas setir, +Z ke sopir"""
    K = Kumpulan(); n, m = (40, 72)[q], (8, 14)[q]; t = np.arange(n)/n*2*np.pi; r = .0148+(.0014*(np.abs(np.cos(t)) > .80) if q else 0); K.tambah(*tabung(np.c_[np.cos(t)*(R_SETIR-.0148), np.sin(t)*(R_SETIR-.0148), 0*t+.012], r, m, tutup=True, pipih=.93, atas=(0, 0, 1)), STR_, 60)
    # bantalan klakson: segi tiga membulat, cembung ke sopir
    L = lengkung(bulat2([(-.098, .034), (-.045, .056), (.045, .056), (.098, .034), (.092, -.012), (.046, -.074), (-.046, -.074), (-.092, -.012)], .03, 3), (20, 56)[q], True); G = [np.c_[L*s, np.full(len(L), z)] for s, z in (((1., -.012), (1.02, .012), (.985, .028), (.90, .037), (.55, .0445)) if q else ((1., -.010), (1.0, .022), (.86, .036)))]; K.tambah(*lofi(G, (False, True)), STR_, 50)
    if q: K.tambah(*tabung(np.c_[L*.985, np.full(len(L), .0268)], .0011, 4, tutup=True), GELAP, 60)
    # cakram tengah polos menggantikan lambang
    G = [np.c_[lingkar(.0265*s, (14, 36)[q], ry=.0190*s)+[0, .004], np.full((14, 36)[q], z)] for s, z in ((1, .040), (.98, .0462), (.90, .0475), (.4, .0482))]; K.tambah(*lofi(G, (False, True)), ABU_GELAP, 45)
    # palang kiri, kanan, bawah: melandai dari pelek ke tengah
    k = (4, 10)[q]; m = (6, 12)[q]; f = np.arange(m)/m*2*np.pi
    for a, w0, w1 in ((np.radians(4), .026, .0165), (np.radians(176), .026, .0165), (np.radians(270), .042, .026)):
        u, v = A([np.cos(a), np.sin(a), 0]), A([-np.sin(a), np.cos(a), 0]); G = []
        for s in np.linspace(0, 1, k): e = lerp(.055, .166, s)*u; w = lerp(w0, w1, halus(0, .8, s)); G.append(e+np.c_[np.cos(f)]*v*w+np.c_[np.sin(f)]*A([0, 0, 1])*lerp(.013, .0095, s)+A([0, 0, lerp(.020, .010, s)]))
        K.tambah(*lofi(G), STR_, 60)
    K.tambah(*bubut([(.045, -.034), (.052, -.020), (.070, -.006), (.080, .004)], (12, 30)[q]), PLASTIK, 45, luar=(0, 0, .0)); return K

def rumah_roda(q, K):
    """ruang roda di bodi (bodi_bagian.py, kolong) menjorok ke kabin: isi kabin yang masuk ke situ dipotong, lalu ditutup rumah roda yang terlihat dari dalam"""
    k = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bodi_kurva.json'))); C = Kumpulan()
    for nama, (xc, yc), a0, a1, w in (('lengkung_roda_blk', (0, .294), -18, 198, KREM_KABIN), ('lengkung_roda_dpn', (2.650, .285), -8, 188, KARPET)):
        L = A(cari_kurva(k, nama))[:, :2]-[xc, yc]; an = np.degrees(np.arctan2(L[:, 1], L[:, 0])); an = np.where(an < -90, an+360, an); o = np.argsort(an); t = np.linspace(a0, a1, (13, 31)[q]); r = np.interp(t, an[o], np.hypot(*L[o].T))*1.06; e = np.c_[np.cos(np.radians(t)), np.sin(np.radians(t))]; P = lambda d: A([xc-1.3275, yc])+e*(r+d)[:, None]; H = P(.006); H = np.r_[H, [[H[-1, 0], .10], [H[0, 0], .10]]]
        for s in (1, -1):
            bidang_ = [(A([y1-y0, x0-x1, 0])/np.hypot(x1-x0, y1-y0), (x0, y0, 0)) for (x0, y0), (x1, y1) in zip(H, np.roll(H, -1, 0)) if np.hypot(x1-x0, y1-y0) > 1e-6]+[(A([0, 0, -s]), (0, 0, s*.455))]
            for i, (V, T, W, l, uv) in enumerate(K.b): V2, T2, W2 = potong(V, T, W, bidang_); K.b[i] = (V2, T2, W2, l, uv)
        m = (e[:, 0]*r+xc-1.3275 < 1.16) & (e[:, 1]*r+yc > .40); zl = lambda p: np.array([float(z_badan(min(x, 1.0), y))-.030 for x, y in p]); D = P(.013)[m]; G = [np.c_[D, zl(D)], np.c_[D, np.full(len(D), .47)], np.c_[P(.004)[m], np.full(len(D), .452)], np.c_[P(-.03)[m], np.full(len(D), .447)], np.c_[np.tile([[xc-1.3275, .42]], (len(D), 1)), np.full(len(D), .447)]]
        C.tambah(*kisi(G), w, 48, luar=(xc-1.3275, .30, .75))
    K.gabung(C.dua())
def cari_kurva(k, nama):
    if isinstance(k, dict):
        if nama in k: v = k[nama]; return v['titik'] if isinstance(v, dict) and 'titik' in v else v
        for v in k.values():
            r = cari_kurva(v, nama)
            if r is not None: return r
def potong(V, T, W, bidang_):
    """membuang bagian segitiga di dalam bentuk cembung; bidang = (arah keluar, titik)"""
    V = A(V); n = np.stack([b[0] for b in bidang_]); d = np.array([np.dot(*map(A, b)) for b in bidang_]); S = V@n.T-d; kena = ~(S[T] > -1e-9).all(1).any(1)
    if not kena.any(): return V, T, W
    VV, TT, WW = list(V), list(T[~kena]), list(W[~kena])
    for t, w in zip(T[kena], W[kena]):
        isi, luar = [V[i] for i in t], []
        for m, e in zip(n, d):
            if len(isi) < 3: break
            s = [float(p@m-e) for p in isi]; dl, lr = [], []
            for i in range(len(isi)):
                p, r, a, b = isi[i], isi[(i+1) % len(isi)], s[i], s[(i+1) % len(isi)]; (lr if a > 0 else dl).append(p)
                if (a > 0) != (b > 0): c = p+(r-p)*(a/(a-b)); dl.append(c); lr.append(c)
            if len(lr) > 2: luar.append(lr)
            isi = dl
        if len(isi) < 3: TT.append(t); WW.append(w); continue
        for L in luar:
            o = len(VV); VV += L
            for i in range(1, len(L)-1): TT.append((o, o+i, o+i+1)); WW.append(w)
    V, T, W = A(VV), np.array(TT, int).reshape(-1, 3), np.array(WW, int); g = np.linalg.norm(np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]]), axis=1) > 1e-9; return V, T[g], W[g]

def buat(q):
    K, J = Kumpulan(), Kumpulan(); dasbor(q, K, J); konsol(q, K); cangkang(q, K); d = Kumpulan(); dinding(q, d); K.gabung(d.dua())
    for z in (-.335, .335): K.gabung(jok_depan(q, z))
    # baris dua terbelah 60/40, baris tiga terbelah rata
    for z, l, nk in ((-.255, .73, (-.40, -.09)), (.375, .50, (.37,))): K.gabung(bangku(q, z, l, -.545, .735, -1.02, [(-1.000, .740), (-1.055, .85), (-1.12, 1.00), (-1.175, 1.12), (-1.20, 1.175)], nk, 2))
    for z in (-.268, .268): K.gabung(bangku(q, z, .515, -1.345, .800, -1.72, [(-1.700, .800), (-1.735, .90), (-1.785, 1.02), (-1.815, 1.10), (-1.83, 1.14)], (z,), 3))
    rumah_roda(q, K); S = setir(q); return K, J, S
NILAI = dict(GANDAR=1.3275, POROS=[1.3275, -1.3275], JEJAK=[.7025, .7075], rodaR=.307, MATA=MATA.tolist(), SETIR=PUSAT.tolist(), sumbu_setir=SUMBU.tolist(), jari_setir=R_SETIR,
    jarum=dict(urutan='[putaran, laju]', pusat=[(C_JAM+B_JAM@A([g*JARAK_JAM, 0, .0048])).tolist() for g in (1, -1)], kanan=B_JAM[:, 0].tolist(), atas=B_JAM[:, 1].tolist(), arah=N_JAM.tolist(), nol_derajat=225, penuh_derajat=-45, panjang=.046, skala=[8000, 200]),
    cermin_tengah=dict(pusat=C_CERMIN.tolist(), arah=N_CERMIN.tolist(), tepi=CERMIN_TEPI, maju=.0042, titik=[(C_CERMIN+B_CERMIN@A([a, b, .0042])).tolist() for a, b in CERMIN_TEPI], kamera=[.39, 1.42, .02], pandang=[-1, -.055, 0], fov=10),
    rem_tangan=dict(poros=[-.06, .575, .020], ujung=[.165, .640, .020]), tuas=dict(pangkal=[.462, .59, .012], langkah_x=[.062, .022, -.018, -.058], urutan='PRND', catatan='tuas diam di P dan menyatu dengan mesh kabin'))
if __name__ == '__main__':
    ke = sys.argv[1]; json.dump(NILAI, open(f'{ke}/nilai_kabin.json', 'w'), indent=1)
    for q, nama in enumerate(('ringan', 'lengkap')):
        K, J, S = buat(q); k, j, s = K.jadi(), J.jadi(), S.jadi(); B = np.stack([A([0, 0, 1]), A([SUMBU[1], -SUMBU[0], 0]), SUMBU], 1); s2 = dict(P=s['P']@B.T+PUSAT, I=s['I'])
        a = .12+.60*ao(k, [s2], jauh=.34, sinar=(40, 56)[q], pangkat=.8); isi = [('kabin', k, a, 'kabin', True), ('panel', j, np.ones(len(j['P'])), 'panel', True), ('steering_wheel', s, (.22+.56*ao(s, jauh=.10, sinar=48)), 'kabin', True)]
        tulis_glb(f'{ke}/kabin_{nama}.glb', isi); print(nama, {n: len(m['I']) for n, m, *_ in isi}, 'AO kabin', np.round(np.quantile(a, [.1, .5, .9])*255), flush=True)
