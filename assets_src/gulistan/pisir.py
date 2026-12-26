# Sculta modellerine (ara/*.glb) malzeme verir, gölge ve vitrin ışığını tek dokuya işler, oyuna hazır GLB yazar.
# Kullanım: blender -b --factory-startup --python pisir.py -- <bak|pisir> <klasör> ad ad ...
#   bak: işlemeden önizleme resmi; pisir: pismis/<ad>.glb
import bpy, sys, os, math, time, addon_utils
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]
MOD, KOK, ADLAR = A[0], A[1], A[2:]
addon_utils.enable('cycles')
P = bpy.context.preferences.addons['cycles'].preferences
P.compute_device_type = 'OPTIX'; P.refresh_devices()
for d in P.devices: d.use = d.type == 'OPTIX'

def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c] + [1]

# ad: (tür, renk, kir)
DUZ = dict(
    ic_beyaz='e8e6e0', ic_krem='e6d9c2', ic_gri='b9bbbd', ic_kadife='3a1420', ic_tavan='e6e6e2', ic_raf='d8d2c6', ic_cam_raf='cfdde0', ic_mermer='d9d2c6',
    aluminyum='a9adb0', koyu='24272a', beyaz_mat='e4e3df', pirinc='b58a3a', mermer='bdb6aa', sove='8d8578', esik='8a857c', kepenk='a7aaab', tabela_kasa='4a4d50',
    klima='dedcd4', metal='9a9da0', galvaniz='8f959a', manken='e0c3a8', altin='f0b63a', siyah_deri='1d1b1b', taba='8a5228', kirmizi='b3231c', mavi='1f4fa0', mor='4b3b8f',
    kutu_a='b98a58', kutu_b='d9d4ca', kutu_c='c2452f', kilif1='d83a5e', kilif2='2f6fd0', kilif3='1c1c20', kilif4='e8e8ea', kilif5='39a06a', kilif6='e6a72c',
    cay='8f2708', cam_mat='c9d6d8', ayna='8fa3ad', beyaz_pvc='dcdcd8', beton='a39d92', cati='77736c', panel='16233d', dokum='26282a', toprak='4a3626', su='34504c', tente_krem='b8ac92', mandalina='d9822b', limon='d8bb3c', ortu_mavi='26354d', ortu_yesil='35503f', ortu_bej='978b74', kasa_siyah='1f2123', salatalik='4a6630', havuc='c4611f', biber_yesil='5b7a34', maydanoz='41622c', marul='6d8c3e', marul_ic='a3b565', lahana='a4b688', elma_k='9a3226', nar='94302e', kabak='8b9c55', misir='cfae4a', sise_sari='c9a832', pekmez='3a1c12', patates='a78a5c', sogan='a9662f', sogan_file='9c5230', karpuz_k='4a6a3c', muz='cfa93c', semsiye_a='c3b8ae', semsiye_b='7d5550', file='a8442c',
    toz_kirmizi='a5240f', toz_sari='d99a1a', toz_yesil='66752a', toz_kahve='6b4122', toz_krem='d8c496', toz_mor='5a2340', biber='a3170f', patlican='2f1836',
    portakal='d2751f', domates='c42a16', elma='9fb02a', lastik='1c1c1d', kirmizi_boya='b01c16', krem_boya='dcc48a', cam_arac='1b2329', karton='b08655', karton2='a0764a', bant='c9a873',
    beyaz_kumas='e6e2d8', kirmizi_kumas='6f6a5e', tente_bordo='6e1a24', tente_mavi='1f4a86', tente_kirmizi='a8261c', tente_yesil='1f5c3a', beyaz_porselen='f0eee8', cuval='b39a6c', pas='6d4330', afis1='c9566f', afis2='3d6fa3', afis3='2b2b34',
    siva_somon='c98a78', siva_kiremit='a8513f', siva_krem='ddd0b4', siva_mavi='a9c6da', siva_beyaz='e2e0da', siva_lacivert='3d5a86', siva_hardal='c98f2c', siva_grimavi='8794a8', siva_eski='c2ae8e', siva_kirmizi='a02a22', kompozit='d9dbdb', cam_ust='2a3844', cam_perde='a9aaa2', cam_perde2='b59f84',
    mercimek='dc7f5c', pirinc_t='ebe5d6', bulgur='c4944a', nohut='d8b783', fasulye='eadfc8', ceviz='a9743f', findik='8a5228', badem='9c6236', leblebi='cf9d50', kayisi='d8741c', fistik='9a9a50', incir='6d5138', zeytin='2b2a20', peynir='efe7d2',
    mumbar='dcb893', mumbar2='c89c74', iskembe='e2cda6', otlu='e6e2c0',
    cuval_pembe='e0a792', et='8f2a26', et2='b0423a', yag='e3cbb8', sucuk='6b1d14', pastirma='7d2d1c', teneke='c2a94f', bakir='b0683a', ic_kirmizi='c01f1c', ic_yesil='2e6b3c', ic_mavi='2a5fa6', ic_koyu='26282b', ic_celik='b9bfc2',
    pk1='c8281e', pk2='2f7a34', pk3='e0b020', pk4='2456a0', pk5='e9e4da', pk6='d8691c',
    tas_krem='d8cbb0', siva_gece='1d2a44', siva_bordo='5a1f2a', siva_kahve='b08a68', siva_turuncu='b3622f', cam_gece='16222f', cam_gece2='24384c', cam_kat='2c4a66', cam_balkon='5f7f92', lamba_gri='6f757a', demir_mavi='2f5f95', toprak_kizil='6e3f2a', cali='3d5230', cali2='566b3a', kabuk='6b5a48',
    siva_pembe='d2a69a', siva_bej='b9b3a8', siva_antrasit='45494d', siva_sari='d6bd84', ahsap_kap='70513c', cam_ofis='36565c', cam_ofis2='2a4550', cam_ofis3='5f7f84', cam_korkuluk='7d8b8e', kursun='74808a', demir_siyah='222427',
    boya_beyaz='dcdad2', boya_okra='b98234', boya_yesil='3c6b4a', cim='5f7d3c', cicek_sari='e2b428', cicek_mor='6a4596', cicek_kirmizi='b8283a', cicek_beyaz='ece8e4', simit='b5742e', simit2='9a5c22', skuter='2aa38c',
    tas_kul='dfd6c4', tas_kul2='ebe4d6', kubbe_ak='dad5c8', kaldirim_kul='8f8b84', cati_kul='7f858b', ahsap_sac='a87a4c', ahsap_koyu='4a3222', ahsap_kapi='5d3a22', cini_kul='2f5f78', kompozit_ak='d8d5cd',
    tas_mala='c6a97c', tas_mala2='d3b98e', tas_mala_k='7d6a4e', tas_yeni='ddd0b2', tas_hk='c2a578', tas_oyma='b0916a', tas_yazi='b0916a', tas_minare='b8986c', moloz='a99270', kubbe_tas='c9b896', kubbe_tugla='a87c54', cini_buyuk='b48a5e', cini_yazi='2b6f86', cini_kufi='b48a5e', ahsap_kizil='7a4428', cati_koyu='55504a',
    siva_gri='5f6468', tugla_ham='b48a5e', cini_mavi='2b8f96', cini='b48a5e',
    oto_beyaz='dfe0de', oto_gri='6d7276', oto_lacivert='24324a', oto_sari='d9a21c', oto_sari2='c9a03a', oto_mavi='2f5f95', oto_yesil='3f7a5c', oto_belsari='e0bd16', cam_siyah='14171a', sac_golge='8e9190', krom='c9cdd0', koruk='3b3d40', midye='20222b', midye2='c98a4a',
    # Engeller ve yeni araçlar: temiz, dolgun boya; kiri azdır (aşağıda startswith)
    bar_kirmizi='d2241a', bar_beyaz='f3f1ea', koni_t='f0601a', serit_sari='f4c01c', kont_mavi='1c5fb4', kont_koyu='143f78', kont_yesil='2a9450', moloz_sari='f0ac18', moloz_koyu='b87c10', moloz_a='b9b2a6', moloz_b='8f887c', boru_t='ea6a1a', tabla='545b62', saman='dcb856', karpuz_a='2f6b34', karpuz_b='8fb060',
    ara_kirmizi='c4221c', ara_turkuaz='1f8f98', ara_mavi='1f66b4', ara_turuncu='ec7420', trak_yesil='2a7d48',
    ic_vzemin='c9c0b2', ic_vduvar='e2d8c6', ic_vtavan='e9e5dc', ic_doner='8a4a24', baklava='c98a2c', baklava2='a86a22', kadayif='d6a24a',
    kumas1='a3343f', kumas2='2c3f63', kumas3='d9c8b0', kumas4='3f6b57', kumas5='1f1f24', kumas6='c98a3a', kumas7='8b6fa3', kumas8='54708f')
