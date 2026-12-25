# Yerel giysiler, kumaş boyaları ve kişi tarifleri (kisi.py kullanır). Yönler: yüz +y, sağ el +x, yukarı +z; ölçüler metre
import math
import numpy as np
from heykel import srgb, dalga, cizgi, RAKAM
from kabuk import Kabuk, alan, S
lum = lambda C: C @ np.array((.2126, .7152, .0722))

def boyaci(f): EK['boya'] = f; return f
EK = {}
def ek(f): EK[f.__name__] = f; return f

def tint(C, m, renk, kon=1., yuz=50, ust=2.2):
    """Dokunun ışık-gölgesi kalır, rengi değişir"""
    if not m.any(): return
    L = lum(C[m]); L = np.clip(L / max(1e-4, np.percentile(L, yuz)), .12, ust) ** kon; C[m] = np.clip(srgb(renk) * L[:, None], 0, 1)

@ek
def corap(K):
    """Futbol çorabı: baldırın kendisi, biraz kalın"""
    A = K['araclar']; y = K['tam'].copy(); y.data = y.data.copy(); y.name = 'corap'; A['CX'].scene.collection.objects.link(y); V = A['ver'](y.data); W = A['agirlik'](y); diz = K['uc']['calf_l'][2]; b = W['calf_l'] + W['calf_r'] + W['foot_l'] + W['foot_r'] + W.get('ball_l', 0) + W.get('ball_r', 0)
    A['sil'](y, (b > .5) & (V[:, 2] < diz - .055) & (V[:, 2] > K['uc']['foot_l'][2] - .005)); V = A['ver'](y.data); N = np.array([v.normal for v in y.data.vertices]); u = diz - .055 - V[:, 2]; V += N * (.0065 + .003 * (u < .035))[:, None]; y.data.vertices.foreach_set('co', V.ravel()); y.data.update(); return [('corap', y)]

def olc(K):
    """Baş ölçüleri: orta, yarıçaplar, tepe"""
    A = K['araclar']; V = A['ver'](K['tam'].data); g = K['goz']; b = V[(V[:, 2] > g[2] + .03) & (V[:, 2] < g[2] + .06)]; kul = A['agirlik'](K['tam']); return dict(rx=np.percentile(abs(b[:, 0]), 99), y0=b[:, 1].min(), y1=b[:, 1].max(), zt=V[:, 2].max(), yo=(b[:, 1].min() + b[:, 1].max()) / 2, ry=(b[:, 1].max() - b[:, 1].min()) / 2)

def kiris(ob, A, f):
    """Yüzeyi kendi yönünde f(V) kadar iter: kıvrımlar"""
    V = A['ver'](ob.data); N = np.array([v.normal for v in ob.data.vertices]); V += N * f(V)[:, None]; ob.data.vertices.foreach_set('co', V.ravel()); ob.data.update()

def isin(K, *ad):
    """Kolları olmayan gövde ve giysi (çevre ölçmek için)"""
    A = K['araclar']; return [A['kolsuz_agac'](q) for q in ([K['tam']] + [K['L'][a] for a in ad if a in K['L']])]

@ek
def salvar(K):
    """Ağı düşük, bileği büzgülü; kıvrımları kumaş benzetiminden"""
    A, u, k = K['araclar'], K['uc'], K['boy'] / 1.8; zk = u['thigh_l'][2]; yo = u['thigh_l'][1]; zd = u['calf_l'][2]; za = u['foot_l'][2]; xa = abs(u['foot_l'][0]); T = isin(K); kr = lambda z: A['cevre'](T, z, mer=(0, yo), yari=.33 * k); c1, c0 = kr(zk + .1 * k), kr(zk + .0); n = len(c0) // 4; g1, g0, d1, d0 = max(c1[n], c1[-n]) + .012, max(c0[n], c0[-n]) + .014, c1.max() + .008, max(c0[0], c0[2 * n]) + .014; bol = K['o'].get('bol', 1.)
    B = Kabuk('alt', srgb('808080'), .032 * k); B.kap((0, yo, zk + .16 * k), (0, yo, zk + .05 * k), d1 * .8, d1, (g1 / d1, 1, 1)).kap((0, yo, zk + .03 * k), (0, yo, zk - .06 * k), d0, d0, (g0 / d0, 1, 1))
    bol *= k; B.cift((.092 * k, yo, zk - .06 * k), (.122 * k, yo, zd + .05 * k), .098 * k, .092 * bol).cift((.122 * k, yo, zd + .05 * k), (.12 * k, yo - .005, za + .2 * k), .092 * bol, .084 * bol).cift((.12 * k, yo - .005, za + .2 * k), (xa, u['foot_l'][1], za + .03 * k), .084 * bol, .05 * k).kap((0, yo, zk - .06 * k), (0, yo, zk - .19 * k), .11 * k, .06 * k, (1.1, 1.0, 1))
    ust, alt_ = zk + .135 * k, za + .03 * k; B.kes += [lambda x, y, z: z - ust, lambda x, y, z: alt_ - z]
    y = A['kabuktan']('alt', [B], (-.36, yo - .3, 0), (.36, yo + .3, ust + .03), .0095 if A['TASLAK'] else .0072); V = A['ver'](y.data); N = np.array([v.normal for v in y.data.vertices]); A['sil'](y, ~((abs(N[:, 2]) > .75) & ((V[:, 2] > ust - .012) | (V[:, 2] < alt_ + .012))))
    A['kumas'](y, [K['tam']], lambda V: np.clip((V[:, 2] - (ust - .05 * k)) / .02, 0, 1) + np.clip((alt_ + .045 * k - V[:, 2]) / .02, 0, 1), buyu=-.11, kare=26 if A['TASLAK'] else 48)
    # Bilek büzgüsü
    kiris(y, A, lambda V: -.006 * np.exp(-((V[:, 2] - alt_ - .03 * k) / .008) ** 2) + .0022 * np.sin(np.arctan2(abs(V[:, 0]) - xa, V[:, 1] - u['foot_l'][1]) * 22) * np.exp(-((V[:, 2] - alt_ - .035 * k) / .04) ** 2)); A['agirlik_al'](y, K['tam'], 14); return [('alt', y)]

