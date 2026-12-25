# İnsanlar: MakeHuman (MPFB) gövdesi, yüzü, giysisi + kodla yapılan yerel giysiler (şalvar, yelek, poşu, kasket, tülbent).
# Gereken: Blender'da MPFB eklentisi ve MakeHuman paketleri (CC0), bkz. README. Pakette ne varsa MH klasöründen okunur.
# blender -b --python kisi.py -- ad ad ... <klasör>      TASLAK=1: yalnız bakış resmi, düşük doku
import bpy, bmesh, sys, os, math, time
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from heykel import KOK, srgb, yuzey, dalga, cizgi, RAKAM
from kabuk import Kabuk, alan, izgara, S
from bl_ext.user_default.mpfb.services.humanservice import HumanService as HS
from bl_ext.user_default.mpfb.services.targetservice import TargetService as TS
from bl_ext.user_default.mpfb import services as _s
MH = os.environ.get('MH', os.path.expanduser('~/blender-paketleri/paket')).replace('\\', '/')
HEDEF = os.path.dirname(os.path.dirname(_s.__file__)) + '/data/targets'
TASLAK = bool(os.environ.get('TASLAK'))
lum = lambda C: C @ np.array((.2126, .7152, .0722))
CX = bpy.context

def sec(*o):
    bpy.ops.object.select_all(action='DESELECT')
    for q in o: q.select_set(True)
    CX.view_layer.objects.active = o[0]

def ver(me): V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); return V.reshape(-1, 3)

def agirlik(ob):
    """Köşe başına kemik ağırlıkları: {grup: dizi}"""
    W = {g.index: np.zeros(len(ob.data.vertices)) for g in ob.vertex_groups}
    for v in ob.data.vertices:
        for g in v.groups:
            if g.group in W: W[g.group][v.index] = g.weight
    return {g.name: W[g.index] for g in ob.vertex_groups}

def sekil(ob):
    """Yüz ve gövde hedefleri uygulanmış köşeler"""
    V = ver(ob.data)
    if ob.data.shape_keys:
        T = np.zeros_like(V); q = np.empty(V.size); kb = ob.data.shape_keys.key_blocks; kb[0].data.foreach_get('co', q); B = q.reshape(-1, 3).copy()
        for k in list(kb)[1:]: k.data.foreach_get('co', q); T += (q.reshape(-1, 3) - B) * k.value
        V = B + T
    return V

def ada(me):
    """Birbirine bağlı parçalar, büyükten küçüğe numaralı (köşe başına)"""
    at = np.arange(len(me.vertices)); E = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
    while True:
        k = np.minimum(at[E[:, 0]], at[E[:, 1]]); y = at.copy(); np.minimum.at(y, E[:, 0], k); np.minimum.at(y, E[:, 1], k); y = y[y]
        if (y == at).all(): break
        at = y
    u, i, n = np.unique(at, return_inverse=True, return_counts=True); s = np.empty(len(u), int); s[np.argsort(-n, kind='stable')] = np.arange(len(u)); return s[i]

def sil(ob, kal):
    """kal bool ise yalnız o köşelerin yüzleri kalır; sayı ise sıfırdan düzgün bir çizgiyle kesilir (küçük olan yan kalır)"""
    kal = np.asarray(kal); bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    if kal.dtype == bool: at = [v for v in bm.verts if not kal[v.index]]
    else:
        f = {v: float(kal[v.index]) for v in bm.verts}; yeni = []
        for e in list(bm.edges):
            p, q = e.verts; a, b = f[p], f[q]
            if (a < 0) != (b < 0) and abs(a - b) > 1e-9:
                t = a / (a - b)
                if t < .06: f[p] = 0.; continue
                if t > .94: f[q] = 0.; continue
                _, v = bmesh.utils.edge_split(e, p, t); f[v] = 0.; yeni.append(v)
        bmesh.ops.connect_verts(bm, verts=[v for v in bm.verts if f.get(v, 1) == 0.]); at = [v for v in bm.verts if f.get(v, 0) > 1e-7]
    bmesh.ops.delete(bm, geom=at, context='VERTS'); bm.to_mesh(ob.data); bm.free()

def duzle(me, f, n):
    """Köşe değerlerini komşularıyla yumuşatır"""
    E = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', E); a, b = E.reshape(-1, 2).T; k = np.maximum(np.bincount(a, minlength=len(f)) + np.bincount(b, minlength=len(f)), 1)
    for _ in range(n): f = .4 * f + .6 * (np.bincount(a, f[b], len(f)) + np.bincount(b, f[a], len(f))) / k
    return f

def sadelestir(ob, hedef, koru=None):
    n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if n <= hedef: return
    sec(ob); q = ob.modifiers.new('d', 'DECIMATE'); q.ratio = hedef / n
    if koru is not None:
        vg = ob.vertex_groups.new(name='_koru'); V = ver(ob.data); w = 1 - koru(V)
        for t in np.unique(w.round(1)): vg.add(np.nonzero(abs(w - t) < .05)[0].tolist(), float(t), 'REPLACE')
        q.vertex_group = '_koru'; q.vertex_group_factor = .7
    bpy.ops.object.modifier_apply(modifier='d')
    if koru is not None: ob.vertex_groups.remove(ob.vertex_groups['_koru'])