PARLAK = dict(ic_pen1=('ffc878', .8), ic_pen2=('dfe8f2', .7), ic_pen3=('f0a860', .5), ic_beyazisik=('f4f8ff', 1.2), ic_mavisik=('3f8cff', 1.1), ic_serit=('e8f2ff', 1), ic_kol=('ffffff', 1), ic_stop=('ff2a1c', .95), ic_far=('fff4dc', 1.2), ic_otobus=('dcecff', .62), ic_led=('ffa21c', .9), ic_taksi=('ffd23c', 1), ic_ampul=('ffe0a0', 1.2), ic_ikaz=('ff9a14', 1.1), ic_kalp=('ff3a3a', 1), ic_harf=('fff4ea', 1), ic_kor=('ff6a24', 1), ic_turkuaz=('3fe6f0', 1.1), ic_morisik=('9a5cff', 1.1), ic_kafe=('f2c98c', .72), ic_yesilisik=('7dff5a', 1), ic_kirmiziisik=('ff3428', 1.1), ic_yika=('ffffff', 1), ic_bal=('ffc46a', 2.6), ic_loca=('b8722c', .32))
GECE = ('v_kulliye', 'v_minare', 'v_kultur')  # gece ışığı dokuya işlenir: alaca gök + bal rengi projektörler
TANE = dict(mercimek=34, pirinc_t=40, bulgur=40, nohut=26, fasulye=22, ceviz=15, findik=22, badem=22, leblebi=26, kayisi=15, fistik=26, incir=15, zeytin=24, iskembe=30, otlu=36, maydanoz=34, marul=11, sogan_file=20, toz_mor=60)
_m = {}
def malzeme(ad):
    if ad in _m: return _m[ad]
    m = bpy.data.materials.new(ad); _m[ad] = m
    m.use_nodes = True; T = m.node_tree; N = T.nodes; L = T.links; N.clear()
    out = N.new('ShaderNodeOutputMaterial')
    if ad == 'ic_lamba':
        e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, .9, .74, 1); e.inputs[1].default_value = 9; L.new(e.outputs[0], out.inputs[0]); return m
    if ad in PARLAK:
        renkP, guc = PARLAK[ad]; e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = srgb(renkP); e.inputs[1].default_value = guc
        if ad.startswith('ic_pen') or ad == 'ic_otobus':  # perde kıvrımı, içerideki eşya
            co = N.new('ShaderNodeTexCoord').outputs['Object']; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.6, 1.6, .28) if ad != 'ic_otobus' else (.8, .9, 1.2); L.new(co, mp.inputs[0])
            n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.1; n.inputs['Detail'].default_value = 1; L.new(mp.outputs[0], n.inputs['Vector']); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .35; r.inputs[2].default_value = .65; r.inputs[3].default_value = .6 * guc; r.inputs[4].default_value = 1.05 * guc; L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], e.inputs[1])
        if ad == 'ic_yika':  # duvar ışığı: üstte turkuaz, aşağı indikçe mor; her projektörün altında biraz daha parlak
            s = N.new('ShaderNodeSeparateXYZ'); L.new(N.new('ShaderNodeTexCoord').outputs['Object'], s.inputs[0])
            h = N.new('ShaderNodeMapRange'); h.inputs[1].default_value = 5.6; h.inputs[2].default_value = 15.1; L.new(s.outputs[2], h.inputs[0])
            r = N.new('ShaderNodeValToRGB'); L.new(h.outputs[0], r.inputs[0]); k = r.color_ramp.elements; k[0].position = 0; k[0].color = srgb('8f7fc4'); k[1].position = 1; k[1].color = srgb('8df0f2')
            for p, c in ((.3, '6a55c8'), (.62, '3f86d6'), (.86, '3cc4dc')): k.new(p).color = srgb(c)
            w = N.new('ShaderNodeMath'); w.operation = 'MULTIPLY'; L.new(s.outputs[0], w.inputs[0]); w.inputs[1].default_value = 2 * math.pi / 2.5
            w2 = N.new('ShaderNodeMath'); w2.operation = 'COSINE'; L.new(w.outputs[0], w2.inputs[0]); w3 = N.new('ShaderNodeMapRange'); w3.inputs[1].default_value = -1; w3.inputs[3].default_value = .62; w3.inputs[4].default_value = .84; L.new(w2.outputs[0], w3.inputs[0])
            L.new(r.outputs[0], e.inputs[0]); L.new(w3.outputs[0], e.inputs[1])
        L.new(e.outputs[0], out.inputs[0]); return m
    if ad == 'cam':
        t = N.new('ShaderNodeBsdfTransparent'); L.new(t.outputs[0], out.inputs[0]); return m
    b = N.new('ShaderNodeBsdfDiffuse'); L.new(b.outputs[0], out.inputs[0])
    co = N.new('ShaderNodeTexCoord').outputs['Object']
    def noise(sc, st=(1, 1, 1), det=5):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; L.new(co, mp.inputs[0])
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; L.new(mp.outputs[0], n.inputs['Vector']); return n.outputs[0]
    def ramp(fac, a, b, p0=.35, p1=.68):
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = p0; r.color_ramp.elements[1].position = p1; r.color_ramp.elements[0].color = a; r.color_ramp.elements[1].color = b; L.new(fac, r.inputs[0]); return r.outputs[0]
    def carp(c1, c2, f=1.0):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = f; L.new(c1, x.inputs[6]); L.new(c2, x.inputs[7]); return x.outputs[2]
    def renk(c): r = N.new('ShaderNodeRGB'); r.outputs[0].default_value = c; return r.outputs[0]
    def tugla(c1, c2, h, w, rh, ms=.012, yan=False):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); L.new(co, mp.inputs[0])
        if yan:  # yan yüzlerde de taş taş: (x + y, z)
            s0 = N.new('ShaderNodeSeparateXYZ'); L.new(co, s0.inputs[0]); a0 = N.new('ShaderNodeMath'); L.new(s0.outputs[0], a0.inputs[0]); L.new(s0.outputs[1], a0.inputs[1]); mp = N.new('ShaderNodeCombineXYZ'); L.new(a0.outputs[0], mp.inputs[0]); L.new(s0.outputs[2], mp.inputs[1])
        t = N.new('ShaderNodeTexBrick'); L.new(mp.outputs[0], t.inputs['Vector'])
        t.inputs['Color1'].default_value = c1; t.inputs['Color2'].default_value = c2; t.inputs['Mortar'].default_value = h; t.inputs['Scale'].default_value = 1
        t.inputs['Mortar Size'].default_value = ms; t.inputs['Brick Width'].default_value = w; t.inputs['Row Height'].default_value = rh; return t.outputs[0]
    g = lambda v: (v, v, v, 1)
    if ad == 'tugla': c = tugla(srgb('9c5138'), srgb('b06a48'), srgb('b7aa98'), .24, .085)
    elif ad == 'tas_kaplama': c = tugla(srgb('7c7f82'), srgb('94969a'), srgb('55565a'), .22, .11, .008)
    elif ad in ('ahsap', 'ahsap_boya', 'ic_ahsap', 'kasa_tahta'):
        a = {'ahsap': ('6b4426', '8d5f38'), 'ahsap_boya': ('35596b', '4f7787'), 'ic_ahsap': ('7a4f2e', '9a6b42'), 'kasa_tahta': ('b58d5a', 'cba878')}[ad]
        c = ramp(noise(4, (1.2, 9, 9)), srgb(a[0]), srgb(a[1]))
    elif ad in TANE:
        # Tane tane kuru gıda: hücre deseni
        v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = TANE[ad]; L.new(co, v.inputs['Vector'])
        c = carp(renk(srgb(DUZ[ad])), ramp(v.outputs[0], g(1.15), g(.38), .1, .75)); s2 = N.new('ShaderNodeSeparateColor'); L.new(v.outputs[1], s2.inputs[0]); c = carp(c, ramp(s2.outputs[0], g(.72), g(1.1), 0, 1))
    elif ad == 'tas_krem': c = tugla(srgb('d8cbb0'), srgb('cdbf a3'.replace(' ', '')), srgb('a99c84'), .7, .35, .008)
    elif ad == 'tugla_ham': c = tugla(srgb('b98f62'), srgb('a67a50'), srgb('d0b48c'), .16, .05, .006)
    elif ad in ('tas_mala', 'tas_mala2', 'tas_hk', 'tas_yeni', 'tas_minare'):  # iri kesme taş: her taşın tonu ayrı
        a, d, w, h = {'tas_mala': ('cfbb97', 'bba37c', .95, .46), 'tas_mala2': ('dbc9a4', 'cbb48c', .7, .4), 'tas_hk': ('cbb288', 'b59a70', .7, .36), 'tas_yeni': ('e2d6ba', 'd3c4a2', .8, .4), 'tas_minare': ('c2a274', 'a88760', .5, .3)}[ad]
        c = carp(tugla(srgb(a), srgb(d), srgb('97845f'), w, h, .012, True), ramp(noise(.22, (1, 1, .6)), srgb('e6d8c0'), g(1), .3, .65))
    elif ad == 'moloz':
        v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 3.2; v.feature = 'DISTANCE_TO_EDGE'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 1.7); L.new(co, mp.inputs[0]); L.new(mp.outputs[0], v.inputs['Vector'])
        c = carp(ramp(noise(2.4, (1, 1, 1.6), 2), srgb('97805e'), srgb('c4ad87'), .4, .6), ramp(v.outputs[0], g(.55), g(1), .0, .09))
    elif ad in ('tas_oyma', 'tas_yazi'):  # oyma bezeme: ince geçme ya da yazı kuşağı
        v = N.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = 5 if ad == 'tas_oyma' else 4; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 1) if ad == 'tas_oyma' else (1.5, 1.5, .8); L.new(co, mp.inputs[0]); L.new(mp.outputs[0], v.inputs['Vector'])
        c = carp(renk(srgb('c8aa7e')), ramp(v.outputs[0], g(1.05), g(.5), .06, .16))
    elif ad == 'kubbe_tugla': c = tugla(srgb('b58a60'), srgb('9c734c'), srgb('c9ab84'), .26, .07, .008)
    elif ad in ('cini_buyuk', 'cini_kufi', 'cini_yazi'):  # Zeynel Bey: sırlı tuğlayla baklava ve kare kûfi örgü
        s = N.new('ShaderNodeSeparateXYZ'); L.new(co, s.inputs[0])
        def mt(op, a, v=0): x = N.new('ShaderNodeMath'); x.operation = op; L.new(a, x.inputs[0]); (L.new(v, x.inputs[1]) if hasattr(v, 'node') else setattr(x.inputs[1], 'default_value', v)); return x.outputs[0]
        U = mt('MULTIPLY', mt('ARCTAN2', s.outputs[1], s.outputs[0]), 4.35) if ad != 'cini_kufi' else mt('ADD', s.outputs[0], 0)
        # tuğla boyuna yuvarlanmış adımlar: köşeli merdiven çizgi
        K = .152 if ad != 'cini_yazi' else .09; uu = mt('FLOOR', mt('DIVIDE', U, K)); vv = mt('FLOOR', mt('DIVIDE', s.outputs[2], K * .9))
        md = lambda q, n: mt('FLOORED_MODULO', q, n)
        esit = lambda q, n, w: mt('LESS_THAN', md(q, n), w)
        top, fark = mt('ADD', uu, vv), mt('SUBTRACT', uu, vv)
        ort = mt('MULTIPLY', mt('LESS_THAN', mt('ABSOLUTE', mt('SUBTRACT', md(top, 18), 9)), 3.4), mt('LESS_THAN', mt('ABSOLUTE', mt('SUBTRACT', md(fark, 18), 9)), 3.4))
        cizgi = mt('MAXIMUM', esit(top, 18, 1.5), esit(fark, 18, 1.5))
        ic = mt('MULTIPLY', ort, mt('MAXIMUM', esit(uu, 2, 1), esit(vv, 4, 1)))
        if ad == 'cini_kufi': cizgi = mt('MULTIPLY', mt('MAXIMUM', esit(uu, 6, 1), esit(vv, 8, 1)), mt('GREATER_THAN', md(mt('ADD', mt('MULTIPLY', uu, 5), mt('MULTIPLY', vv, 3)), 7), 1.5)); ic = mt('MULTIPLY', esit(mt('ADD', uu, 3), 6, 2), esit(mt('ADD', vv, 4), 8, 3))
        def sec(f, c1, c2): x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(f, x.inputs[0]); L.new(c1, x.inputs[6]); L.new(c2, x.inputs[7]); return x.outputs[2]
        c = renk(srgb('b98f62'))
        c = sec(cizgi, c, renk(srgb('2a8f98'))); c = sec(ic, c, renk(srgb('24406e')))
        if ad == 'cini_yazi': c = sec(mt('MAXIMUM', mt('MULTIPLY', esit(uu, 5, 1), esit(vv, 7, 5)), mt('MULTIPLY', esit(vv, 5, 1), esit(uu, 11, 7))), renk(srgb('24406e')), renk(srgb('e6dcc4')))
        c = carp(c, carp(tugla(g(1), g(.86), g(.72), .3, .075, .006), ramp(noise(.8, (1, 1, .7)), srgb('cdb79a'), g(1), .32, .5)))
    elif ad == 'ahsap_kizil': c = ramp(noise(4, (3, 3, 3)), srgb('6b3a22'), srgb('8a5232'))
    elif ad == 'cini':  # sırlı tuğla: gövdeyi saran turkuaz ve lacivert baklava örgü
        s = N.new('ShaderNodeSeparateXYZ'); L.new(co, s.inputs[0])
        def mt(op, a, v): x = N.new('ShaderNodeMath'); x.operation = op; L.new(a, x.inputs[0]); (L.new(v, x.inputs[1]) if hasattr(v, 'node') else setattr(x.inputs[1], 'default_value', v)); return x.outputs[0]
        aci = mt('ARCTAN2', s.outputs[1], s.outputs[0]); u = mt('MULTIPLY', aci, 9); v = mt('MULTIPLY', s.outputs[2], 7.5)
        k = mt('MULTIPLY', mt('SINE', mt('ADD', u, v), 0), mt('SINE', mt('SUBTRACT', u, v), 0))
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; L.new(mt('ADD', mt('MULTIPLY', k, .5), .5), r.inputs[0]); E = r.color_ramp.elements; E[0].position = 0; E[0].color = srgb('b98f62'); E[1].position = .84; E[1].color = srgb('2a4a78'); E.new(.2).color = srgb('2f97a0'); E.new(.32).color = srgb('b98f62'); E.new(.68).color = srgb('2f97a0')
        c = carp(r.outputs[0], tugla(g(1), g(.9), g(.7), .12, .04, .004))
    elif ad == 'fayans': c = tugla(srgb('eceae4'), srgb('e4e2dc'), srgb('a9a8a2'), .3, .2, .006)
    elif ad.startswith('pk'): c = carp(renk(srgb(DUZ[ad])), ramp(noise(9, (1, 1, 1), 0), g(.55), g(1), .42, .5))
    elif ad == 'ic_zemin': c = tugla(srgb('cfc6b6'), srgb('c6bcab'), srgb('9a9184'), .6, .6, .006)
    elif ad == 'kilim': c = ramp(noise(16, (1, 3, 1), 1), srgb('7d1c1c'), srgb('caa04a'), .45, .55)
    elif ad == 'sac': c = ramp(noise(3, (6, 1, 1)), srgb('8a5a42'), srgb('9aa0a2'))
    elif ad.startswith('afis'):
        k = {'afis1': ('c9566f', 'f0dccb', '7c2f4a'), 'afis2': ('3d6fa3', 'dfe7ea', '1f3350'), 'afis3': ('17171c', '7f6cc2', '2b2b34')}[ad]
        c = ramp(noise(1.6, (1.6, 1, .8), 1), srgb(k[0]), srgb(k[1]), .42, .52); c = carp(c, ramp(noise(3.1, (1, 1, 1), 0), srgb(k[2]), g(1), .3, .42))
    else: c = renk(srgb(DUZ.get(ad) or (print('RENK YOK', ad) or 'ff00ff')))
    duvarmi = ad.startswith('siva') or ad in ('tugla', 'beton', 'tas_krem', 'kompozit', 'sove', 'tas_kaplama', 'cati', 'tas_mala', 'tas_hk', 'tas_minare', 'moloz', 'kubbe_tas')
    if duvarmi:
        k = .55 if ad == 'siva_eski' else .86 if ad in ('tas_mala', 'tas_hk', 'tas_minare', 'moloz', 'kubbe_tas') else .72
        c = carp(c, ramp(noise(.5), g(k + .06), g(1), .3, .6))
        c = carp(c, ramp(noise(2.2, (2.4, 2.4, .12), 6), g(k), g(1), .32, .56))  # yağmur izi
        c = carp(c, ramp(noise(14), g(.88), g(1)))
        if ad == 'kompozit': c = carp(c, tugla(g(1), g(.95), g(.45), 1.25, .9, .01))
    elif ad.startswith('kumas'):
        c = carp(c, ramp(noise(7, (1, 1, .5), 3), g(.62), g(1.0)))
    elif ad == 'kepenk': c = carp(c, ramp(noise(3), g(.7), g(1)))
    elif not ad.startswith(('kilif', 'ic_', 'oto_', 'cam_gece', 'altin', 'krem_boya', 'cam_', 'beyaz', 'kirmizi_boya', 'tente', 'bar_', 'koni_', 'serit_', 'kont_', 'moloz_sari', 'boru_', 'ara_')): c = carp(c, ramp(noise(5), g(.78), g(1)))
    L.new(c, b.inputs[0]); return m

