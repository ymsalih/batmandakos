# İnsanlar ve avuç heykeli: tek parça, eklem topu olmayan gövdeler. Kemikli kabuk yerine
# gövde parçaları kapsüllerden kaynaştırılır (voxel), yumuşatılır, renk ve kıvrım gölgesi köşelere işlenir.
# blender -b --factory-startup --python insan.py -- <klasör>
import bpy, sys, os, math
import numpy as np
from mathutils import Vector, noise
KOK = sys.argv[-1]
def srgb(h): return np.array([(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))])

def sdf_kapsul(P, a, b, ra, rb, yas=(1, 1)):
    """Uçları farklı yarıçaplı kapsül; yas: (x, y) basıklığı"""
    a = np.array(a, float); b = np.array(b, float); s = np.array([1 / yas[0], 1 / yas[1], 1])
    Q = P * s; a = a * s; b = b * s; ab = b - a; t = np.clip(((Q - a) @ ab) / max(1e-9, ab @ ab), 0, 1)
    return np.linalg.norm(Q - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)

def ag(prims, bolge_k, lo, hi, h, ad, hedef):
    """prims: (a, b, ra, rb, yassılık, bölge). Aynı bölge yumuşak, farklı bölgeler sert birleşir → ağ + köşe bölgesi"""
    import bmesh
    n = [int(math.ceil((hi[i] - lo[i]) / h)) + 1 for i in range(3)]
    X = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    D = alan(prims, bolge_k, X)[0].reshape(n)
    V, F = yuzey(D, lo, h)
    me = bpy.data.meshes.new(ad); me.from_pydata(V.tolist(), [], F.tolist()); me.validate()
    o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    sm = o.modifiers.new('s', 'SMOOTH'); sm.factor = .5; sm.iterations = 3; bpy.ops.object.modifier_apply(modifier='s')
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, hedef / max(1, len(me.polygons) * 2)); bpy.ops.object.modifier_apply(modifier='d')
    return o

def alan(prims, k, X):
    bol = {}
    for a, b, ra, rb, y, r in prims:
        d = sdf_kapsul(X, a, b, ra, rb, y); bol[r] = d if r not in bol else smin(bol[r], d, k.get(r, .04))
    ad = list(bol); A = np.stack([bol[r] for r in ad]); return A.min(0), A.argmin(0), ad

def yuzey(D, lo, h):
    """Surface nets: ızgaradan yumuşak dörtgen ağ"""
    S = D < 0; nx, ny, nz = D.shape
    kose = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    sl = lambda c: D[c[0]:nx - 1 + c[0], c[1]:ny - 1 + c[1], c[2]:nz - 1 + c[2]]
    top = sum((sl(c) < 0).astype(int) for c in kose); akt = (top > 0) & (top < 8)
    P = np.zeros(akt.shape + (3,)); W = np.zeros(akt.shape)
    for p in kose:
        for e in range(3):
            if p[e]: continue
            q = list(p); q[e] = 1; a, b = sl(p), sl(q); m = (a < 0) != (b < 0); t = np.where(m, a / np.where(m, a - b, 1), 0)
            for i in range(3): P[..., i] += np.where(m, p[i] + (t if i == e else 0), 0)
            W += m
    idx = -np.ones(akt.shape, int); idx[akt] = np.arange(akt.sum()); I = np.argwhere(akt)
    V = (I + P[akt] / W[akt][:, None]) * h + np.array(lo); F = []
    for e in range(3):
        u, v = (e + 1) % 3, (e + 2) % 3; a = [slice(None)] * 3; b = [slice(None)] * 3; a[e] = slice(0, -1); b[e] = slice(1, None)
        m = S[tuple(a)] != S[tuple(b)]; Q = np.argwhere(m); Q = Q[(Q[:, u] > 0) & (Q[:, v] > 0) & (Q[:, u] < D.shape[u] - 1) & (Q[:, v] < D.shape[v] - 1)]
        yon = S[tuple(a)][tuple(Q.T)]
        def g(du, dv): R = Q.copy(); R[:, u] -= du; R[:, v] -= dv; return idx[tuple(R.T)]
        f = np.stack([g(1, 1), g(0, 1), g(0, 0), g(1, 0)], 1); f[~yon] = f[~yon][:, ::-1]; F.append(f)
    return V, np.concatenate(F)

