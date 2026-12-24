# Oynanan beş karakter: gerçek vücut ölçüleri (1,80 m), giysiler ayrı kabuk (etek, kol ve paça ağızları kesik), 13 kemik.
# blender -b --factory-startup --python kosan.py -- ad ad ... <klasör>      TASLAK=1: hızlı, kaba bakış
import bpy, sys, os, math, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from insan import KOK, srgb, yuzey, dalga, cizgi, RAKAM
TASLAK = bool(os.environ.get('TASLAK'))
S = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
UZAK = .19  # parçalar yalnız kendi çevrelerinde hesaplanır

class Kabuk:
    """Bölge: yumuşak kaynaşan parçalar (kapsül, elipsoit) ve onları kesen düzlemler"""
    def __init__(s, ad, renk, k): s.ad, s.renk, s.k, s.p, s.kes = ad, renk, k, [], []
    def kap(s, a, b, ra, rb, y=(1, 1, 1), g='g'): s.p.append((np.array(a, float), np.array(b, float), ra, rb, np.array(y, float), g)); return s
    def cift(s, a, b, ra, rb, y=(1, 1, 1), g='g'):
        for q in (-1, 1): s.kap((q * a[0], *a[1:]), (q * b[0], *b[1:]), ra, rb, y, g)
        return s
    def yum(s, c, r, g='g'): r = np.array(r, float); m = r.min(); return s.kap(c, np.array(c, float) + (0, 0, 1e-5), m, m, r / m, g)
    def ciftyum(s, c, r, g='g'):
        for q in (-1, 1): s.yum((q * c[0], *c[1:]), r, g)
        return s

def kapsul(P, a, b, ra, rb, y):
    y = y.astype(np.float32); Q = P / y; a = (a / y).astype(np.float32); b = (b / y).astype(np.float32); ab = b - a; t = np.clip(((Q - a) @ ab) / max(1e-12, ab @ ab), 0, 1); d = Q - a - t[:, None] * ab
    n = np.sqrt((d * d).sum(1)); g = np.sqrt((d * d / (y * y)).sum(1)); return (n - (ra + (rb - ra) * t)) * np.where(g > 1e-9, n / np.maximum(g, 1e-9), y.min())

def ekle(d, m, b, e):
    """Yeni parçayı kabuğa yumuşak kaynaştırır; ondan uzak noktalara dokunmaz"""
    q = d[m]; h = np.clip(.5 + .5 * (q - e) / b.k, 0, 1); d[m] = q + (e - q) * h - b.k * h * (1 - h)

def alan(B, P, tur=None, UZAK=UZAK):
    """Her noktanın en yakın kabuğa uzaklığı ve o kabuğun sırası"""
    P = np.asarray(P, np.float32); sira = np.argsort(P[:, 2]); P = P[sira]; z = P[:, 2]; en, ne = np.full(len(P), UZAK, np.float32), np.zeros(len(P), np.int16)
    for i, b in enumerate(B):
        d = np.full(len(P), UZAK, np.float32); u0, u1 = len(P), 0
        for a, c, ra, rb, y, g in b.p:
            if tur and g not in tur: continue
            r = max(ra, rb) * y + UZAK; lo, hi = np.minimum(a, c) - r, np.maximum(a, c) + r; s0, s1 = np.searchsorted(z, (lo[2], hi[2])); Q = P[s0:s1]
            m = s0 + np.nonzero((Q[:, 0] > lo[0]) & (Q[:, 0] < hi[0]) & (Q[:, 1] > lo[1]) & (Q[:, 1] < hi[1]))[0]
            if len(m): ekle(d, m, b, kapsul(P[m], a, c, ra, rb, y)); u0, u1 = min(u0, s0), max(u1, s1)
        if u1 <= u0: continue
        if b.kes and not tur:
            m = u0 + np.nonzero(d[u0:u1] < UZAK * .99)[0]
            for f in b.kes: d[m] = np.maximum(d[m], f(*P[m].T))
        m = d < en; en[m] = d[m]; ne[m] = i
    D, I = np.empty_like(en), np.empty_like(ne); D[sira], I[sira] = en, ne; return D, I

def izgara(B, lo, s, h):
    """Kabukların uzaklığı düzgün ızgarada; her parça yalnız kendi kutusunda hesaplanır (yüzey için yakın çevre yeter)"""
    D = np.full(s, .05, np.float32); ek = [(lo[i] + np.arange(s[i]) * h).astype(np.float32) for i in range(3)]; p_ = .045
    for b in B:
        d = np.full(s, .05, np.float32); U = [[9999, 0] for _ in range(3)]
        for a, c, ra, rb, y, g in b.p:
            r = max(ra, rb) * y + p_; k = [slice(*np.searchsorted(ek[i], (min(a[i], c[i]) - r[i], max(a[i], c[i]) + r[i]))) for i in range(3)]; G = np.stack(np.meshgrid(*[ek[i][k[i]] for i in range(3)], indexing='ij'), -1)
            if not G.size: continue
            ekle(d, tuple(k), b, kapsul(G.reshape(-1, 3), a, c, ra, rb, y).reshape(G.shape[:3]))
            for i in range(3): U[i] = [min(U[i][0], k[i].start), max(U[i][1], k[i].stop)]
        k = tuple(slice(*u) for u in U); q = d[k]
        if b.kes:
            m = np.nonzero(q < .049); X = [ek[i][k[i]][m[i]] for i in range(3)]; v = q[m]
            for f in b.kes: v = np.maximum(v, f(*X))
            q[m] = v
        D[k] = np.minimum(D[k], q)
    return D