# ------------------------------------------------------------------ Gövde, saç, hazır giysi
def govde(o):
    m = TS.get_default_macro_info_dict(); m.update(dict(gender=0. if o.get('kadin') else 1., age=.5, muscle=.6, weight=.5, height=.5, proportions=.7), **o['govde']); m['race'].update(asian=.12, caucasian=.88, african=0.)
    b = HS.create_human(macro_detail_dict=m)
    for ad, k in o.get('yuz', {}).items():
        for q in (('l-' + ad[2:], 'r-' + ad[2:]) if ad.startswith('*-') else (ad,)):
            f = next(f'{HEDEF}/{d}/{q}.target.gz' for d in os.listdir(HEDEF) if os.path.exists(f'{HEDEF}/{d}/{q}.target.gz')); TS.load_target(b, f, weight=k, name=q)
    r = HS.add_builtin_rig(b, 'game_engine'); P = [('ten', b, None, {})]
    HS.set_character_skin(f'{MH}/skins/{o["deri"]}/{o["deri"]}.mhmat', b, skin_type='MAKESKIN')
    tur = dict(hair='Hair', eyebrows='Eyebrows', eyelashes='Eyelashes', eyes='Eyes', clothes='Clothes')
    for ad, f, *ek in o['giy']:
        k, n = f.split('/'); P.append((ad, HS.add_mhclo_asset(f'{MH}/{k}/{n}/{n}.mhclo', b, asset_type=tur[k], subdiv_levels=0, material_type='MAKESKIN'), ek[0] if ek else None, ek[1] if len(ek) > 1 else {}))
    return b, r, P

def pozla(r, o):
    """MakeHuman'ın kolları açık duruşundan oyunun duruşuna: kollar yanda, bacaklar düz, parmaklar hafif kıvrık"""
    sec(r); bpy.ops.object.mode_set(mode='POSE'); Q = {}; D = r.data.bones; bn = r.pose.bones
    def koy(ad, q): Q[ad] = q; b = bn[ad]; b.matrix = Matrix.Translation(b.head) @ (q.to_matrix() @ D[ad].matrix_local.to_3x3()).to_4x4(); CX.view_layer.update()
    def yon(ad, uc, d): v = D[uc].head_local - D[ad].head_local; koy(ad, v.rotation_difference(Vector(d)))
    ac = o.get('kolac', 0); eg = o.get('egik', 0)
    for t, s in (('l', 1), ('r', -1)):
        yon(f'thigh_{t}', f'calf_{t}', (s * -.012, -.004, -.42)); yon(f'calf_{t}', f'foot_{t}', (s * -.002, .024, -.415)); koy(f'foot_{t}', Quaternion((0, 0, 1), s * -.09))
        yon(f'upperarm_{t}', f'lowerarm_{t}', (s * (.055 + ac), .012, -.283)); yon(f'lowerarm_{t}', f'hand_{t}', (s * (.03 + ac * .5), -.034, -.242))
        el = (D[f'middle_01_{t}'].head_local - D[f'hand_{t}'].head_local); koy(f'hand_{t}', Quaternion((0, 0, 1), s * .35) @ el.rotation_difference(Vector((s * .012, -.03, -.242))))
        for p, k in (('index', .32), ('middle', .42), ('ring', .5), ('pinky', .55)):
            for j in (1, 2, 3):
                a = f'{p}_0{j}_{t}'; at = Q[f'hand_{t}'] if j == 1 else Q[f'{p}_0{j - 1}_{t}']
                # Bükme ekseni: parmak yönü ile avuç yönüne dik
                d = at @ (D[f'{p}_03_{t}'].tail_local - D[f'{p}_01_{t}'].head_local).normalized(); av = Vector((-s, 0, 0)); e = d.cross(av).normalized(); koy(a, Quaternion(e, k * (1. if j < 3 else .7)) @ at)
    bpy.ops.object.mode_set(mode='OBJECT'); CX.view_layer.update()
    uc = {b.name: np.array(r.matrix_world @ b.head) for b in bn}; uc['el_uc'] = np.array(r.matrix_world @ bn['middle_03_l'].tail); return uc

def kolsuz_agirlik(ob, uc, ust):
    """Kol ağırlığını siler; açıkta kalan köşe bulunduğu yerin bacağına ya da beline bağlanır"""
    W = agirlik(ob); V = ver(ob.data); KA = ('lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb') + (('upperarm',) if ust else ()); kol = [g for g in W if g.split('_')[0] in KA]; s = sum((W[g] for g in kol), np.zeros(len(V))); kal = sum((w for g, w in W.items() if g not in kol), np.zeros(len(V)))
    [ob.vertex_groups.remove(ob.vertex_groups[g]) for g in kol]
    for i in np.nonzero((s > .01) & (kal < .1))[0]:
        z = V[i, 2]; g = ('thigh_l' if V[i, 0] * uc['thigh_l'][0] > 0 else 'thigh_r') if z < uc['thigh_l'][2] else 'pelvis' if z < uc['spine_02'][2] else 'spine_02'
        (ob.vertex_groups.get(g) or ob.vertex_groups.new(name=g)).add([int(i)], 1., 'REPLACE')

def kopya(ob, ad, tam=False):
    """Pozlanmış hâlin düz ağı"""
    if tam:
        for q in ob.modifiers:
            if q.type == 'MASK' and q.name != 'Hide helpers': q.show_viewport = False
    for q in ob.modifiers:
        if q.type == 'ARMATURE': q.use_deform_preserve_volume = True
    CX.view_layer.update(); dg = CX.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg); me.transform(ob.matrix_world)
    y = bpy.data.objects.new(ad, me); CX.scene.collection.objects.link(y)
    for g in ob.vertex_groups: y.vertex_groups.new(name=g.name)
    if tam:
        for q in ob.modifiers: q.show_viewport = True
    return y

def resim(ob):
    """Parçanın renk dokusu"""
    for m in ob.data.materials:
        if m and m.node_tree:
            I = [n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image]
            for i in I:
                if any(k in i.name.lower() + i.filepath.lower() for k in ('diffuse', 'color', '_d.', 'eye', 'brow', 'lash', 'beard', 'viking')) and not any(k in i.filepath.lower() for k in ('normal', '_ao', 'spec', 'bump')): return i
            if I: return I[0]

