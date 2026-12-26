# Açılış ekranının resmi: gün batımında at başı petrol kuyusu, önünde kırmızı-beyaz takım. Oyunun kendi modellerinden.
# blender -b --factory-startup --python acilis.py -- <dik|yan> <çıktı.png> [ölçek 0-1] [örnek]     (acilis.sh ikisini de üretir)
import bpy, bmesh, math, os, random, sys
import numpy as np
from mathutils import Euler, Matrix, Vector, noise
K = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/')
A = sys.argv[sys.argv.index('--') + 1:]
YON, CIKTI, OLCEK, ORNEK = A[0], A[1], float(A[2]) if len(A) > 2 else 1, int(A[3]) if len(A) > 3 else 160
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
srgb = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)

def tip(nt, t): return next(n for n in nt.nodes if n.type == t)
def mal(ad, renk, puruz=.8, **k):
    m = bpy.data.materials.new(ad); m.use_nodes = True; b = tip(m.node_tree, 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = srgb(renk) if isinstance(renk, str) else renk; b.inputs['Roughness'].default_value = puruz
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def nesne(ad, me, m=None):
    o = bpy.data.objects.new(ad, me); sc.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def bos(ad, yer=(0, 0, 0), ana=None): o = bpy.data.objects.new(ad, None); sc.collection.objects.link(o); o.location = yer; o.parent = ana; return o
def al(ad):
    once = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{K}/pismis/{ad}.glb'); return [o for o in bpy.data.objects if o not in once]

# ---- Petrol kuyusu (ölçüler view.ts pompa() ile aynı)
def pompa(yer, a, boy=1., don=0.):
    kok = bos('pompa', yer); kok.scale = (boy,) * 3; kok.rotation_euler.z = don
    px, py = 2.9 + math.sin(a) * .45, 2 + math.cos(a) * .45; eg = math.asin(math.cos(a) * .45 / 2.6); ux, uy = .3 + 2.6 * math.cos(eg), 5 + 2.6 * math.sin(eg)
    for ad, x, z, r in (('v_pompa', 0, 0, 0), ('v_pkiris', .3, 5, eg), ('v_pkrank', 2.9, 2, -a), ('v_pkol', ux, uy, math.atan2(px - ux, uy - py)), ('v_pcubuk', -2.78, 5 - 3.05 * math.sin(eg), 0)):
        e = bos(ad, (x, 0, z), kok); e.rotation_euler.y = -r
        for o in al(ad):
            if o.parent is None: o.parent = e

# ---- Futbolcular: kosu.ts'teki don() gibi, kemik model ekseninde döner (x>0 öne, z>0 sağa açar; three ekseni)
def futbolcu(yer, poz, don=0., boy=1.):
    ob = al('k_topcu'); ar = next(o for o in ob if o.type == 'ARMATURE'); C = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
    ar.location = yer; ar.rotation_mode = 'XYZ'; ar.rotation_euler = (0, 0, don); ar.scale = (boy,) * 3
    for ad, r in poz.items():
        pb = ar.pose.bones[next(b.name for b in ar.pose.bones if b.name.split('.')[0].rstrip('0123456789').rstrip('_') == ad or b.name == ad)]
        R = C @ Euler([math.radians(q) for q in (tuple(r) + (0, 0))[:3]], 'XYZ').to_matrix() @ C.transposed(); B = pb.bone.matrix_local.to_3x3()
        pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (B.inverted() @ R @ B).to_quaternion()
    for o in ob:
        if o.type != 'MESH': continue
        me = o.data
        if me.attributes.get('custom_normal'): me.attributes.remove(me.attributes['custom_normal'])
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1
        for m in me.materials: b = tip(m.node_tree, 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .62; b.inputs['Sheen Weight'].default_value = .25
    return ar

# ---- Bayrak: çubuklu kırmızı-beyaz, rüzgârda
def bayrak(dip, tepe, en=1.75, boy=1.12):
    dip, tepe = Vector(dip), Vector(tepe); d = (tepe - dip).normalized(); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=16, radius1=.02, radius2=.016, depth=(tepe - dip).length, cap_ends=True); me = bpy.data.meshes.new('sopa'); bm.to_mesh(me); bm.free()
    o = nesne('sopa', me, mal('sopa', 'b9a68a', .5)); o.location = (dip + tepe) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    nu, nv = 140, 70; V, F, r = [], [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv; g = u ** .8
            V.append(tepe - d * (.05 + v * boy) + Vector((u * en * .93, .30 * g * math.sin(u * 9.5 - v * 1.6 + .5) + .07 * g * math.sin(u * 21 + v * 5), -.34 * u * u * en / 2.5 + .10 * g * math.sin(u * 7.5 + v * 1.2))))
    for j in range(nv):
        for i in range(nu): q = j * (nu + 1) + i; F.append((q, q + 1, q + nu + 2, q + nu + 1)); r.append(int(i / nu * 7) % 2)
    me = bpy.data.meshes.new('bayrak'); me.from_pydata(V, [], F); o = nesne('bayrak', me)
    for ad, c in (('kirmizi', 'b5141f'), ('beyaz', 'f3eee4')):
        m = mal(ad, c, .75, Sheen_Weight=.3); nt = m.node_tree; b = tip(nt, 'BSDF_PRINCIPLED'); t = nt.nodes.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = srgb(c); k = nt.nodes.new('ShaderNodeMixShader'); k.inputs[0].default_value = .45; nt.links.new(b.outputs[0], k.inputs[1]); nt.links.new(t.outputs[0], k.inputs[2]); nt.links.new(k.outputs[0], tip(nt, 'OUTPUT_MATERIAL').inputs[0]); me.materials.append(m)
    me.polygons.foreach_set('material_index', r); me.polygons.foreach_set('use_smooth', [True] * len(F))

# ---- Yer: önde çim saha ve çizgisi, arkada bozkır ve Raman'ın sırtları
def yer():
    n = 240; V, F = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            y = -10 + (j / n) ** 2.4 * 900; x = (i / n - .5) * (60 + (y + 10) * 2.4); s = min(1, max(0, (y - 40) / 260)); h = s * (noise.fractal(Vector((x * .006, y * .006, 3)), 1, 2.1, 5) + .35) * 46 + (min(1, max(0, (y - 13) / 10)) * noise.noise(Vector((x * .13, y * .13, 0))) * .35)
            V.append((x, y, h - .02))
    for j in range(n):
        for i in range(n): q = j * (n + 1) + i; F.append((q, q + 1, q + n + 2, q + n + 1))
    me = bpy.data.meshes.new('yer'); me.from_pydata(V, [], F); me.polygons.foreach_set('use_smooth', [True] * len(F)); m = mal('bozkir', '7a6238', .95); nt = m.node_tree; b = tip(nt, 'BSDF_PRINCIPLED'); t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = .35; t.inputs['Detail'].default_value = 9; c = nt.nodes.new('ShaderNodeTexCoord'); r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = srgb('4c4226'); r.color_ramp.elements[1].color = srgb('a5854c'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .35, .68
    nt.links.new(c.outputs['Object'], t.inputs['Vector']); nt.links.new(t.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); nesne('yer', me, m)
    # Çim: iki tonlu biçilmiş şeritler, ince yapraklar
    N = 330000; rg = np.random.default_rng(5); X = rg.uniform(-9, 9, N); Y = -7.5 + 19.5 * rg.random(N) ** 1.25; a = rg.uniform(0, math.tau, N); hh = rg.uniform(.028, .06, N); w = .0042 + .0012 * np.clip(Y, 0, 12); e = rg.uniform(.2, .9, N) * hh
    P = np.empty((N, 3, 3)); P[:, 0] = np.stack([X - np.cos(a) * w, Y - np.sin(a) * w, X * 0], 1); P[:, 1] = np.stack([X + np.cos(a) * w, Y + np.sin(a) * w, X * 0], 1); P[:, 2] = np.stack([X - np.sin(a) * e, Y + np.cos(a) * e, hh], 1)
    me = bpy.data.meshes.new('cim'); me.vertices.add(N * 3); me.vertices.foreach_set('co', P.ravel()); me.loops.add(N * 3); me.loops.foreach_set('vertex_index', np.arange(N * 3)); me.polygons.add(N); me.polygons.foreach_set('loop_start', np.arange(N) * 3); me.update(calc_edges=True)
    cizgi = (abs(Y - 1.55) < .06) | (abs(np.hypot(X - .4, Y - 1.55) - 3.4) < .06); me.polygons.foreach_set('material_index', np.where(cizgi, 2, (np.floor(X / 2.2) % 2)).astype(int))
    nesne('cim', me)
    for ad, c in (('cim1', '4e7a2c'), ('cim2', '3a6424'), ('kirec', 'f1efe6')): me.materials.append(mal(ad, c, .7))
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 1, 0)); o = bpy.context.object; o.scale = (19, 22, 1); o.data.materials.append(mal('toprak', '24351a', .95))

def top(yer, r=.11):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1); g = bpy.context.object; g.data.name = 'ico'; bpy.data.objects.remove(g)
    # Kesik yirmiyüzlü: beşgenler siyah
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); kose = [v.co.normalized() for v in bm.verts]; bm.free(); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=r)
    me = bpy.data.meshes.new('top'); bm.to_mesh(me); bm.free(); o = nesne('top', me); me.materials.append(mal('ak', 'f2f0ea', .4)); me.materials.append(mal('kara', '17181a', .4)); o.location = yer; o.rotation_euler = (.5, .3, .2)
    me.polygons.foreach_set('material_index', [int(max(p.center.normalized().dot(k) for k in kose) > .94) for p in me.polygons]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))