def insan(o):
    """Ölçüler: o['w'] omuz, bel, kalça, göğüs derinliği ve uzuv kalınlığı çarpanları. Kemik yerlerini ve kabukları verir"""
    om, be, ka, gd, uz = o.get('w', (1, 1, 1, 1, 1)); kadin = o.get('kadin'); B = {}
    def K(ad, renk=None, k=.02): return B.setdefault(ad, Kabuk(ad, srgb(renk or o.get(ad, 'ff00ff')), k))
    om_ = .176 * om
    E = dict(Kalca=(0, 0, .95), Govde=(0, -.01, 1.04), Bas=(0, -.012, 1.53), Bacak=(.09 * ka, 0, .92), Baldir=(.096, .004, .5), Ayak=(.1, -.022, .085), Kol=(om_, -.012, 1.43), Onkol=(om_ + .088, -.024, 1.147), El=(om_ + .156, .004, .905))
    kol, dir_, bil = (np.array(E[q]) for q in ('Kol', 'Onkol', 'El')); ara = lambda a, b, t, dx=0, dy=0: tuple(np.array(a) + (np.array(b) - np.array(a)) * t + (dx, dy, 0))
    # ---- Ten: kollar, eller, bacaklar, boyun, baş
    T = K('ten', k=.018)
    T.cift(kol, dir_, .046 * uz, .036 * uz, g='k').cift(ara(kol, dir_, .35, 0, .012), ara(kol, dir_, .75, 0, .01), .036 * uz, .03 * uz, g='k')
    T.cift(dir_, bil, .035 * uz, .0245, (1, 1.05, 1), 'k').cift(ara(dir_, bil, .12, .008), ara(dir_, bil, .5, .003), .034 * uz, .026, g='k')
    el = K('el', o.get('ten'), .008); y0 = (bil - dir_) / np.linalg.norm(bil - dir_); yan = np.array((0, 1, 0.)); nor = np.cross(yan, y0)
    N = lambda u, v, w=0: bil + y0 * u + yan * v + nor * w
    el.cift(N(-.02, 0), N(.02, .002), .0245, .027, (.8, 1, 1), 'k').cift(N(.03, .0), N(.085, .004), .032, .036, (.42, 1.08, 1), 'k')
    for i, L in enumerate((.058, .072, .078, .068)): v = -.028 + .0205 * i; el.cift(N(.09, v), N(.09 + L * .55, v * 1.02, .006), .0098, .0092, g='k').cift(N(.09 + L * .55, v * 1.02, .006), N(.09 + L * .95, v * .98, .026), .0092, .0078, g='k')
    el.cift(N(.03, .028), N(.065, .05, .008), .0135, .011, g='k').cift(N(.065, .05, .008), N(.1, .056, .02), .011, .0085, g='k')
    T.cift((.088 * ka, .0, .9), (.096, .006, .52), .083 * uz, .053 * uz, g='b').cift((.1, .028, .78), (.1, .026, .62), .055 * uz, .045 * uz, g='b').cift((.092, -.03, .75), (.092, -.026, .6), .055 * uz, .036 * uz, g='b')
    T.ciftyum((.097, .026, .5), (.036, .032, .042), 'b').cift((.097, .006, .5), (.1, -.018, .1), .046 * uz, .033, g='b').cift((.106, -.032, .39), (.104, -.036, .3), .043 * uz, .033 * uz, g='b').cift((.09, -.032, .37), (.094, -.032, .28), .038 * uz, .03 * uz, g='b')
    bs = .93 if kadin else 1; by = .046 if kadin else .055 * o.get('boyun', 1)
    T.kap((0, -.022, 1.44), (0, -.012, 1.6), by * 1.1, by * .97, (1, 1, 1)).cift((.024, -.03, 1.535), (.12 * om, -.022, 1.452), .03, .03).kap((0, -.01, 1.40), (0, -.012, 1.44), .08, .06, (1.2, .8, 1))
    H = K('yuz', o.get('ten'), .013); h = 'h'
    H.yum((0, -.014, 1.716), (.0735 * bs, .094, .088), h).yum((0, .022, 1.655), (.055 * (bs - .03 * bool(kadin)), .066, .07), h)
    cg = .009 if kadin else .017; H.kap((-cg, .068, 1.5955 if kadin else 1.594), (cg, .068, 1.5955 if kadin else 1.594), .0185, .0185, g=h).cift((.0465 * bs, .008, 1.638), (.021 if not kadin else .015, .06, 1.599), .018 if not kadin else .0145, .017 if not kadin else .0155, g=h)  # çene
    H.ciftyum((.0415 * bs, .0515, 1.664), (.02, .022, .018) if not kadin else (.021, .0235, .02), h)
    if kadin: H.ciftyum((.034 * bs, .05, 1.636), (.0245, .0255, .026), h).cift((.046, .066, 1.7125), (.014, .0835, 1.7105), .0095, .0105, g=h)  # elmacık, kaş kemiği
    H.kap((0, .083, 1.708), (0, .1085 if kadin else .111, 1.6665), .0068, .0098, g=h).cift((.0105, .098, 1.661), (.0085, .1, 1.663), .0078, .0078, g=h)  # burun
    H.cift((.0165, .0835, 1.6345), (.004, .0915, 1.6365), .0052, .0065 if kadin else .0055, g=h).cift((.0135, .0845, 1.6255), (0, .0905, 1.6245), .0058, .0075, g=h)  # dudaklar
    G = K('goz', 'd9d4cc', .001); G.ciftyum((.0315, .0715, 1.6925), (.0145, .0135, .0118), h)
    if not o.get('ortu'):
        ku = K('kulak', o.get('ten'), .006)
        for q in (-1, 1): ku.kap((q * .0765 * bs, -.012, 1.697), (q * .073 * bs, -.004, 1.664), .0165, .0105, (.42, 1, 1), h)
    giysi(o, K, E, ara, kol, dir_, bil, om, be, ka, gd, uz, kadin); sac(o, K, kadin, bs)
    return E, list(B.values())

