# Kabuk: yumuşak kaynaşan kapsül ve elipsoitlerden giysi parçası (kisi.py, giysi.py kullanır)
import numpy as np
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