def dosya_ek(ob, i, ek):
    f = bpy.path.abspath(i.filepath).replace('_diffuse', ek); return bpy.data.images.load(f, check_existing=True) if f != bpy.path.abspath(i.filepath) and os.path.exists(f) else None

# ------------------------------------------------------------------ Oyunun kemikleri
KEMIK = dict(pelvis=dict(Kalca=1), spine_01=dict(Kalca=.55, Govde=.45), spine_02=dict(Govde=1), spine_03=dict(Govde=1), clavicle=dict(Govde=1), neck_01=dict(Govde=.45, Bas=.55), head=dict(Bas=1), thigh=dict(Bacak=1), calf=dict(Baldir=1), foot=dict(Ayak=1), ball=dict(Ayak=1), upperarm=dict(Kol=1), lowerarm=dict(Onkol=1), hand=dict(Onkol=1))
def cevir(ob, kaba):
    """MakeHuman ağırlıkları → oyunun 13 (kalabalıkta 9) kemiği"""
    W = agirlik(ob); Y = {}
    for g, w in W.items():
        if g in ('Kuyruk',): Y[g] = w; continue
        t = '_' + g[-1].upper() if g[-2:] in ('_l', '_r') else ''; a = g[:-2] if t else g; k = KEMIK.get(a) or (dict(Onkol=1) if a.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb') else None)
        if not k: continue
        for n, c in k.items():
            if kaba: n = dict(Kalca='Govde', Bas='Govde', Ayak='Baldir').get(n, n)
            n += t if n in ('Bacak', 'Baldir', 'Ayak', 'Kol', 'Onkol') else ''; Y[n] = Y.get(n, 0) + w * c
    ob.vertex_groups.clear(); top = sum(Y.values()); top[top < 1e-4] = 1
    if 'Kuyruk' in Y: ku = Y.pop('Kuyruk'); Y = {n: w * (1 - ku) for n, w in Y.items()}; Y['Kuyruk'] = ku * top
    M = np.array(list(Y.values())) / top; s = np.sort(M, 0)[-4:].min(0); M[M < s] = 0; M /= np.maximum(M.sum(0), 1e-6)
    for n, w in zip(Y, M):
        vg = ob.vertex_groups.new(name=n); [vg.add([int(j)], float(w[j]), 'REPLACE') for j in np.nonzero(w > .012)[0]]

def iskelet(ad, uc, kuyruk, kaba):
    ar = bpy.data.armatures.new(ad + '_kemik'); a = bpy.data.objects.new(ad + '_kemik', ar); CX.scene.collection.objects.link(a); sec(a); bpy.ops.object.mode_set(mode='EDIT')
    def ek(n, bas, u, ata=None): b = ar.edit_bones.new(n); b.head = bas; b.tail = u; b.parent = ar.edit_bones[ata] if ata else None
    or_ = lambda k: np.array((0, uc[k][1], uc[k][2])); kal = or_('pelvis'); kal[2] = uc['thigh_l'][2] + .03; g0 = or_('spine_01'); g0[2] = kal[2] + .09
    if not kaba: ek('Kalca', kal, g0)
    ek('Govde', kal if kaba else g0, or_('neck_01'), None if kaba else 'Kalca')
    if not kaba: ek('Bas', or_('neck_01'), or_('neck_01') + (0, 0, .25), 'Govde')
    if kuyruk is not None: ek('Kuyruk', kuyruk[0], kuyruk[1], 'Bas')
    kok = 'Govde' if kaba else 'Kalca'
    for t in 'lr':
        T = '_' + t.upper(); p = lambda k: uc[f'{k}_{t}']; ek('Bacak' + T, p('thigh'), p('calf'), kok); ek('Baldir' + T, p('calf'), p('foot'), 'Bacak' + T)
        if not kaba: ek('Ayak' + T, p('foot'), p('foot') + (0, .15, -.05), 'Baldir' + T)
        ek('Kol' + T, p('upperarm'), p('lowerarm'), 'Govde'); ek('Onkol' + T, p('lowerarm'), p('hand'), 'Kol' + T)
    bpy.ops.object.mode_set(mode='OBJECT'); return a

# ------------------------------------------------------------------ Kodla yapılan parçalar
def agdan(ad, V, F):
    me = bpy.data.meshes.new(ad); me.from_pydata(np.asarray(V).tolist(), [], np.asarray(F).tolist()); me.validate(); ob = bpy.data.objects.new(ad, me); CX.scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return ob

def kabuktan(ad, B, lo, hi, h=.006, puruz=2):
    lo, hi = np.array(lo), np.array(hi); s = [int(math.ceil((hi[i] - lo[i]) / h)) + 1 for i in range(3)]; V, F = yuzey(izgara(B, lo, s, h).astype(float), lo, h); ob = agdan(ad, V, F)
    if puruz: sec(ob); q = ob.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = puruz; bpy.ops.object.modifier_apply(modifier='s')
    return ob

def agirlik_al(ob, ten, yumusat=6):
    sec(ob); q = ob.modifiers.new('t', 'DATA_TRANSFER'); q.object = ten; q.use_vert_data = True; q.data_types_verts = {'VGROUP_WEIGHTS'}; q.vert_mapping = 'POLYINTERP_NEAREST'; bpy.ops.object.datalayout_transfer(modifier='t'); bpy.ops.object.modifier_apply(modifier='t')
    if yumusat: sec(ob); bpy.ops.object.mode_set(mode='WEIGHT_PAINT'); bpy.ops.object.vertex_group_smooth(group_select_mode='ALL', factor=.6, repeat=yumusat); bpy.ops.object.mode_set(mode='OBJECT')

def kumas(ob, engel, tut, buyu=-.12, kare=45, sert=.4, uzak=.003):
    """Kumaş benzetimi: kumaş biraz bol kesilir, tutulan yerlerden sarkıp kırışır"""
    for e in engel: q = e.modifiers.new('c', 'COLLISION'); e.collision.thickness_outer = .004; e.collision.cloth_friction = 12
    vg = ob.vertex_groups.new(name='_tut'); w = tut(ver(ob.data)); [vg.add([int(j)], float(w[j]), 'REPLACE') for j in np.nonzero(w > .01)[0]]
    m = ob.modifiers.new('k', 'CLOTH'); s = m.settings; s.quality = 6; s.mass = .25; s.tension_stiffness = s.compression_stiffness = 12; s.shear_stiffness = 6; s.bending_stiffness = sert; s.shrink_min = buyu; s.vertex_group_mass = '_tut'; s.air_damping = 2
    c = m.collision_settings; c.use_collision = True; c.collision_quality = 3; c.distance_min = uzak; c.use_self_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = kare; sc = CX.scene; sc.frame_start, sc.frame_end = 1, kare
    for f in range(1, kare + 1): sc.frame_set(f)
    y = bpy.data.meshes.new_from_object(ob.evaluated_get(CX.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = y; ob.vertex_groups.clear(); sc.frame_set(1)
    for e in engel: e.modifiers.remove(e.modifiers['c'])

KOLU = lambda W: sum((w for g, w in W.items() if g.split('_')[0] in ('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb')), 0 * next(iter(W.values())))
def kolsuz_agac(ob):
    V = ver(ob.data); w = KOLU(agirlik(ob)) if ob.vertex_groups else np.zeros(len(V)); return BVHTree.FromPolygons([Vector(v) for v in V], [tuple(p.vertices) for p in ob.data.polygons if max(w[i] for i in p.vertices) < .35])

def disari(dis, ic, pay):
    """Üstteki giysi alttakinin içinden geçmesin: en az pay kadar dışına itilir"""
    bv = BVHTree.FromObject(ic, CX.evaluated_depsgraph_get()); V = ver(dis.data)
    for _ in range(2):
        for i, v in enumerate(V):
            p, n, _j, d = bv.find_nearest(Vector(v), .06)
            if p is None: continue
            u = (Vector(v) - p).dot(n)
            if u < pay and d < .055: V[i] += np.array(n) * (pay - u)
    dis.data.vertices.foreach_set('co', V.ravel()); dis.data.update()

def cepecevre(dis, ic, pay, yo):
    """Beli saran giysi: alttaki kapalı kabuk olduğundan en yakın yüz yanıltır; eksenden dışa ölçülür"""
    bv = BVHTree.FromObject(ic, CX.evaluated_depsgraph_get()); V = ver(dis.data)
    for i, (x, y, z) in enumerate(V):
        r = math.hypot(x, y - yo); d = Vector((x / r, (y - yo) / r, 0)) if r > .02 else None
        if d is None: continue
        h = [q[3] for q in (bv.ray_cast(Vector((0, yo, z + e)) + d * .5, -d) for e in (-.015, 0, .015)) if q[0]]
        if h and r < .5 - min(h) + pay: r = .5 - min(h) + pay; V[i] = (d.x * r, yo + d.y * r, z)
    dis.data.vertices.foreach_set('co', V.ravel()); dis.data.update()

def cevre(engel, z, n=72, yari=.45, mer=(0, 0)):
    """z yüksekliğinde giyinik gövdenin çevresi: her açıda dıştan içe ışın"""
    r = np.zeros(n)
    for i in range(n):
        a = i * 2 * math.pi / n; d = Vector((math.sin(a), math.cos(a), 0))
        for t in engel:
            h = t.ray_cast(Vector((mer[0], mer[1], z)) + d * yari, -d, yari)
            if h[0]: r[i] = max(r[i], yari - h[3])
    if (r == 0).any() and (r > 0).any(): r[r == 0] = r[r > 0].mean()
    return r

def halka(ad, R, mer=(0, 0)):
    """R: [(yarıçaplar, z), …] kesitlerinden kapalı şerit"""
    n = len(R[0][0]); a = np.arange(n) * 2 * math.pi / n; V, F = [], []
    for r, z in R: V += list(np.stack([mer[0] + np.sin(a) * r, mer[1] + np.cos(a) * r, np.broadcast_to(z, n)], 1))
    for j in range(len(R) - 1): F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    return agdan(ad, V, F)

from giysi import EK  # noqa: E402  yerel giysiler ve boyalar

# ------------------------------------------------------------------ Doku
def pisir(ob, n, parca):
    """Kaynak dokular tek resme: renk, saydamlık, parça sırası, yer, yüzey yönü, köşe gölgesi"""
    sc = CX.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.bake.margin = 6; sc.render.bake.normal_space = 'OBJECT'; R = {}; sc.render.bake.use_selected_to_active = False
    ms = ob.data.materials
    def bak(ad, tip, sp=1, bos=0.):
        im = bpy.data.images.new(ad, n, n, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (bos,) * 4; T = []
        for m in ms: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t; T.append((m, t))
        sc.cycles.samples = sp; sec(ob if tip != 'AO' else k); bpy.ops.object.bake(type=tip); q = np.empty(n * n * 4, np.float32); im.pixels.foreach_get(q); R[ad] = q.reshape(-1, 4)[:, :3]
        for m, t in T: m.node_tree.nodes.remove(t)
    def bagla(k):
        for m, p in zip(ms, parca):
            t = m.node_tree; em = next(q for q in t.nodes if q.type == 'EMISSION')
            for l in list(em.inputs[0].links): t.links.remove(l)
            if k == 'renk' and p['cikis']: t.links.new(p['cikis'], em.inputs[0])
            elif k == 'bilgi':
                c = t.nodes.get('bilgi') or t.nodes.new('ShaderNodeCombineColor'); c.name = 'bilgi'; c.inputs[0].default_value = p['no'] / 64; c.inputs[1].default_value = 1; c.inputs[2].default_value = 1; em.inputs[0].default_value = (0, 0, 0, 1)
                if p['alfa']: t.links.new(p['alfa'], c.inputs[1])
                t.links.new(c.outputs[0], em.inputs[0])
            else: em.inputs[0].default_value = (.5, .5, .5, 1)
    bagla('renk'); bak('renk', 'EMIT'); bagla('bilgi'); bak('bilgi', 'EMIT'); bak('yer', 'POSITION'); bak('yon', 'NORMAL'); sc.world.light_settings.distance = .12; 
    # Köşe gölgesi saçsız kopyada: saydam saç kartları tene leke düşürmesin
    k = ob.copy(); k.data = ob.data.copy(); sc.collection.objects.link(k); bm = bmesh.new(); bm.from_mesh(k.data); sc_ = {p['no'] - 1 for p in parca if p['ad'] in SACLI}; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in sc_], context='FACES'); bm.to_mesh(k.data); bm.free(); ob.hide_render = True; as_, ob = ob, k; bak('ao', 'AO', 6 if TASLAK else 20, 1.); ob = as_; ob.hide_render = False; bpy.data.objects.remove(k); return R

def dik(n):  # n² → (n/2)²: yumuşatarak küçültür
    return lambda A: A.reshape(n // 2, 2, n // 2, 2, -1).mean((1, 3)).reshape(-1, A.shape[-1])

def uret(ad, o):
    kaba = o.get('kaba'); n = 1024 if TASLAK or kaba else 2048; bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); sc = CX.scene
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    b, r, P = govde(o); W0 = agirlik(b); V0 = sekil(b); K_YER = {a: Vector(np.average(V0, axis=0, weights=sum(W0[g] for g in gs) > .5)) for a, gs in dict(agiz=('joint-mouth',), goz=('joint-l-eye', 'joint-r-eye')).items()}; uc = pozla(r, o); boy = o['boy']; tam = kopya(b, '_ten', True); L = []
    for a, q, sc_, ek in P: y = kopya(q, a, a == 'ten' and bool(o.get('gizle'))); y['resim'] = resim(q).name if resim(q) else ''; L.append([a, y, sc_, ek])
    # Oyunun yönü: yüz +y'ye, ayak yerde, boy ölçülü
    T = [tam] + [q[1] for q in L]; tam.hide_render = True; V = ver(tam.data); alt = min(ver(q[1].data)[:, 2].min() for q in L); tepe = V[:, 2].max(); k = boy / (tepe - alt); M = Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation((0, 0, -alt))
    for q in T: q.data.transform(M)
    uc = {a: np.array(M @ Vector(v)) for a, v in uc.items()}; [bpy.data.objects.remove(q) for q in [x[1] for x in P] + [r]]
    y = L[0][1]; V = ver(y.data); a_ = np.array(M @ K_YER['agiz']); yk = V[(abs(V[:, 0]) < .01) & (abs(V[:, 2] - a_[2]) < .012)][:, 1].max(); im_ = bpy.data.images[y['resim']]; w_, h_ = im_.size; px = np.empty(w_ * h_ * 4, np.float32); im_.pixels.foreach_get(px); px = px.reshape(h_, w_, 4); U = np.empty(len(y.data.loops) * 2); y.data.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2) % 1; c_ = px[(U[:, 1] * (h_ - 1)).astype(int), (U[:, 0] * (w_ - 1)).astype(int)]; li = np.empty(len(U), int); y.data.loops.foreach_get('vertex_index', li)
    # Paketin ağız noktası burun ucundadır; dudak, onun altında dokunun en kırmızı yeri
    burun = np.array((0, yk, a_[2])); v_ = V[li]; m_ = (abs(v_[:, 0]) < .014) & (v_[:, 1] > yk - .03) & (v_[:, 2] < a_[2] - .02 * (boy / 1.8)) & (v_[:, 2] > a_[2] - .066 * (boy / 1.8)); w_ = np.clip(c_[m_, 0] / np.maximum(c_[m_, 1], .05) - 1.55, 0, 1) ** 2; a_[2] = (v_[m_, 2] * w_).sum() / max(w_.sum(), 1e-9) if w_.sum() > 1e-3 else a_[2] - .042 * (boy / 1.8)
    yk = v_[m_ & (abs(v_[:, 2] - a_[2]) < .008)][:, 1].max(initial=yk - .02); print('DUDAK', ad, 'burnun altında', round((burun[2] - a_[2]) / (boy / 1.8), 4), flush=True)
    # Ağız içi dokuda az yer tutsun diye işaretlenir (silinirse dudak arasından arkası görünür)
    ic_ = np.zeros(len(V)); ic_[li[(c_[:, 1] < .54 * c_[:, 0]) & (c_[:, 0] > .3) & (V[li, 1] < yk - .012)]] = 1; q_ = y.data.attributes.new('agizici', 'FLOAT', 'POINT'); q_.data.foreach_set('value', ic_.astype(np.float32))
    if kaba:  # uzaktaki insanda ağız içi yok: kalan şerit dudak çizgisinde kapanır
        sil(y, ~((ic_ > 0) & (V[:, 1] < yk - .024))); V = ver(y.data); q_ = np.empty(len(V), np.float32); y.data.attributes['agizici'].data.foreach_get('value', q_); q_ = (q_ > 0) & (V[:, 1] < yk - .013) & (abs(V[:, 2] - a_[2]) < .02); V[q_, 2] = a_[2]; y.data.vertices.foreach_set('co', V.ravel()); y.data.update()
    # Seçilen adalar ve kesimler
    for q in L:
        a, y, s_, ek = q; V = ver(y.data); kal = np.ones(len(V), bool)
        if s_ is not None: kal &= np.isin(ada(y.data), s_)
        if not kal.all(): sil(y, kal)
        if 'kes' in ek: sil(y, duzle(y.data, ek['kes'](ver(y.data), agirlik(y), uc), 5))
        if 'kesz' in ek: sil(y, ek['kesz'](ver(y.data), uc))
        if 'bic' in ek: V = ek['bic'](ver(y.data), uc); y.data.vertices.foreach_set('co', V.ravel()); y.data.update()
        if ek.get('sis'): V = ver(y.data); N = np.array([v.normal for v in y.data.vertices]); V += N * (ek['sis'](V, uc) if callable(ek['sis']) else ek['sis'])[..., None] if callable(ek['sis']) else N * ek['sis']; y.data.vertices.foreach_set('co', V.ravel()); y.data.update()
        if 'sim' in ek:
            sec(y); m_ = y.modifiers.new('b', 'SUBSURF'); m_.subdivision_type = 'CATMULL_CLARK'; m_.levels = 1 if TASLAK else 2; bpy.ops.object.modifier_apply(modifier='b'); g_ = [(q_.name, w_) for q_, w_ in zip(y.vertex_groups, agirlik(y).values())]; kumas(y, [tam], lambda V: ek['sim'][0](V, uc), buyu=ek['sim'][1], kare=22 if TASLAK else 40)
            for n_, w_ in g_: vg = y.vertex_groups.get(n_) or y.vertex_groups.new(name=n_); [vg.add([int(j)], float(w_[j]), 'REPLACE') for j in np.nonzero(w_ > .01)[0]]
    kuy = None; K = dict(agiz=np.array((0, yk, a_[2])), burun=burun, goz=np.array(M @ K_YER['goz']), uc=uc, tam=tam, L={q[0]: q[1] for q in L}, o=o, boy=boy, araclar=globals())
    for e in o.get('ek', []):
        for a, y in EK[e](K): L.append([a, y, None, {}]); y['resim'] = ''; K['L'][a] = y
    for q in L:
        if 'at' in q[3]: sil(q[1], ~q[3]['at'](ver(q[1].data), agirlik(q[1]), uc))
    if 'yelek' in K['L']:  # kol ağzı gömleğe oturur, omuzda kalkmaz
        y = K['L']['yelek']; V = ver(y.data); bv = BVHTree.FromObject(K['L']['gomlek'], CX.evaluated_depsgraph_get()); w = S((abs(V[:, 0]) - abs(uc['upperarm_l'][0]) + .06) / .045) * S((V[:, 2] - uc['upperarm_l'][2] + .16) / .05)
        for i in np.nonzero(w > .02)[0]:
            p_, n_, _j, d_ = bv.find_nearest(Vector(V[i]), .12)
            if p_: V[i] += (np.array(p_ + n_ * .005) - V[i]) * w[i]
        y.data.vertices.foreach_set('co', V.ravel()); y.data.update()
    for dis, ic, pay in o.get('ustuste', ()): cepecevre(K['L'][dis], K['L'][ic], pay, uc['pelvis'][1]) if 'kusak' in K['L'] and dis in ('kusak', 'yelek') and ic in ('alt', 'kusak') else disari(K['L'][dis], K['L'][ic], pay)
    if 'ortu' in K['L']: y = L[0][1]; V = ver(y.data); sil(y, (alan([K['ortu_B']], V)[0] > -.004) & ~((V[:, 1] < K['ortu_y']) & (V[:, 2] > uc['neck_01'][2] + .03)))
    if 'salvar' in o.get('ek', ()) or 'etek' in o.get('ek', ()): y = L[0][1]; V = ver(y.data); sil(y, ~((V[:, 2] < uc['thigh_l'][2] + .08) & (V[:, 2] > uc['foot_l'][2] + .1) & (KOLU(agirlik(y)) < .3)))
    if o.get('gizle'): y = L[0][1]; sil(y, ~o['gizle'](ver(y.data), agirlik(y), uc))
    if o.get('kuyruk'):
        y = K['L']['sac']; V = ver(y.data); bas = np.array((0, *o['kuyruk'][0])) * boy; u = np.array((0, *o['kuyruk'][1])) * boy; kuy = (bas, u); w = S((bas[1] + .012 - V[:, 1]) / .035) * S((bas[2] + .06 - V[:, 2]) / .05); vg = y.vertex_groups.new(name='Kuyruk'); [vg.add([int(j)], float(w[j]), 'REPLACE') for j in np.nonzero(w > .01)[0]]
    # Şalvar, etek, kuşak, yelek ele yakın durur ama kolla birlikte gitmez
    for g_, y, *_ in L:
        if g_ in ('alt', 'etek', 'kusak', 'yelek'): kolsuz_agirlik(y, uc, g_ != 'yelek')
    # Üçgen bütçesi
    HB = o.get('ucgen', dict(ten=1500, sac=700) if kaba else dict(ten=5600, sac=3000)); top = o.get('hedef', 4200 if kaba else 18000); say = {q[0]: sum(len(p.vertices) - 2 for p in q[1].data.polygons) for q in L}; pay = {a: min(s_, HB.get(a, 1e9)) for a, s_ in say.items()}; kk = min(1, (top - sum(v for a, v in pay.items() if a in HB)) / max(1, sum(v for a, v in pay.items() if a not in HB)))
    zb = uc['neck_01'][2] + .05
    for q in L: sadelestir(q[1], int(pay[q[0]] * (1 if q[0] in HB else kk)), (lambda V: np.maximum(.9 * (V[:, 2] > zb) * (V[:, 1] > -.02), .7 * (abs(V[:, 0]) > abs(uc['hand_l'][0]) - .05) * (V[:, 2] < uc['hand_l'][2] + .03))) if q[0] == 'ten' else None)
    # Tek ağ: parça başına bir malzeme
    parca = []
    for i, (a, y, s_, ek) in enumerate(L):
        m = bpy.data.materials.new(a); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); em = t.nodes.new('ShaderNodeEmission'); ou = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(em.outputs[0], ou.inputs[0]); p = dict(ad=a, no=i + 1, cikis=None, alfa=None)
        if not y.data.uv_layers: y.data.uv_layers.new(name='kay')
        y.data.uv_layers[0].name = 'kay'; [y.data.uv_layers.remove(q) for q in list(y.data.uv_layers)[1:]]
        if y.get('resim'):
            im = bpy.data.images[y['resim']]; uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'kay'; x = t.nodes.new('ShaderNodeTexImage'); x.image = im; t.links.new(uv.outputs[0], x.inputs[0]); p['cikis'] = x.outputs[0]
            if ek.get('duz') and dosya_ek(y, im, '_ao'): x.image = dosya_ek(y, im, '_ao'); x.image.colorspace_settings.name = 'Non-Color'
            elif a in SACLI: p['alfa'] = x.outputs[1]
            else:
                g = dosya_ek(y, im, '_ao')
                if g: g.colorspace_settings.name = 'Non-Color'; z = t.nodes.new('ShaderNodeTexImage'); z.image = g; t.links.new(uv.outputs[0], z.inputs[0]); mx = t.nodes.new('ShaderNodeVectorMath'); mx.operation = 'MULTIPLY'; t.links.new(x.outputs[0], mx.inputs[0]); t.links.new(z.outputs[0], mx.inputs[1]); p['cikis'] = mx.outputs[0]
        y.data.materials.clear(); y.data.materials.append(m); y.data.polygons.foreach_set('material_index', [0] * len(y.data.polygons)); parca.append(p); [setattr(q, 'use_smooth', True) for q in y.data.polygons]
        for at_ in [q.name for q in y.data.attributes if q.name in ('sharp_edge', 'sharp_face', 'custom_normal')]: y.data.attributes.remove(y.data.attributes[at_])
    for q in L: cevir(q[1], kaba)
    ob = L[0][1]; sec(ob, *[q[1] for q in L[1:]]); bpy.ops.object.join(); ob.name = ob.data.name = ad; me = ob.data
    # Doku yerleşimi: parçaların kendi açılımı, yüz daha çok yer alır; kodla yapılanlar akıllı açılım
    me.uv_layers.new(name='UVMap', do_init=True); me.uv_layers.active = me.uv_layers['UVMap']; me.uv_layers['UVMap'].active_render = True; mi = np.empty(len(me.polygons), int); me.polygons.foreach_get('material_index', mi); yok = [i for i, p in enumerate(parca) if not p['cikis']]
    for ed in (1,):
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
        if yok: me.polygons.foreach_set('select', np.isin(mi, yok)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    U = np.empty(len(me.loops) * 2); me.uv_layers['UVMap'].data.foreach_get('uv', U); U = U.reshape(-1, 2); c = np.array([p.center for p in me.polygons]); nr = np.array([p.normal for p in me.polygons]); LP = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', LP); lp = np.repeat(np.arange(len(LP)), LP); ad_ = np.array([p['ad'] for p in parca])[mi]
    kat = np.where((ad_ == 'ten') & (c[:, 2] > zb), 2.9, 1.) * np.where(np.isin(ad_, ('goz', 'kas', 'kirpik', 'biyik', 'sakal')), 2.8, 1.) * np.where(np.isin(ad_, ('ayak', 'corap')), .8, 1.)
    if 'agizici' in me.attributes:
        q_ = np.empty(len(me.vertices), np.float32); me.attributes['agizici'].data.foreach_get('value', q_); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li); kat[np.bincount(lp, q_[li]) / LP > .6] = .25; me.attributes.remove(me.attributes['agizici'])
    U *= kat[lp][:, None]; me.uv_layers['UVMap'].data.foreach_set('uv', U.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.pack_islands(margin=.002, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    R = pisir(ob, n, parca); no = np.rint(R['bilgi'][:, 0] * 64).astype(int); C = R['renk'].astype(float); dolu = no > 0; Pz = R['yer'][dolu].astype(float); Nn = R['yon'][dolu] * 2 - 1; ao = R['ao'][dolu, 0]; ID = np.array([''] + [p['ad'] for p in parca])[np.clip(no, 0, len(parca))][dolu]; c = C[dolu]
    tel = Pz[(ID == 'sac') & (R['bilgi'][dolu, 1] > .5)]
    if len(tel):
        tel = tel[::max(1, len(tel) // 9000)]; kd = KDTree(len(tel)); [kd.insert(Vector(q), i) for i, q in enumerate(tel)]; kd.balance(); K['sacuz'] = lambda Q: np.array([kd.find_n(Vector(q), 14)[-1][2] for q in Q])
    EK['boya'](K, c, Pz, Nn, ID, ao); g = .5 + .5 * np.clip(ao / max(1e-3, np.percentile(ao, 92)), 0, 1); g[np.isin(ID, ('goz',) + SACLI)] = 1; q = np.isin(ID, ('ten', 'sort')); g[q] = .45 + .55 * g[q]; c *= g[:, None]
    # Saç kartının dışındaki boşluk da saydam: yoksa kartın kenarı nokta nokta görünür
    sm = np.zeros(n * n, bool); sm[dolu] = np.isin(ID, SACLI); sm = sm.reshape(n, n)
    for _ in range(6): sm = sm | np.roll(sm, 1, 0) | np.roll(sm, -1, 0) | np.roll(sm, 1, 1) | np.roll(sm, -1, 1)
    alfa = np.where(sm.ravel(), .1, 1.); q = np.isin(ID, SACLI); alfa[np.nonzero(dolu)[0][q]] = np.clip(R['bilgi'][dolu, 1][q] * 1.25, .1, 1);  # .1: tam saydamda sıkıştırma rengi siler
    C[dolu] = np.clip(c, 0, 1); C[~dolu] = c.mean(0); k_ = dik(n); A = np.concatenate([C, alfa[:, None]], 1); A = k_(A); n //= 2; q = A[:, :3]; q = np.where(q <= .0031308, q * 12.92, 1.055 * q ** (1 / 2.4) - .055); A[:, :3] = q
    if os.environ.get('ARA'):
        for a_ in ('renk', 'bilgi', 'ao'): i_ = bpy.data.images.new('x' + a_, n * 2, n * 2); q_ = np.ones((4 * n * n, 4), np.float32); q_[:, :3] = R[a_]; i_.pixels.foreach_set(q_.ravel()); i_.filepath_raw = f'{KOK}/ara/x_{ad}_{a_}.png'; i_.file_format = 'PNG'; i_.save()
    im = bpy.data.images.new(ad, n, n, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(A.astype(np.float32).ravel()); im.update(); im.pack(); sacm = [i for i, p in enumerate(parca) if p['ad'] in SACLI]
    me.materials.clear()
    for a in ('kisi', 'kisi_sac'):
        m = bpy.data.materials.new(a); m.use_nodes = True; t = m.node_tree; x = t.nodes.new('ShaderNodeTexImage'); x.image = im; bs = next(q for q in t.nodes if q.type == 'BSDF_PRINCIPLED'); bs.inputs['Roughness'].default_value = .82; t.links.new(x.outputs[0], bs.inputs['Base Color']); me.materials.append(m)
        if a == 'kisi_sac': mt = t.nodes.new('ShaderNodeMath'); mt.operation = 'GREATER_THAN'; mt.inputs[1].default_value = .45; t.links.new(x.outputs[1], mt.inputs[0]); t.links.new(mt.outputs[0], bs.inputs['Alpha']); m.use_backface_culling = False
        else: m.use_backface_culling = True
    # Tümüyle saydam saç üçgenleri atılır: hem boşuna çizilir hem kenarları çizgi olur
    sf = np.nonzero(np.isin(mi, sacm))[0]; UV = np.empty(len(me.loops) * 2); me.uv_layers['UVMap'].data.foreach_get('uv', UV); UV = UV.reshape(-1, 2); b_ = np.array([(i, j, 8 - i - j) for i in range(1, 7) for j in range(1, 8 - i)]) / 8; at_ = []
    for f in sf:
        ls = me.polygons[f].loop_indices; dol = 0
        for j in range(1, len(ls) - 1): p_ = np.clip((b_ @ UV[[ls[0], ls[j], ls[j + 1]]] * n).astype(int), 0, n - 1); dol = max(dol, (A[p_[:, 1] * n + p_[:, 0], 3] > .42).sum())
        if dol < 2: at_.append(int(f))
    me.polygons.foreach_set('material_index', np.isin(mi, sacm).astype(int)); me.uv_layers.remove(me.uv_layers['kay']); bpy.data.objects.remove(tam); bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in at_], context='FACES'); bm.to_mesh(me); bm.free(); a = iskelet(ad, uc, kuy, kaba); ob.parent = a; mo = ob.modifiers.new('k', 'ARMATURE'); mo.object = a; return ob, a

SACLI = ('sac', 'kas', 'kirpik', 'biyik', 'sakal')

def bakis(ad, o, ob):
    sc = CX.scene; w = sc.world; w.use_nodes = True; q = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); q.inputs[0].default_value = (.75, .82, .9, 1); q.inputs[1].default_value = .6
    L = bpy.data.objects.new('L', bpy.data.lights.new('L', 'SUN')); L.data.energy = 2.3; sc.collection.objects.link(L); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; sc.render.engine = 'BLENDER_EEVEE'; sc.view_settings.view_transform = 'Standard'
    for y, a, H, olc, r in (('on', math.pi + .4, .93, 2., (560, 900)), ('arka', .4, .93, 2., (560, 900)), ('yuz', math.pi + .35, o['boy'] * .925, .44, (620, 620))):
        sc.render.resolution_x, sc.render.resolution_y = r; c.data.ortho_scale = olc; L.rotation_euler = (.85, .2, a - .6); c.location = (math.sin(a) * 6, -math.cos(a) * 6, H); c.rotation_euler = (math.pi / 2, 0, a); sc.render.filepath = f'{KOK}/ara/k_{ad}_{y}.png'; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    from giysi import KISI
    for ad in sys.argv[sys.argv.index('--') + 1:-1] or list(KISI):
        t = time.time(); ob, a = uret(ad, KISI[ad]); sec(a, ob); f = f'{KOK}/pismis/k_{ad}.glb'
        if not TASLAK: bpy.ops.export_scene.gltf(filepath=f, use_selection=True, export_format='GLB', export_yup=True, export_image_format='WEBP', export_image_quality=88, export_skins=True, export_animations=False)
        bakis(ad, KISI[ad], ob); print('KISI', ad, sum(len(p.vertices) - 2 for p in ob.data.polygons), 'üçgen', f'{os.path.getsize(f) // 1024} KB', f'{time.time() - t:.1f} sn', flush=True)
