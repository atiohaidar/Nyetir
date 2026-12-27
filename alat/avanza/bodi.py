"""Bodi luar Avanza hitam 1.3 G (2006-2011), dibuat dari kurva ukur di bodi_kurva.json.
Jalankan: python alat/avanza/bodi.py <folder keluar> [ringan|lengkap]. Hasil: bodi_ringan.glb, bodi_lengkap.glb, nilai_bodi.json (angka untuk pemuat game).
Butuh numpy, scipy, bpy. Sumbu hasil: +X depan, +Y atas, +Z kanan, x=0 di tengah wheelbase, y=0 tanah. Nama jaring dan nomor palet sama dengan Ertiga."""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bodi_bentuk as B; B.cocokkan()
import bodi_panel as Q, bodi_bagian as G
from umum import *
GANDAR = 1.3275; BERGAMBAR = ('trim', 'plate', 'lamp_low', 'lamp_turn', 'lamp_fog', 'lamp_tail', 'lamp_brake', 'lamp_reverse'); # punya uv: palet, pelat, atau gambar lampu (lampu.py)
BENING = ('glass_clear', 'glass_tint', 'lens_clear', 'lens_red'); URUT = 'paint trim chrome lamp_fog plate glass_tint lamp_stop3 lens_clear lamp_low lamp_turn lens_red lamp_tail lamp_brake lamp_reverse glass_clear'.split()

def bayangan(O, sinar, jauh=.42, kuat=.88):
    """gelap di celah dan kolong: bagian langit yang tertutup benda dekat, untuk tiap titik. Roda diwakili silinder. Wiper tidak ikut menutupi: titik cowl terlalu jarang, bayangannya jadi belang"""
    import bpy; from mathutils import Vector; from mathutils.bvhtree import BVHTree
    S = [j for k, j in O.items() if k not in BENING and k != 'wiper']; S += [putar([(0, .1), (.30, .1), (.30, -.1), (0, -.1)], 20, (x, .307, z), (0, 0, 1)) for x, r in ((0, .7075), (2.655, .7025)) for z in (r, -r)]; j = jumlah(S); T = BVHTree.FromPolygons(j.P.tolist(), j.I.tolist())
    i = np.arange(sinar)+.5; t = i*np.pi*(1+5**.5); r = np.sqrt(i/sinar); D = np.c_[np.cos(t)*r, np.sin(t)*r, np.sqrt(1-r*r)]; H = {}
    for k, j in O.items():
        if k in BENING: H[k] = None; continue
        K = np.round(np.c_[j.P*2e4, j.N*40]).astype(np.int64); _, u, b = np.unique(K, axis=0, return_index=True, return_inverse=True); P, N = j.P[u], satuan(j.N[u]); a = np.where(np.abs(N[:, :1]) < .8, [[1., 0, 0]], [[0, 1., 0]]); X = satuan(np.cross(a, N)); Y = np.cross(N, X); w = np.zeros(len(P))
        for q in range(len(P)):
            o = Vector(P[q]+N[q]*.0012); s = 0
            for d in (D[:, :1]*X[q]+D[:, 1:2]*Y[q]+D[:, 2:]*N[q]).tolist():
                h = T.ray_cast(o, d, jauh)[3]
                if h is not None: s += 1-h/jauh
            w[q] = s/sinar
        w = 1-kuat*w; H[k] = np.maximum(w, .82 if k.startswith('lamp') else .55 if k == 'plate' else .10)[b.ravel()]
    # cowl: titiknya jarang dan lekuknya dalam, jadi bayangannya diratakan supaya tidak belang
    j = O['trim']; k = np.flatnonzero((j.W == 2) & (j.P[:, 0] > 2.24) & (j.P[:, 0] < 2.58) & (j.P[:, 1] > 1.08)); w = np.exp(-((j.P[k][:, None]-j.P[k][None])**2).sum(2)/(2*.07**2)); H['trim'][k] = (w@H['trim'][k])/w.sum(1)
    # bilah cat sempit di antara kisi dan lampu menghadap lurus ke depan dan memantulkan bangunan: di foto gelap, jadi digelapkan
    from bodi_panel import KISI, LA; j = O['paint']; y, z = j.P[:, 1], np.abs(j.P[:, 2]); a = halus(.700, .735, y)*(1-halus(.845, .862, y))*(j.P[:, 0] > 3.0)*halus(-.004, .004, z-np.interp(y, KISI[:, 1], KISI[:, 2]))*(1-halus(-.004, .012, z-np.interp(y, LA[:, 1], LA[:, 2]))); H['paint'] *= 1-.62*a
    return H
def bangun(M):
    O = G.semua(M).jadi(); cat = jumlah(list(Q.semua(M).values())).rapikan(); O['paint'] = O['paint']+cat; 
    for j in (O['trim'], O['wiper']): j.U = np.c_[(j.W+.5)/64, np.full(len(j.P), .5)]
    return {k: O[k] for k in URUT+['wiper'] if k in O}
def angka(v):
    if isinstance(v, dict): return {k: angka(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)) and len(v) and not np.isscalar(v[0]): return [angka(x) for x in v]
    v = np.asarray(v, float); return np.round(v, 4).tolist()
def geser(k, v):
    """angka letak digeser ke tengah wheelbase; arah dan ukuran tetap"""
    if isinstance(v, dict): return {a: (geser(a, b) if a in ('poligon', 'pusat') else b) for a, b in v.items()}
    return A(v, float)-[GANDAR, 0, 0]
if __name__ == '__main__':
    D = sys.argv[1]; os.makedirs(D, exist_ok=True); mau = sys.argv[2:] or ['ringan', 'lengkap']
    for nama, M, n in (('ringan', RINGAN, 40), ('lengkap', LENGKAP, 56)):
        if nama not in mau: continue
        t = time.time(); O = bangun(M); H = bayangan(O, n); H['trim'] = np.r_[H['trim'], H.pop('wiper')]; O['trim'] = O['trim']+O.pop('wiper'); tulis_glb(f'{D}/bodi_{nama}.glb', {k: (j, H[k], k in BERGAMBAR) for k, j in O.items()}, (-GANDAR, 0, 0)); print(nama, {k: len(j.I) for k, j in O.items()}, 'jumlah', sum(len(j.I) for j in O.values()), round(time.time()-t), 'detik')
    N = {k: angka(geser(k, v)) for k, v in G.DATA.items()}; json.dump(N, open(f'{D}/nilai_bodi.json', 'w'), indent=1)
