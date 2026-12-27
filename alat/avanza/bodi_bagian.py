"""Bagian luar selain panel cat: kaca, lampu, krom, plastik, spion, wiper, pelat, kolong. Tiap fungsi mengembalikan {nama jaring: Jaring}.
Nomor palet trim sama dengan PALET di js/ertiga.js: 1 hitam kilap, 2 plastik, 3 karet, 4 karet kaca, 5 krom gelap, 7 cakram, 8 perak, 9 tepi kaca, 10 reflektor, 11 bohlam, 12 bingkai pelat, 13 kolong, 14 gelap, 26 putih, 45 sirip abu lampu, 46 reflektor lampu kebiruan, 47 prisma lampu belakang, 48 kaca spion dilihat dari luar."""
import bpy
from umum import *
import bodi_bentuk as B, bodi_panel as Q
K = B.K; f = B.badan; TEPI['list'] = (0, .0022, .009, 0); TEPI['tipis'] = (0, .0010, .004, 0)
DATA = {} # angka untuk pemuat game
LURUS, DEPAN, SISI, ATAS = Q.LURUS, Q.DEPAN, Q.SISI, Q.ATAS; XY = Peta('sisi'); ZYD = Peta('depan')
class Kumpul(dict):
    def tambah(s, nama, j, w=None): s.setdefault(nama, []).append(j if w is None else j.warna(w))
    def jadi(s): return {k: jumlah(v).rapikan() for k, v in s.items()}
def beda(f, d): return lambda P: f(P)-d # kulit digeser keluar sejauh d
def cembung(c, r, tinggi, M, arah_=(1, 0, 0), r2=None, n=None): # kaca bundar cembung
    n = n or (28 if M.bulat > 1 else 16); k = 5 if M.bulat > 1 else 3; t = np.linspace(0, 1, k+1); return putar(np.c_[t*r, tinggi*(1-t*t)], n, c, arah_, skala=(1, (r2 or r)/r), tajam=80)
def tulisan(teks, tinggi, tebal, miring=0., renggang=1., res=2, tebalan=0.):
    """teks tegak lurus: u ke kanan, v ke atas, muka depan di w=tebal. Hasil bidang u,v,w dengan pusat di tengah"""
    c = bpy.data.curves.new('t', 'FONT'); c.body = teks; c.resolution_u = res; c.space_character = renggang; c.shear = miring; c.offset = tebalan; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = A([v.co[:] for v in m.vertices]); F = []
    for p in m.polygons: v = list(p.vertices); F += [(v[0], v[i], v[i+1]) for i in range(1, len(v)-1)]
    F = A(F); bpy.data.objects.remove(o); V = V[:, :2]; lo, hi = V.min(0), V.max(0); V = (V-(lo+hi)/2)*(tinggi/(hi[1]-lo[1])); a, b, c_ = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; g = (b-a)[:, 0]*(c_-a)[:, 1]-(b-a)[:, 1]*(c_-a)[:, 0]; F[g < 0] = F[g < 0][:, ::-1]
    n = len(V); D = np.r_[np.c_[V, np.full(n, tebal)]]; j = Jaring(D, np.tile([0, 0, 1.], (n, 1)), F); q, inv = np.unique(np.round(V*1e6).astype(int), axis=0, return_inverse=True); G = inv.ravel()[F]; e = {}
    for t in range(len(F)):
        for x in range(3): e.setdefault(tuple(sorted((G[t, x], G[t, (x+1) % 3]))), []).append((F[t, x], F[t, (x+1) % 3]))
    for v in e.values():
        if len(v) == 1: p, r = V[v[0][0]], V[v[0][1]]; d = r-p; nn = satuan(A([d[1], -d[0], 0.])); j = j+Jaring([[*p, 0], [*r, 0], [*r, tebal], [*p, tebal]], np.tile(nn, (4, 1)), [[0, 1, 2], [0, 2, 3]])
    return j
def pasang(j, c, u, v): # bidang u,v,w -> letak c
    u, v = satuan(A(u, float)), A(v, float); v = satuan(v-u*(u@v)); return j.ubah(np.stack([u, v, np.cross(u, v)], 1), c)
def tempelkan(j, g, peta, angkat=0.):
    """lembar u,v,w: u,v dianggap koordinat peta lurus, w = tinggi di atas kulit g"""
    P = j.P.copy(); Q_ = P[:, :2]; S = peta.kulit(g, Q_); N = arah(g, S); e = 1e-3; a = satuan(peta.kulit(g, Q_+[e, 0])-S); b = satuan(np.cross(N, a)); 
    if (b@A([0, 1., 0])).mean() < 0: b = -b
    s = Jaring(S+N*(P[:, 2:]+angkat), satuan(a*j.N[:, :1]+b*j.N[:, 1:2]+N*j.N[:, 2:]), j.I, j.W); return s.hadap()
def cincin(P, r, W, n=8, r2=None): return sapu(P, bundar(r, n, r2), tutup=True, W=W)
def persegi(lebar, tinggi, r, n=4): return sudut([[-lebar/2, -tinggi/2], [lebar/2, -tinggi/2], [lebar/2, tinggi/2], [-lebar/2, tinggi/2]], r, n)

def dinding(O, P, g, dalam):
    """dinding gelap dari tepi kaca ke dalam: celah di antara kaca dan catnya tidak tembus pandang"""
    n = arah(g, P); O.tambah('trim', lembar(np.stack([P-n*.001, P-n*dalam], 1), W=14).dua()); j = lembar(np.stack([P-n*.001, P-n*dalam], 1), W=14); O.tambah('trim', j.balik().dua())

