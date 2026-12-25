# Avuç heykeli (kapsüllerden kaynaştırılmış tek gövde) ve kisi.py/giysi.py ile paylaşılan küçük araçlar: srgb, yuzey, dalga, cizgi, RAKAM
# blender -b --factory-startup --python heykel.py -- <klasör>  → pismis/k_heykel.glb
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

def uret():
    bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(KOK + '/pismis', exist_ok=True); heykel()
    bpy.ops.export_scene.gltf(filepath=f'{KOK}/pismis/k_heykel.glb', export_format='GLB', export_yup=True, export_image_format='WEBP', export_image_quality=85, export_animations=False)
    print('HEYKEL', sum(len(q.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for q in o.data.polygons), 'üçgen')
if __name__ == '__main__': uret()