def temizle():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.outliner.orphans_purge(do_recursive=True); _m.clear()

YUVARLAK = set('domates salatalik havuc biber_yesil biber maydanoz marul marul_ic lahana portakal mandalina limon elma elma_k nar kabak patlican misir patates sogan sogan_file karpuz_k muz cuval'.split())
def yukle(ad):
    once = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=f'{KOK}/ara/{ad}.glb')
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o not in once]
    bpy.ops.object.select_all(action='DESELECT')
    gr = {'dis': [], 'ic': [], 'cam': []}
    for o in obs:
        mt = o.name.split('__')[0]
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        if o.data.users > 1: o.data = o.data.copy()
        o.data.transform(mw); o.matrix_world.identity()
        if mt in ('mumbar', 'mumbar2', 'peynir', 'sucuk') and len(o.data.polygons) > 90:  # ince borular seyreltilir
            bpy.context.view_layer.objects.active = o; o.select_set(True); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .4; bpy.ops.object.modifier_apply(modifier='d'); o.select_set(False)
        if ad[:2] == 'z_' and mt in YUVARLAK or ad[:2] in ('v_', 'a_') and mt in ('cali', 'cali2', 'duba', 'cini', 'kursun', 'simit', 'simit2', 'cicek_sari', 'cicek_mor', 'cicek_kirmizi', 'cicek_beyaz', 'kubbe_ak'):  # meyve sebze köşeli durmasın
            import bmesh
            b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0004); b.to_mesh(o.data); b.free()
            if o.data.attributes.get('custom_normal'): o.data.attributes.remove(o.data.attributes['custom_normal'])
            o.data.shade_smooth()
        if ad[:2] in ('g_', 'x_') or ad in ('v_dolmus', 'v_otobus', 'v_kamyonet', 'v_traktor', 'v_kamyon', 'v_rampa'):  # yuvarlak yüzeyler yumuşak, köşeler keskin
            import bmesh
            b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0004); b.to_mesh(o.data); b.free()
            if o.data.attributes.get('custom_normal'): o.data.attributes.remove(o.data.attributes['custom_normal'])
            o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(32))
        o.data.materials.clear(); o.data.materials.append(malzeme(mt))
        ys = [v.co.y for v in o.data.vertices]; zs = [v.co.z for v in o.data.vertices]
        t = 'cam' if mt == 'cam' else 'ic' if ad in GECE or ad.startswith('s_') or ad[:2] in ('v_', 'x_') and mt.startswith('ic_') or ad.startswith('d_') and min(ys) > .2 and max(zs) < 3.27 and not mt.startswith('sove') else 'dis'
        gr[t].append(o)
    son = {}
    for t, l in gr.items():
        if not l: continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in l: o.select_set(True)
        bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); o = bpy.context.object
        # Boşlar silinir, parça tek nesne olur
        o.name = f'{ad}__{t}'; son[t] = o
    for o in list(bpy.context.scene.objects):
        if o.type == 'EMPTY': bpy.data.objects.remove(o)
    return son