@ek
def etek(K):
    """Belden yere pileli etek ya da pardösü eteği"""
    A, u, k, o = K['araclar'], K['uc'], K['boy'] / 1.8, K['o']; zk = u['thigh_l'][2]; yo = u['thigh_l'][1] - .005; T = isin(K); z0 = zk + .13 * k; z1 = o.get('etekboy', .1); n = 96; a = np.arange(n) * 2 * math.pi / n; gen = o.get('etekgen', .06); m = 26; R = []; en = np.zeros(n)
    for j in range(m):
        t = j / (m - 1); z = z0 + (z1 - z0) * t; c = A['cevre'](T, z, n, .4, (0, yo)); c = np.max([np.roll(c, i) for i in range(-9, 10)], 0); c = np.mean([np.roll(c, i) for i in range(-5, 6)], 0); en = np.maximum(en * .995, c + .01 + gen * t); w = t ** 1.2; r = en + w * (.012 * np.sin(a * 9 + 1.3 * np.sin(a * 2) + t * .8) + .008 * np.sin(a * 17 + 2 * np.sin(a * 3))) * k; R.append((r, z + .006 * np.sin(a * 3) * (t > .97)))
    R.append((R[-1][0] - .012, R[-1][1] + .004)); y = A['halka']('etek', R, (0, yo)); A['agirlik_al'](y, K['tam'], 25); return [('etek', y)]

@ek
def kusak(K):
    A, u, k = K['araclar'], K['uc'], K['boy'] / 1.8; yo = u['thigh_l'][1]; T = isin(K, 'gomlek', 'alt'); z0, z1 = u['thigh_l'][2] + .045 * k, u['thigh_l'][2] + .175 * k; n = 72; a = np.arange(n) * 2 * math.pi / n; R = []; m = 22
    c = np.max([A['cevre'](T, z0 + (z1 - z0) * j / 5, n, .4, (0, yo)) for j in range(6)], 0); c = np.max([np.roll(c, i) for i in (-1, 0, 1)], 0)
    for j in range(m):
        t = j / (m - 1); f = (t * 5 + .35 * np.sin(a + 1) + .2 * np.sin(a * 2 + 3)) % 1; R.append((c + .003 + .0075 * np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1)) + .002 * np.sin(a * 11 + j) - .009 * (j in (0, m - 1)), z0 + (z1 - z0) * t + .006 * np.sin(a + 1)))
    y = A['halka']('kusak', R, (0, yo)); A['agirlik_al'](y, K['tam'], 8); return [('kusak', y)]

@ek
def posu(K):
    """Boyna dolanmış poşu, ucu göğse iner"""
    A, u, k = K['araclar'], K['uc'], K['boy'] / 1.8; b = u['neck_01']; yo, zo = b[1] + .012, b[2] + .016 * k; B = Kabuk('posu', srgb('808080'), .012)
    for h, r, dz, q in ((0, .031, 0, 1), (1, .027, .026, .9)):
        f = lambda t: (math.sin(t) * .087 * k * q, yo + math.cos(t) * .082 * k * q, zo + dz - .028 * math.cos(t) + .006 * math.sin(2 * t + h)); [B.kap(f(i * math.pi / 8), f((i + 1) * math.pi / 8), r * k, r * k) for i in range(16)]
    on = max(A['cevre'](isin(K, 'gomlek', 'yelek'), zo - .12 * k, 72, .4, (0, yo))[:2]) + yo; B.kap((-.012, yo + .1 * k, zo - .035), (-.03, on + .012, zo - .15 * k), .036 * k, .05 * k, (1.25, .42, 1)).kap((-.03, on + .012, zo - .15 * k), (-.035, on + .012, zo - .22 * k), .05 * k, .022 * k, (1.25, .35, 1)).kap((.03, yo + .1 * k, zo - .03), (.05, on + .01, zo - .13 * k), .03 * k, .03 * k, (1.2, .42, 1))
    y = A['kabuktan']('posu', [B], (-.2, yo - .2, zo - .32), (.2, yo + .26, zo + .12), .0055, 1); t = lambda V: np.arctan2(V[:, 0], V[:, 1] - yo); kiris(y, A, lambda V: .0036 * np.sin(V[:, 2] * 260 + 2.2 * np.sin(t(V) * 2 + 1) + 5 * t(V)) * (V[:, 2] > zo - .06) + .0045 * np.sin(V[:, 0] * 210 + V[:, 2] * 30) * (V[:, 2] < zo - .05)); A['agirlik_al'](y, K['tam'], 6); return [('posu', y)]