def giysi(o, K, E, ara, kol, dir_, bil, om, be, ka, gd, uz, kadin):
    bol = o.get('bol', 0); U = K('ust', k=.035); b = bol
    # Gövde: göğüs kafesi, bel, omuz, kürek; kumaş payı bol ile artar
    U.kap((0, -.012, 1.33), (0, -.008, 1.24), .118 + b, .113 + b, (1.3 * om, .93 * gd, 1)).kap((0, -.004, 1.2), (0, .0, 1.05), .108 + b, .109 * be + b, (1.27 * be, .92 * gd, 1)).kap((0, -.004, 1.02), (0, -.008, .9), .114 * be + b, .122 * ka + b, (1.27, .94, 1))
    U.cift((.02, -.026, 1.462), (kol[0] - .012, -.014, 1.427), .042, .05 + b * .5).cift((.045, -.03, 1.5), (.13 * om, -.02, 1.45), .02 + b * .4, .036 + b * .5).cift((.07, -.05, 1.36), (.08, -.045, 1.24), .062 + b, .055 + b).kap((0, -.018, 1.44), (0, -.018, 1.47), .078, .066, (1.12, .95, 1))
    U.ciftyum((.07 * ka, -.048, .925), (.086 * ka, .083 + b, .09))
    if kadin: U.ciftyum((.062, .066 * gd, 1.29), (.06, .052, .058))
    else: U.ciftyum((.07, .055, 1.325), (.075, .042, .055))
    if o.get('gobek'): U.yum((0, .05, 1.1), (.13, .1 * o['gobek'], .13))
    # Kollar
    kisa = o.get('kisa'); kr = (.058 + b * .6) * uz; bb = b * .6
    if kisa:
        U.cift(kol, ara(kol, dir_, .95), kr + .004, .058 * uz + bb, g='k'); y = (dir_ - kol) / np.linalg.norm(dir_ - kol); q0 = kol @ y + .195
        U.kes.append(lambda x, y_, z: np.where(abs(x) > .15, abs(x) * y[0] + y_ * y[1] + z * y[2] - q0, -1))
    else:
        U.cift(kol, dir_, kr, .047 * uz + bb, g='k').cift(dir_, ara(dir_, bil, .97), .047 * uz + bb, .034 + bb * .55, g='k')
        y = (bil - dir_) / np.linalg.norm(bil - dir_); q1 = bil @ y - .004; U.kes.append(lambda x, y_, z: np.where(abs(x) > .2, abs(x) * y[0] + y_ * y[1] + z * y[2] - q1, -1))
        K('manset', o.get('manset', o['ust']), .004).cift(ara(dir_, bil, .84), ara(dir_, bil, .985), .036 + bb * .35, .034 + bb * .3, g='k')
    et = o.get('etekucu', .93); U.kes.append(lambda x, y, z: np.where(abs(x) < E['Onkol'][0] - .06, et + .012 * np.cos(x * 9) * (y > 0) - z, -1))
    U.kes.append(lambda x, y, z: np.where((abs(x) < .075) & (not o.get('kapuson')), z - 1.497 - .1 * np.clip(-y - .02, 0, .08) + .3 * np.clip(y + .02, 0, .12), -1))  # yaka ağzı
    # Alt
    A = K('alt', k=.03); r = o.get('paca', .058)
    A.kap((0, -.004, 1.0), (0, -.008, .93), .108 * be, .118 * ka, (1.27, .92, 1)).ciftyum((.07 * ka, -.05, .915), (.082 * ka, .078, .088)).kap((0, 0, .9), (0, -.005, .87), .1, .075, (1.2, 1, 1))
    if o.get('salvar'):  # ağı düşük, bileği büzgülü
        A.cift((.085, 0, .9), (.125, .0, .6), .098, .118, g='b').cift((.125, 0, .6), (.122, -.008, .3), .118, .1, g='b').cift((.122, -.008, .3), (.104, -.016, .13), .1, .05, g='b').kap((0, 0, .86), (0, .0, .62), .12, .075, (1.1, 1.05, 1)); A.k = .05
        K('buzgu', o['alt'], .004).cift((.103, -.018, .165), (.102, -.019, .125), .05, .046, g='b')
    elif o.get('sort'):
        A.cift((.088 * ka, 0, .9), (.108, .002, .5), .1, .1, g='b'); A.kes.append(lambda x, y, z: .575 - z + .1 * (abs(x) - .1))
        C = K('corap', k=.012); C.cift((.097, .006, .47), (.1, -.018, .08), .051, .038, g='b').cift((.106, -.032, .39), (.104, -.036, .3), .048, .038, g='b').cift((.09, -.032, .37), (.094, -.032, .28), .043, .035, g='b'); C.kes.append(lambda x, y, z: z - .435)
        K('corapag', 'dedad0', .004).cift((.099, -.004, .437), (.099, -.0045, .425), .056, .056, g='b')
    else:
        A.cift((.088 * ka, 0, .9), (.097, .006, .5), .091 * uz, .064 * uz, g='b').cift((.097, .004, .5), (.101, -.014, .12), .064 * uz, r, g='b').cift((.097, -.03, .8), (.095, -.024, .62), .066 * uz, .05 * uz, g='b').cift((.1, .028, .8), (.1, .026, .6), .067 * uz, .057 * uz, g='b').cift((.102, -.028, .38), (.102, -.026, .28), .052, .048, g='b')
        A.kes.append(lambda x, y, z: .062 - .25 * np.clip(y, 0, .1) - z)
    A.kes.append(lambda x, y, z: z - (1.0 if not o.get('salvar') else 1.03))
    # Ayakkabı: taban ve saya
    q = 'b'; K('taban', k=.01).cift((.1, -.05, .035), (.106, .13, .035), .04, .0435, (1, 1, 1), q).cift((.1, -.05, .03), (.104, .08, .03), .041, .047, (1, 1, 1), q); th = o.get('tabanh', .03); B_ = K('taban'); B_.kes += [lambda x, y, z: z - th - .012 * np.clip(-y / .08, 0, 1), lambda x, y, z: .001 + .35 * np.clip(y - .11, 0, 1) - z]
    Y = K('ayak', k=.02); Y.cift((.1, -.05, .055), (.1, -.035, .085 if not o.get('mest') else .06), .038, .037, (1, 1, 1), q).cift((.101, .0, .075), (.106, .12, .042), .04, .033, (1.02, 1, 1), q).cift((.101, .06, .045), (.107, .135, .036), .042, .036, (1.03, 1, 1), q); ub = .108 if not o.get('mest') else .075
    Y.kes += [lambda x, y, z: z - ub - .25 * np.clip(y - .01, 0, .05), lambda x, y, z: .018 - z]
    if not o.get('mest') and not o.get('sort'): K('dil', o['ayak'], .006).cift((.101, .018, .112), (.103, .055, .088), .02, .018, (1.1, .5, 1), q)
    # Üstlükler
    if o.get('yelek'):
        V = K('yelek', k=.035); c = b + .011
        V.kap((0, -.012, 1.33), (0, -.008, 1.24), .118 + c, .113 + c, (1.28 * om, .93 * gd, 1)).kap((0, -.004, 1.2), (0, .0, 1.05), .108 + c, .109 * be + c, (1.26 * be, .92 * gd, 1)).kap((0, -.004, 1.02), (0, -.008, .9), .114 * be + c, .122 * ka + c, (1.27, .94, 1)).cift((.03, -.02, 1.44), (.115 * om, -.014, 1.438), .058, .058).cift((.07, -.05, 1.36), (.08, -.045, 1.24), .062 + c, .055 + c)
        V.ciftyum((.07 * ka, -.048, .925), (.094 * ka, .092 + b, .095))
        if kadin: V.ciftyum((.062, .068 * gd, 1.29), (.064, .056, .062))
        else: V.ciftyum((.07, .055, 1.325), (.086, .054, .066))
        if o.get('gobek'): V.yum((0, .05, 1.1), (.138, .108 * o['gobek'], .138))
        ye = o.get('yelekucu', .96); ac = o.get('yelekac', (.02, .28))
        V.kes += [lambda x, y, z: ye - z, lambda x, y, z: np.where(y > 0, ac[0] + ac[1] * np.clip(z - 1.02, 0, .5) - abs(x), -1), lambda x, y, z: z - 1.49 + .3 * np.clip(y, 0, .1), lambda x, y, z: abs(x) - .165 * om - .05 * np.clip(1.25 - z, 0, .3) * 2]
    if o.get('kusak'):
        k_ = K('kusak', k=.004)
        for i in range(4): k_.kap((0, .004, .985 + i * .021), (0, .004, .988 + i * .021), .117 * be + b + (.012 if not o.get('gobek') else .022), .117 * be + b + (.012 if not o.get('gobek') else .022), (1.27, .95 * (1.05 if o.get('gobek') else 1), .1))
    if o.get('kapuson'):
        for i, (yy, zz, rr) in enumerate(((-.075, 1.485, .042), (-.105, 1.44, .046), (-.11, 1.39, .036))): K('kapus', o['ust'], .022).kap((-.06 + i * .012, yy - .012, zz), (.06 - i * .012, yy - .012, zz), rr, rr)
        B2 = K('kapus').cift((.066, -.07, 1.497), (.07, .0, 1.5), .033, .027).cift((.07, .0, 1.5), (.038, .072, 1.468), .027, .018).cift((.038, .072, 1.468), (.012, .088, 1.44), .018, .012)
        for z_ in (1.515, 1.49): B2.kap((-.05, -.085, z_), (.05, -.085, z_), .02, .02)
        K('ip', 'cfcabd', .002).cift((.026, .1, 1.452), (.03, .124, 1.4), .0042, .0042).cift((.03, .124, 1.4), (.033, .1295, 1.33), .0042, .0042)
        K('cep', o['ust'], .01).kap((-.055, .098, 1.045), (.055, .098, 1.045), .04, .04, (1, .55, 1.25))
    if o.get('yaka'):  # gömlek yakası
        y_ = K('yaka', o['yaka'], .005); y_.k = .012; y_.cift((.0, -.082, 1.512), (.066, -.035, 1.507), .012, .012, (1, 1, 2)).cift((.066, -.035, 1.507), (.054, .04, 1.487), .012, .012, (1, 1, 2)).cift((.054, .04, 1.487), (.04, .083, 1.452), .013, .015, (1.2, .7, 1.7)).cift((.054, .045, 1.478), (.062, .085, 1.43), .013, .007, (1.2, .7, 1.5))
    if o.get('posu'):  # boyna dolanmış poşu
        p = K('posu', k=.014)
        for i in range(12):
            a, c = i * math.pi / 6, (i + 1) * math.pi / 6; f = lambda t: (math.sin(t) * .088, math.cos(t) * .078 - .012, 1.503 - .03 * math.cos(t)); p.kap(f(a), f(c), .031, .031)
        p.kap((-.02, .075, 1.45), (-.035, .125, 1.33), .032, .042, (1.1, .5, 1)).kap((.02, .078, 1.45), (.03, .125, 1.36), .03, .038, (1.1, .5, 1))