def kaca(O, M):
    besar = M.bulat > 1; n = 90 if besar else 34
    # kaca depan: lembar bening, pinggir hitam, karet, dan kisi bawahnya (cowl)
    fk = lambda P: (lambda q, D, _: iris(D['T'], D['S']-B.tonjol(q), B.rusuk(q)))(*B.jarak(P))+.002 # membulat ke tiang seperti catnya, supaya tepinya tidak menggantung
    ats = np.r_[[[1.712, 1.523, 0], [1.714, 1.523, .2], [1.718, 1.522, .4]], [[1.732, 1.515, .52]]]; sis = Q.PILAR[2:-3]-[0, 0, .014]; bwh = A([[2.290, 1.140, .640], [2.325, 1.12, .55], [2.375, 1.12, .36], [2.402, 1.12, .18], [2.411, 1.12, 0]])
    luar = np.r_[mulus(ats[:3], 12), sudut(np.r_[ats[2:4], sis[1:3]], [0, .03, 0, 0], 6)[1:-1], sis[2:], bwh[:1], mulus(bwh, 24)[1:]]; luar = fk and ATAS.kulit(fk, luar[:, [0, 2]]); luar[[0, -1], 2] = 0; luar = rapat(luar, 60 if besar else 30)
    def dalam(P, ats_, sis_, bwh_): # geser ke dalam dengan lebar pinggir yang berbeda
        t = satuan(np.gradient(P[:, [0, 2]], axis=0)); nrm = np.c_[-t[:, 1], t[:, 0]]; nrm *= np.sign(((A([2.05, 0])-P[:, [0, 2]])*nrm).sum(1))[:, None]; w = np.abs(nrm[:, 1])*sis_+np.maximum(nrm[:, 0], 0)*ats_+np.maximum(-nrm[:, 0], 0)*bwh_; q = P[:, [0, 2]]+nrm*w[:, None]; q[[0, -1], 1] = 0; return ATAS.kulit(fk, q)
    dl = dalam(luar, .030, .030, .070); O.tambah('glass_clear', panel(fk, ATAS, [(dl, 'polos'), (dl[[-1, 0]], 'simetri')], M).dua()); O.tambah('trim', panel(fk, ATAS, [(luar, 'polos'), (A([luar[-1], dl[-1]]), 'simetri'), (dl[::-1], 'polos'), (A([dl[0], luar[0]]), 'simetri')], M, W=9).dua())
    dinding(O, luar, fk, .030); k = luar[luar[:, 0] < 2.27]; kr = ATAS.kulit(fk, k[:, [0, 2]]+satuan(np.gradient(k[:, [0, 2]], axis=0))[:, ::-1]*[-1, 1]*.004); kr[0, 2] = 0; O.tambah('trim', sapu(kr, [(-.009, -.004), (.009, -.004), (.010, .0015), (.004, .0045), (-.004, .0045), (-.009, .001)] if besar else [(-.010, -.003), (.010, -.003), (.007, .004), (-.007, .004)], arah(fk, kr), W=3, ujung=False).dua())
    fc = lambda P: (lambda q, D, _: gabung(D['H'], D['T'], .03))(*B.jarak(P))+.009; tia = A([[2.250, 1.165, .672], [2.29, 1.145, .683], [2.33, 1.128, .684], [2.386, 1.10, .672]]); hb = halusi_(np.r_[K['kap_blk'][1:-1], [[2.557, 1.110, 0]]], 40)-[.002, 0, 0]; hb[-1, 2] = 0; sisi_ = luar[(luar[:, 0] > 2.245)][:]; sisi_ = sisi_+[0, -.004, 0]
    O.tambah('trim', panel(fc, ATAS, [(sisi_[::-1], 'polos'), (np.r_[sisi_[:1], tia], 'polos'), (np.r_[tia[-1:], hb], 'polos'), (A([hb[-1], sisi_[-1]]), 'simetri')], M, W=2).dua())
    # lubang udara cowl di sisi sopir, dan tiga celah kecil di kiri
    u = np.linspace(.185, .487, 23 if besar else 12); G = []
    for i, z in enumerate(u):
        x0 = np.interp(z, [.18, .49], [2.531, 2.476]); 
        for x in ((0, .014, .028) if besar else (.014,)): p = A([[-.0045 if besar else -.018, -.0042 if besar else -.008], [.0045 if besar else .018, -.0042 if besar else -.008], [.0045 if besar else .018, .0042 if besar else .008], [-.0045 if besar else -.018, .0042 if besar else .008]])+[x0-x-.004, z]; p = ATAS.kulit(fc, p); p[:, 1] += .0006; G.append(Jaring(p, arah(fc, p), [[0, 1, 2], [0, 2, 3]], 14).hadap())
    for z in (-.42, -.435, -.45): p = ATAS.kulit(fc, A([[-.012, -.003], [.012, -.003], [.012, .003], [-.012, .003]])+[2.478, z]); p[:, 1] += .0006; G.append(Jaring(p, arah(fc, p), [[0, 1, 2], [0, 2, 3]], 14).hadap())
    O.tambah('trim', jumlah(G))
    # wiper: batang dari poros, lengan, lalu karet
    fa = lambda P: np.minimum(fk(P), fc(P)) # yang teratas dari kaca dan cowl: wiper tidak boleh terkubur di bawah salah satunya
    for poros, kait, ua, ub in (((2.462, .560), (2.374, .092), (2.350, .337), (2.383, -.151)), ((2.508, .106), (2.328, -.418), (2.386, -.221), (2.266, -.612))):
        at = lambda p, h: (lambda q: q+arah(fa, q)*h)(ATAS.kulit(fa, A([p], float)))[0]; p0, p1 = at(poros, .016), at(kait, .021); u = np.linspace(0, 1, 18 if besar else 7)[:, None]; a = p0+(p1-p0)*u # lengannya lurus dari poros ke kait, melayang di atas lekuk antara kap dan kaca
        for _ in range(3): a[1:-1, 1] = np.maximum(a[1:-1, 1], ATAS.kulit(fa, a[1:-1][:, [0, 2]])[:, 1]+.012); a[1:-1, 1] = (a[:-2, 1]+2*a[1:-1, 1]+a[2:, 1])/4
        O.tambah('wiper', sapu(a, [(-.0085, -.004), (.0085, -.004), (.0065, .0045), (-.0065, .0045)], (0, 1, 0), W=2, tajam=True, skala=np.linspace(1.25, .8, len(a)))); O.tambah('wiper', putar([(0, .024), (.015, .021), (.018, .006), (.019, -.012)], 12 if besar else 8, p0-[0, .010, 0], (0, 1, 0), W=2)); s = np.linspace(0, 1, 12 if besar else 5)[:, None]; b = ATAS.kulit(fa, A(ua)*(1-s)+A(ub)*s); nb = arah(fa, b)
        O.tambah('wiper', sapu(b+nb*.010, [(-.0045, -.0095), (.0045, -.0095), (.0060, 0), (.0035, .006), (-.0035, .006), (-.0060, 0)], nb, W=2, tajam=True)); O.tambah('wiper', sapu(b[len(b)//4:-(len(b)//4)]+nb[len(b)//4:-(len(b)//4)]*.017, [(-.007, -.004), (.007, -.004), (.005, .004), (-.005, .004)], nb[len(b)//4:-(len(b)//4)], W=2, tajam=True))
        for w in (a, b+nb*.010): h = w[:, 1]-ATAS.kulit(fa, w[:, [0, 2]])[:, 1]; assert h.min() > .004, f'wiper terkubur: {h.min():.4f}'
    # nosel air
    for z in (.252, -.252): p = ATAS.kulit(f, A([[2.612, z]]))[0]; O.tambah('trim', putar([(0, .007), (.005, .006), (.008, .001), (.009, -.002)], 10 if besar else 6, p, arah(f, p[None])[0], W=2, skala=(1.5, .8)))
    # kaca samping: sedikit di dalam bingkai; permukaannya tanpa bibir roda
    def bidang(d): return beda(f, -d)
    for lub, d, tepi in ((Q.LUB_D, .013, 0), (Q.LUB_B, .013, 0), (Q.LUB_Q, .005, .022)):
        g = bidang(d); c = lub[:-1, :2].mean(0); p = lub[:-1, :2]; t = satuan(np.roll(p, -1, 0)-np.roll(p, 1, 0)); nn = np.c_[-t[:, 1], t[:, 0]]; nn *= np.sign(((c-p)*nn).sum(1).mean()); L = XY.kulit(g, p-nn*(.006 if not tepi else .0015)); L = np.r_[L, L[:1]]
        if not tepi: O.tambah('glass_tint', panel(g, XY, [(L, 'polos')], M).dua()); kr = XY.kulit(bidang(.006), p+nn*.002); O.tambah('trim', sapu(ambil(kr, 70 if besar else 26), [(-.005, -.007), (.004, -.007), (.004, .003), (-.003, .004)], arah(f, ambil(kr, 70 if besar else 26)), True, 4).dua())
        else: L2 = XY.kulit(g, p+nn*tepi); L2 = np.r_[L2, L2[:1]]; O.tambah('trim', panel(g, XY, [(L, 'polos')], M, [[(L2, 'polos')]], W=9).dua()); O.tambah('glass_tint', panel(g, XY, [(L2, 'polos')], M).dua())
    # kaca belakang
    g = lambda P: kaca_blk(P)+.0015; tp = A([[0, 1.580], [.2, 1.580], [.40, 1.578], [.490, 1.570], [.522, 1.552]]); kb = np.r_[tp, Q.KACA_B[2:-1][:, [2, 1]]-[.003, 0], [[.612, 1.1735], [.4, 1.1735], [.2, 1.1735], [0, 1.1735]]]; L = LURUS.kulit(g, rapat(kb, 60)); L[[0, -1], 2] = 0; kd = kb.copy(); kd = np.r_[[[0, 1.532], [.45, 1.532]], np.c_[Q.KACA_B[4:-6][:, 2]-.040, Q.KACA_B[4:-6][:, 1]], [[.575, 1.215], [.555, 1.205], [0, 1.203]]]; L2 = LURUS.kulit(g, rapat(kd, 60)); L2[[0, -1], 2] = 0; dinding(O, L, g, .030)
    O.tambah('glass_tint', panel(g, LURUS, [(L2, 'polos'), (L2[[-1, 0]], 'simetri')], M).dua()); O.tambah('trim', panel(g, LURUS, [(L, 'polos'), (A([L[-1], L2[-1]]), 'simetri'), (L2[::-1], 'polos'), (A([L2[0], L[0]]), 'simetri')], M, W=9).dua())
    # segitiga dudukan spion, list bawah jendela, talang plastik di atas jendela
    fl = beda(f, .004); O.tambah('trim', panel(fl, SISI, [(tertutup(Q.xy(*sudut([[1.925, 1.100], [2.098, 1.086], [2.075, 1.135], [1.948, 1.222], [1.925, 1.215]], .008))), 'tipis')], M, W=2).dua())
    for a, b in ((1.92, 1.209), (1.177, .222)):
        s = Q.sub('garis_sabuk', a, b); s[:, 1] -= .004; s = Q.xy(*rapat(s[:, :2], 24 if besar else 9)); O.tambah('trim', sapu(s, [(-.007, -.002), (.007, -.002), (.006, .003), (0, .0055), (-.006, .003)], arah(f, s), W=1).dua())
    s = Q.sub('garis_sabuk', .190, -.05); s = Q.xy(*rapat(np.c_[s[:, 0], s[:, 1]+.002], 8)); O.tambah('trim', sapu(s, [(-.004, -.002), (.004, -.002), (.003, .003), (-.003, .003)], arah(f, s), W=1).dua())
    for a, b, r in ((1.90, 1.180, (.012, .068)), (1.142, .345, (.010, .070))):
        t = Q.bingkai_dari(b, a); t = rapat(t, 34 if besar else 14); e = np.linspace(0, 1, len(t)); depan = b > 1; w = np.interp(e, [0, .72, 1], [r[1], r[1], .035]) if depan else np.full(len(t), r[1]); T_ = satuan(np.gradient(t[:, :2], axis=0)); nn = np.c_[-T_[:, 1], T_[:, 0]]; nn *= np.sign(-nn[:, 1:2]); R = []
        ang = np.interp(e, [0, .02, .05, .95, .98, 1], [.0, .5, 1, 1, .5, .0])
        for s, h in ((0, .002), (.10, .0075), (.45, .015), (.92, .020), (1, .020), (1, .017), (.92, .017), (.45, .012), (.10, .0045), (0, .0005)): q = XY.kulit(f, t[:, :2]+nn*(r[0]+(w-r[0])*s)[:, None]); R.append(q+arah(f, q)*(h*(.25+.75*ang))[:, None])
        G = np.stack(R, 1); O.tambah('trim', jaring_tabung(G, 1).dua())
def kaca_blk(P): q, D, _ = B.jarak(P); return iris(D['R'], D['S']-B.tonjol(q), .045) # pintu bagasi tanpa atapnya: kacanya terus ke balik spoiler
def halusi_(P, n): return mulus(P, n, .001)
def tertutup(P): return np.r_[P, P[:1]]
def ambil(P, n): q = rapat(np.r_[P, P[:1]], n+1); return q[:-1]
def jaring_tabung(G, W, tutup=False, ujung=True):
    """kisi G[i][j], j melingkar; arah ke luar dari pusat tiap irisan"""
    j = lembar(G, (tutup, True), W=W); m = G.shape[1]; c = G.mean(1)[np.arange(len(j.P))//m]; j = j.balik() if ((j.P-c)*j.N).sum() < 0 else j
    if ujung and not tutup:
        for e, o in ((0, 1), (-1, -2)): c = G[e].mean(0); n = satuan(c-G[o].mean(0)); j = j+Jaring(np.r_[c[None], G[e]], np.repeat(n[None], m+1, 0), [[0, i+1, (i+1) % m+1] for i in range(m)], W).hadap()
    return j

def samping(O, M):
    besar = M.bulat > 1; ka = lambda x: np.interp(x, K['list_krom_atas'][::-1, 0], K['list_krom_atas'][::-1, 1]); kb = lambda x: np.interp(x, K['list_krom_bawah'][::-1, 0], K['list_krom_bawah'][::-1, 1])
    fl = beda(f, .0055); depan = lambda P: O.tambah('trim', P)
    for a, b, r in ((2.132, 1.187, (.022, 0, 0, .012)), (1.179, .478, (0, .05, .03, 0))):
        x = np.linspace(a, b, 24); L = np.r_[np.c_[x, ka(x)-.004], np.c_[x[::-1], kb(x[::-1])+.0085]]; L = np.r_[sudut([L[0], L[23], L[24], L[47]], [.022, 0, 0, .010] if a > 2 else [0, .03, .06, 0], 5)] if False else L
        if a < 2: L = np.r_[np.c_[x[:-3], ka(x[:-3])-.004], [[.470, .545], [.462, .53], [.470, .505], [.500, .455], [.53, .420], [.56, kb(.56)+.0085]], np.c_[x[::-1][4:], kb(x[::-1][4:])+.0085]]
        else: L = np.r_[[[2.136, .47]], [[2.134, .497]], np.c_[x[1:], ka(x[1:])-.004], np.c_[x[::-1][:-1], kb(x[::-1][:-1])+.0085], [[2.137, .40]]]
        O.tambah('trim', panel(fl, SISI, [(tertutup(Q.xy(*L)), 'list')], M, W=4).dua())
    p1 = [(-.0072, -.002), (.0072, -.002), (.0066, .0032), (.0052, .0046), (-.0052, .0046), (-.0066, .0032)] if besar else [(-.0072, -.002), (.0072, -.002), (.0060, .0044), (-.0060, .0044)]
    for a, b, k, d in ((2.138, 1.187, ka, .0005), (1.179, .408, ka, .0005), (2.154, .412, kb, .0005)): x = np.linspace(a, b, 24 if besar else 9); s = Q.xy(*np.c_[x, k(x)+d]); O.tambah('chrome', sapu(s+arah(f, s)*(.003 if k is ka else .002), p1, arah(f, s), tajam=True).dua())
    # gagang pintu: bingkai, cekungan gelap, daun tarik, bibir krom
    for cx, cy, tilt in ((1.343, .962, .03), (.348, 1.012, .02)):
        n = 5 if besar else 2; g0 = lambda P: (lambda q, D, _: D['S'])(*B.jarak(P)); luar = persegi(.126, .074, .015, n); dlm = persegi(.112, .060, .010, n); rot = A([[1, tilt], [-tilt, 1]])
        def cc(p, h): q = XY.kulit(g0, p@rot+[cx, cy]); return q+arah(g0, q)*h
        G = np.stack([cc(luar, .0004), cc(luar*.985, .0030), cc(dlm*1.02, .0030), cc(dlm, .0010)]); O.tambah('trim', lembar(G, (False, True), W=1).hadap_luar().dua()); c2 = cc(dlm, .0008); O.tambah('trim', Jaring(np.r_[c2.mean(0)[None], c2], np.repeat(arah(g0, c2.mean(0)[None]), len(c2)+1, 0), [[0, i+1, (i+1) % len(c2)+1] for i in range(len(c2))], 14).hadap().dua())
        daun = persegi(.108, .034, .008, n)+[0, .012]; G = np.stack([cc(daun, .0005), cc(daun, .0045), cc((daun-[0, .012])*[.96, .86]+[0, .012], .0070)]); O.tambah('paint', lembar(G, (False, True)).hadap_luar().dua()); c2 = G[2]; O.tambah('paint', Jaring(c2, arah(g0, c2), [[0, i, i+1] for i in range(1, len(c2)-1)]).hadap().dua())
        s = np.c_[np.linspace(-.050, .050, 7), -.0085+.004*np.linspace(-1, 1, 7)**2]; O.tambah('chrome', sapu(cc(s, .0045), [(-.0035, -.003), (.0035, -.003), (.0028, .002), (-.0028, .002)], arah(g0, cc(s, .004)), tajam=not besar).dua())
    p = Q.xy((1.327, .905)); O.tambah('trim', putar([(0, .002), (.0035, .002), (.0036, .0032), (.0085, .0028), (.0100, 0)], 16 if besar else 8, p[0], arah(f, p)[0], W=8).dua())
    # karet celah atap
    t = halusi_(K['talang_atap'], 60 if besar else 22); g = lambda P: iris((lambda q, D, _: gabung(D['H'], D['T'], .02))(*B.jarak(P)), B.jarak(P)[1]['S'], .05); t = ATAS.kulit(f, t[:, [0, 2]]); N = arah(f, t); O.tambah('trim', sapu(t-N*.0045, [(-.0072, -.004), (.0072, -.004), (.0068, .0025), (.003, .0035), (-.003, .0035), (-.0068, .0025)] if besar else [(-.0072, -.002), (.0072, -.002), (.0072, .003), (-.0072, .003)], N, W=3).dua())
    # lapisan gelap di balik celah supaya tidak tembus pandang
    for kv, d, l in ((Q.REL, .024, .028), (Q.SEAM_T, .016, .016), (Q.ATAS_KISI, .020, .016), (K['celah_kap'], .024, .016)): k_ = rapat(kv, 18); nk = arah(B.bagasi, k_); O.tambah('trim', sapu(k_-nk*d, [(-l, -.001), (l, -.001), (l, .001), (-l, .001)], nk, W=14).dua())
    # lepuh lumpur
    for x, y0, y1, z0, z1, w in ((2.205, .150, .33, .650, .785, .010), (-.345, .175, .40, .650, .785, .012)): O.tambah('trim', kotak((x, (y0+y1)/2, (z0+z1)/2), (.006, y1-y0, z1-z0), 3, rot_z(.10 if x > 1 else -.12)).dua())
def rot_z(a): c, s = np.cos(a), np.sin(a); return A([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def _hl(s):
    """lembar mengelilingi satu titik: arahnya dibuat menjauhi pusatnya atau ke luar badan"""
    c = s.P.mean(0); k = ((s.P-c)*s.N).sum(1)+((s.N*[0, 0, np.sign(c[2])]).sum(1))*.05; return s.balik() if k.sum() < 0 else s
Jaring.hadap_luar = _hl
def _tg(s):
    k = np.abs(s.P[:, 2]) < 1e-6; s.N[k, 2] = 0; s.N = satuan(s.N); return s
Jaring.di_tengah = _tg

def muka(O, M):
    besar = M.bulat > 1; n = 40 if besar else 16
    N_ = lambda P: arah(f, P)
    # rangka krom U, bilah tengah, sayap atas
    u = rapat(Q.KISI, n); u[0, 2] = 0; nu = N_(u); t = satuan(np.gradient(u, axis=0)); t[0] = [0, 0, np.sign(t[0, 2])]; nu[0, 2] = 0; sm = satuan(np.cross(t, nu)); sm *= np.sign((sm*(A([3.2, .80, 0])-u)).sum(1))[:, None]; lebar = np.interp(u[:, 2], [0, .30, .399], [.021, .019, .010])
    G = np.stack([u+sm*(a*lebar)[:, None]+nu*b for a, b in ((.02, -.012), (.02, .0015), (.12, .0045), (.55, .0060), (.92, .0030), (1.0, -.003), (1.02, -.022))], 1); G[0, :, 2] = 0; O.tambah('chrome', lembar(G).hadap_ke(nu).di_tengah().dua())
    b = Q.dari_tengah(halusi_(K['kisi_tengah'][::-1], n)); b = np.r_[b, [b[-1]+satuan(b[-1]-b[-3])*.012]]; b = rapat(b, 4*n); b = b[b[:, 2] <= np.interp(b[:, 1], u[:, 1], u[:, 2])-.015]; b = rapat(b, n) # berhenti di tengah rangka U, tidak lewat ke sisi luarnya
    nb = satuan(N_(b)+[.6, 0, 0]); tb_ = satuan(np.gradient(b, axis=0)); tb_[0] = [0, 0, np.sign(tb_[0, 2])]; nb[0, 2] = 0; nb = satuan(nb); up = np.cross(tb_, nb); up *= np.sign(up[:, 1])[:, None]; h = np.interp(b[:, 2], [0, .2, .36], [.011, .010, .007])
    G = np.stack([b+up*(a*h)[:, None]+nb*c for a, c in ((-1.05, -.022), (-1, -.006), (-.8, .0005), (0, .003), (.8, .0005), (1, -.005), (1.03, -.011))], 1); O.tambah('chrome', lembar(G).hadap_ke(nb).di_tengah().dua())
    ta = rapat(Q.ATAS_KISI, n); ta[0, 2] = 0; zz = ta[:, 2]; bz = np.interp(zz, [0, .072, .078, .14, .26, .39, .412], [.8585, .8450, .8345, .8325, .8395, .8475, .8560]) if True else 0
    bw = ZYD.kulit(beda(f, .0), np.c_[np.minimum(zz, .4125), bz]); R = []
    for s, o in ((-.06, -.012), (0, .001), (.07, .0045), (.3, .0085), (.6, .0095), (.88, .0075), (1, .002), (1, -.022)): p = ta*(1-max(s, 0))+bw*max(s, 0); p = ZYD.kulit(f, p[:, [2, 1]]); nn = N_(p); tk = np.interp(zz, [0, .36, .405, .416], [1, 1, .6, .15]); q = p+nn*(o*(tk if o > 0 else np.ones(n)))[:, None]; R.append(q if s >= 0 else q+[-.012, .002, 0])
    G = np.stack(R, 1); G[0, :, 2] = 0; O.tambah('chrome', lembar(G).hadap_ke(N_(ta)).di_tengah().dua())
    # dudukan oval, cincin, dan cakram polos (tanpa lambang)
    c = A([3.226, .800, 0]); mx = satuan(A([.93, .37, 0])); v = satuan(np.cross([0, 0, 1.], mx)); v = v if v[1] > 0 else -v
    O.tambah('chrome', putar([(.0560, -.020), (.0648, -.006), (.0670, .004), (.0655, .0095), (.0615, .0115), (.0570, .0085), (.0555, .003)], 44 if besar else 22, c, mx, tajam=60, skala=(1, .705), atas=v)); O.tambah('trim', putar([(.056, .004), (.046, .004)], 44 if besar else 22, c, mx, W=14, skala=(1, .69), atas=v)); O.tambah('chrome', putar([(0, .0115), (.018, .0110), (.036, .0092), (.045, .0066), (.0475, .003)], 40 if besar else 20, c, mx, tajam=60, skala=(1, .67), atas=v))
    wp = A([[.0, -.070], [.062, -.052], [.088, .012], [.080, .016], [.0, .000]]); w = [c+[0, 0, 0]+A([0, 0, 1.])*a+v*b_*.62+mx*(-.006) for a, b_ in wp]; w2 = [p-mx*.02 for p in w]; O.tambah('chrome', datar(w+w2, [(0, 1, 2, 3, 4), (5, 6, 1, 0), (6, 7, 2, 1), (7, 8, 3, 2)], luar=True).dua())
    # jaring segi enam di belakang bilah
    fg = lambda P: f(P)+.040; tepi = np.r_[Q.KISI-[0, 0, 0], Q.ATAS_KISI[::-1]]; pg = tepi[:, [2, 1]]; pg = np.r_[pg, pg[::-1]*[-1, 1]]
    if True:
        bg = ZYD.kulit(lambda P: f(P)+.052, rapat(np.r_[Q.KISI[:, [2, 1]], Q.ATAS_KISI[::-1][:, [2, 1]]-[0, .004]], 40)); O.tambah('trim', Jaring(np.r_[[[3.13, .77, 0]], bg], np.tile([1, 0, 0.], (len(bg)+1, 1)), [[0, i+1, (i+1) % len(bg)+1] for i in range(len(bg))], 14).hadap().dua())
        rg = ZYD.kulit(beda(f, -.006), bg[:, [2, 1]]); O.tambah('trim', lembar(np.stack([rg, bg], 1), (True, False), W=14).balik_ke((3.20, .77, .15)).dua())
        w = .031 if besar else .040; hh = .0195 if besar else .025; S = []; tb = .0026 if besar else .0034
        for i in range(int(1.0/w)):
            for j in range(int(.24/(hh*.75))+1): 
                cz, cy = (i-int(.5/w))*w+(j % 2)*w/2, .665+j*hh*.75; P6 = [(cz+w*.5*np.cos(a)*1.0, cy+hh*.5*np.sin(a)) for a in np.radians([90, 30, -30, -90])]; S += [(P6[0], P6[1]), (P6[1], P6[2]), (P6[2], P6[3])]
        S = A(S); m = Q.di_dalam_(S.mean(1), pg); S = S[m]; P0, P1 = S[:, 0], S[:, 1]; d = satuan(P1-P0); s = np.c_[-d[:, 1], d[:, 0]]*tb; q = np.stack([P0-s, P1-s, P1+s, P0+s], 1); fr = ZYD.kulit(fg, q.reshape(-1, 2)).reshape(-1, 4, 3); L = [Jaring(fr.reshape(-1, 3), np.tile([.94, .33, 0], (len(fr)*4, 1)), np.concatenate([np.arange(len(fr))[:, None]*4+k for k in ([0, 1, 2], [0, 2, 3])]), 2).hadap()]
        if besar:
            for a, b_ in ((0, 1), (2, 3)): bk = fr[:, [a, b_]]-[.012, 0, 0]; qq = np.stack([fr[:, a], fr[:, b_], bk[:, 1], bk[:, 0]], 1); sn = np.c_[np.zeros(len(s)), s[:, 1], s[:, 0]]/tb*(-1 if a == 0 else 1); L.append(Jaring(qq.reshape(-1, 3), np.repeat(sn, 4, 0), np.concatenate([np.arange(len(fr))[:, None]*4+k for k in ([0, 1, 2], [0, 2, 3])]), 2).hadap())
        O.tambah('trim', jumlah(L))
    # mulut bumper: latar gelap, dua bilah mengilap
    m = Q.MULUT[:, [2, 1]]; bg = ZYD.kulit(lambda P: f(P)+.050, m); O.tambah('trim', Jaring(np.r_[[[3.235, .455, 0]], bg], np.tile([1, 0, 0.], (len(bg)+1, 1)), [[0, i+1, i+2] for i in range(len(bg)-1)], 14).hadap().dua())
    for y, w, t_, d in ((.505, 1, .012, .022), (.420, 1, .010, .024)):
        z = np.linspace(0, .338, 12 if besar else 6); p = ZYD.kulit(lambda P: f(P)+d, np.c_[z, np.full(len(z), y)]); p[0, 2] = 0; O.tambah('trim', sapu(p, [(-t_, -.02), (t_, -.02), (t_, 0), (t_*.4, .005), (-t_*.4, .005), (-t_, 0)], (1, 0, 0), W=1, tajam=True, ujung=False).dua())
        O.tambah('chrome', sapu(p+[.006, -.003, 0], [(-.0022, -.002), (.0022, -.002), (0, .0022)], (1, 0, 0), ujung=False).dua())
    # lubang di samping lampu kabut: kotak gelap
    c3 = Q.CERUK[:-1]; bk = c3-[.060, 0, 0]; O.tambah('trim', lembar(np.stack([c3-[.012, 0, 0], bk], 1), (True, False), W=14).balik_ke(c3.mean(0)).dua()); O.tambah('trim', Jaring(np.r_[bk.mean(0)[None], bk], np.tile([1, 0, 0.], (len(bk)+1, 1)), [[0, i+1, (i+1) % len(bk)+1] for i in range(len(bk))], 14).hadap().dua())
    # lampu kabut: cincin hitam, mangkuk, kaca cembung
    p = Q.LUB_KABUT[:-1].mean(0); a = satuan(A([.95, -.02, .30])); c = p-a*.012; k = 36 if besar else 18; O.tambah('trim', putar([(.0545, -.004), (.0530, .008), (.0480, .009), (.0452, .004), (.0445, -.006)], k, c, a, W=1).dua()); O.tambah('lens_clear', cembung(c-a*.001, .0452, .012, M, a).dua()); O.tambah('trim', putar([(.0445, .0), (.036, -.018), (.0245, -.027)], k, c, a, W=10, tajam=60).dua()); O.tambah('lamp_fog', putar([(0, -.020), (.012, -.022), (.0245, -.027)], k, c, a, tajam=60).dua()); DATA['lampu_kabut'] = c
    # pelat depan dan dudukannya
    pelat(O, M, A([3.2880, .3954, -.0191]), 1, 0.05); O.tambah('trim', kotak((3.262, .395, -.019), (.036, .05, .30), 2))
def _ke(s, n): return s.balik() if (s.N.mean(0)@A(n).mean(0)) < 0 else s
Jaring.hadap_ke = _ke; Jaring.hadap_x = lambda s: s
def _bk(s, c): return s.balik() if ((A(c)-s.P)*s.N).sum() < 0 else s
Jaring.balik_ke = _bk
Q.di_dalam_ = lambda P, pg: di_dalam(P, [pg])

LEBAR_PELAT, TINGGI_PELAT = .460, .135
def pelat(O, M, c, s, miring):
    """s = 1 depan, -1 belakang. uv seperti pelat Ertiga: u=0 di kiri dilihat dari luar, v=0 di atas"""
    n = satuan(A([s, miring, 0.])); v = satuan(np.cross([0, 0, 1.], n)); v = v if v[1] > 0 else -v; r = A([0, 0, -float(s)]); w, h = LEBAR_PELAT/2, TINGGI_PELAT/2; k = 6 if M.bulat > 1 else 3; q = persegi(2*w, 2*h, .009, k); P = c+q[:, :1]*r+q[:, 1:]*v; U = np.c_[(q[:, 0]+w)/(2*w), (h-q[:, 1])/(2*h)]
    j = Jaring(np.r_[[c], P]+n*.0012, np.tile(n, (len(P)+1, 1)), [[0, i+1, (i+1) % len(P)+1] for i in range(len(P))], 0, np.r_[[[.5, .5]], U]).hadap(); O.tambah('plate', j)
    a, b = persegi(2*w+.026, 2*h+.024, .012, k), persegi(2*w-.006, 2*h-.006, .008, k); G = [c+q_[:, :1]*r+q_[:, 1:]*v+n*t for q_, t in ((a, -.012), (a, .002), (a*.985, .0045), (b*1.01, .0045), (b, .0014))]; j = lembar(np.stack(G), (False, True), W=12); k1 = ((j.P-c)*j.N).sum(1)[:len(a)*2].sum() < 0; O.tambah('trim', j.balik() if k1 else j)
    for z in (-.10, .10): O.tambah('trim', kotak(c+r*z-v*(h+.010)+n*.003, (.008, .014, .020), 12))
    DATA['pelat_'+('depan' if s > 0 else 'belakang')] = dict(pusat=c+n*.0012, normal=n, lebar=2*w, tinggi=2*h)

def lampu_depan(O, M):
    besar = M.bulat > 1; tep = [(Q.LA, 'polos'), (Q.LB, 'polos')]
    # lensa: kulit badan, sedikit di dalam celahnya
    L = np.r_[Q.LA, Q.LB[1:-1]]; q = DEPAN.ke(L); c = q.mean(0); ls = beda(f, .0005); lup = rapat(np.r_[L, L[:1]], 120); q = DEPAN.ke(lup); t = satuan(np.gradient(q, axis=0)); nn = np.c_[-t[:, 1], t[:, 0]]; nn *= np.sign(((c-q)*nn).sum(1).mean()); Ls = DEPAN.kulit(ls, q+nn*.0022); Ls[-1] = Ls[0]; O.tambah('lens_clear', panel(ls, DEPAN, [(Ls, 'tipis')], M).dua())
    # reflektor utama mengisi hampir seluruh lampu; mangkuk sein lonjong duduk di sudut luar atasnya. Garis tepinya diukur dari foto (titik x, y, z di mika kiri)
    m1 = A([3.068, .806, .583]); R1 = satuan(A([.93, 0, .36])); dasar = beda(f, -.018); Li = DEPAN.kulit(dasar, q+nn*.0045); Li[-1] = Li[0]; tp = lambda L, r: (lambda k: np.r_[k, k[:1]])(bulatkan_(DEPAN.ke(A(L, float)), r))
    e2 = tp([(3.061, .853, .666), (3.022, .890, .672), (2.949, .919, .701), (2.880, .904, .741), (2.905, .868, .757), (2.989, .831, .744), (3.045, .829, .712)], .010); c2 = e2[:-1].mean(0)
    luar_ = DEPAN.ke(Li)[:-1]; c1 = DEPAN.ke(A([[3.094, .836, .585]]))[0]; t = np.linspace(0, 2*np.pi, 193)[:-1]; ar = np.c_[np.cos(t), np.sin(t)]
    def tembus_(P, c): # jarak dari c ke garis tepi P di tiap arah
        a, b = P-c, np.roll(P, -1, 0)-P; D = ar[:, None, 0]*b[None, :, 1]-ar[:, None, 1]*b[None, :, 0]; D = np.where(np.abs(D) < 1e-12, 1e-12, D); r = (a[:, 0]*b[:, 1]-a[:, 1]*b[:, 0])[None]/D; u = (a[None, :, 0]*ar[:, None, 1]-a[None, :, 1]*ar[:, None, 0])/D; return np.where((r > 1e-6) & (u >= 0) & (u < 1), r, 9.).min(1)
    r1 = np.minimum(tembus_(luar_, c1)-.011, tembus_(c2+(e2[:-1]-c2)*1.12, c1)-.004); k = np.exp(-.5*(np.arange(-9, 10)/3.)**2); r1 = np.minimum(np.convolve(np.r_[r1[-9:], r1, r1[:9]], k/k.sum(), 'valid'), r1+.002); e1 = c1+ar*r1[:, None]; e1 = np.r_[e1, e1[:1]]; e2 = rapat(e2, 97)
    def reflektor(e, c, dalam, nb): # mangkuk dari garis tepi e di permukaan dasar sampai sedalam 'dalam'; hasil kisi (keliling, tengah ke tepi)
        E, C = DEPAN.kulit(dasar, e), DEPAN.kulit(dasar, c[None])[0]; u = np.linspace(.04, 1, nb); return np.stack([C+(E-C)*k-R1*(dalam*(1-k**2.6)) for k in u], 1), E
    def faset(G, ruas, W): # tiap ruas satu bidang pantul: arahnya digeser tetap, jadi batasnya tajam seperti cetakan reflektor
        for i0, i1, j0, j1, dz, dy in ruas: j = lembar(G[i0:i1+1, j0:j1+1], W=W); j = j.balik_ke(G[:, -1].mean(0)+R1*.05); w = np.cross([0, 1., 0], R1); j.N = satuan(j.N*.72+R1*.28+w*dz+A([0, dy, 0])); O.tambah('trim', j.dua())
    n1 = 9 if besar else 5; G1, E1 = reflektor(e1, c1, .072, n1); m = len(e1)-1; L = [(0, m*5//24, 0, n1-1, .02, -.10), (m*5//24, m*7//24, 0, n1-1, 0, -.04), (m*7//24, m//2, 0, n1-1, -.02, -.10)]; kb = [0, .30, .72, 1] # separuh bawah: tiga bidang besar yang batasnya hampir tegak, seperti di foto
    for i in range(3): L.append((m//2+int(m//2*kb[i]), m//2+int(m//2*kb[i+1]), 0, n1-1, (-.34, .10, .36)[i], (.10, .30, .04)[i]))
    faset(G1, L, 46)
    n2 = 6 if besar else 4; G2, E2 = reflektor(e2, c2, .034, n2); m = len(e2)-1; faset(G2, [(m*i//8, m*(i+1)//8, 0, n2-1, (.09, -.09)[i % 2], (-.05, .05)[i//2 % 2]) for i in range(8)], 46)
    O.tambah('trim', panel(dasar, DEPAN, [(Li, 'polos')], M, [[(E1, 'polos')], [(E2, 'polos')]], W=46).dua())
    O.tambah('trim', sapu(ambil(E1[:-1], 60 if besar else 30), bundar(.0012, 4 if besar else 3), tutup=True, W=45).dua()); O.tambah('trim', sapu(ambil(E2[:-1], 40 if besar else 22), bundar(.0024, 5 if besar else 3), tutup=True, W=8).dua())
    # dinding antara lensa dan mangkuk
    w = lembar(np.stack([Ls, Li], 1), W=45); O.tambah('trim', w.balik_ke(m1-[.02, 0, 0]).dua())
    # penutup bohlam abu di reflektor utama; bohlamnya sendiri (lamp_low) cincin terang di sekelilingnya
    k = 20 if besar else 10; b = DEPAN.kulit(beda(f, -.058), DEPAN.ke(A([[3.092, .842, .580]])))[0]; O.tambah('trim', putar([(0, .014), (.0110, .013), (.0130, .009), (.0130, -.016)], k, b, R1, W=44).dua()); O.tambah('lamp_low', putar([(.0132, -.004), (.030, -.012), (.034, -.020)], k, b, R1).dua()); DATA['bohlam_utama'] = b+R1*.02
    # sein: lembar amber bergaris di tengah mangkuknya, bukan bola
    am = DEPAN.ke(A([(3.004, .884, .700), (2.944, .909, .717), (2.898, .893, .745), (2.906, .874, .751), (2.980, .856, .736)])); am = am.mean(0)+(sudut(am, .010, 4)-am.mean(0))*.92; dl_ = beda(f, -.030); P = DEPAN.kulit(dl_, am); C = P.mean(0); na = len(P); k = np.linspace(0, 1, 5 if besar else 3)[1:]; Ga = np.stack([C+R1*.007*(1-0)+0*P]+[C+(P-C)*x+R1*.007*(1-x*x) for x in k]+[C+(P-C)*1.02-R1*.016], 1)
    O.tambah('lamp_turn', lembar(Ga, (True, False)).hadap_dari(C-R1*.03).dua()); DATA['bohlam_sein_depan'] = C; DATA['kotak_lampu_depan'] = [Ls.min(0), Ls.max(0)]
def bulatkan_(P, r):
    """garis patah tertutup (bidang) jadi mulus"""
    P = rapat(np.r_[P, P[:1]], jarak=.002)[:-1]; n = int(np.ceil(3*r/.002)); k = np.exp(-.5*(np.arange(-n, n+1)*.002/r)**2); k /= k.sum(); return np.stack([np.convolve(np.r_[P[-n:, c], P[:, c], P[:n, c]], k, 'valid') for c in range(P.shape[1])], 1)
def tutup_(P): return np.r_[P, P[:1]]
def lampu_belakang(O, M):
    besar = M.bulat > 1; lu = halusi_(K['lampu_blk_luar'], 40)[2:-1]; at = K['lampu_blk_atas'][1:-1]; dl = halusi_(K['lampu_blk_dalam'], 40)[1:-1]; bw = K['lampu_blk_bawah'][1:-1]; f0 = lambda P: B.susun(*B.jarak(P)[:2], 'bagasi')
    PT = Peta('tegak', -.05, 1.04, -1); L = np.r_[lu, at, dl, bw]; L = rapat(np.r_[L, L[:1]], 140); q = PT.ke(L); c = q.mean(0); t = satuan(np.gradient(q, axis=0)); nn = np.c_[-t[:, 1], t[:, 0]]; nn *= np.sign(((c-q)*nn).sum(1).mean())
    c1, c2 = A([-.690, 1.170, .672]), A([-.700, 1.036, .678]); r1, r2 = .0385, .0525; ax = satuan(A([-.90, .03, .43])); sm = satuan(np.cross([0, 1., 0], ax)); up = np.cross(ax, sm)
    # permukaan mika: sedikit cembung keluar, cincin menonjol di sekeliling kaca bundar
    def jr(P, c): d = P-c; return np.hypot(d@sm, d@up)
    def alur(y, a): return .0011*np.exp(-((y-a)/.0022)**2)
    def mika(P):
        d = f0(P)-.0035; y = P[:, 1]; d = d+alur(y, .968)+alur(y, 1.236)
        return d-.0032*(np.exp(-((jr(P, c1)-r1-.010)/.006)**2)+np.exp(-((jr(P, c2)-r2-.011)/.0065)**2))
    Lm = PT.kulit(mika, q+nn*.0022); Lm[-1] = Lm[0]; lb = []
    for c, r in ((c1, r1), (c2, r2)):
        tt = np.linspace(0, 2*np.pi, 73); s = np.cos(tt)*r; batas = np.interp((c[1]+np.sin(tt)*r), dl[::-1, 1], dl[::-1, 2]); p = c+s[:, None]*sm+np.sin(tt)[:, None]*r*up; p[:, 2] = np.maximum(p[:, 2], batas+.009); p = PT.kulit(mika, PT.ke(p)); p[-1] = p[0]; lb.append(p)
    kc = lambda P: np.where((np.abs(jr(P, c1)-r1-.01) < .014) | (np.abs(jr(P, c2)-r2-.01) < .014), .014 if besar else .05, 9)
    O.tambah('lens_red', panel(mika, PT, [(Lm, 'tipis')], M if besar else Mutu(24, .10, .010, .0012, .10, 1), [[(lb[0], 'polos')], [(lb[1], 'polos')]], kunci=kc).dua())
    for p, r, nm in ((lb[0], r1, 1), (lb[1], r2, 2)):
        fb = lambda P, r=r, p0=(c1, c2)[nm-1]: f0(P)-.0040-.006*np.maximum(0, 1-(jr(P, p0)/(r*1.02))**2); pq = PT.kulit(fb, PT.ke(p)); pq[-1] = pq[0]; O.tambah('lens_clear', panel(fb, PT, [(pq, 'polos')], M).dua()); O.tambah('trim', sapu(ambil(p[:-1], 40 if besar else 20), bundar(.0016, 5 if besar else 3), tutup=True, W=10).dua())
    # di dalam: petak limas kecil di blok merah, mangkuk di belakang kaca bundar
    dasar = beda(f0, -.014); Li = PT.kulit(dasar, q+nn*.0040); Li[-1] = Li[0]; tp = []
    for c, r, p in ((c1, r1, lb[0]), (c2, r2, lb[1])):
        e = ambil(p[:-1], 40 if besar else 18); w0 = (e-c)@ax; lat = (e-c)-w0[:, None]*ax; G = np.stack([c+lat*(1.03*k)+ax*(k**4*(w0-.004)-(1-k**4)*.034*(1-.45*k*k))[:, None] for k in np.linspace(.04, 1, 7 if besar else 4)], 1); j = lembar(G, (True, False)).balik_ke(c+ax*.05); lp = G.shape[1]
        ki, kl = np.arange(len(j.P))//lp, np.arange(len(j.P)) % lp; j.N = satuan(j.N+sm*np.where(ki//2 % 2, .34, -.34)[:, None]+up*np.where((kl+ki//2) % 2, .30, -.30)[:, None]); O.tambah('trim', j.warna(47).dua()) # prisma: arah pantulnya berselang-seling, jadi bening kelabu seperti di foto
        for i in range(4 if besar else 0): v = (-.62+.41*i)*r; b_ = np.sqrt(max(r*r*.86-v*v, 0)); zz_ = c+up*v-ax*.012+sm*np.linspace(-b_, b_, 5)[:, None]; zz_ = zz_[zz_[:, 2] > np.interp(zz_[:, 1], dl[::-1, 1], dl[::-1, 2])+.012]; O.tambah('trim', sapu(zz_, [(-.0011, -.001), (.0011, -.001), (0, .0016)], ax, W=47).dua()) # rusuk mendatar
        tp.append(tutup_(PT.kulit(dasar, PT.ke(c+lat*1.05))))
    O.tambah('lamp_tail', panel(dasar, PT, [(Li, 'polos')], M, [[(e, 'polos')] for e in tp]).dua()); du = .0125 if besar else .024; Lq = PT.ke(Li); tq = [PT.ke(e) for e in tp]; lo, hi = Lq.min(0), Lq.max(0); C = np.stack(np.meshgrid(np.arange(lo[0], hi[0], du), np.arange(lo[1], hi[1], du), indexing='ij'), -1).reshape(-1, 2); S = C[:, None]+A([[0, 0], [1, 0], [1, 1], [0, 1]])*du; k = di_dalam(S.reshape(-1, 2), [Lq, *tq]).reshape(-1, 4).all(1); S = S[k]; V = PT.kulit(beda(f0, -.0125), S.reshape(-1, 2)).reshape(-1, 4, 3); pc = PT.kulit(beda(f0, -.0125+.3*du), S.mean(1)); N0 = arah(f0, pc)
    for nama, km in (('lamp_brake', pc[:, 1] < .955), ('lamp_tail', pc[:, 1] >= .955)):
        L = []
        for i in range(4): T3 = np.stack([V[km, i], V[km, (i+1) % 4], pc[km]], 1); n_ = satuan(np.cross(T3[:, 1]-T3[:, 0], T3[:, 2]-T3[:, 0])); n_ *= np.sign((n_*N0[km]).sum(1))[:, None]; L.append(Jaring(T3.reshape(-1, 3), np.repeat(n_, 3, 0), np.arange(len(T3)*3).reshape(-1, 3)).hadap())
        O.tambah(nama, jumlah(L).dua())
    w = lembar(np.stack([Lm, Li], 1)); O.tambah('lamp_tail', w.balik_ke(A([-.66, 1.04, .67])).dua())
    k = 16 if besar else 9; tt = np.linspace(0, np.pi/2, 5 if besar else 3); pf = lambda r, h: np.r_[np.c_[np.sin(tt)*r, h+np.cos(tt)*r], [[r, 0], [r*1.4, -.01]]]
    O.tambah('lamp_turn', putar(pf(.0072, .012), k, c1-ax*.030, ax, tajam=70).dua()); O.tambah('lamp_reverse', putar(pf(.0085, .013), k, c2-ax*.031, ax, tajam=70).dua())
    DATA.update(bohlam_sein_belakang=c1-ax*.018, bohlam_mundur=c2-ax*.020, bohlam_rem=PT.kulit(f0, PT.ke(A([[-.70, .885, .672]])))[0]+[.02, 0, 0], kotak_lampu_belakang=[Lm.min(0), Lm.max(0)])

def spoiler(O, M):
    besar = M.bulat > 1; n = 56 if besar else 24; s = np.linspace(0, 1, n); z = .566*np.sin(s*np.pi/2)**.92; z[0] = 0; dep = K['sambung_spoiler'][::-1]; blk = K['spoiler_belakang'][::-1]; xd = np.interp(z, dep[:, 2], dep[:, 0]); yd = np.interp(z, dep[:, 2], dep[:, 1]); q = blk[blk[:, 2] >= 0]; e = np.linspace(0, 1, 200); bz = np.r_[0, q[:, 2]]; bx = np.r_[-.590, q[:, 0]]; by = np.r_[1.665, q[:, 1]]; xb = np.interp(z, bz, bx); yb = np.interp(z, bz, by)
    from scipy.ndimage import gaussian_filter1d as gl; xb, yb = [gl(a, n/28, mode='nearest') for a in (xb, yb)]; yd = yd+.0005; xd = xd-.003
    ub = np.interp(z, [0, .30, .50, .566], [-.505, -.497, -.478, -.452]); uy = np.interp(z, [0, .30, .50, .566], [1.546, 1.546, 1.552, 1.574]); tb = np.interp(z, [0, .4, .54, .566], [.034, .032, .026, .018]); fd = np.interp(z, [0, .5, .566], [1.60, 1.59, 1.60]); G = []
    for i in range(n):
        p = [(xd[i], yd[i]-.028), (xd[i], yd[i]-.004), (xd[i]-.004, yd[i])]; T_ = np.linspace(0, 1, 9 if besar else 5)[1:]; X = xd[i]-.004+(xb[i]+.012-xd[i]+.004)*T_; Y = yd[i]+(yb[i]-yd[i])*T_-.008*np.sin(T_*np.pi)**1.4*(z[i] < 2); p += list(zip(X, Y)); p += [(xb[i]+.004, yb[i]-.0025), (xb[i], yb[i]-.008), (xb[i]+.002, yb[i]-tb[i]+.006), (xb[i]+.007, yb[i]-tb[i]), (xb[i]+.018, yb[i]-tb[i]-.003)]
        a = A(p[-1]); b = A([ub[i], uy[i]]); p += [tuple(a*(1-t)+b*t+A([0, .010*np.sin(t*np.pi)])) for t in ((.35, .7, 1) if besar else (.5, 1))]; p.append((ub[i]+.05, fd[i]-.02)); atap_ = ATAS.kulit(f, np.c_[[x for x, _ in p], np.full(len(p), z[i])])[:, 1]; p = [(x, min(y, a+.0015+.35*float(halus(.03, .17, xd[i]-x)))) for (x, y), a in zip(p, atap_)]; G.append([(x, y, z[i]) for x, y in p]) # ujung depannya rata dengan atap yang sudah membulat ke samping
    for t, k in ((.0035, .94), (.0055, .80), (.0065, .60)): c = A(G[n-1]).mean(0); G.append((c+(A(G[n-1])-c)*[1-(1-k)*.12, k, 1]+[0, 0, t]).tolist()) # pinggirnya membulat
    n = len(G); G = A(G); j = lembar(G); up = j.N[:, 1].reshape(n, -1)[:, 4:8].mean(); j = j.balik() if up < 0 else j; j.N[:G.shape[1], 2] = 0; O.tambah('paint', j.dua()); e_ = G[-1]; c = e_.mean(0); O.tambah('paint', Jaring(np.r_[c[None], e_], np.tile([0, 0, 1.], (len(e_)+1, 1)), [[0, i+1, i+2] for i in range(len(e_)-1)]).hadap().dua())
    # lampu rem ketiga di tepi belakang
    zz = np.linspace(-.152, .152, 13 if besar else 7); xx = np.interp(np.abs(zz), z, xb)-.0012; yy = np.interp(np.abs(zz), z, yb)-.0185; r = lambda dx, h: np.stack([np.stack([xx+dx, yy+t, zz], 1) for t in (-h, h)], 1); O.tambah('lamp_stop3', lembar(r(-.0004, .0075), N=np.tile([-1, 0, 0.], (len(zz), 2, 1))).hadap()); O.tambah('lens_red', lembar(r(-.0034, .0075), N=np.tile([-1, 0, 0.], (len(zz), 2, 1))).hadap())
    O.tambah('trim', sapu(np.stack([xx, yy, zz], 1), [(-.010, -.001), (.010, -.001), (.0095, .0028), (-.0095, .0028)], (-1, 0, 0), W=1)); DATA['rem_ketiga'] = dict(pusat=A([xx.min(), yy[len(yy)//2], 0]), lebar=.304, tinggi=.015)

def buritan(O, M):
    besar = M.bulat > 1; fb = B.bagasi; g = kaca_blk; uv = lambda z, y: LURUS.kulit(g, np.c_[z, y])
    # strip krom di bawah kaca, melengkung melewati oval
    z = np.r_[np.linspace(-.617, -.13, 14 if besar else 6), np.linspace(-.10, .10, 13 if besar else 7), np.linspace(.13, .617, 14 if besar else 6)]; y = 1.169+.021*np.exp(-(np.abs(z)/.072)**3.); p = uv(z, y); O.tambah('chrome', sapu(p, [(-.0095, -.002), (.0095, -.002), (.009, .004), (.003, .0072), (-.003, .0072), (-.009, .004)] if besar else [(-.0095, -.002), (.0095, -.002), (.007, .006), (-.007, .006)], arah(g, p)))
    n = arah(g, uv([0.], [1.1235]))[0]; c = uv([0.], [1.1235])[0]; v = satuan(A([0, 1., 0])-n*n[1]); k = 40 if besar else 20
    O.tambah('chrome', putar([(.0630, -.001), (.0625, .006), (.0595, .0088), (.0550, .0070), (.0540, .003)], k, c, n, tajam=60, skala=(1, .656), atas=v)); O.tambah('trim', putar([(.0545, .0035), (.045, .0035)], k, c, n, W=14, skala=(1, .640), atas=v)); O.tambah('chrome', putar([(0, .0085), (.020, .0082), (.038, .0064), (.0455, .0030)], k, c, n, tajam=60, skala=(1, .62), atas=v))
    # tulisan tipe: huruf polos
    PB = Peta('belakang'); cr = lambda teks, t, cz, cy, w, tb, sh=.25, of=.0: (lambda j: tempelkan(Jaring((j.P*[-1, 1, 1])*[w/(np.ptp(j.P[:, 0])), 1, 1]*[-1, 1, 1]+[cz, cy, 0], j.N, j.I), g, PB))(tulisan(teks, t, tb, sh, 1.05, 3 if besar else 1, of))
    O.tambah('chrome', cr('AVANZA', .029, -.467, 1.090, .198, .0035, .32, .018)); O.tambah('chrome', cr('VVT-i', .023, .537, 1.0865, .080, .0028, .2, .008)); a = persegi(.068, .031, .006, 4 if besar else 2)+[.4505, 1.089]
    P = uv(*a.T); N = arah(g, P); G = np.stack([P, P+N*.003]); O.tambah('trim', lembar(G, (False, True), W=8).hadap_dari(P.mean(0))); P2 = P+N*.003; O.tambah('trim', Jaring(np.r_[P2.mean(0)[None], P2], np.r_[N[:1], N], [[0, i+1, (i+1) % len(P)+1] for i in range(len(P))], 8).hadap()); j = cr('G', .019, .4505, 1.089, .024, .001, 0, .012); j.P += arah(g, uv([.4505], [1.089]))*.003; O.tambah('trim', j, 14)
    # pegangan memanjang di atas pelat: gembung ke bawah, bibir bawahnya menekuk ke dalam
    n = 34 if besar else 14; e = np.sin(np.linspace(-1, 1, n)*np.pi/2); zz = e*.425; kp = np.maximum(0, 1-np.abs(e)**5)**.6; ya = 1.030-.020*e*e; yb = .956+.010*e*e; T_ = np.r_[np.linspace(0, 1, 8 if besar else 5), 1.0, .97, .80]; Hh = np.r_[halus(0, 1.05, np.linspace(0, 1, 8 if besar else 5))*.018, .0125, .0085, -.001]; G = []
    for t, h in zip(T_, Hh): ym = (ya+yb)/2; y = ym+((ya+(yb-ya)*t)-ym)*(.35+.65*kp); p = LURUS.kulit(fb, np.c_[zz, y]); G.append(p+arah(fb, p)*(h*kp+(.0002 if t == 0 else 0))[:, None])
    G = np.stack(G, 1); j = lembar(G); j = j.balik() if j.N[:, 0].mean() > 0 else j; m = G.shape[1]; j.N[::m] = arah(fb, G[:, 0]); O.tambah('paint', j)
    # kunci
    p = LURUS.kulit(fb, A([[.330, .872]])); O.tambah('trim', putar([(0, .0035), (.0045, .0035), (.0048, .0048), (.0098, .0042), (.0115, 0)], 18 if besar else 9, p[0], arah(fb, p)[0], W=8))
    # wiper belakang
    P0 = uv([.137], [1.120])[0]; N0 = arah(g, P0[None])[0]; O.tambah('trim', putar([(0, .030), (.012, .029), (.016, .022), (.018, .0)], 16 if besar else 9, P0, N0, W=2)); q = lambda z, y, h: (lambda s: s+arah(g, s)*h)(uv([z], [y]))[0]; arm = mulus([q(.137, 1.120, .026), q(.105, 1.165, .030), q(.066, 1.209, .032), q(-.02, 1.219, .026), q(-.10, 1.217, .024)], 16 if besar else 7); O.tambah('trim', sapu(arm, [(-.010, -.005), (.010, -.005), (.007, .005), (-.007, .005)], N0, W=2, tajam=True, skala=np.linspace(1.15, .75, len(arm))))
    z = np.linspace(-.415, -.045, 10 if besar else 5); p = uv(z, np.interp(z, [-.415, -.2, -.045], [1.2015, 1.2115, 1.2145])); nn = arah(g, p); O.tambah('trim', sapu(p+nn*.012, [(-.005, -.0115), (.005, -.0115), (.007, .001), (.003, .007), (-.003, .007), (-.007, .001)], nn, W=2, tajam=True, skala=np.interp(z, [-.415, -.38, -.045], [.6, 1, 1])))
    xp = LURUS.kulit(fb, A([[.0068, .80], [.0068, .866], [.0068, .934]]))[:, 0]; pelat(O, M, A([xp[1]-.011, .8667, .0068]), -1, (xp[2]-xp[0])/.134)
    # injakan bumper: plat hitam bertitik
    fi = B.bumper_blk; fs = beda(fi, .0025); BK = Q.BLK; za = np.linspace(-.502, .502, 40); ia = np.interp(np.abs(za), Q.REL[:, 2], Q.REL[:, 0])-.003; dp = np.interp(np.abs(za), K['injakan_depan'][::-1, 2], K['injakan_depan'][::-1, 0])+.004
    tt = lambda x, z: Peta('injakan').kulit(fs, np.c_[z, x]); L = np.r_[tt(ia, za), tt(dp, za)[::-1]]; O.tambah('trim', panel(fs, Peta('injakan'), [(tertutup(L), 'tipis')], M, W=2)); mid = (ia+dp)/2
    for s in (-1, 1):
        for zz in np.linspace(.20, .48, 13 if besar else 8): p = tt([np.interp(s*zz, za, mid)], [s*zz]); O.tambah('trim', putar([(0, .0022), (.0040, .0016), (.0056, 0)], 9 if besar else 5, p[0], arah(fi, p)[0], W=27))
        for i in range(4 if besar else 3): z0 = s*(.135+.0115*i); p = tt(np.interp([z0, z0+s*.012, z0+s*.012+.005, z0+.005], za, mid)+A([.016, -.016, -.016, .016]), A([z0, z0+s*.012, z0+s*.012+.005, z0+.005])); p[:, 1] += .0008; O.tambah('trim', Jaring(p, arah(fi, p), [[0, 1, 2], [0, 2, 3]], 27).hadap())
    t = tulisan('AVANZA', .020, .0008, .3, 1.1, 2 if besar else 1, .004); t.P[:, 0] *= .150/np.ptp(t.P[:, 0]); mx = np.interp(0, za, mid); p = tt(mx+t.P[:, 1], t.P[:, 0]); p[:, 1] += .0008+t.P[:, 2]; j = Jaring(p, np.tile([0, 1., 0], (len(p), 1)), t.I, 27).hadap(); O.tambah('trim', j)
    # knalpot, tutup kait derek, goresan
    O.tambah('trim', putar([(.0215, .070), (.0235, .071), (.0245, .068), (.0245, -.11), (.017, -.13)], 22 if besar else 12, (-.688, .344, -.419), (-1, -.05, 0), W=35, skala=(1.25, .85))); O.tambah('trim', putar([(.0215, .070), (.0205, -.02), (0, -.03)], 22 if besar else 12, (-.688, .344, -.419), (-1, -.05, 0), W=14, skala=(1.25, .85)))
    p = Q.zy((.270, .503)); a = arah(f, p)[0]; O.tambah('trim', putar([(.0245, .0004), (.0262, .0008), (.028, .0003)], 28 if besar else 14, p[0], a, W=14))
    if besar:
        ac = np.random.default_rng(7); GR = Q.BLK; L = []
        for i in range(17):
            y0 = (.652-.004*i if i < 6 else .628-.0085*(i-6)); x0 = -.605-.05*ac.random() if i < 6 else -.672-.022*ac.random(); l = .05+.05*ac.random() if i < 6 else .012+.022*ac.random(); p = A([[x0, y0], [x0-l, y0-.004*ac.random()]]); w = (.0014+.0014*ac.random()) if i < 6 else (.0009+.0012*ac.random()); q4 = A([p[0]-[0, w*.3], p[0]+[0, w*.3], p[1]+[0, w], p[1]-[0, w]]); P = XY.kulit(beda(f, .0009), np.c_[q4]); L.append(Jaring(P, arah(f, P), [[0, 1, 2], [0, 2, 3]], 43).hadap().cermin())
        O.tambah('trim', jumlah(L))
def _hd(s, c): return s.balik() if ((s.P-A(c))*s.N).sum() < 0 else s
Jaring.hadap_dari = _hd

def spion(O, M):
    besar = M.bulat > 1; na, nb = (36, 9) if besar else (20, 6); C0 = A([1.996, 1.157, .884]); hz, hy = .098, .060; t = np.arange(na)/na*2*np.pi; se = lambda e: np.c_[np.sign(np.cos(t))*np.abs(np.cos(t))**(2/e), np.sign(np.sin(t))*np.abs(np.sin(t))**(2/e)]
    def irisan(x): s = np.maximum(0, 1-(np.maximum(x, 0)/.094)**2.3)**(1/2.3); return s
    def G_(xs, rz=1): # makin ke luar makin tipis dan mundur, seperti rumah spion aslinya
        G = []
        for x in xs:
            s = irisan(x); q = se(3.4)*[hz*(.42+.58*s) if s > 0 else 0, hy*s]; miring = q[:, 0]*-.26; tin = 1-.10*(q[:, 0]/hz); G.append(np.c_[C0[0]+x+miring, C0[1]+q[:, 1]*tin+.004*(q[:, 0]/hz), C0[2]+q[:, 0]*(1-.0*x)])
        return A(G)
    xs = .094*np.sin(np.linspace(np.arcsin(.016/.094), np.pi/2*.985, nb)); G = G_(xs); j = lembar(G, (False, True)).hadap_dari(C0); O.tambah('chrome', j.dua()); e = G[-1]; O.tambah('chrome', Jaring(np.r_[e.mean(0)[None]+[.0006, 0, 0], e], np.tile(satuan(A([1, 0, .2])), (na+1, 1)), [[0, i+1, (i+1) % na+1] for i in range(na)]).hadap().dua())
    G = G_(np.r_[-.008, .0, .009, .016]); G[0] = (G[0]-G[0].mean(0))*.985+G[0].mean(0); O.tambah('trim', lembar(G, (False, True), W=2).hadap_dari(C0).dua())
    c = G[0].mean(0); r1 = (G[0]-c)*.955+c; r2 = r1+[.006, 0, 0]; O.tambah('trim', lembar(np.stack([G[0], r1]), (False, True), W=2).hadap_ke(A([[-1, 0, 0.]])).dua()); O.tambah('trim', lembar(np.stack([r1, r2]), (False, True), W=2).balik_ke(c).dua())
    n = satuan(np.cross(r2[na//4]-r2[0], r2[na//2]-r2[0])); n = n if n[0] < 0 else -n; O.tambah('trim', Jaring(np.r_[r2.mean(0)[None], r2], np.tile(n, (na+1, 1)), [[0, i+1, (i+1) % na+1] for i in range(na)], 48).hadap().dua()); DATA['kaca_spion_kanan'] = dict(poligon=r2[::max(1, na//20)], normal=n); DATA['kaca_spion_kiri'] = dict(poligon=r2[::max(1, na//20)]*[1, 1, -1], normal=n*[1, 1, -1])
    kaki = mulus([(2.052, 1.112, .728), (2.048, 1.112, .765), (2.030, 1.122, .800)], 6 if besar else 4); O.tambah('trim', sapu(kaki, bundar(.034, 12 if besar else 8, .020), (0, 1, 0), W=2, skala=np.linspace(1.15, .85, len(kaki))).dua())
    # strip lampu LED di muka depan rumah spion
    z = np.linspace(.805, .945, 12 if besar else 7); 
    def muka_(z, y): # titik di rumah spion menghadap depan
        q0 = (z-C0[2]); lo, hi = np.zeros(len(z)), np.full(len(z), .0935)
        for _ in range(30): m = (lo+hi)/2; s = irisan(m); a = (np.abs(q0)/(hz*(.42+.58*s)))**3.4+(np.abs((y-C0[1]-.004*q0/hz)/(1-.10*q0/hz))/(hy*s))**3.4; lo, hi = np.where(a < 1, m, lo), np.where(a < 1, hi, m)
        return np.c_[C0[0]+lo-.26*q0, y, z]
    ty = np.interp(z, [.805, .812, .938, .945], [.006, .0115, .0115, .008]); yc = 1.134; lapis = lambda k, d, W, nama, zz=z, tt=ty: O.tambah(nama, lembar(np.stack([muka_(zz, yc+tt*a*k)+[d+.0012*(1-a*a), 0, 0] for a in (-1, -.5, 0, .5, 1)], 1), W=W).hadap_ke(A([[1, 0, 0.]])).dua())
    zl = (z-.875)*1.05+.875; lapis(1.22, .0016, 16, 'trim', zl); lapis(.98, .0026, 26, 'trim'); lapis(1.02, .0046, 0, 'lens_clear') # bingkai gelap, dasar putih, lalu mika bening
    for zz in (.828, .857, .886, .915): p = muka_(A([zz-.005, zz+.005, zz+.005, zz-.005]), A([yc-.004, yc-.004, yc+.004, yc+.004]))+[.0043, 0, 0]; O.tambah('lamp_turn', Jaring(p, np.tile(satuan(A([1, 0, .25])), (4, 1)), [[0, 1, 2], [0, 2, 3]]).hadap().dua())
    DATA['sein_spion'] = A([2.09, yc, .875])
    # spion kecil titik buta: hanya sisi kanan, di atas rumah spion
    c = A([2.026, 1.268, .918]); q = se(3.6)*[.056, .0225]; mk = lambda x, k: np.c_[c[0]+x-q[:, 0]*.12*k, c[1]+q[:, 1]*k, c[2]+q[:, 0]*k]; G = A([mk(-.012, .93), mk(-.012, 1), mk(-.002, 1.03), mk(.010, .93), mk(.017, .70), mk(.020, .35)]); O.tambah('trim', lembar(G, (False, True), W=8).hadap_dari(c)); O.tambah('trim', Jaring(np.r_[G[-1].mean(0)[None], G[-1]], np.tile([1, 0, 0.], (na+1, 1)), [[0, i+1, (i+1) % na+1] for i in range(na)], 8).hadap()); n = satuan(A([-1, -.05, -.18])); r = G[0]+[.001, 0, 0]; O.tambah('trim', lembar(np.stack([G[0], mk(-.0095, .90)]), (False, True), W=2).hadap_ke(A([[-1, 0, 0.]]))); r = mk(-.0095, .90); O.tambah('trim', Jaring(np.r_[r.mean(0)[None]-[.0025, 0, 0], r], np.r_[[n], satuan(n+(r-r.mean(0))*7)], [[0, i+1, (i+1) % na+1] for i in range(na)], 48).hadap()); DATA['kaca_spion_kecil'] = dict(poligon=r[::max(1, na//16)], normal=n)
    O.tambah('trim', sapu([(2.026, 1.205, .905), (2.026, 1.235, .910), (2.025, 1.254, .916)], bundar(.0065, 8 if besar else 6), W=5))

def kolong(O, M):
    besar = M.bulat > 1; n = 20 if besar else 11
    for xc, yc, r, a0, a1, lip in ((2.650, .285, .400, 188, -8, Q.LIP_D), (0., .294, .455, 200, -18, Q.LIP_B)):
        d = lip[:, :2]-[xc, yc]; an = np.degrees(np.arctan2(d[:, 1], d[:, 0])); an = np.where(an < -90, an+360, an); k = np.argsort(an); t = np.linspace(an.min(), an.max(), n); rr = np.interp(t, an[k], np.hypot(*d.T)[k]); e = np.c_[np.cos(np.radians(t)), np.sin(np.radians(t))]; Z = [None, .70, .56, .47]; G = []
        for i, (z, s) in enumerate(((.765, 1.015), (.73, 1.05), (.60, 1.06), (.47, 1.02))): p = A([xc, yc])+e*(rr*s)[:, None]; G.append(np.c_[p, np.full(n, z)])
        G = np.stack(G, 1); O.tambah('trim', lembar(G, W=14).balik_ke((xc, yc, .65)).dua()); w = np.r_[[[G[0, -1, 0], .225, .465]], G[:, -1], [[G[-1, -1, 0], .225, .465]]]; O.tambah('trim', Jaring(np.r_[[[xc, yc+.12, .465]], w], np.tile([0, 0, 1.], (n+3, 1)), [[0, i+1, (i+1) % (n+2)+1] for i in range(n+2)], 14).hadap().dua())
        for e, luar_ in ((G[0], 1), (G[-1], -1)): x = e[:, 0]; maju = 1 if x.mean() > xc else -1; k_ = np.stack([np.c_[x, e[:, 1]+.02, np.r_[.775, e[1:, 2]]], np.c_[x+maju*.006, np.full(len(e), .238 if xc > 1 or maju > 0 else .305), np.r_[.755, e[1:, 2]]]]); j = lembar(k_, W=14); O.tambah('trim', (j+j.balik()).dua())
    # lantai rata, rangka, pipa buang. Gandar belakang, gardan, dan as kopel ada di roda.py
    L = [((3.08, .290), .50), ((2.98, .260), .47), ((2.30, .225), .47), ((2.22, .225), .745), ((.42, .235), .755), ((.33, .30), .47), ((-.36, .34), .47), ((-.45, .36), .70), ((-.745, .395), .66)]; P = [(x, y, s*z) for (x, y), z in L for s in (1, -1)]; O.tambah('trim', Jaring(P, np.tile([0, -1., 0], (len(P), 1)), [q for i in range(len(L)-1) for q in ([2*i, 2*i+1, 2*i+3], [2*i, 2*i+3, 2*i+2])], 13).hadap())
    for z in (.36,): O.tambah('trim', kotak((1.25, .205, z), (1.75, .05, .07), 13).dua())
    k = 12 if besar else 7; O.tambah('trim', kotak((2.05, .30, 0), (1.0, .20, .34), 13))
    O.tambah('trim', sapu(mulus([(1.9, .22, -.20), (1.2, .20, -.24), (.45, .20, -.26), (.20, .19, -.30), (-.10, .20, -.36), (-.35, .26, -.41), (-.60, .325, -.419)], 24 if besar else 12), bundar(.022, k-1), W=13)); O.tambah('trim', sapu([(1.05, .195, -.25), (.62, .195, -.25)], bundar(.085, k+2, .055), (0, 1, 0), W=13))
Peta_ke, Peta_sinar = Peta.ke, Peta.sinar
def _ke2(s, P): return np.c_[P[:, 2], P[:, 0]] if s.j == 'injakan' else Peta_ke(s, P)
def _sin2(s, Q_): u, v = Q_.T; e = np.ones(len(u)); return (np.c_[v, e*.70, u], np.c_[0*e, -e, 0*e]) if s.j == 'injakan' else Peta_sinar(s, Q_)
Peta.ke, Peta.sinar = _ke2, _sin2

def semua(M):
    O = Kumpul()
    for fn in (kaca, samping, muka, lampu_depan, lampu_belakang, spoiler, buritan, spion, kolong):
        try: fn(O, M)
        except Exception as e:
            import os, traceback
            if os.environ.get('LONGGAR'): traceback.print_exc()
            else: raise
    return O