DIK = YON == 'dik'
yer(); pompa(*(((1.15, 19, 0), .75, 1.2, .16) if DIK else ((1.2, 17, 0), .75, 1.5, .18))); pompa((-26, 74, 1.2), 2.4, 1.5, -.3); pompa((38, 105, 2), 4.2, 1.5, .5)
AYAK = {'Bacak_L': (0, 0, -7), 'Bacak_R': (0, 0, 7)}
futbolcu((-.64, 0, 0), AYAK | {'Kol_R': (0, -10, 80), 'Onkol_R': (16,), 'Kol_L': (0, 0, -148), 'Onkol_L': (34,), 'Bas': (6, -12)}, -.05, .985)
futbolcu((0, .1, 0), {'Kol_R': (0, -13, 70), 'Onkol_R': (18,), 'Kol_L': (0, 13, -70), 'Onkol_L': (18,), 'Bacak_L': (0, 0, -5), 'Bacak_R': (28, 0, 4), 'Baldir_R': (-50,), 'Ayak_R': (14,), 'Bas': (10, 5)}, 0, 1.01)
sag = futbolcu((.65, 0, 0), AYAK | {'Kol_L': (0, 10, -80), 'Onkol_L': (16,), 'Kol_R': (0, 0, 138), 'Onkol_R': (12,), 'Bas': (9, 10)}, .05)
bpy.context.view_layer.update(); el = sag.matrix_world @ next(b for b in sag.pose.bones if b.name.startswith('Onkol_R')).tail; d = Vector((.10, .05, 1)).normalized()
top((.12, .5, .12)); bayrak(el - d * .5, el + d * (1.12 if DIK else 1.4), *((1.25, .92) if DIK else (1.45, 1.05)))