def sac(o, K, kadin, bs):
    h = 'h'
    if o.get('ortu'):  # tülbent: alnı ve boynu sarar, ucu omuza iner
        R = K('ortu', k=.03); R.yum((0, -.02, 1.722), (.086, .106, .098), h).kap((0, -.02, 1.68), (0, -.035, 1.6), .085, .072, (1, 1.12, 1), h).kap((0, -.03, 1.58), (0, -.03, 1.49), .072, .1, (1.15, .92, 1)).kap((0, -.05, 1.5), (0, -.09, 1.38), .1, .05, (1.25, .6, 1)).cift((.05, .035, 1.6), (.02, .062, 1.565), .02, .022, g=h).kap((0, .055, 1.55), (.015, .09, 1.485), .034, .034, (1.2, .5, 1))
        yz = lambda x, y, z: np.where(y > .0, .0 + np.sqrt(np.clip(1 - ((x) / .066) ** 2, 0, 1)) * 0 + np.minimum.reduce([(.0605 - abs(x)) * 1.0, (1.748 - z), (z - 1.578), (y - .012) * 1.6]), -1)
        R.kes.append(yz); K('sacalin', o['sac'], .004).cift((.0, .066, 1.752), (.05, .04, 1.737), .0125, .0125, g=h); return
    if o.get('kasket'):
        R = K('sac', k=.012); R.yum((0, -.022, 1.702), (.0785, .094, .08), h); R.kes += [lambda x, y, z: np.interp(y, [-.13, -.06, -.02, .012, .02], [1.622, 1.63, 1.645, 1.655, 1.85]) - z]
        k = K('kasket', k=.02); k.yum((0, -.004, 1.785), (.105, .125, .036), h).kap((0, -.02, 1.765), (0, -.02, 1.775), .086, .092, (1, 1.13, 1), h); k.kes.append(lambda x, y, z: 1.742 - .1 * y - z)
        K('siper', o['kasket'], .006).kap((-.042, .098, 1.744), (.042, .098, 1.744), .044, .044, (1, 1.05, .16), h); return
    R = K('sac', k=.014)
    if kadin:  # ortadan ayrık, arkada at kuyruğu
        R.yum((0, -.02, 1.722), (.083 * bs, .1, .092), h).cift((.02, .045, 1.778), (.062, .032, 1.735), .02, .018, g=h).cift((.062, .032, 1.735), (.071, .012, 1.69), .014, .008, g=h); R.k = .03
        R.kes.append(lambda x, y, z: np.interp(y, [-.13, -.07, -.02, .01, .03, .055, .08, .12], [1.65, 1.64, 1.655, 1.66, 1.672, 1.715, 1.752, 1.76]) - .25 * np.clip(abs(x) - .02, 0, .05) - z)
        R.kap((0, -.1, 1.752), (0, -.128, 1.748), .03, .022, g=h); K('toka', '2b2b30', .004).kap((0, -.126, 1.748), (0, -.133, 1.746), .0265, .0265, g=h)
        q = K('kuyruk', o['sac'], .012); L = [((0, -.135, 1.746), .022), ((0, -.172, 1.725), .036), ((.004, -.188, 1.66), .04), ((.006, -.184, 1.58), .036), ((.002, -.178, 1.5), .026), ((0, -.182, 1.43), .008)]
        for (a, r), (c, s) in zip(L, L[1:]): q.kap(a, c, r, s, (1.05, .85, 1), 'q')
    else:  # yanları kısa, üstü taralı
        R.k = .034
        R.yum((0, -.02, 1.715), (.0792, .0975, .0905), h).yum((0, .008, 1.784), (.062, .082, .034), h).kap((-.03, .055, 1.786), (.036, .05, 1.794), .024, .027, g=h).kap((.03, -.03, 1.795), (-.03, -.03, 1.793), .03, .028, g=h)
        R.kes.append(lambda x, y, z: np.interp(y, [-.13, -.07, -.03, -.005, .012, .03, .05, .075, .12], [1.63, 1.632, 1.652, 1.655, 1.668, 1.712, 1.735, 1.7585, 1.766]) - z + .003 * np.sin(x * 210))