@ek
def kasket(K):
    A, h, g = K['araclar'], olc(K), K['goz']; zl = g[2] + .036; yo, y1, zt = h['yo'], h['y1'], h['zt']; B = Kabuk('kasket', srgb('808080'), .03); rx, ry = h['rx'] + .009, h['ry'] + .01
    B.yum((0, yo, zl + .02), (rx, ry, zt - zl - .012)).kap((0, yo - .02, zt - .014), (0, y1 - .025, zt - .034), .03, .028, ((rx + .012) / .03, (ry * .62) / .03, .8)).yum((0, y1 - .012, zl + .03), (.07, .046, .026)); B.kes.append(lambda x, y, z: zl - .004 - .16 * np.clip(yo - y, 0, .1) - z)
    Z = Kabuk('kasket', srgb('808080'), .008); Z.kap((-.034, y1 - .012, zl + .004), (.034, y1 - .012, zl + .004), .05, .05, (1.05, 1.02, .12)); Z.kes.append(lambda x, y, z: y1 - .04 - y)
    y = A['kabuktan']('kasket', [B, Z], (-.16, yo - .18, zl - .08), (.16, y1 + .1, h['zt'] + .07), .0048, 2); kiris(y, A, lambda V: .0016 * np.sin(np.arctan2(V[:, 0], V[:, 1] - yo) * 8) * (V[:, 2] > zl + .035)); A['agirlik_al'](y, K['tam'], 0); return [('kasket', y)]

@ek
def ortu(K):
    """Başörtüsü: alnı, yanağı, boynu sarar; ucu göğse ve sırta iner"""
    A, u, h, g, k, o = K['araclar'], K['uc'], olc(K), K['goz'], K['boy'] / 1.8, K['o']; b = u['neck_01']; ag = K['burun']; yo = h['yo']; ch = ag[2] - .05 * k; T = isin(K, 'gomlek', 'yelek', 'mont'); c = A['cevre'](T, b[2] - .07 * k, 72, .4, (0, b[1])); onu, ark = b[1] + max(c[0], c[2], c[-2]) + .008, b[1] - c[36] - .008
    B = Kabuk('ortu', srgb('808080'), .028); B.yum((0, yo - .004, h['zt'] - .078), (h['rx'] + .017, h['ry'] + .017, .097)).kap((0, yo + .002, g[2] - .01), (0, yo - .004, ch + .005), h['rx'] + .011, .07 * k, (1, 1.1, 1)).kap((0, b[1] + .012, ch), (0, b[1] + .01, b[2] + .01), .074 * k, .088 * k, (1, 1.05, 1))
    B.kap((0, b[1] + .01, b[2] + .02), (0, (onu + ark) / 2, b[2] - .05 * k), .08 * k, .11 * k, (1.25, 1.02 * (onu - ark) / .22 / k, .8)).kap((0, onu - .035, b[2] - .02), (.01, onu - .022, b[2] - .13 * k), .06 * k, .035 * k, (1.5, .55, 1)).kap((0, ark + .03, b[2] - .02), (0, ark + .02, b[2] - .17 * k), .075 * k, .03 * k, (1.6, .5, 1))
    ye = h['y1'] - .055; gx = h['rx'] - .0125; zu = g[2] + .046; zm, zr = (zu + ch - .004) / 2, (zu - ch + .004) / 2; B.kes.append(lambda x, y, z: np.where(y > ye - .03, np.minimum((1 - np.sqrt((x / gx) ** 2 + np.abs((z - zm) / zr) ** 2.6)) * .05, (y - ye) * 1.4), -1))
    K['ortu_B'], K['ortu_y'] = B, ye - .012; y = A['kabuktan']('ortu', [B], (-.24, ark - .08, b[2] - .24), (.24, h['y1'] + .06, h['zt'] + .05), .0058, 2)
    def f(V):
        x, yy, z = V.T; th = np.arctan2(x, yy - b[1]); bas = S((z - ch) / .04); cn = np.hypot(x, z - ch); rad = np.arctan2(abs(x), z - ch); boyun = np.sin(z * 170 + 2.6 * np.sin(th + .6) + 1.2 * np.sin(th * 3)) * .0042; omuz = np.sin(th * 13 + z * 25 + np.sin(th * 4)) * .0042; w = S((b[2] + .015 - z) / .05); return (1 - bas) * (boyun * (1 - w) + omuz * w) + bas * .0022 * np.sin(rad * 17 + yy * 26) * S((ye + .02 - yy) / .05)
    kiris(y, A, f); A['agirlik_al'](y, K['tam'], 5); return [('ortu', y)]

@ek
def canta(K):
    A, u, k = K['araclar'], K['uc'], K['boy'] / 1.8; x0 = -(abs(u['thigh_l'][0]) + .12 * k); z0 = u['thigh_l'][2] - .0; yo = u['thigh_l'][1] + .02; B = Kabuk('canta', srgb('808080'), .01); B.kap((x0, yo - .07, z0), (x0, yo + .07, z0), .075, .075, (.42, 1, 1.05)).kap((x0, yo - .07, z0 - .05), (x0, yo + .07, z0 - .05), .07, .07, (.5, 1, .9)); om = u['upperarm_l']; om = (om[0] * .72, om[1] - .01, om[2] + .045); [B.kap((x0, yo + q * .08, z0 + .05), (om[0], om[1] + q * .03, om[2]), .006, .006) for q in (-1, 1)]; B.kap((om[0], om[1] - .03, om[2]), (om[0], om[1] + .03, om[2]), .006, .006)
    y = A['kabuktan']('canta', [B], (x0 - .08, yo - .2, z0 - .16), (om[0] + .04, yo + .2, om[2] + .04), .0065, 1); vg = y.vertex_groups.new(name='spine_02'); vg.add(list(range(len(y.data.vertices))), 1., 'REPLACE'); return [('canta', y)]