# ---- Işık: güneş kuyunun arkasında alçakta, önden yumuşak gök ışığı
sc.world = w = bpy.data.worlds.new('w'); w.use_nodes = True; nt = w.node_tree; bg = tip(nt, 'BACKGROUND'); L = nt.links.new; N_ = nt.nodes.new
ko = N_('ShaderNodeTexCoord'); ay = N_('ShaderNodeSeparateXYZ'); L(ko.outputs['Generated'], ay.inputs[0]); rp = N_('ShaderNodeValToRGB'); L(ay.outputs[2], rp.inputs[0]); cr = rp.color_ramp; cr.interpolation = 'EASE'
for k, (p, c) in enumerate(((0, 'ffcf87'), (.05, 'ffb066'), (.13, 'f0805a'), (.26, 'a8627a'), (.45, '4d5684'), (1, '1c2f56'))): e = cr.elements[k] if k < 2 else cr.elements.new(p); e.position = p; e.color = srgb(c)
# İnce bulutlar: göğe serilmiş gürültü
bl = N_('ShaderNodeVectorMath'); bl.operation = 'DIVIDE'; L(ko.outputs['Generated'], bl.inputs[0]); cb = N_('ShaderNodeCombineXYZ'); mx = N_('ShaderNodeMath'); mx.operation = 'ADD'; mx.inputs[1].default_value = .09; L(ay.outputs[2], mx.inputs[0]); [L(mx.outputs[0], cb.inputs[i]) for i in range(3)]; L(cb.outputs[0], bl.inputs[1]); mp = N_('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, 1.5, 1); mp.inputs['Location'].default_value = (3.1, 1.2, 0); L(bl.outputs[0], mp.inputs[0]); gu = N_('ShaderNodeTexNoise'); gu.inputs['Scale'].default_value = 1.15; gu.inputs['Detail'].default_value = 10; gu.inputs['Roughness'].default_value = .58; gu.inputs['Distortion'].default_value = .5; L(mp.outputs[0], gu.inputs['Vector'])
br = N_('ShaderNodeValToRGB'); br.color_ramp.elements[0].position, br.color_ramp.elements[1].position = .5, .74; L(gu.outputs[0], br.inputs[0]); bk = N_('ShaderNodeValToRGB'); L(ay.outputs[2], bk.inputs[0]); bk.color_ramp.elements[0].color = srgb('ffe2a8'); bk.color_ramp.elements[1].color = srgb('d98a86'); bk.color_ramp.elements[1].position = .4; ka = N_('ShaderNodeMix'); ka.data_type = 'RGBA'; L(br.outputs[0], ka.inputs[0]); L(rp.outputs[0], ka.inputs[6]); L(bk.outputs[0], ka.inputs[7]); L(ka.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = .95
GUNES = Vector((-.13, 1, .115)).normalized()
def isik(tur, guc, renk, yon=None, yer=None, boy=None):
    l = bpy.data.lights.new(tur, tur); l.energy = guc; l.color = srgb(renk)[:3]; o = bpy.data.objects.new(tur, l); sc.collection.objects.link(o)
    if yon: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector(yon).to_track_quat('Z', 'Y')
    if yer: o.location = yer
    if boy: l.size = boy
    return o
isik('SUN', 9, 'ffb469', GUNES).data.angle = .02
isik('AREA', 620, 'ffe4cc', Vector((-3.5, -5, 3.2)), (-4.2, -6, 4.2), 5)
bpy.ops.mesh.primitive_uv_sphere_add(radius=15, location=GUNES * 800, segments=48, ring_count=24); g = bpy.context.object; m = bpy.data.materials.new('gunes'); m.use_nodes = True; b = tip(m.node_tree, 'BSDF_PRINCIPLED'); b.inputs['Emission Color'].default_value = srgb('ffe0a0'); b.inputs['Emission Strength'].default_value = 14; g.data.materials.append(m); g.visible_diffuse = g.visible_glossy = g.visible_shadow = False
# Ufukta altın pus
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 210, 20)); h = bpy.context.object; h.scale = (900, 380, 60); m = bpy.data.materials.new('pus'); m.use_nodes = True; nt = m.node_tree; nt.nodes.remove(tip(nt, 'BSDF_PRINCIPLED')); v = nt.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value = .0022; v.inputs['Anisotropy'].default_value = .55; v.inputs[0].default_value = srgb('ffd9a8'); nt.links.new(v.outputs[0], tip(nt, 'OUTPUT_MATERIAL').inputs['Volume']); h.data.materials.append(m)