def dunya(guc=1.0):
    sc = bpy.context.scene
    w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.92, .96, 1, 1); bg.inputs[1].default_value = guc
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.view_settings.view_transform = 'Standard'

def zemin(ad):
    me = bpy.data.meshes.new('z'); s = 120 if ad[:2] == 'g_' else 20; h = -1 if ad in ('g_malabadi', 'g_kopru55', 'g_yaya', 'g_tekne') else 0
    me.from_pydata([(-s, -s, h), (s, -s, h), (s, s, h), (-s, s, h)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new('_zemin', me); bpy.context.scene.collection.objects.link(o)
    m = bpy.data.materials.new('z'); m.use_nodes = True; me.materials.append(m)
    next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.4, .38, .35, 1)
    return o

def tavan(ad):
    """Kapalı çarşı: üstten gök ışığı gelmesin, tavandaki lambalar aydınlatsın"""
    if ad[:2] != 's_': return
    for x in (.5, 2.5, 4.5):
        l = bpy.data.objects.new('_l', bpy.data.lights.new('_l', 'AREA')); l.data.size = 1.6; l.data.energy = 85; l.data.color = (1, .96, .9); l.location = (x, -4.2, 4.9); l.rotation_euler = (.55, 0, 0); bpy.context.scene.collection.objects.link(l)
def projektor(ad):
    if ad not in GECE: return
    sc = bpy.context.scene
    def isik(x, y, z, w, r=.25, renk=(1, .62, .24)):
        l = bpy.data.objects.new('_l', bpy.data.lights.new('_l', 'POINT')); l.data.energy = w; l.data.color = renk; l.data.shadow_soft_size = r; l.location = (x, y, z); sc.collection.objects.link(l)
    cem = lambda n, r, z, w, f=0: [isik(math.cos(2 * math.pi * (i + f) / n) * r, math.sin(2 * math.pi * (i + f) / n) * r, z, w) for i in range(n)]
    if ad == 'v_kulliye':
        cem(32, 12.7, 21.6, 105); cem(24, 12.2, 19.6, 22); cem(8, 21, 25, 520, .5); cem(4, 9, 38, 120)  # kubbe ve kasnak
        for i in range(8):
            k = -12.25 + i * 3.5
            for x, y in ((k, -14.4), (k, 14.4), (-14.4, k), (14.4, k)): isik(x, y, 15, 60)
        for i in range(5):
            k = -14.4 + i * 7.2
            isik(k, -20.4, 7.6, 120); isik(k, -19.8, 11.4, 60); isik(-20.6, k, .4, 230); isik(-20.2, k, 11.2, 80); isik(-22, k, 6, 170, 1)
            if i != 2:
                for d in (-1.8, 1.8): isik(k + d, -23.2, .3, 75); isik(k + d, -22.8, 4.8, 26)
        for x in (-2.6, 2.6): isik(x, -25, .4, 110); isik(x, -24.6, 8.6, 45)
        isik(0, -23, 3.4, 60)
        for i in range(4): isik(0, -26 - i * 2.4, .6 - i * .7, 30)
    elif ad == 'v_minare': cem(8, 3, .4, 90, .5); cem(8, 4, 4.5, 130, .5); cem(8, 5, 11, 90, .5); cem(8, 2.05, 15.6, 60, .5); cem(8, 4, 19, 80, .5); cem(8, 1.8, 24.8, 40, .5); cem(8, 3, 27, 45, .5); cem(4, 3, 31.5, 25)
    else:
        for i in range(5): isik(-15.5 + i * 4.5, -7.4, .4, 60); isik(-13.3 + i * 4.5, -6.6, 8.4, 40); isik(4 + i * 2.7, -2.4, .4, 32); isik(4 + i * 2.7, -2.2, 6.2, 14); isik(-17.4, -3 + i * 3.4, .5, 55)
BOY = lambda ad: (2048 if ad[2:] in ('malabadi', 'turbe', 'rizk') else 1024 if ad[2:] in ('kopru55', 'hamam', 'zaviye', 'yaya', 'kapi', 'tesis') else 512) if ad[:2] == 'g_' else 2048 if ad in ('v_kulliye', 'v_kultur') else 1024 if ad == 'v_minare' else 1536 if ad[:2] == 's_' else (1024 if ad[2:] in ('krem', 'pembe', 'gri', 'ofis', 'eski', 'cami', 'simitaraba') else 512) if ad[:2] == 'a_' else (2048 if ad[2:] in ('kule', 'lacivert', 'tas', 'kavis', 'turuncu', 'avmpark', 'avmkuyu', 'otobus') else 1024 if ad[2:] in ('pompa', 'turbe', 'dolmus', 'midyeci', 'taksi', 'oto0', 'oto1', 'oto2', 'oto3', 'oto4', 'kamyonet', 'traktor', 'kamyon', 'rampa', 'kalp') else 512) if ad[:2] == 'v_' else 1024 if ad[:2] == 'z_' else 1024 if ad[0] in 'db' or ad in ('e_dolmus', 'e_tezgah') else 512
def pisir(ad):
    t0 = time.time(); temizle(); son = yukle(ad); dunya(.62 if ad[:2] == 's_' else .16 if ad in GECE else 1); tavan(ad); projektor(ad); z = zemin(ad); sc = bpy.context.scene
    l = [son[k] for k in ('dis', 'ic') if k in son]
    bpy.ops.object.select_all(action='DESELECT')
    for o in l:
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap'); o.select_set(True)
    bpy.context.view_layer.objects.active = l[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0015, area_weight=0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    n = BOY(ad); img = bpy.data.images.new(ad, n, n, float_buffer=False); img.colorspace_settings.name = 'sRGB'
    for m in _m.values():
        if m.name.startswith('cam') and m.name == 'cam': continue
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t
    sc.cycles.samples = 256 if ad in GECE else 420 if BOY(ad) == 2048 and ad != 'v_otobus' else 96; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 5
    b = sc.render.bake; b.use_pass_direct = b.use_pass_indirect = True; b.margin = 6; b.margin_type = 'EXTEND'
    bpy.ops.object.bake(type='COMBINED', use_clear=True)
    # Beyaz gök altında işlendi: gölgeyi biraz açıp kaydet
    px = np.empty(n * n * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(-1, 4); px[:, :3] = np.clip(px[:, :3] ** .88, 0, 1); px[:, 3] = 1
    if ad in GECE:  # aydınlık yerler bal rengine döner, gölgeler alaca kalır
        k = np.clip((px[:, :3].max(1) - .22) / .4, 0, 1)[:, None]; px[:, :3] *= 1 + k * (np.array([1.04, .85, .56], np.float32) - 1)
    img.pixels.foreach_set(px.ravel()); img.update(); img.pack()
    for k, o in son.items():
        m = bpy.data.materials.new('cam' if k == 'cam' else f'{ad}_{k}'); m.use_nodes = True
        p = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value = .8
        if k != 'cam':
            t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.links.new(t.outputs[0], p.inputs['Base Color'])
        o.data.materials.clear(); o.data.materials.append(m)
        for q in o.data.polygons: q.material_index = 0
    if ad[:2] == 'z_':  # uzaktan görünen hafif kopya, aynı doku
        o = son['dis'].copy(); o.data = o.data.copy(); o.name = f'{ad}_uzak__dis'; bpy.context.scene.collection.objects.link(o)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .12; bpy.ops.object.modifier_apply(modifier='d'); print('uzak', len(o.data.polygons))
    bpy.data.objects.remove(z); os.makedirs(f'{KOK}/pismis', exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=f'{KOK}/pismis/{ad}.glb', export_format='GLB', export_image_format='WEBP', export_image_quality=82, export_yup=True, export_draco_mesh_compression_enable=False)
    tri = sum(len(q.vertices) - 2 for o in son.values() for q in o.data.polygons)
    print('PISTI', ad, f'{tri} üçgen', f'{os.path.getsize(f"{KOK}/pismis/{ad}.glb") // 1024} KB', f'{time.time() - t0:.1f} sn', flush=True)

def bak(adlar):
    """Hepsini yan yana, güneş altında gösterir."""
    temizle(); dunya(.9 if adlar[0][:2] != 's_' else .55); x = 0; zemin(''); sc = bpy.context.scene; en = 0
    for ad in adlar:
        son = yukle(ad); vs = [v.co for o in son.values() for v in o.data.vertices]
        a, b = min(v.x for v in vs), max(v.x for v in vs)
        for o in son.values(): o.location.x = x - a; o.name = '_' + o.name
        x += b - a + .4; en = max(en, max(v.z for v in vs))
        for o in son.values():
            if o.name.endswith('cam'): o.hide_render = True
    s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 3; s.data.angle = .02; s.rotation_euler = (.7, .45, 0); sc.collection.objects.link(s)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'
    R = sc.render; R.resolution_x = 1600; R.resolution_y = max(200, int(1600 * (en * 1.12 + 1) / (x * 1.02))); c.data.ortho_scale = max(x * 1.02, R.resolution_y / 1600 * x)
    c.location = (x / 2, -30, en / 2 + 4.2); c.rotation_euler = (math.radians(82), 0, 0)
    if adlar[0] in GECE: dunya(.16); projektor(adlar[0]); s.data.energy = 0; [setattr(o, 'location', (0, 0, 0)) for o in sc.objects if o.name.startswith('_v_')]; x = 0
    if os.environ.get('YAN'): # çaprazdan
        c.data.ortho_scale *= 1.05; R.resolution_y = 700; c.location = (x / 2 - 24, -24, 15); c.rotation_euler = (math.radians(68), 0, math.radians(-45))
    if os.environ.get('YAKIN'): k = float(os.environ['YAKIN']); c.data.ortho_scale = k; R.resolution_x, R.resolution_y = 1100, 1100; c.location = (x / 2 - 40, -40, float(os.environ.get('YUK', 8)) + 20); c.rotation_euler = (math.radians(70.5), 0, math.radians(-45))
    if os.environ.get('ONDEN'): c.location = (x / 2 + 40, 40, c.location.z); c.rotation_euler = (math.radians(70.5), 0, math.radians(135)); s.rotation_euler = (-.7, .45, 0)  # ön yüz ve sağ yan
    if adlar[0] in GECE: R.resolution_x, R.resolution_y = 1200, 1000; c.data.ortho_scale = 64 if 'kulliye' in adlar[0] else 44; c.location = (-60, -60, 45); c.rotation_euler = (math.radians(68), 0, math.radians(-45))
    sc.cycles.samples = 24; R.filepath = f'{KOK}/ara/bak_{adlar[0]}.png'; bpy.ops.render.render(write_still=True); print('BAKTI', R.resolution_y, flush=True)

def uzak(adlar):
    """Uzaktaki dükkânlar için önden resim: 3×3 göz, her göz 5 m × 4.3 m"""
    W, H = 340, 292; A = np.ones((1024, 1024, 4), np.float32); sc = bpy.context.scene
    for i, ad in enumerate(adlar):
        temizle(); son = yukle(ad); dunya(.85 if ad[:2] != 's_' else .62); tavan(ad); zemin(''); sc = bpy.context.scene
        c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = 5; c.location = (2.5, -20, 2.15); c.rotation_euler = (math.pi / 2, 0, 0)
        sc.render.resolution_x, sc.render.resolution_y = W, H; sc.cycles.samples = 48; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f'{KOK}/ara/uzak_{ad}.png'; bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(sc.render.filepath); q = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(q); q = q.reshape(H, W, 4); x, y = i % 3 * W, i // 3 * H; A[y:y + H, x:x + W] = q
    im = bpy.data.images.new('uzak', 1024, 1024); im.pixels.foreach_set(A.ravel()); im.file_format = 'WEBP'; im.save(filepath=f'{KOK}/pismis/{"uzak_elma" if adlar[0][:2] == "s_" else "uzak_carsi" if adlar[0] == "d_manav" else "uzak"}.webp', quality=82); print('PISTI uzak', flush=True)

def uzakbina(adlar):
    """Uzaktaki binalar: önden resim, 4 sütun × 3 satır, göz 256×341 px, 17 px/m, z 4.3'ten çatıya"""
    BH = dict(b_somon=(15, 22), b_mavi=(10, 24), b_hardal=(15, 21), b_gri=(15, 23), b_tugla=(10, 17), b_alcak=(10, 9.5), b_beyaz=(10, 15)); K = 17
    A = np.zeros((1024, 1024, 4), np.float32)
    for i, ad in enumerate(adlar):
        temizle(); yukle(ad); dunya(1); sc = bpy.context.scene; w, h = BH[ad]; W, H = w * K, int((h - 4.3) * K)
        c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.sensor_fit = 'HORIZONTAL'; c.data.ortho_scale = w; c.location = (w / 2, -30, (h + 4.3) / 2); c.rotation_euler = (math.pi / 2, 0, 0)
        sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.cycles.samples = 48; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = f'{KOK}/ara/uzak_{ad}.png'; bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(sc.render.filepath); q = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(q); q = q.reshape(H, W, 4); x, y = i % 4 * 256, i // 4 * 341; A[y:y + H, x:x + W] = q
    im = bpy.data.images.new('uzakbina', 1024, 1024, alpha=True); im.pixels.foreach_set(A.ravel()); im.file_format = 'WEBP'; im.save(filepath=f'{KOK}/pismis/uzak_bina.webp', quality=82); print('PISTI uzakbina', flush=True)

if MOD == 'bak': bak(ADLAR)
elif MOD == 'uzakbina': uzakbina(ADLAR)
elif MOD == 'uzak': uzak(ADLAR)
else:
    for ad in ADLAR:
        try: pisir(ad)
        except Exception as e: import traceback; traceback.print_exc(); print('HATA', ad, e, flush=True)