# ------------------------------------------------------------------ Boya
def boya(o, B, P, i, C):
    ad = np.array([b.ad for b in B]); r = ad[i]; x, y, z = P.T; ax = abs(x); IS = lambda *q: np.isin(r, q); on = y > .0
    def sur(m, renk, a=1.): C[m] = C[m] * (1 - a) + srgb(renk) * a if np.isscalar(a) else C[m] * (1 - a[m, None]) + srgb(renk) * a[m, None]
    yz = IS('yuz', 'goz'); s = o['sac']
    # Yüz
    sir = np.exp(-(np.hypot(ax - .045, z - 1.66) / .022) ** 2) * on; C[yz | IS('ten', 'kulak', 'el')] *= np.array((1.0, .97, .95)); C[yz, 0] *= (1 + .055 * sir)[yz]; C[yz, 1] *= (1 - .04 * sir)[yz]; C[yz] *= (1 - .1 * np.exp(-((z - 1.69) / .014) ** 2) * np.exp(-((ax - .032) / .02) ** 2) * (y > .05))[yz, None]
    u, v = ax - .0315, z - 1.6915; goz = yz & (y > .05); C[r == 'goz'] = srgb(o['ten']) * .93; acik = (.0066 if o.get('kadin') and not o.get('kirisik') else .0054) * np.sqrt(np.clip(1 - (u / .0152) ** 2, 0, 1)); ic = goz & (abs(v) < acik); sur(ic, 'ddd8d0'); d = np.hypot(u + .0006, v - .0004)
    sur(ic & (d < .0058), o.get('gozr', '3c2616')); sur(ic & (d < .0028), '080605'); sur(ic & (np.hypot(x - .0315 * np.sign(x) - .0018, v - .0022) < .0011), 'ffffff')
    sur(goz & ~ic & (abs(v - acik) < .0021 + .0008 * bool(o.get('kadin'))) & (abs(u) < .0165) & (v > 0), '1c120e', .9); sur(goz & ~ic & (abs(v + acik) < .0012) & (abs(u) < .0145) & (v < 0), '5a3a2c', .5); sur(goz & (abs(v - acik * 1.0 - .0062) < .0011) & (abs(u) < .015) & (v > 0), '5a3a2c', .35)
    kk = .0038 if o.get('kadin') else .0052; e = 1.7135 - 9 * (ax - .031) ** 2 + .05 * (ax - .03); sur(yz & (y > .04) & (abs(z - e) < kk * (1.25 - (ax - .012) / .055)) & (ax > .0125) & (ax < .0525), o.get('kas', s), .82)
    ds = z - 1.6303 + .8 * ax ** 2 * 4; ud = .0088 * np.clip(1 - (ax / .0235) ** 2, 0, 1); dud = yz & (y > .06) & (ds < ud * .8) & (ds > -ud) ; sur(dud, o.get('dudak', '8f4d42'), .62); sur(yz & (y > .06) & (abs(ds) < .0013) & (ax < .0225), '4a241d', .8)
    sur(yz & (y > .09) & (np.hypot(ax - .0062, z - 1.6562) < .0032), '4a2a1e', .7)
    gr = .5 + .5 * dalga(P, (900, 900, 700))
    if o.get('sakal'): a = np.clip((1.668 - z) / .02, 0, 1) * np.clip((z - 1.56) / .01, 0, 1) * np.clip((ax * .5 + .055 - abs(z - 1.6)) / .01, 0, 1) * (~dud) * np.where((ax < .024) & (z > 1.612) & (z < 1.622), .5, 1); ust_ = 1.628 + .9 * np.clip(ax - .024, 0, .06) + .012 * (ax < .03); a = np.clip((ust_ - z) / .014, 0, 1) * np.clip((z - 1.555) / .02, 0, 1) * (~dud) * np.where((ax < .012) & (z > 1.612) & (z < 1.624), .75, 1); a[(z > 1.633) & (ax < .036)] = (.75 * np.clip((1.652 - ax * .25 - z) / .006, 0, 1))[(z > 1.633) & (ax < .036)]; m = (yz | IS('ten')) & (y > -.012) & (z > 1.55); sur(m, s, a * o['sakal'] * (.62 + .38 * gr))
    if o.get('biyik'): m = yz & (y > .055) & (z > 1.633) & (z < 1.6545 - ax * .28) & (ax < .036) & (z > 1.6385 - ax * .25); sur(m, o.get('biyikr', s), .92)
    if o.get('kirisik'):
        for t in (1.731, 1.739, 1.747): C[yz & (y > .05) & (abs(z - t - .0012 * np.sin(x * 110)) < .0009) & (ax < .042)] *= .76
        C[yz & on & (abs(ax - .0225 - (1.655 - z) * .42) < .0011) & (abs(z - 1.641) < .015)] *= .7
        for t in (-.004, .0, .004): C[yz & on & (abs(z - 1.6915 - t * 1.6 - t * (ax - .05) * 60) < .0007) & (ax > .0495) & (ax < .062)] *= .74
    if o.get('gozluk'): dg = np.hypot(u * .92, v + .002); C[yz & (y > .04) & (abs(dg - .021) < .0016)] = srgb('2a2523'); C[yz & (y > .05) & (abs(z - 1.695) < .0014) & (ax < .0105)] = srgb('2a2523')
    # Saç telleri
    tel = IS('sac', 'kuyruk', 'sacalin'); C[tel] *= (1 + .3 * np.sin(x * 420 + 5 * np.sin(z * 35 + y * 22)) + .2 * np.sin(x * 930 + z * 90) + .12 * np.sin((y + z) * 60))[tel, None]
    if o.get('kasket'): m = IS('kasket', 'siper'); C[m] *= (1 + .12 * np.sign(np.sin(x * 260 + z * 260)) * np.sign(np.sin(x * 260 - z * 260 + y * 200)))[m, None]
    # Kumaş: kıvrım gölgesi eklemlerde, dikişler
    kum = IS('kapus', 'ust', 'alt', 'yelek', 'ortu', 'manset', 'posu', 'buzgu', 'kusak', 'cep'); hi = lambda q, w: np.exp(-((z - q) / w) ** 2)
    ekl = hi(1.15, .07) * (ax > .2) + hi(.5, .07) * (ax < .22) + .9 * hi(.93, .05) * (ax < .2) + .8 * hi(.13, .06) * (ax < .22) + .7 * hi(1.0, .06) * (ax < .19) + .8 * hi(1.38, .05) * (ax > .12)
    C[kum] *= (1 + dalga(P, (11, 11, 75)) * (.06 + .19 * ekl) + dalga(P, (34, 30, 28)) * .045 + dalga(P, (800, 800, 820)) * .04)[kum, None]
    ust, alt = IS('ust', 'manset'), r == 'alt'; et = o.get('etekucu', .93)
    C[ust & (ax < .2) & (abs(z - et - .022 - .012 * np.cos(x * 9) * on) < .0016)] *= .6
    kot = o.get('kot')
    if kot:
        sol = np.exp(-(((z - .7) / .13) ** 2 + ((ax - .1) / .035) ** 2)) * (y > .02) + .8 * np.exp(-((z - .5) / .04) ** 2) * (y > .02) + .5 * np.exp(-(((z - .87) / .06) ** 2)) * (y < -.05); C[alt] *= (1 + .5 * sol * (.75 + .25 * dalga(P, (30, 30, 180))))[alt, None]
        C[alt & (abs(ax - .183 - .02 * (z - .5) * 0) < .0015) & (abs(y) < .03)] *= .6
        for q in (-1, 1): C[alt & on & (abs(x - q * (.075 + (z - .86) * -.5)) < .0018) & (z > .86) & (z < .93)] *= .55
        m = alt & (y < -.05) & (abs(ax - .075) < .052) & (z > .845) & (z < .955); dk = np.minimum(np.minimum(.052 - abs(ax - .075), z - .845), .955 - z); sur(m & (dk < .0022), 'a5814e', .7)
        C[alt & on & (ax < .0018) & (z > .84)] *= .55
    if o.get('kemer'): sur(IS('alt') & (z > .965), o['kemer'])
    if o.get('no'):  # kırmızı beyaz çubuklu forma, sırtında 72
        g_ = ust & (ax < .19) & (z > et - .05); cb = np.where(np.sin(x * math.pi / .032 + math.pi / 2) > 0, 1, 0); sur(ust & (cb == 0) & (ax < .143), 'e2ddd2')
        pn = ust & (y < -.02) & (ax < .108) & (z > 1.13) & (z < 1.375); sur(pn, o['ust'])
        d = np.minimum(*[cizgi(x, z, [(m + (a - .5) * .072, 1.165 + b * .165) for a, b in RAKAM[n]]) for m, n in ((-.05, 7), (.05, 2))]); q = ust & (y < -.02); sur(q & (d < .0125), 'ece8de')
        d = np.minimum(*[cizgi(-x, z, [(m + (a - .5) * .024, 1.3 + b * .045) for a, b in RAKAM[n]]) for m, n in ((.055, 7), (.09, 2))]); q = ust & on; sur(q & (d < .0095), o['ust']); sur(q & (d < .0048), 'ece8de')
        sur(ust & (ax > .2) & (abs(np.hypot(ax - .176, z - 1.43) - .182) < .006), 'e2ddd2'); sur(alt & (abs(y) < .016) & (ax > .15), o['ust']); sur(ust & (z > 1.476), o['ust'])
        d = np.minimum(*[cizgi(-x, z, [(.115 + m + (a - .5) * .02, .63 + b * .04) for a, b in RAKAM[n]]) for m, n in ((-.015, 7), (.015, 2))]); sur(alt & on & (d < .004), o['ust'])
        sur(IS('corap') & (abs(z - .39) < .008), 'dedad0')
    if o.get('gomlek'):
        m = ust & on; C[m & (ax < .0014) & (z < 1.44)] *= .55; sur(m & (ax < .0052) & ((z * 10.5) % 1 < .11) & (z < 1.44), 'e4e0d5'); m = ust; C[m & ((x * 62) % 1 < .12)] *= .86
    if o.get('yelek'):
        V = r == 'yelek'; ye = o.get('yelekucu', .96); C[V & (abs(z - ye - .012) < .0014)] *= .5
        if o.get('orgu'): C[V] *= (1 + .2 * np.sin(z * 520) * np.sign(np.sin(x * 260 + y * 170)))[V, None]
        else: C[V & on & (abs(ax - .095) < .036) & (abs(z - 1.1) < .0035)] *= .45; C[V & on & (abs(ax - .1) < .028) & (abs(z - 1.29) < .0028)] *= .5
        a = o.get('yelekac', (.02, .28)); m = V & on & (ax - a[0] - a[1] * np.clip(z - 1.02, 0, .5) < .012); C[m] *= .8
        if o.get('dugme'): m = V & (x > 0) & on & (((z * 13) % 1) < .13) & (abs(ax - a[0] - a[1] * np.clip(z - 1.02, 0, .5) - .012) < .006) & (z < 1.3); sur(m, o['dugme'])
    if o.get('ceket'):  # kot ceket: önü açık, içi tişört
        a = .035 + np.clip(z - 1.0, 0, 1) * .05; ici = ust & on & (ax < a) & (z > et); sur(ici, o['ceket']); C[ust & on & (abs(ax - a - .004) < .004)] *= .7; m = ust & on & (ax > a)
        for t in (1.335, 1.33): C[m & (abs(z - t) < .0011) & (ax < .16)] *= .6
        sur(m & (abs(ax - .1) < .034) & (abs(z - 1.302) < .032) & (np.minimum(.034 - abs(ax - .1), .032 - abs(z - 1.302)) < .0018), 'a5814e', .55); C[ust & (y < -.02) & (abs(ax - .06 - (z - 1.0) * .06) < .0012) & (z < 1.33)] *= .6; C[ust & (y < -.02) & (abs(z - 1.335) < .0012)] *= .6; sur(ust & on & (abs(ax - a - .014) < .0045) & ((z * 11) % 1 < .09), 'b08d56'); C[m | ust & ~on] *= (1 + .1 * dalga(P, (60, 60, 300)))[m | ust & ~on, None]
    if o.get('kapuson'):
        C[ust & on & (ax < .0016) & (z > 1.1) & False] *= .6; m = r == 'cep'; C[m] *= .97; q = ust & (ax < .2) & (z < et + .045); C[q] *= (1 + .16 * np.sign(np.sin(x * 420)))[q, None]; q = r == 'manset'; C[q] *= (1 + .16 * np.sign(np.sin((x - y) * 420)))[q, None]
    if o.get('cicek'):
        m = IS('alt', 'buzgu'); uu = np.arctan2(y, x - np.sign(x) * .11 * (z < .75)) * .12; k_ = .036; ii, jj = np.floor(uu / k_), np.floor(z / k_); hh = np.sin(ii * 12.99 + jj * 78.23) * 43758.5; hh -= np.floor(hh); a = (ii + .3 + .4 * hh) * k_ - uu; b = (jj + .3 + .4 * ((hh * 7) % 1)) * k_ - z; d = np.hypot(a, b); t = np.arctan2(b, a)
        q = m & (d < .0088 + .003 * np.cos(t * 5)); C[q] = np.where((hh[q] > .5)[:, None], srgb(o['cicek']), srgb('9a9382')); sur(m & (d < .003), 'c2a65a'); sur(m & (abs(np.hypot(a - .013, b + .006) - .003) < .0018), '5c6b4c')
    if o.get('ortu'):  # oyalı kenar, seyrek desen
        m = r == 'ortu'; q = m & (np.sin(x * 190) * np.sin(z * 190 + y * 90) > .93); sur(q, o.get('oya', '7d3b46'), .8); ke = m & (y > .02) & (z > 1.6) & ((abs(ax - .0615) < .0045) | (abs(z - 1.7495) < .0045)); sur(ke & (np.sin(z * 700 + x * 700) > -.2), o.get('oya', '7d3b46'), .85)
    if o.get('posu'): m = r == 'posu'; q = m & ((np.sin((x + y) * 330) * np.sin((z + y * .5) * 330)) > .12); sur(q, o['posur'], .85)
    if o.get('kusak'): m = r == 'kusak'; C[m & (np.sin(ax * 160 + z * 30) > .82)] *= .7
    m = r == 'ayak'
    if not o.get('mest'):  # bağcık, dikiş
        sur(m & (abs(ax - .102) < .021) & (((y * 1.0 + z * .4) * 62) % 1 < .3) & (y > .03) & (y < .088) & (z > .05), o.get('bag', 'e6e2d8')); C[m & (abs(y - .1 + abs(ax - .104) * .35) < .0013)] *= .55; C[m & (abs(y + .045) < .0013) & (z > .03)] *= .55
        if o.get('serit'): sur(m & (abs(((y + z * .8) * 45) % 1 - .5) < .13) & (abs(ax - .102) > .026) & (y > -.01) & (y < .075) & (z < .085), o['serit'])
    m = r == 'taban'; C[m & (abs(z - .017) < .0018)] *= .6