# ---- Kamera ve çizim
kd = bpy.data.cameras.new('k'); ko = bpy.data.objects.new('k', kd); sc.collection.objects.link(ko); sc.camera = ko; kd.clip_end = 3000; kd.sensor_fit = 'VERTICAL'
W, H, yerK, bakK, fov = {'yan': (1920, 1080, (-1.1, -5.7, .95), (-1.15, 10, 3.4), 38), 'dik': (1080, 1920, (.1, -6.6, 1.05), (.1, 10, .5), 56)}[YON]
ko.location = yerK; ko.rotation_mode = 'QUATERNION'; ko.rotation_quaternion = (Vector(yerK) - Vector(bakK)).to_track_quat('Z', 'Y'); kd.angle = math.radians(fov); kd.dof.use_dof = True; kd.dof.focus_distance = 5.6 if YON == 'yan' else 6.7; kd.dof.aperture_fstop = 2.4
sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.resolution_percentage = round(OLCEK * 100); sc.render.engine = 'CYCLES'; sc.cycles.samples = ORNEK; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.volume_bounces = 0
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'; sc.cycles.denoiser = 'OPTIX'
except Exception as e: print('ekran kartı yok, işlemciyle:', e)
sc.view_settings.view_transform = 'AgX'; looks = [i.identifier for i in sc.view_settings.bl_rna.properties['look'].enum_items]
for l in ('AgX - Punchy', 'Punchy'):
    try: sc.view_settings.look = l; break
    except TypeError: pass
sc.view_settings.exposure = .62; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = CIKTI; bpy.ops.render.render(write_still=True); print('RESIM', CIKTI, flush=True)