@boyaci
def boya(K, C, P, N, ID, ao):
    o, uc, boy = K['o'], K['uc'], K['boy']; x, y, z = P.T; ax = abs(x); IS = lambda *q: np.isin(ID, q); on = y > 0; kb = uc['head']; k = boy / 1.8
    def sur(m, renk, a=1.):
        a = np.broadcast_to(a, m.shape)[m][:, None]; C[m] = C[m] * (1 - a) + srgb(renk) * a
    # Ten: dokunun gözeneği, dudağı kalır; rengi sıcak ve koyuca
    t = IS('ten'); yz = t & (z > uc['neck_01'][2] + .06) & on
    if t.any():
        ag, goz = K['agiz'], K['goz']; h = goz[2] - ag[2]; yn = t & on & (z > ag[2] + .32 * h) & (z < ag[2] + .66 * h) & (ax > .5 * h) & (ax < .95 * h) & (y > ag[1] - .06); yn &= (C[:, 1] > .3 * C[:, 0]) & (N[:, 1] > .1); C[t] = np.clip(C[t] * srgb(o.get('ten', 'b98663')) / np.median(C[yn], 0), 0, 1)
    C[t & (y < ag[1] - .014) & (abs(z - ag[2]) < .05 * k) & (ax < .036 * k) & (C[:, 1] < .3 * C[:, 0])] *= .22
    sakal = o.get('sakal', 0)
    if sakal:
        # Çene, yanak altı ve bıyık yeri: ağızdan kulağa çıkan çizginin altı
        yb = uc['head'][1]; cz = ag[2] + .004 + np.clip(ax - .03 * k, 0, 1) * .42 + .05 * S((yb + .06 - y) / .05) * S((ax - .036 * k) / .02); alt_ = S((cz + .008 * k - z) / (.03 * k)) * S((z - (ag[2] - .105 * k)) / (.05 * k)) * S((y - yb - .004) / .012); biy = S((ag[2] + .0225 * k - z) / .006) * S((z - ag[2]) / .006) * S((.031 * k - ax) / .008); dud = np.exp(-((ax / (.027 * k)) ** 4 + ((z - ag[2]) / (.0095 * k)) ** 4)); alti = 1 - .55 * np.exp(-((ax / (.012 * k)) ** 2 + ((z - ag[2] + .019 * k) / (.006 * k)) ** 2))
        a = np.clip(np.maximum(alt_, biy) * (1 - dud) * alti, 0, 1) * (.62 + .38 * np.random.default_rng(1).random(len(z))) * sakal; m = t & (a > .01); sur(m, o.get('sakalr', o['sac']), np.clip(a, 0, 1))
    if 'sac' in K['L'] or o.get('dazlak') is None:
        # Saç dibi: telin altından ten rengi parlamasın
        m = np.nonzero(t & ((z > goz[2] + .022 * k) | ((z > goz[2] - .05 * k) & (y < uc['head'][1] + .035 * k))))[0]
        if len(m) and K.get('sacuz') is not None: q = K['sacuz'](P[m]); a = S((.017 - q) / .012) * .92; C[m] = C[m] * (1 - a[:, None]) + srgb(o['sac']) * a[:, None]
    for a, r in (('sac', o['sac']), ('kas', o.get('kas', o['sac'])), ('biyik', o.get('biyikr', o['sac'])), ('sakal', o.get('sakalr', o['sac']))): tint(C, IS(a), r, .8)
    sur(IS('kirpik'), '15100d')
    for a, r in o.get('renk', {}).items(): r = r if isinstance(r, tuple) else (r,); tint(C, IS(a), *r)
    if o.get('no'): forma(o, C, P, IS, sur, uc, k)
    sur(IS('goz') & (lum(C) < .1), '20120b', .5); C[IS('goz')] = np.clip(C[IS('goz')] * 1.25, 0, .8)
    if o.get('desen'): o['desen'](C, P, IS, sur, uc, k)
    # Kumaş dokusu
    kum = ~IS('ten', 'goz', 'sac', 'kas', 'kirpik', 'biyik', 'sakal', 'ayak'); C[kum] *= (1 + dalga(P, (900, 900, 950)) * .05 + dalga(P, (31, 27, 24)) * .04)[kum, None]