def uret(ad, o):
    n = 512 if TASLAK else 1024; h = .0095 if TASLAK else .0058; hedef = 9000 if TASLAK else 15000
    E, B = insan(o); lo, hi = np.array((-.47, -.27, -.012)), np.array((.47, .24, 1.85)); s = [int(math.ceil((hi[i] - lo[i]) / h)) + 1 for i in range(3)]
    V, F = yuzey(izgara(B, lo, s, h).astype(float), lo, h)
    me = bpy.data.meshes.new(ad); me.from_pydata(V.tolist(), [], F.tolist()); me.validate(); ob = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    # Kopuk kırıntıları at
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    q = ob.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 2; bpy.ops.object.modifier_apply(modifier='s')
    # Kumaş kıvrımı: eklemlerde belirgin
    V = np.array([v.co for v in me.vertices]); N = np.array([v.normal for v in me.vertices]); i = alan(B, V)[1]; kv = np.array([dict(ust=1, kapus=.7, alt=1, yelek=.5, ortu=.7, posu=1.2, buzgu=1.5, manset=.5).get(b.ad, 0) for b in B])[i] * (1 + .7 * bool(o.get('salvar')) * (V[:, 2] < .9)); z, ax = V[:, 2], abs(V[:, 0])
    ekl = np.exp(-((z - 1.15) / .08) ** 2) * (ax > .2) + np.exp(-((z - .49) / .08) ** 2) * (ax < .22) + np.exp(-((z - .14) / .07) ** 2) * (ax < .22) + .7 * np.exp(-((z - .99) / .07) ** 2) * (ax < .19)
    V += N * ((dalga(V, (12, 12, 72)) * (.0016 + .0055 * ekl) + dalga(V, (30, 26, 24)) * .0017) * kv)[:, None]; me.vertices.foreach_set('co', V.ravel()); me.update()
    # Yüz ve el ayrıntısı sadeleşmede korunur
    vg = ob.vertex_groups.new(name='koru'); a = 1 - .85 * ((z > 1.57) & (V[:, 1] > .02) & (ax < .07)) - .5 * ((z > 1.57) & ~((V[:, 1] > .02) & (ax < .07))) - .6 * ((ax > .3) & (z < .93)); [vg.add(np.nonzero(abs(a - t) < .01)[0].tolist(), float(t), 'REPLACE') for t in np.unique(a.round(2))]
    q = ob.modifiers.new('d', 'DECIMATE'); q.ratio = min(1, hedef / (len(me.polygons) * 2)); q.vertex_group = 'koru'; q.vertex_group_factor = .6; bpy.ops.object.modifier_apply(modifier='d'); ob.vertex_groups.clear()
    for p in me.polygons: p.use_smooth = True
    # Doku yüzleri: baş daha çok yer alır
    me.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
    U = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2); L = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', L); Z = np.array([v.co for v in me.vertices])
    for p in me.polygons:
        if p.center.z > 1.57 and p.center.y > -.01 and abs(p.center.x) < .085: U[list(p.loop_indices)] *= 2.1; 
    me.uv_layers[0].data.foreach_set('uv', U.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
    m = bpy.data.materials.new('kisi'); m.use_nodes = True; me.materials.append(m); T = m.node_tree; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.bake.margin = 5; sc.render.bake.normal_space = 'OBJECT'; R = {}
    for tip in ('POSITION', 'NORMAL'):
        im = bpy.data.images.new(tip, n, n, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; t = T.nodes.new('ShaderNodeTexImage'); t.image = im; T.nodes.active = t; bpy.ops.object.bake(type=tip); q = np.empty(n * n * 4, np.float32); im.pixels.foreach_get(q); R[tip] = q.reshape(-1, 4)[:, :3]; T.nodes.remove(t)
    P, Nn = R['POSITION'], R['NORMAL'] * 2 - 1; dolu = np.abs(P).sum(1) > 1e-6; P, Nn = P[dolu], Nn[dolu]; i = alan(B, P, None, .06)[1]; C = np.array([b.renk for b in B])[i]; boya(o, B, P.astype(float), i, C); C *= (1 + dalga(P, (170, 170, 190)) * .025)[:, None]
    ao = np.ones(len(P))
    for t in (.012, .035, .09): ao -= np.clip(t - alan(B, P + Nn * t, None, t + .035)[0], 0, t) / t * (.2 if t < .02 else .24)
    C *= np.clip(ao, .3, 1)[:, None]; C = np.clip(C, 0, 1); C = np.where(C <= .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055)
    im = bpy.data.images.new('renk', n, n); q = np.ones((n * n, 4), np.float32); q[:, :3] = C.mean(0); q[np.nonzero(dolu)[0], :3] = C; im.pixels.foreach_set(q.ravel()); im.update(); im.pack(); t = T.nodes.new('ShaderNodeTexImage'); t.image = im; p = next(q for q in T.nodes if q.type == 'BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value = .82; T.links.new(t.outputs[0], p.inputs['Base Color'])
    kemik(ob, ad, o, E, B)

def kemik(ob, ad, o, E, B):
    ar = bpy.data.armatures.new(ad + '_kemik'); a = bpy.data.objects.new(ad + '_kemik', ar); bpy.context.scene.collection.objects.link(a); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = a; a.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    cif = dict(Bacak=('Kalca', 'Baldir'), Baldir=('Bacak', 'Ayak'), Ayak=('Baldir', (.105, .13, .03)), Kol=('Govde', 'Onkol'), Onkol=('Kol', 'El'))
    def ek(n, bas, uc, ata=None): b = ar.edit_bones.new(n); b.head = bas; b.tail = uc; b.parent = ar.edit_bones[ata] if ata else None
    ek('Kalca', E['Kalca'], (0, 0, 1.03)); ek('Govde', E['Govde'], (0, -.01, 1.45), 'Kalca'); ek('Bas', E['Bas'], (0, 0, 1.8), 'Govde')
    if any(b.ad == 'kuyruk' for b in B): ek('Kuyruk', (0, -.135, 1.746), (0, -.18, 1.45), 'Bas')
    for q, t in ((-1, 'L'), (1, 'R')):
        for n, (ata, uc) in cif.items(): u = E[uc] if isinstance(uc, str) else uc; ek(f'{n}_{t}', (q * E[n][0], *E[n][1:]), (q * u[0], *u[1:]), ata if ata in ('Kalca', 'Govde') else f'{ata}_{t}')
    bpy.ops.object.mode_set(mode='OBJECT'); V = np.array([v.co for v in ob.data.vertices]); x, y, z = V.T; W = {}
    dk = alan(B, V, 'k')[0]; dg = alan(B, V, 'gbhq')[0]; k0, d0 = np.array(E['Kol']), np.array(E['Onkol']); yon = (d0 - k0) / np.linalg.norm(d0 - k0); Q = np.stack([abs(x), y, z], 1); t = (Q - k0) @ yon
    kol = S(.5 + (dg - dk) / .035) * S((t + .035) / .1); kol = np.maximum(kol, S((abs(x) - E['Onkol'][0] + .06) / .03) * (z < 1.25) * (dk < dg)); on = S(((Q - d0) @ yon + .045) / .09)
    top = kol.copy()
    for q, t_ in ((-1, 'L'), (1, 'R')):
        yan = S(.5 + q * x / .045); k = kol * (q * x > 0); W['Onkol_' + t_] = k * on; W['Kol_' + t_] = k * (1 - on); bk = S((.975 - z + .35 * np.clip(abs(x) - .1, 0, .08)) / .15) * yan * (1 - kol); bd = S((.555 - z) / .11); ay = S((.125 - z) / .055); W['Bacak_' + t_] = bk * (1 - bd); W['Baldir_' + t_] = bk * bd * (1 - ay); W['Ayak_' + t_] = bk * bd * ay; top = top + bk
    kal = np.clip(1 - top, 0, 1); i = alan(B, V)[1]; ku = np.array([b.ad == 'kuyruk' for b in B])[i] * S((-.13 - y) / .03); bas = S((z - 1.5) / .07) * (1 - ku); gv = S((z - .99) / .24); W['Kuyruk'] = kal * ku; W['Bas'] = kal * bas; r = kal * (1 - ku) * (1 - bas); W['Govde'] = r * gv; W['Kalca'] = r * (1 - gv)
    for n, w in W.items():
        if n not in ar.bones: continue
        vg = ob.vertex_groups.new(name=n); [vg.add([int(j)], float(w[j]), 'REPLACE') for j in np.nonzero(w > .01)[0]]
    ob.parent = a; mo = ob.modifiers.new('k', 'ARMATURE'); mo.object = a; a.scale = (o.get('boy', 1),) * 3; bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

KISI = dict(
    topcu=dict(ust='9c1f2b', kisa=1, bol=.012, no=1, alt='dedace', sort=1, corap='9c1f2b', ayak='1f2124', taban='c9c4b8', bag='e6e2d8', serit='d9d4c8', tabanh=.022, sac='130e0c', sakal=.35, ten='ad7856', etekucu=.905, w=(1.03, .96, .98, 1, 1.03)),
    sdayi=dict(ust='c9c3b4', bol=.012, gomlek=1, yaka='c9c3b4', yelek='38342f', yelekucu=.985, yelekac=(.02, .19), alt='4d483f', salvar=1, kusak='6b2c2a', posu='d8d3c6', posur='2c2a2a', kasket='4a4338', sac='a09b92', kas='77726a', biyik=1, biyikr='8d877e', sakal=.3, kirisik=1, gobek=.62, ayak='2d231c', taban='1c1815', bag='1c1815', tabanh=.022, ten='a67b5a', etekucu=.96, w=(1.0, 1.06, 1.02, 1.04, 1.02), boyun=1.03, boy=.965),
    teyze=dict(kadin=1, ust='7c7078', bol=.013, yelek='57403a', orgu=1, yelekucu=.86, yelekac=(.012, .1), dugme='2b211d', alt='2f2b35', salvar=1, cicek='a07c70', ortu='6a484d', oya='d8c9ae', gozluk=1, kirisik=1, kas='6f675f', sac='8b867d', gobek=.6, ayak='26201e', taban='1c1917', mest=1, tabanh=.02, ten='b98a67', etekucu=.9, w=(.94, 1.08, 1.07, 1.05, 1.04), boy=.905),
    gkiz=dict(kadin=1, ust='5b6a7a', bol=.011, ceket='d9d5ca', yaka='566474', alt='23252c', kot=1, paca=.05, ayak='d5d1c7', taban='e4e1d8', bag='f0ede4', serit='8a5a5c', sac='2a1a13', kas='2a1c15', dudak='9d544c', ten='c39a7c', etekucu=.955, w=(.885, .87, .985, .92, .93), boy=.945),
    gerkek=dict(ust='586150', bol=.018, kapuson=1, alt='343d4c', kot=1, ayak='c9c5ba', taban='e0ddd3', bag='f0ede4', serit='39424d', sac='17110e', sakal=.62, ten='b07c5a', etekucu=.925, w=(1.0, .98, .97, 1, 1)))

if __name__ == '__main__':
    os.makedirs(KOK + '/pismis', exist_ok=True)
    for ad in sys.argv[sys.argv.index('--') + 1:-1] or list(KISI):
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); uret(ad, KISI[ad])
        bpy.ops.export_scene.gltf(filepath=f'{KOK}/pismis/k_{ad}.glb', export_format='GLB', export_yup=True, export_image_format='WEBP', export_image_quality=88, export_skins=True, export_animations=False)
        n = sum(len(q.vertices) - 2 for q in bpy.data.meshes[ad].polygons); sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); b.inputs[0].default_value = (.75, .82, .9, 1); b.inputs[1].default_value = .6
        L = bpy.data.objects.new('L', bpy.data.lights.new('L', 'SUN')); L.data.energy = 3.2; sc.collection.objects.link(L); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'
        sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else sc.render.engine; sc.view_settings.view_transform = 'Standard'
        for yon, a, H, olc, r in (('on', math.pi * .88, .93, 1.95, (470, 900)), ('arka', -.35, .93, 1.95, (470, 900)), ('yuz', math.pi * .9, 1.66 * KISI[ad].get('boy', 1), .42, (460, 460))):
            sc.render.resolution_x, sc.render.resolution_y = r; c.data.ortho_scale = olc; L.rotation_euler = (.85, .2, a - .6); c.location = (math.sin(a) * 6, -math.cos(a) * 6, H); c.rotation_euler = (math.pi / 2, 0, a); sc.render.filepath = f'{KOK}/ara/k_{ad}_{yon}.png'; bpy.ops.render.render(write_still=True)
        print('KISI', ad, n, 'üçgen', f'{os.path.getsize(f"{KOK}/pismis/k_{ad}.glb") // 1024} KB', f'{time.time() - t:.1f} sn', flush=True)
