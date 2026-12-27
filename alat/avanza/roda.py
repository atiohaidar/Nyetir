"""Roda Avanza: ban 185/70 R14, velg perak 6 palang, tutup tengah polos, pentil, rem cakram depan, tromol belakang, dan gandar belakang kaku berpegas keong.
Jalankan: python alat/avanza/roda.py <folder keluar>. Hasilnya roda_ringan.glb dan roda_lengkap.glb.
Mesh: wheel (asal di sumbunya, muka luar +Z), knuckle_F, knuckle_F_L, knuckle_R, knuckle_R_L (asal di sumbu roda), gandar (letak mobil: tabung gandar, gardan, as kopel, pegas, lengan).
Palang diukur dari foto yang diluruskan: arah palang 57 derajat + kelipatan 60, baut di 70 derajat + kelipatan 90."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bantu import *
R_BAN, R_VELG, Z_BIBIR, L, JEJAK, TINGGI = .307, .1915, .0775, 2.655, (.7025, .7075), .307
PALANG0, BAUT0, PCD = np.radians(57), np.radians(70), .05715

def z_muka(x, y):
    """tinggi muka velg: pusat datar, palang naik sedikit ke arah bibir, tepi palang membulat turun"""
    r = np.hypot(x, y); s = (np.arctan2(y, x)-PALANG0+np.pi/6) % (np.pi/3)-np.pi/6; t = r*np.sin(s)/(.0245+.055*r)
    return .0600+.0075*halus(.055, .150, r)-.0035*halus(.158, .176, r)-.0050*np.clip(np.abs(t), 0, 1.25)**3*halus(.075, .11, r)-.0015*halus(.03, .0, r)
def celah(k, m, dalam=0.):
    """garis tepi lubang antar palang ke-k; dalam 0 = di muka, 1 = di dasar cekungan"""
    a = PALANG0+np.pi/6+k*np.pi/3; w = lambda r: r*np.sin(np.pi/6)-(.0255+.056*r)*np.cos(0) # setengah lebar lubang di jarak r
    r0, r1 = .0800+.004*dalam, .1700-.0260*dalam; e = .0035*dalam; P = [(r0, -(.0125-e)), (r0, .0125-e), (.105, w(.105)*1.02-e+.003), (r1*np.cos(.27), w(.168)-e*.6), (r1*1.004, .017), (r1*1.004, -.017), (r1*np.cos(.27), -w(.168)+e*.6), (.105, -w(.105)*1.02+e-.003)]
    Q = bulat2(P, [.012, .012, .03, .008, .02, .02, .008, .03], m); c, s = np.cos(a), np.sin(a); return np.c_[Q[:, 0]*c-Q[:, 1]*s, Q[:, 0]*s+Q[:, 1]*c]
def roda(q):
    K = Kumpulan(); n = (48, 80)[q]; m = (1, 3)[q]
    # ban: tapak rata dengan tiga alur (letak alurnya sama dengan gambar alur di js/ertiga-detail.js), bahu, dinding, garis pelindung velg
    alur = lambda z, d=.0065: [(R_BAN-.0004-.0000, z+.0045), (R_BAN-d, z+.0032), (R_BAN-d, z-.0032), (R_BAN-.0004, z-.0045)]
    tapak = [(.3005, .0745), (.3045, .064), (.3065, .050)]+(alur(.036) if q else [])+[(.307, .022)]+(alur(0) if q else [])+[(.307, -.022)]+(alur(-.036) if q else [])+[(.3065, -.050), (.3045, -.064), (.3005, -.0745)]
    K.tambah(*bubut(tapak, n), TAPAK, 50 if not q else 34, luar=(0, 0, 0))
    bahu = [(.3005, .0745), (.2955, .0815), (.288, .0865)]+([(.2872, .0862), (.280, .0889)] if q else []); dinding = [bahu[-1]]+([(.272, .0911), (.2712, .0918), (.2690, .0920), (.2682, .0914), (.262, .0924), (.250, .0925), (.236, .0912), (.224, .0884), (.2180, .0868), (.2166, .0880), (.2140, .0876), (.2125, .0850), (.206, .0815), (.1985, .0765), (.1935, .0715), (.1895, .066)] if q else [(.268, .0915), (.250, .0925), (.226, .0885), (.206, .0815), (.190, .068)])
    for g in (1, -1): f = lambda p: [(r, z*g) for r, z in p]; K.tambah(*bubut(f(bahu), n), BAHU, 60, arah=None, luar=(0, 0, 0)); K.tambah(*bubut(f(dinding if g > 0 or q else dinding[::2]+[dinding[-1]]), n), KARET, 60, luar=(0, 0, 0))
    # velg: bibir, cekungan melingkar, lalu muka palang
    nv = (48, 84)[q]; bib = [(.1900, .0660), (.1922, .0725), (.1926, .0762), (.1912, .0785), (.1885, .0787), (.1862, .0768), (.1852, .0705), (.1828, .0688), (.1790, .0684), (.1768, .0660), (.1745, .0632)] if q else [(.1905, .066), (.1925, .0760), (.1885, .0787), (.1855, .0705), (.1785, .0684), (.1745, .0632)]
    K.tambah(*bubut(bib, nv), VELG, 40, arah=(0, 0, 1)); L_ = [celah(k, m) for k in range(6)]; tepi = lingkar(.1745, nv); baut = [(PCD*np.cos(BAUT0+i*np.pi/2), PCD*np.sin(BAUT0+i*np.pi/2)) for i in range(4)]; lb = [lingkar(.0165, (9, 18)[q], .1, b) for b in baut]
    isi = [lingkar(r, k, f) for r, k, f in ([(.034, 12, 0), (.082, 18, .1), (.112, 24, 0), (.142, 30, 0)] if not q else [(.038, 24, 0), (.072, 36, 0), (.090, 60, .05), (.106, 72, 0), (.122, 84, 0), (.138, 84, 0), (.152, 96, .03), (.164, 96, 0)])]
    V, F = bidang(tepi, [*L_, *lb, lingkar(.0285, (14, 36)[q])], np.concatenate(isi), (.006, .0035)[q]); K.tambah(np.c_[V, z_muka(*V.T)], F, VELG, 40, arah=(0, 0, 1))
    # dinding lubang: tepi membulat, lalu menyempit ke dasar
    for k in range(6):
        lap = [(0., 0.)]+([(.06, -.0012), (.16, -.0040)] if q else [])+[(.40, -.010), (1., -.030)]+([(1.05, -.040)] if q else []); a = np.array([PALANG0+np.pi/6+k*np.pi/3]); pusat = np.r_[.128*np.cos(a), .128*np.sin(a), 0]; G = []
        for d, h in lap: P = celah(k, m, d); G.append(np.c_[P, z_muka(*L_[k].T)+h])
        V, F = kisi(G, tb=True); K.tambah(V, F, VELG, 45, luar=pusat+[0, 0, .03]); b = K.b[-1]; K.b[-1] = (b[0], b[1][:, ::-1], *b[2:])
        # belakang velg yang terlihat lewat lubang: tabung dalam yang gelap di sisi luar
    # baut roda di ceruknya
    for x, y in baut:
        z = float(z_muka(x, y)); nb = (9, 18)[q]; ce = lingkar(.0165, nb, .1, (x, y)); G = [np.c_[ce, z_muka(*ce.T)], np.c_[lingkar(.0152, nb, .1, (x, y)), np.full(nb, z-.012)], np.c_[lingkar(.0095, nb, .1, (x, y)), np.full(nb, z-.013)]]; V, F = kisi(G, tb=True); K.tambah(V, F, 43, 30, arah=(0, 0, 1))
        K.tambah(*bubut([(.0108, z-.013), (.0104, z-.003), (.0072, z+.0005), (0, z+.0014)] if q else [(.0106, z-.012), (.0098, z-.001), (0, z+.001)], 6, (x, y, 0), awal=.3), PERAK, 25, luar=(x, y, z-.012))
    # tutup tengah polos: cincin dan cakram sedikit cembung, tanpa lambang
    z = float(z_muka(.0285, 0)); K.tambah(*bubut([(.0285, z), (.0282, z-.0010), (.0272, z-.0008), (.0265, z+.0008), (.0225, z+.0014), (.0218, z+.0006), (.0208, z+.0006), (.0200, z+.0013), (.012, z+.0022), (0, z+.0026)] if q else [(.0285, z), (.0272, z-.001), (.026, z+.001), (0, z+.0026)], (14, 36)[q]), VELG, 30, arah=(0, 0, 1))
    # tabung velg di belakang muka palang, terlihat dari sisi dalam
    K.tambah(*bubut([(.1745, .0632), (.158, .030), (.155, -.010), (.166, -.034), (.176, -.050), (.181, -.066)] if q else [(.1745, .0632), (.156, .025), (.158, -.025), (.181, -.066)], (28, 56)[q]), CAKRAM, 40, arah=None, luar=(0, 0, 0)); b = K.b[-1]; K.b[-1] = (b[0], b[1][:, ::-1], *b[2:])
    K.tambah(*bubut([(.181, -.066), (.190, -.0735), (.193, -.070), (.190, -.062)], (28, 56)[q]), CAKRAM, 40, arah=(0, 0, -1))
    if not q: # mutu ringan menyembunyikan rem dari luar, jadi lubang velgnya ditutup cakram gelap supaya tidak tembus pandang
        for z, g in ((.0245, 1), (.0235, -1)): K.tambah(*bubut([(.155, z), (0, z)], 24), GELAP, 40, arah=(0, 0, g))
    # pentil dengan tutup hijau di dasar lubang kiri bawah, seperti di foto depan kiri
    a = PALANG0+np.pi*5/6-.10; u = A([np.cos(a), np.sin(a), 0]); p0 = u*.160+[0, 0, .030]; d = satuan(-u*.55+A([0, 0, 1])); e = (6, 14)[q]
    K.tambah(*bubut([(.0062, 0), (.0056, .010), (.0040, .013), (.0040, .020)], e, p0, d), PLASTIK, 40, luar=p0+d*.01); K.tambah(*bubut([(.0050, .017), (.0050, .0255), (.0042, .0275), (0, .028)] if q else [(.005, .017), (.0046, .027), (0, .028)], e, p0, d), HIJAU, 35, luar=p0+d*.02)
    return K

def pegas(P0, P1, r, kawat, lilit, n, m):
    t = np.linspace(0, 1, n*lilit+1); C = lerp(P0, P1, t[:, None]); f = t*lilit*2*np.pi; return tabung(C+r*np.c_[np.cos(f), 0*f, np.sin(f)], kawat, m)
def depan(q):
    """rem cakram depan sisi kanan: z ke luar"""
    K = Kumpulan(); n = (12, 32)[q]; c = (0, 0, 0)
    K.tambah(*bubut([(.068, .004), (.121, .004), (.1215, .0055), (.1215, .0095), (.121, .011), (.112, .011)] if q else [(.066, .003), (.121, .003), (.121, .011)], n), CAKRAM, 30, arah=None, luar=(0, 0, .013)) # piringan dalam
    K.tambah(*bubut([(.112, .015), (.121, .015), (.1215, .0165), (.1215, .0205), (.121, .022), (.072, .022), (.070, .0235), (.068, .0385), (.064, .0415), (.030, .042), (.028, .0445), (.018, .045), (0, .045)] if q else [(.121, .011), (.121, .022), (.071, .022), (.067, .041), (0, .045)], n), CAKRAM, 30, luar=(0, 0, .012))
    # kaliper di belakang sumbu, pelindung debu, dan leher per keong
    a = np.radians(np.linspace(150, 212, (3, 7)[q])); G = [];
    for t in a:
        e = 1-.10*abs(np.cos((t-np.radians(181))*2.9)-1)*0; R = [(.080, -.016), (.080, .034), (.118, .037), (.133, .030), (.135, .004), (.130, -.024), (.100, -.030)]; G.append([(r*e*np.cos(t), r*e*np.sin(t), z) for r, z in R])
    K.tambah(*lofi(G), KOLONG, 35)
    if q:
        K.tambah(*bubut([(.045, -.004), (.118, -.004), (.122, .000), (.118, -.0055), (.045, -.0055)], 40, putaran_penuh=4.6, awal=-1.9), GELAP, 30, arah=(0, 0, -1))
        for g in (-1, 1): K.tambah(*bubut([(.011, -.050), (.011, -.028), (.008, -.026), (0, -.026)], 10, (-.106, .026*g, 0)), GELAP, 30, luar=(-.106, .026*g, -.04))
        K.tambah(*tabung(lengkung([(-.110, .0, -.028), (-.10, .05, -.045), (-.05, .13, -.055), (.0, .20, -.075)], 12), .0055, 6), HITAM, 40)
    K.tambah(*kotak((0, .01, -.022), (.085, .13, .045), .012, (1, 2)[q]), KOLONG, 35)
    if q: K.tambah(*tabung([(0, .05, -.03), (-.004, .12, -.052), (-.008, .20, -.062)], (.022, .024, .026), 14), KOLONG, 40); K.tambah(*tabung([(-.02, -.02, -.03), (-.09, -.035, -.045), (-.115, -.036, -.06)], (.014, .011, .010), 10), KOLONG, 40); K.tambah(*bubut([(.0, -.095), (.019, -.092), (.022, -.080), (.016, -.066), (.012, -.05)], 14, (0, 0, -.028), (0, 1, 0)), GELAP, 40, luar=(0, -.08, -.028))
    return K
def belakang(q):
    """tromol belakang sisi kanan"""
    K = Kumpulan(); n = (14, 32)[q]
    K.tambah(*bubut([(.116, -.026), (.1165, -.018), (.113, -.016), (.113, .010), (.1155, .012), (.1155, .016), (.112, .018), (.112, .026), (.105, .034), (.060, .0365), (.052, .0420), (.030, .0422), (.0285, .0460), (0, .0465)] if q else [(.116, -.026), (.114, .022), (.104, .034), (.055, .040), (0, .045)], n), KOLONG, 30, luar=(0, 0, 0)); K.tambah(*bubut([(.119, -.024), (.119, -.030), (.095, -.036), (.040, -.037), (.038, -.058)] if q else [(.118, -.026), (.095, -.036), (.035, -.040)], n), GELAP, 30, arah=(0, 0, -1))
    if q:
        for i in range(8): t = i*np.pi/4; K.tambah(*kotak((.1145*np.cos(t), .1145*np.sin(t), -.003), (.006, .010, .024), R=putaran((0, 0, 1), t)), KOLONG)
        K.tambah(*kotak((.02, .066, -.043), (.030, .022, .016), .005, 1), KOLONG); K.tambah(*tabung(lengkung([(.02, .066, -.048), (.06, .075, -.09), (.05, .04, -.16)], 10), .0045, 6), HITAM)
    return K
def gandar(q):
    """gandar kaku: tabung kiri kanan, rumah gardan, as kopel ke girboks, pegas keong, peredam, empat lengan, dan batang samping. Letak mobil; ikut roda, bukan badan"""
    K = Kumpulan(); xb, y = -L/2, TINGGI; n = (9, 18)[q]; S = Kumpulan(); z1 = JEJAK[1]-.036
    S.tambah(*tabung([(xb, y, .07), (xb, y, .12), (xb, y, .17), (xb, y, z1-.03)]+([(xb, y, z1-.028), (xb, y, z1)] if q else [(xb, y, z1)]), [.075, .050, .036, .034]+([.046, .046] if q else [.040]), n), KOLONG, 35)
    G = [] # rumah gardan: telur pipih, moncong ke depan
    p = np.linspace(0, np.pi, (5, 13)[q]); f = np.arange((8, 24)[q])/(8, 24)[q]*2*np.pi
    for t in p: G.append([(xb-.012+.118*np.cos(t)*(1 if np.cos(t) > 0 else .88), y+.122*np.sin(t)*np.sin(u), .125*np.sin(t)*np.cos(u)) for u in f])
    K.tambah(*lofi(G, (False, False)), KOLONG, 50); K.tambah(*bubut([(.119, -.012), (.127, -.012), (.127, .004), (.119, .004)], (8, 28)[q], (xb-.012, y, 0), (1, 0, 0)), KOLONG, 30, luar=(xb-.012, y, 0))
    if q:
        for i in range(10): t = i*.628; K.tambah(*bubut([(.0065, -.018), (.0065, -.012), (0, -.012)][::-1] and [(0, -.0185), (.0062, -.018), (.0062, -.010)], 6, (xb-.012, y+.1225*np.sin(t), .1225*np.cos(t)), (1, 0, 0)), CAKRAM, 25, arah=(-1, 0, 0))
        K.tambah(*bubut([(0, -.0085), (.010, -.008), (.010, 0)], 6, (xb-.112, y+.03, .03), (1, 0, 0)), CAKRAM, 25, arah=(-1, 0, 0))
    u0, u1 = A([xb+.245, y+.012, 0]), A([.42, y+.075, 0]); K.tambah(*tabung([(xb+.07, y+.004, 0), (xb+.15, y+.008, 0), u0-[.03, .001, 0], u0-[.028, .001, 0], u0-[.01, 0, 0]], [.078, .047, .038, .050, .050], n), KOLONG, 35)
    a = satuan(u1-u0); K.tambah(*tabung([u0+a*.03, u0+a*.055, u0+a*.075, u1-a*.075, u1-a*.055, u1-a*.03], [.022, .026, .0345, .0345, .026, .022], n), GELAP, 40)
    for c in (u0+a*.012, u1-a*.010): # sambungan silang
        K.tambah(*kotak(c, (.052, .028, .070), .006, 1), CAKRAM, 35); K.tambah(*kotak(c, (.044, .070, .028), .006, 1), KOLONG, 35)
    K.tambah(*tabung([u1+a*.0, u1+a*.03, u1+a*.10, u1+a*.24], [.045, .040, .046, .078], n), CAKRAM, 35) # ekor girboks
    # pegas keong di depan gandar, dudukannya, dan peredam di belakang
    S.tambah(*pegas((xb+.085, y+.010, .455), (xb+.085, y+.285, .455), .052, .0062, (4, 6)[q], (6, 12)[q], (3, 6)[q]), KROM_GELAP, 60); S.tambah(*bubut([(0, .0), (.064, .0), (.066, .006), (.060, .010), (.030, .012), (.022, .06), (0, .062)] if q else [(0, 0), (.064, 0), (.03, .02), (0, .05)], (6, 18)[q], (xb+.085, y-.002, .455), (0, 1, 0)), KOLONG, 35, luar=(xb+.085, y+.02, .455)); S.tambah(*bubut([(.066, 0), (.066, .008), (0, .012)], (6, 18)[q], (xb+.085, y+.283, .455), (0, 1, 0)), KOLONG, 35, arah=(0, 1, 0)); S.tambah(*kotak((xb+.045, y-.006, .455), (.09, .012, .09)), KOLONG)
    p0, p1 = A([xb-.075, y-.055, .53]), A([xb-.16, y+.36, .47]); d = p1-p0; S.tambah(*tabung([p0, p0+d*.52, p0+d*.53], [.0225, .0225, .010], (6, 14)[q]), GELAP, 35); S.tambah(*tabung([p0+d*.5, p1], .0075, 6), CAKRAM); S.tambah(*tabung([p0+d*.62, p1], .027, (6, 14)[q]), PLASTIK, 35); S.tambah(*kotak((xb-.045, y-.045, .53), (.07, .05, .03), .006, 1), KOLONG)
    for (x0, y0, z0), (x2, y2, z2), r in (((xb-.005, y-.070, .50), (xb+.56, y+.045, .50), .017), ((xb+.01, y+.105, .30), (xb+.42, y+.150, .33), .014)): # lengan bawah dan atas, tiap ujungnya bos karet
        S.tambah(*tabung([(x0, y0, z0), (x2, y2, z2)], r, (5, 12)[q]), KOLONG, 40)
        for x, yy, z in ((x0, y0, z0), (x2, y2, z2)): S.tambah(*bubut([(0, -.026), (.012, -.026), (.012, -.021), (.024, -.021), (.024, .021), (.012, .021), (.012, .026), (0, .026)] if q else [(0, -.023), (.024, -.023), (.024, .023), (0, .023)], (6, 14)[q], (x, yy, z)), KARET, 35, luar=(x, yy, z))
    S.tambah(*kotak((xb-.002, y-.045, .50), (.05, .075, .012)), KOLONG); S.tambah(*kotak((xb+.005, y+.065, .30), (.045, .085, .012)), KOLONG); K.gabung(S.dua())
    K.tambah(*tabung([(xb-.105, y+.035, -.56), (xb-.105, y+.165, .54)], .0125, (6, 12)[q]), KOLONG, 40); K.tambah(*kotak((xb-.075, y+.015, -.55), (.09, .07, .03), .006, 1), KOLONG); K.tambah(*kotak((xb-.105, y+.20, .555), (.05, .13, .03), .006, 1), KOLONG)
    if q: K.tambah(*tabung(lengkung([(xb-.03, y+.05, .60), (xb-.04, y+.052, .30), (xb-.06, y+.10, .10), (xb-.04, y+.08, -.12), (xb-.04, y+.052, -.35), (xb-.03, y+.05, -.60)], 30), .004, 6), CAKRAM)
    return K

def buat(q):
    W = roda(q); w = W.jadi(); isi = [('wheel', w, ao(w, jauh=.055, sinar=(40, 72)[q], pangkat=.7), 'trim', True)]; f, b = depan(q), belakang(q)
    for nama, k, t in (('knuckle_F', f, 0), ('knuckle_F_L', f.cermin(), 0), ('knuckle_R', b, 0), ('knuckle_R_L', b.cermin(), 0)):
        m = k.jadi(); h = w if not nama.endswith('L') else dict(P=w['P']*[1, 1, -1], I=w['I'][:, ::-1]); isi.append((nama, m, ao(m, [h], jauh=.16, sinar=40, pangkat=.5)*.8, 'trim', True))
    g = gandar(q).jadi(); g2 = ao(g, jauh=.10, sinar=32, pangkat=.8); g2 *= .30+.25*np.clip(-g['N'][:, 1]*.6+.5, 0, 1)+.25*np.clip(-g['N'][:, 0], 0, 1); isi.append(('gandar', g, g2, 'trim', True)); return isi # di kolong cahaya cuma datang dari jalan dan dari belakang
if __name__ == '__main__':
    ke = sys.argv[1]
    for q, nama in enumerate(('ringan', 'lengkap')):
        isi = buat(q); tulis_glb(f'{ke}/roda_{nama}.glb', isi); print(nama, {n: len(m['I']) for n, m, *_ in isi}, flush=True)