def forma(o, C, P, IS, sur, uc, k):
    x, y, z = P.T; ax = abs(x); on = y > uc['spine_02'][1]; f = IS('forma'); om = uc['upperarm_l'][2]; r, b = o['renk']['forma'], 'e2ddd2'; r = r[0] if isinstance(r, tuple) else r; go = lum(C)[:, None] / max(1e-4, lum(srgb(r)[None])[0])
    def cek(m, renk, a=1.): C[m] = srgb(renk) * np.clip(go[m], .25, 1.15)
    kol = np.linalg.norm(P - uc['upperarm_l'] * (1, 1, 1), axis=1); govde = ax < uc['upperarm_r'][0] - .02 * k if uc['upperarm_r'][0] > 0 else ax < -uc['upperarm_r'][0] - .02 * k
    cek(f & govde & (np.sin(.2 * k * np.arcsin(np.clip(ax / (.2 * k), 0, 1)) * math.pi / (.034 * k) + math.pi / 2) < 0), b); sirt = f & ~on & (ax < .108 * k) & (z > om - .27 * k) & (z < om - .03 * k); cek(sirt, r)
    cz = lambda s, xx, orta, h, w, gen: np.minimum(*[cizgi(xx, z, [(m * gen + (a - .5) * w, orta - h / 2 + c * h) for a, c in RAKAM[n]]) for m, n in ((-1, s[0]), (1, s[1]))])
    d = cz((7, 2), x, om - .15 * k, .165 * k, .072 * k, .05 * k); q = f & ~on; cek(q & (d < .0125 * k), 'ece8de')
    d = cz((7, 2), -(x + .075 * k), om - .115 * k, .045 * k, .024 * k, .0175 * k); q = f & on; cek(q & (d < .0095 * k), r); cek(q & (d < .0048 * k), 'ece8de')
    s = IS('sort'); q = srgb('d9d5ca'); C[s] = q * np.clip(C[s] / q, .74, 1.05); yan = s & (abs(y - uc['thigh_l'][1]) < .014 * k) & (ax > .14 * k); sur(yan, r); d = cz((7, 2), -(x - .115 * k), uc['calf_l'][2] + .14 * k, .04 * k, .02 * k, .0145 * k); sur(s & on & (d < .004), r)
    c = IS('corap'); u = uc['calf_l'][2] - .055 - z; sur(c & (u < .035) & (u > .01), 'dedad0')

yuk = lambda W, *a: sum(W.get(q, 0) for q in a)
KOLSUZ = lambda V, W, u: np.maximum((abs(V[:, 0]) - abs(u['upperarm_l'][0]) + .02) * 8, sum(w for q, w in W.items() if q.split('_')[0] in ('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb')) - .42)
def dayi_desen(C, P, IS, sur, uc, k):
    x, y, z = P.T; p = IS('posu'); sur(p & ((np.sin((x + y) * 330) * np.sin((z + y * .5) * 330)) > .12), '2f2d2c', .85); m = IS('kasket'); C[m] *= (1 + .13 * np.sign(np.sin(x * 260 + z * 260)) * np.sign(np.sin(x * 260 - z * 260 + y * 200)))[m, None]
    m = IS('kusak'); C[m & (np.sin(np.arctan2(x, y) * 26 + z * 30) > .86)] *= .7; m = IS('gomlek'); C[m & ((np.arctan2(x, y - uc['spine_02'][1]) * 9.5) % 1 < .1)] *= .88
def teyze_desen(C, P, IS, sur, uc, k):
    x, y, z = P.T; m = IS('alt'); xa = abs(uc['calf_l'][0]); u = np.arctan2(y - uc['thigh_l'][1], x - np.sign(x) * xa * (z < uc['thigh_l'][2] - .2)) * .12; q_ = .036; ii, jj = np.floor(u / q_), np.floor(z / q_); hh = np.sin(ii * 12.99 + jj * 78.23) * 43758.5; hh -= np.floor(hh); a = (ii + .3 + .4 * hh) * q_ - u; b = (jj + .3 + .4 * ((hh * 7) % 1)) * q_ - z; d = np.hypot(a, b); t = np.arctan2(b, a)
    q = m & (d < .0088 + .003 * np.cos(t * 5)); sur(q & (hh > .5), 'a07c70', .9); sur(q & (hh <= .5), '9a9382', .9); sur(m & (d < .003), 'b39a5c', .9); sur(m & (abs(np.hypot(a - .013, b + .006) - .003) < .0018), '5c6b4c', .9)
    m = IS('ortu'); sur(m & (np.sin(x * 190) * np.sin(z * 190 + y * 90) > .93), 'd8c9ae', .7); m = IS('yelek'); C[m] *= (1 + .18 * np.sin(z * 620) * np.sign(np.sin(np.arctan2(x, y) * 60)))[m, None]
def uzat(V, u):
    """Kısa gömleği kalçaya kadar indirir, eteğini biraz bollaştırır"""
    V = V.copy(); kol = abs(V[:, 0]) > abs(u['upperarm_l'][0]) - .01; t = np.clip((u['spine_02'][2] - V[:, 2]) / .16, 0, 1) * ~kol; V[:, 0] *= 1 + .1 * t; V[:, 1] = u['thigh_l'][1] + (V[:, 1] - u['thigh_l'][1]) * (1 + .2 * t); V[:, 2] -= .055 * t; return V