def dalga(V, f):
    """Ucuz, sürekli gürültü (-1..1)"""
    x, y, z = V[:, 0] * f[0], V[:, 1] * f[1], V[:, 2] * f[2]
    return (np.sin(x + 1.7 * np.sin(z * .6 + y)) + np.sin(z + 1.9 * np.sin(x * .7 + 2.1)) + np.sin(y * 1.3 + 1.4 * np.sin(z * .8 + x * .5))) / 3

def boya(o, prims, k, renk, kivrim, ekstra=None, n=512, son=None):
    """Yüzeyi hafif kıvırır, sonra her dokü noktasının yerini Blender'a yazdırıp rengi orada hesaplar (keskin kenar)"""
    me = o.data; V = np.array([v.co for v in me.vertices]); d, r, ad = alan(prims, k, V); N = np.array([v.normal for v in me.vertices])
    KV = np.array([kivrim.get(a, 0) for a in ad]); V += N * (dalga(V, (14, 14, 66)) * KV[r] * .0035)[:, None]
    me.vertices.foreach_set('co', V.ravel()); me.update()
    for p in me.polygons: p.use_smooth = True
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    me.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.2, island_margin=.004); (n > 512 and bpy.ops.uv.pack_islands(margin=.004)); bpy.ops.object.mode_set(mode='OBJECT')
    m = bpy.data.materials.new('kisi'); m.use_nodes = True; me.materials.append(m); T = m.node_tree
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.bake.margin = 6; R = {}
    for tip in ('POSITION', 'NORMAL'):
        im = bpy.data.images.new(tip, n, n, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; t = T.nodes.new('ShaderNodeTexImage'); t.image = im; T.nodes.active = t
        sc.render.bake.normal_space = 'OBJECT'; bpy.ops.object.bake(type=tip); q = np.empty(n * n * 4, np.float32); im.pixels.foreach_get(q); R[tip] = q.reshape(-1, 4)[:, :3].astype(float); T.nodes.remove(t)
    P = R['POSITION']; Nn = R['NORMAL'] * 2 - 1; dolu = np.abs(P).sum(1) > 1e-6; P = P[dolu]; Nn = Nn[dolu]
    d, r, ad = alan(prims, k, P); C = np.array([srgb(renk[a]) for a in ad])[r]; KV = np.array([kivrim.get(a, 0) for a in ad])[r]
    if ekstra: ekstra(P, C, np.array(ad)[r])
    eklem = np.exp(-((P[:, 2] - 1.15) / .05) ** 2) * (abs(P[:, 0]) > .18) + np.exp(-((P[:, 2] - .5) / .05) ** 2) + .7 * np.exp(-((P[:, 2] - 1.05) / .05) ** 2)
    C *= (1 + dalga(P, (9, 9, 70)) * KV * (.05 + .13 * eklem) + dalga(P, (240, 240, 260)) * .045)[:, None]
    ao = np.ones(len(P))
    for t in (.03, .08, .16): ao -= np.clip(t - alan(prims, k, P + Nn * t)[0], 0, t) / t * .24
    C *= np.clip(ao, .3, 1)[:, None]
    if son: son(P, C)
    C = np.clip(C, 0, 1); C = np.where(C <= .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055)
    im = bpy.data.images.new('renk', n, n); q = np.ones((n * n, 4), np.float32); q[:, :3] = C.mean(0); q[np.nonzero(dolu)[0], :3] = C; im.pixels.foreach_set(q.ravel()); im.update(); im.pack()
    t = T.nodes.new('ShaderNodeTexImage'); t.image = im; p = next(q for q in T.nodes if q.type == 'BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value = .85; T.links.new(t.outputs[0], p.inputs['Base Color'])

EK = dict(Govde=(0, 0, .95), Bacak_L=(-.095, 0, .92), Bacak_R=(.095, 0, .92), Baldir_L=(-.1, .0, .5), Baldir_R=(.1, .0, .5), Kol_L=(-.19, 0, 1.43), Kol_R=(.19, 0, 1.43), Onkol_L=(-.235, .0, 1.15), Onkol_R=(.235, .0, 1.15))
def kisi(ad, o, h=.0145, tri=None):
    tri = tri or 2400
    """o: renkler ve biçim. Yüz +y'ye bakar. Kemikler: gövde, uyluk, baldır, kol, önkol."""
    kadin = o.get('kadin'); en = o.get('en', 1.0); etek = o.get('etek'); basortu = o.get('ortu'); g = []
    G = lambda a, b, ra, rb, y, r: g.append((a, b, ra, rb, y, r))
    # Üst giysi
    G((0, 0, 1.0), (0, -.005, 1.22), .135 * en, .14 * en, (1.15, .82), 'ust'); G((0, 0, 1.2), (0, .0, 1.36), .145 * en, .13 * en, (1.2, .8), 'ust')
    G((-.13, 0, 1.42), (.13, 0, 1.42), .062, .062, (1, 1), 'ust'); G((0, 0, 1.4), (0, 0, 1.47), .095, .062, (1.1, .9), 'ust')
    if kadin and not o.get('yelek'): G((-.06, .06, 1.27), (.06, .06, 1.27), .065, .065, (1, 1), 'ust')
    G((0, 0, .93), (0, 0, 1.0), .135 * en, .135 * en, (1.12, .86), 'ust' if o.get('uzun') else 'alt')
    for s, y in ((-1, 'L'), (1, 'R')):
        K, D = EK['Kol_' + y], EK['Onkol_' + y]
        G((s * .175, 0, 1.415), (D[0], D[1], D[2]), .066 * en, .05, (1, 1), 'ust')
        G((D[0], D[1], D[2]), (s * .245, .03, .97), .048, .038 if not o.get('kisa') else .036, (1, 1), 'ust' if not o.get('kisa') else 'ten')
        G((s * .246, .035, .93), (s * .243, .05, .84), .034, .022, (.75, 1.1), 'ten'); G((s * .23, .06, .92), (s * .22, .085, .87), .013, .011, (1, 1), 'ten')
        U, B = EK['Bacak_' + y], EK['Baldir_' + y]
        G((s * .085, 0, .93), (B[0], 0, B[2]), .097 * en, .066, (1, 1.05), 'alt'); G((B[0], 0, B[2]), (s * .1, -.015, .13), .066, .05 if not o.get('bol') else .064, (1, 1.05), 'alt')
        if o.get('salvar'): G((s * .085, 0, .9), (s * .115, .0, .5), .12, .115, (1, 1), 'alt'); G((s * .115, 0, .5), (s * .105, -.01, .17), .11, .058, (1, 1), 'alt')
        if o.get('sort'): G((s * .085, 0, .9), (s * .105, .0, .6), .108, .1, (1, 1.05), 'alt')
        G((s * .1, -.05, .055), (s * .108, .13, .045), .052, .044, (.95, 1), 'ayak'); G((s * .1, -.055, .03), (s * .108, .15, .03), .046, .04, (1.05, 1), 'taban')
    if o.get('salvar'): G((0, 0, .86), (0, 0, .7), .12, .085, (1, 1), 'alt')
    if etek: G((0, 0, .95), (0, 0, etek), .15, .27, (1.05, .85), 'etek')
    # Baş
    G((0, .0, 1.47), (0, .01, 1.58), .052, .05, (1, 1), 'ten'); G((0, .012, 1.66), (0, .0, 1.725), .078, .093, (.92, 1.05), 'ten'); G((0, .045, 1.6), (0, .03, 1.65), .042, .06, (1, 1), 'ten')
    G((0, .11, 1.675), (0, .1, 1.7), .014, .009, (1, 1), 'ten')
    for s in (-1, 1): G((s * .084, -.0, 1.66), (s * .086, -.005, 1.69), .014, .017, (.6, 1), 'ten')
    if basortu: G((0, -.034, 1.655), (0, -.028, 1.73), .099, .105, (1, 1.04), 'ortu'); G((0, -.03, 1.45), (0, -.03, 1.62), .13, .085, (1.1, .85), 'ortu')
    elif o.get('baret'):
        G((0, -.006, 1.803), (0, -.006, 1.806), .1, .1, (1.04, 1.2), 'baret'); G((0, -.075, 1.872), (0, .065, 1.872), .026, .026, (1, 1), 'baret')
        for i in range(16): a, b = i * math.pi / 8, (i + 1) * math.pi / 8; q = lambda t: (math.cos(t) * .116, math.sin(t) * (.15 if math.sin(t) > 0 else .13) - .004, 1.752 - .004 * max(0, math.sin(t))); G(q(a), q(b), .0125, .0125, (1, 1), 'baret')
    elif o.get('sapka'): G((0, -.0, 1.745), (0, 0, 1.775), .1, .085, (1, 1.12), 'sac'); G((0, .1, 1.74), (0, .15, 1.73), .05, .03, (1.2, 1), 'sac')
    elif not o.get('kel'):
        G((0, -.03, 1.69), (0, -.012, 1.748), .083, .0925, (.97, 1.04), 'sac')
        if kadin: G((0, -.06, 1.68), (0, -.085, 1.42), .085, .06, (1.15, .7), 'sac')
    if o.get('yelek'): G((0, -.0, 1.0), (0, -.0, 1.34), .152, .162, (1.2, .87), 'yelek'); G((-.085, 0, 1.42), (.085, 0, 1.415), .073, .073, (1, 1.1), 'yelek')
    if o.get('kapuson'): G((-.05, -.085, 1.455), (.05, -.085, 1.455), .05, .05, (1, 1), 'ust'); G((0, -.1, 1.42), (0, -.105, 1.37), .055, .035, (1.35, .8), 'ust'); G((-.075, .01, 1.465), (.075, .01, 1.465), .035, .035, (1, 1.6), 'ust')
    if o.get('sirt'): G((0, -.185, 1.07), (0, -.18, 1.31), .115, .105, (1.18, .66), 'sirt'); G((0, -.245, 1.06), (0, -.24, 1.16), .075, .07, (1.15, .55), 'sirt'); G((0, -.17, 1.42), (0, -.17, 1.43), .022, .022, (1.6, .6), 'sirt')
    if o.get('canta'): G((.2, -.02, .98), (.21, -.02, .88), .075, .09, (.5, 1.2), 'canta')
    k = dict(ust=.05, alt=.045, ten=.028, sac=.03, ortu=.05, yelek=.04, el=.007, yuz=.02, goz=.004, baret=.015, kasket=.03, sirt=.035); R = dict(goz='d6cfc4', ten='b98360', sac='17120f', taban='d8d4cc', ayak='2a2624', alt='2c3a52', ust='8a8d92'); R.update({q: v for q, v in o.items() if isinstance(v, str)})
    if basortu: R['ortu'] = basortu
    R['etek'] = o.get('etekr', R['alt']); R['yuz'] = R['ten']; R['el'] = o.get('eldiven', R['ten'])
    m = ag(g, k, (-.36, -.36 if o.get('sirt') else -.24, -.02), (.36, .26, 1.9), h, ad, tri)
    def ek(V, C, r):
        ten = r == 'ten'; x, y, z = V.T
        # Üst giysinin eteği düz biter; önlük, ceket ve gömlek ayrıntısı boyayla
        gov = np.isin(r, ['ust', 'alt']) & (abs(x) < .185) & (z < 1.12); bel = .9 if o.get('uzun') else .985
        if not etek or o.get('uzun'): C[gov & (z > bel), :3] = srgb(R['ust'])
        if not etek: C[gov & (z <= bel), :3] = srgb(R['alt'])
        C[gov & (abs(z - bel) < .006), :3] *= .45
        on = (r == 'ust') & (y > .02) | gov & (z > bel) & (y > .02)
        if o.get('ceket'):
            a = .02 + np.clip(z - 1.02, 0, 1) * .16; ic = on & (abs(x) < a) & (z > bel); C[ic, :3] = srgb(o['ceket'])
            C[on & (abs(abs(x) - a) < .007) & (z > bel), :3] *= .4; C[on & (abs(z - 1.05) < .005) & (abs(abs(x) - .11) < .035), :3] *= .4
        if o.get('gomlek'):
            C[on & (abs(x) < .004) & (z > bel), :3] *= .55; C[on & (abs(x - .001) < .007) & ((z * 11) % 1 < .12), :3] = srgb('d8d4ca')
            C[on & (abs(x - .075) < .04) & (abs(abs(z - 1.29) - .045) < .003), :3] *= .6
        yaka = (r == 'ust') & (z > 1.462); C[yaka, :3] *= .72
        man = (r == 'ust') & (abs(x) > .2) & (abs(z - (1.0 if not o.get('kisa') else 1.155)) < .006); C[man, :3] *= .6
        if o.get('onluk'):
            q = np.isin(r, ['ust', 'alt']) & (y > .0) & (abs(x) < .165) & (z > .6) & ((z < 1.06) | (abs(x) < .115) & (z < 1.36)); C[q, :3] = srgb(o['onluk'])
            C[np.isin(r, ['ust']) & (abs(abs(x) - .09) < .012) & (z >= 1.36), :3] = srgb(o['onluk'])
        if not etek:
            k_ = (r == 'alt') & (z < .88); C[k_ & (y > 0), :3] *= (1 + .22 * np.exp(-((z[k_ & (y > 0)] - .7) / .13) ** 2))[:, None]; C[k_ & (abs(abs(x) - .19) < .006), :3] *= .7
        # Saç çizgisi: alın açık, şakak ve ense saçlı
        if not (basortu or o.get('sapka')):
            sc_ = ten & (z > 1.655) & (y < .025) & (abs(x) < .083) | ten & (z > 1.735); C[sc_, :3] = srgb(R['sac'])
        goz = ten & (y > .07) & (abs(z - 1.69) < .009) & (abs(abs(x) - .034) < .013); C[goz, :3] = srgb('2a1c16')
        kas = ten & (y > .07) & (abs(z - 1.713) < .007) & (abs(abs(x) - .036) < .02); C[kas, :3] = srgb('33241c')
        agiz = ten & (y > .07) & (abs(z - 1.622) < .007) & (abs(x) < .026); C[agiz, :3] = srgb('8e5044')
        if o.get('biyik'): b = ten & (y > .065) & (abs(z - 1.64) < .012) & (abs(x) < .038); C[b, :3] = srgb('241a15')
        if o.get('sakal'): b = ten & (z < 1.645) & (z > 1.56) & (y > .02) & ~agiz; C[b, :3] = C[b, :3] * .35 + srgb('2a1f1a') * .65
        if o.get('ekose'): e = r == 'ust'; C[e & ((x * 21) % 1 < .3), :3] *= .72; C[e & ((z * 21) % 1 < .3), :3] *= .72
        if o.get('desen'): e = r == 'etek'; q = np.sin(x * 60) * np.sin(z * 55 + 1) * np.cos(y * 60) > .35; C[e & q, :3] = srgb(o['desen'])
        kem = (z > .985) & (z < 1.015) & np.isin(r, ['alt', 'ust']) & (abs(x) < .175) & bool(o.get('kemer')); C[kem, :3] = srgb('1a1512')
    boya(m, g, k, R, dict(ust=1, alt=1.1, yelek=.6, etek=1.3, ortu=.8, sac=1.4, ), ek, 512)
    bol(m, ad); return m

def bol(o, ad):
    """Tek kabuk + kemik ağırlıkları (eklem çevresinde yumuşak geçiş)"""
    ar = bpy.data.armatures.new(ad + '_kemik'); a = bpy.data.objects.new(ad + '_kemik', ar); bpy.context.scene.collection.objects.link(a)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = a; a.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    uc = dict(Govde=(0, 0, 1.6), Bacak_L=EK['Baldir_L'], Bacak_R=EK['Baldir_R'], Baldir_L=(-.1, 0, .06), Baldir_R=(.1, 0, .06), Kol_L=EK['Onkol_L'], Kol_R=EK['Onkol_R'], Onkol_L=(-.245, .04, .85), Onkol_R=(.245, .04, .85))
    ust = dict(Bacak_L='Govde', Bacak_R='Govde', Kol_L='Govde', Kol_R='Govde', Baldir_L='Bacak_L', Baldir_R='Bacak_R', Onkol_L='Kol_L', Onkol_R='Kol_R')
    for n, p in EK.items(): b = ar.edit_bones.new(n); b.head = p; b.tail = uc[n]
    for n, p in ust.items(): ar.edit_bones[n].parent = ar.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    V = np.array([v.co for v in o.data.vertices]); x, y, z = V.T; S = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); W = {}
    kol = S((abs(x) - .135 - np.clip(1.45 - z, 0, .5) * .09) / .055) * (z > .72) * (z < 1.5)
    etekli = o.data.name.split('.')[0]
    for s, t in ((-1, 'L'), (1, 'R')):
        yan = S(.5 + s * x / .05); k = kol * (s * x > 0); on = S((1.19 - z) / .08); W['Onkol_' + t] = k * on; W['Kol_' + t] = k * (1 - on)
        bk = S((.99 - z) / .16) * yan * (1 - kol); bd = S((.56 - z) / .12); W['Baldir_' + t] = bk * bd; W['Bacak_' + t] = bk * (1 - bd)
    W['Govde'] = np.clip(1 - sum(W.values()), 0, 1)
    for n, w in W.items():
        vg = o.vertex_groups.new(name=n)
        for i in np.nonzero(w > .01)[0]: vg.add([int(i)], float(w[i]), 'REPLACE')
    o.parent = a; mo = o.modifiers.new('k', 'ARMATURE'); mo.object = a

def heykel():
    """Avuç heykeli: göğe açılmış iki tunç el, dar kaide üstünde"""
    g = []; G = lambda a, b, ra, rb, y=(1, 1), r='tunc': g.append((a, b, ra, rb, y, r))
    for s in (-1, 1):
        G((s * .27, 0, 1.95), (s * .6, 0, 2.45), .33, .4, (1, .95)); G((s * .6, 0, 2.45), (s * 1.02, 0, 3.0), .42, .43, (.68, 1.12)); G((s * .5, -.2, 2.45), (s * .62, -.36, 2.8), .24, .2)
        for i, (y, L) in enumerate(((-.42, .72), (-.15, .95), (.13, 1.0), (.39, .85))):
            a = (s * 1.1, y, 3.02); b = (s * (1.36 + .03 * i), y * 1.1, 3.02 + L * .5); c = (s * (1.33 + .02 * i), y * 1.14, 3.02 + L * .92); d = (s * (1.14 + .02 * i), y * 1.12, 3.02 + L * 1.22)
            G(a, b, .165, .14); G(b, c, .15, .118); G(c, d, .13, .085)
        G((s * .62, -.36, 2.75), (s * .46, -.6, 3.12), .2, .16); G((s * .46, -.6, 3.12), (s * .52, -.66, 3.56), .168, .115)
    k = dict(tunc=.075); m = ag(g, k, (-1.7, -1.1, 1.7), (1.7, 1.0, 5), .035, 'heykel', 9000)
    def pas(P, C): q = np.clip(dalga(P, (3.1, 3.4, 2.6)), 0, 1)[:, None]; C[:] = C * (1 - q * .5) + srgb('5d7a68') * q * .3
    boya(m, g, k, dict(tunc='41332a'), {}, None, 512, pas)
    import bmesh
    b = bmesh.new(); alt = [b.verts.new((x * .95, y * .8, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; ust = [b.verts.new((x * .68, y * .55, 2.0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    b.faces.new(ust); [b.faces.new((alt[i], alt[(i + 1) % 4], ust[(i + 1) % 4], ust[i])) for i in range(4)]
    me = bpy.data.meshes.new('kaide'); b.to_mesh(me); o = bpy.data.objects.new('kaide', me); bpy.context.scene.collection.objects.link(o)
    ma = bpy.data.materials.new('kaide'); ma.use_nodes = True; p = next(q for q in ma.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (*srgb('2c3235'), 1); p.inputs['Roughness'].default_value = .35; me.materials.append(ma)

def cizgi(u, v, P):
    """Noktaların kırık çizgiye uzaklığı"""
    d = np.full(len(u), 9.)
    for (a, b), (c, e) in zip(P, P[1:]):
        t = np.clip(((u - a) * (c - a) + (v - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1); d = np.minimum(d, np.hypot(u - a - t * (c - a), v - b - t * (e - b)))
    return d
RAKAM = {7: [(0, 1), (1, 1), (.36, 0)], 2: [(0, .74), (.12, .92), (.5, 1), (.88, .92), (1, .72), (.86, .5), (.4, .22), (0, 0), (1, 0)]}

KISI = dict(  # Renkler fotoğraflardaki kalabalıktan: siyah, lacivert, gri, haki, toprak
    cocuk=dict(ust='7c8790', kisa=1, alt='39424f', ayak='55585c', sac='1d1512', ten='bd8a66'),
    adam1=dict(ust='6f7882', ekose=1, gomlek=1, alt='2a2f38', biyik=1, en=1.06, ten='a87350'), adam2=dict(ust='202226', ceket='8f9092', alt='3f3e3a', sakal=1, en=1.1, uzun=1, ten='b17d5c'), adam3=dict(ust='33404f', alt='24272c', ceket='b7b3a8', uzun=1, ayak='8d8b85', sac='221915'),
    dayi=dict(ust='4d463c', ceket='a9a18f', alt='46443e', biyik=1, sapka=1, sac='3d3830', en=1.13, uzun=1, bol=1, ten='a26e4d'),
    kadin1=dict(kadin=1, ust='8a7f70', alt='2b2d35', etek=.32, ortu='75655c', uzun=1, ten='c1906d'), kadin2=dict(kadin=1, ust='222226', alt='1d1d22', etek=.16, ortu='2b2f36', uzun=1, canta='4e382a'), kadin3=dict(kadin=1, ust='8b8279', ceket='3a3836', alt='2d3747', uzun=1, sac='32231b', canta='1c1a1a', ayak='a8a49b', ten='c4946f'),
    nene=dict(kadin=1, ust='3d3539', alt='2a2628', etek=.12, desen='6f6354', ortu='c9c4b8', uzun=1, en=1.1), esnaf=dict(ust='b9b5aa', gomlek=1, alt='2b2b30', biyik=1, onluk='2f3a45', en=1.08))
for q in KISI.values():
    for t in [a for a, v in q.items() if v is None]: q.pop(t)
def uret():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sec = sys.argv[sys.argv.index('--') + 1:-1] or list(KISI) + ['heykel']
    os.makedirs(KOK + '/pismis', exist_ok=True)
    import time
    for ad in sec:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
        heykel() if ad == 'heykel' else kisi(ad, KISI[ad])
        bpy.ops.export_scene.gltf(filepath=f'{KOK}/pismis/k_{ad}.glb', export_format='GLB', export_yup=True, export_image_format='WEBP', export_image_quality=85, export_skins=True, export_animations=False)
        n = sum(len(q.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for q in o.data.polygons)
        # Önizleme
        sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); b.inputs[0].default_value = (.75, .82, .9, 1); b.inputs[1].default_value = .7
        L = bpy.data.objects.new('L', bpy.data.lights.new('L', 'SUN')); L.data.energy = 3; L.rotation_euler = (.8, .5, 0); sc.collection.objects.link(L)
        c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; H = 5 if ad == 'heykel' else 1.85; c.data.type = 'ORTHO'; c.data.ortho_scale = H * 1.05
        sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else sc.render.engine
        sc.render.resolution_x, sc.render.resolution_y = (520, 520) if ad == 'heykel' else (260, 520); sc.view_settings.view_transform = 'Standard'
        for yon, a in (('on', math.pi * .88), ('arka', -.35)):
            L.rotation_euler[2] = a - .5; c.location = (math.sin(a) * 6, -math.cos(a) * 6, H / 2); c.rotation_euler = (math.pi / 2, 0, a); sc.render.filepath = f'{KOK}/ara/k_{ad}_{yon}.png'; bpy.ops.render.render(write_still=True)
        print('KISI', ad, n, 'üçgen', f'{os.path.getsize(f"{KOK}/pismis/k_{ad}.glb") // 1024} KB', f'{time.time() - t:.1f} sn', flush=True)
if __name__ == '__main__': uret()