GIZ_SORT = lambda V, W, u: (V[:, 2] < u['calf_l'][2] - .085) | ((sum(w for q, w in W.items() if q.split('_')[0] in ('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb')) < .12) & (V[:, 2] > u['calf_l'][2] + .17) & (V[:, 2] < u['neck_01'][2] - .075))
KOLLU = ('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb')
# Kapalı giysi: yalnız baş, yaka açıklığı ve eller kalır
GIZ_KAPALI = lambda V, W, u: (V[:, 2] < u['neck_01'][2] - .13) & (sum(w for q, w in W.items() if q.split('_')[0] in KOLLU[2:]) < .35) | (sum(w for q, w in W.items() if q.split('_')[0] in KOLLU[:2]) > .3) & (sum(w for q, w in W.items() if q.split('_')[0] in KOLLU[2:]) < .35)
ISINSAN = [('goz', 'eyes/low-poly')]
def ada_(o): return dict(o, kaba=1)
def ekose(C, P, IS, sur, uc, k):
    x, y, z = P.T; m = IS('gomlek'); kol = abs(x) > abs(uc['upperarm_l'][0]) + .02; u = np.where(kol, np.arctan2(y - uc['lowerarm_l'][1], abs(x) - abs(uc['lowerarm_l'][0])) * .055, np.arctan2(x, y - uc['spine_02'][1]) * .16); a, b = (u * 24) % 1, (z * 24) % 1; sur(m & (a < .3), '39414b', .5); sur(m & (b < .3), '39414b', .5); sur(m & (abs(a - .65) < .05), 'c2c4c2', .5); sur(m & (abs(b - .65) < .05), 'c2c4c2', .5)
def nene_desen(C, P, IS, sur, uc, k):
    x, y, z = P.T; m = IS('etek'); u = np.arctan2(x, y) * .2; q = .045; i, j = np.floor(u / q), np.floor(z / q); d = np.hypot((u / q) % 1 - .5 + .2 * np.sin(i * 7 + j * 3), (z / q) % 1 - .5 + .2 * np.cos(i * 5 + j * 11)); sur(m & (d < .16), '8a7a62', .8); sur(m & (d < .06), 'b39a5c', .8)
KISI = dict(
    gerkek=dict(boy=1.80, deri='young_caucasian_male', ustuste=[('mont', 'alt', .008)], ten='c39572', sac='17110d', sakal=.5, govde=dict(age=.46, muscle=.58, weight=.46), yuz={'nose-hump-incr': .35, 'nose-scale-vert-incr': .2, 'chin-width-incr': .2, 'head-oval': .3},
        giy=ISINSAN + [('sac', 'hair/short02'), ('kas', 'eyebrows/eyebrow012'), ('mont', 'clothes/male_casualsuit05', [0, 3]), ('gomlek', 'clothes/male_casualsuit05', [2]), ('alt', 'clothes/male_casualsuit05', [1]), ('ayak', 'clothes/shoes05', [0, 1])],
        renk=dict(mont='4a4d3c', gomlek=('7f8183', .35), alt=('29344a', .8), ayak=('a39e93', .5))),
    topcu=dict(boy=1.80, deri='young_caucasian_male2', ten='b98663', sac='120d0b', sakal=.42, no=1, ustuste=[('forma', 'sort', .012)], gizle=GIZ_SORT, govde=dict(age=.48, muscle=.78, weight=.45), yuz={'head-rectangular': .35, 'nose-curve-convex': .3, 'chin-prominent-incr': .25}, ek=['corap'],
        giy=ISINSAN + [('sac', 'hair/short01'), ('kas', 'eyebrows/eyebrow012'), ('forma', 'clothes/male_casualsuit04', [1], dict(duz=1, sis=lambda V, u: .008 + .02 * S((u['spine_02'][2] - V[:, 2]) / .2), sim=(lambda V, u: S((V[:, 2] - u['upperarm_l'][2] - .015) / .03), -.06))),
            ('sort', 'clothes/male_casualsuit04', [0], dict(duz=1, kes=lambda V, W, u: u['calf_l'][2] + .085 - V[:, 2], sim=(lambda V, u: S((V[:, 2] - u['thigh_l'][2] - .02) / .05), -.05), sis=lambda V, u: .004 + .03 * S((u['thigh_l'][2] - .03 - V[:, 2]) / .3))), ('ayak', 'clothes/shoes05', [0, 1])],
        renk=dict(forma=('8f1d29', .9), sort=('d9d5ca', .8), corap=('8f1d29', .5), ayak=('26282b', .5))),
    gkiz=dict(boy=1.70, kadin=1, gizle=GIZ_KAPALI, ustuste=[('gomlek', 'ten', .004), ('gomlek', 'alt', .007)], deri='young_caucasian_female', ten='c1977a', sac='24160f', govde=dict(age=.45, muscle=.5, weight=.45, cupsize=.45, firmness=.6), yuz={'nose-hump-incr': .15, 'nose-scale-horiz-decr': .2, '*-eye-scale-incr': .25, 'mouth-upperlip-volume-incr': .2, 'mouth-angles-up': .35},
        giy=ISINSAN + [('kirpik', 'eyelashes/eyelashes01'), ('sac', 'hair/ponytail01'), ('kas', 'eyebrows/eyebrow010'), ('gomlek', 'clothes/female_elegantsuit01', [0], dict(bic=uzat)), ('alt', 'clothes/female_casualsuit01', [1]), ('ayak', 'clothes/shoes05', [0, 1])], kuyruk=((-.12, .955), (-.16, .79)),
        renk=dict(gomlek=('5c6d80', .28), alt=('262a33', .7), ayak=('aaa499', .5))),
    sdayi=dict(boy=1.75, deri='old_caucasian_male', ten='b08464', sac='8f8a81', kas='77716a', biyikr='847e75', sakal=.35, sakalr='8d877d', govde=dict(age=.82, muscle=.5, weight=.62), yuz={'nose-hump-incr': .6, 'nose-scale-vert-incr': .4, 'nose-point-down': .4, 'head-oval': .2}, ek=['salvar', 'kusak', 'posu', 'kasket'],
        giy=ISINSAN + [('sac', 'hair/short04', None, dict(at=lambda V, W, u: V[:, 2] > u['head'][2] + .115 - .25 * (V[:, 1] - u['head'][1]) * 0)), ('kas', 'eyebrows/eyebrow009'), ('biyik', 'clothes/rehmanpolanski_moustache_viking'), ('gomlek', 'clothes/male_casualsuit03', [0], dict(duz=1, kesz=lambda V, u: np.where(abs(V[:, 0]) > abs(u['upperarm_l'][0]) + .02, -1, u['thigh_l'][2] + .09 - V[:, 2]))), ('yelek', 'clothes/male_casualsuit05', [0], dict(sis=lambda V, u: .006 + .018 * S((u['spine_02'][2] - V[:, 2]) / .15), kes=KOLSUZ, kesz=lambda V, u: u['thigh_l'][2] + .135 - V[:, 2])), ('ayak', 'clothes/shoes04')],
        renk=dict(gomlek=('cfcabd', .8), yelek=('3a352e', .8), alt=('4f4a40', .9), kusak='6a2f2c', posu='d6d1c4', kasket='4b443a', ayak=('2b211b', .6)), desen=dayi_desen, ustuste=[('gomlek', 'alt', .004), ('kusak', 'alt', .006), ('kusak', 'gomlek', .006), ('yelek', 'kusak', .02), ('yelek', 'gomlek', .006)]),
    teyze=dict(boy=1.62, kadin=1, deri='old_caucasian_female', ten='bd9473', sac='8b867d', kas='6f675f', govde=dict(age=.8, muscle=.42, weight=.72, cupsize=.55, firmness=.3), yuz={'nose-hump-incr': .35, 'head-round': .35, 'mouth-angles-up': .3}, ek=['salvar', 'ortu'],
        giy=ISINSAN + [('kas', 'eyebrows/eyebrow010'), ('gomlek', 'clothes/female_elegantsuit01', [0], dict(duz=1, sis=.006, bic=uzat)), ('yelek', 'clothes/female_elegantsuit01', [0], dict(duz=1, sis=.015, bic=uzat, kes=KOLSUZ)), ('ayak', 'clothes/shoes03')], bol=1.05,
        renk=dict(gomlek=('7c7078', .8), yelek=('57403a', .8), alt=('322e39', .9), ortu=('6a484d', .9), ayak=('26201e', .5)), desen=teyze_desen, ustuste=[('gomlek', 'alt', .006), ('yelek', 'alt', .024), ('yelek', 'gomlek', .007)]),
    # ---- Sokaktaki insanlar: 9 kemik, az üçgen
    adam1=ada_(dict(boy=1.77, deri='middleage_caucasian_male', ten='b58460', sac='1c1512', govde=dict(age=.62, muscle=.5, weight=.6), sakal=.35, yuz={'nose-hump-incr': .4}, desen=ekose,
        giy=ISINSAN + [('sac', 'hair/short04'), ('kas', 'eyebrows/eyebrow009'), ('biyik', 'clothes/rehmanpolanski_moustache_viking'), ('gomlek', 'clothes/male_casualsuit03', [0], dict(duz=1)), ('alt', 'clothes/male_casualsuit03', [1]), ('ayak', 'clothes/shoes04', [0, 1])], ustuste=[('gomlek', 'alt', .006)],
        renk=dict(gomlek='7b848d', alt=('2a2f38', .6), ayak=('26211e', .6)))),
    adam2=ada_(dict(boy=1.82, deri='young_caucasian_male', ten='bd8d6a', sac='14100e', govde=dict(age=.52, muscle=.55, weight=.55), sakal=.5, ustuste=[('mont', 'alt', .008)],
        giy=ISINSAN + [('sac', 'hair/short02'), ('kas', 'eyebrows/eyebrow012'), ('mont', 'clothes/male_casualsuit05', [0, 3]), ('gomlek', 'clothes/male_casualsuit05', [2]), ('alt', 'clothes/male_casualsuit05', [1]), ('ayak', 'clothes/shoes04', [0, 1])],
        renk=dict(mont=('25272b', .7), gomlek=('85868a', .3), alt=('45433e', .6), ayak=('1f1c1a', .6)))),
    adam3=ada_(dict(boy=1.75, deri='young_caucasian_male2', ten='b78763', sac='221813', govde=dict(age=.48, muscle=.6, weight=.45), sakal=.4, yuz={'head-oval': .4}, ustuste=[('kazak', 'alt', .008)],
        giy=ISINSAN + [('sac', 'hair/short01'), ('kas', 'eyebrows/eyebrow010'), ('kazak', 'clothes/male_casualsuit02', [0], dict(duz=1, sis=.004)), ('alt', 'clothes/male_casualsuit02', [1]), ('ayak', 'clothes/shoes05', [0, 1])],
        renk=dict(kazak=('33404f', .9), alt=('26292f', .7), ayak=('8d8a82', .5)))),
    dayi=ada_(dict(boy=1.74, deri='old_caucasian_male', ten='b08161', sac='7d776d', biyikr='6f695f', kas='5f5950', govde=dict(age=.8, muscle=.45, weight=.66), sakal=.3, sakalr='8d877d', yuz={'nose-hump-incr': .5, 'nose-scale-vert-incr': .3}, ek=['kasket'],
        giy=ISINSAN + [('sac', 'hair/short04', None, dict(at=lambda V, W, u: V[:, 2] > u['head'][2] + .115)), ('kas', 'eyebrows/eyebrow009'), ('biyik', 'clothes/rehmanpolanski_moustache_viking'), ('mont', 'clothes/male_elegantsuit01', [0]), ('alt', 'clothes/male_elegantsuit01', [1]), ('ayak', 'clothes/shoes01', [0, 1])],
        renk=dict(mont=('5d5344', .8, 30, 6), alt=('46433d', .7), kasket='4d463c', ayak=('2a211b', .6)), desen=lambda C, P, IS, sur, uc, k: None)),
    esnaf=ada_(dict(boy=1.76, deri='middleage_caucasian_male', ten='b3825f', sac='1f1814', govde=dict(age=.6, muscle=.55, weight=.62), sakal=.3, yuz={'head-square': .3},
        giy=ISINSAN + [('sac', 'hair/short04'), ('kas', 'eyebrows/eyebrow009'), ('biyik', 'clothes/rehmanpolanski_moustache_viking'), ('is', 'clothes/male_worksuit01', [0, 2, 3, 4, 5]), ('gomlek', 'clothes/male_worksuit01', [1]), ('ayak', 'clothes/shoes04', [0, 1])],
        renk=dict(gomlek=('b3afa4', .5), ayak=('26211e', .6), **{'is': ('2c3743', .6)}))),
    kadin1=ada_(dict(boy=1.63, kadin=1, deri='middleage_caucasian_female', ten='c99f7f', sac='2a1c15', govde=dict(age=.6, muscle=.4, weight=.6, cupsize=.5, firmness=.4), ek=['etek', 'ortu'], etekboy=.16, etekgen=.05, ustuste=[('gomlek', 'etek', .016)],
        giy=ISINSAN + [('kas', 'eyebrows/eyebrow010'), ('gomlek', 'clothes/female_elegantsuit01', [0], dict(duz=1, sis=.012, bic=uzat)), ('ayak', 'clothes/shoes03')], renk=dict(gomlek='8a7f70', etek='2b2d35', ortu='75655c', ayak=('232020', .5)))),
    kadin2=ada_(dict(boy=1.66, kadin=1, deri='young_caucasian_female', ten='caa182', sac='1d1512', govde=dict(age=.5, muscle=.45, weight=.5, cupsize=.45, firmness=.5), ek=['etek', 'ortu', 'canta'], etekboy=.1, etekgen=.04, ustuste=[('gomlek', 'etek', .016)],
        giy=ISINSAN + [('kas', 'eyebrows/eyebrow010'), ('gomlek', 'clothes/female_elegantsuit01', [0], dict(duz=1, sis=.014, bic=uzat)), ('ayak', 'clothes/shoes03')], renk=dict(gomlek='26262b', etek='232329', ortu='343a44', canta='4e382a', ayak=('1c1a1a', .5)))),
    kadin3=ada_(dict(boy=1.68, kadin=1, deri='young_caucasian_female2', ten='c99d7e', sac='2e2018', govde=dict(age=.48, muscle=.5, weight=.47, cupsize=.45, firmness=.55), ek=['canta'], gizle=GIZ_KAPALI, ustuste=[('gomlek', 'ten', .004), ('gomlek', 'alt', .008)],
        giy=ISINSAN + [('sac', 'hair/long01'), ('kas', 'eyebrows/eyebrow010'), ('gomlek', 'clothes/female_elegantsuit01', [0], dict(duz=1, sis=.006, bic=uzat)), ('alt', 'clothes/female_casualsuit01', [1]), ('ayak', 'clothes/shoes05', [0, 1])], renk=dict(gomlek='4a4743', alt=('2d3747', .7), canta='241f1d', ayak=('a8a49b', .5)))),
    nene=ada_(dict(boy=1.57, kadin=1, deri='old_caucasian_female', ten='bd9271', sac='8b867d', kas='6f675f', govde=dict(age=.88, muscle=.35, weight=.75, cupsize=.55, firmness=.2), ek=['etek', 'ortu'], etekboy=.11, etekgen=.05, yuz={'head-round': .3}, ustuste=[('gomlek', 'etek', .016)], desen=nene_desen,
        giy=ISINSAN + [('kas', 'eyebrows/eyebrow010'), ('gomlek', 'clothes/female_elegantsuit01', [0], dict(duz=1, sis=.012, bic=uzat)), ('ayak', 'clothes/shoes03')], renk=dict(gomlek='41383d', etek='2c282b', ortu='cbc6ba', ayak=('1f1c1b', .5)))),
    cocuk=ada_(dict(boy=1.28, deri='young_caucasian_male', ten='c39572', sac='1d1512', govde=dict(age=.24, muscle=.45, weight=.5, height=.45), ustuste=[('kazak', 'alt', .006)],
        giy=ISINSAN + [('sac', 'hair/short02'), ('kas', 'eyebrows/eyebrow010'), ('kazak', 'clothes/male_casualsuit04', [1], dict(duz=1, sis=.004)), ('alt', 'clothes/male_casualsuit04', [0]), ('ayak', 'clothes/shoes05', [0, 1])], renk=dict(kazak='7c8790', alt=('39424f', .7), ayak=('55585c', .5)))),
)
