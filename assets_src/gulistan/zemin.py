# Gülistan'ın taş zemini (fotoğraflardan: açık taş, koyu şeritler, kiremit ve sarı kılavuz çizgi).
# 14 m × 14 m, her yönde döşenebilir. Çınar ağacı (pismis/e_agac.glb) elde hazırdır, burada üretilmez.
import bpy, sys, numpy as np
KOK = sys.argv[-1]; N = 2048; M = 14.0; rg = np.random.default_rng(72)
def lin(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def gur(b, s):
    """Döşenebilir yumuşak gürültü"""
    f = np.fft.fft2(rg.standard_normal((N, N))); k = np.hypot(*np.meshgrid(np.fft.fftfreq(N), np.fft.fftfreq(N))) * N; q = np.real(np.fft.ifft2(f * np.exp(-(k / b) ** 2))); return q / q.std() * s
y, x = np.meshgrid((np.arange(N) + .5) / N * M, (np.arange(N) + .5) / N * M - 7, indexing='ij')
def tas(w, h, ek=.006):
    """Şaşırtmalı plaka: (kimlik tonu, derz maskesi)"""
    r = np.floor(y / h).astype(int); xs = x + 7 + (r % 2) * w / 2; c = np.floor(xs / w).astype(int) % round(M / w)
    d = np.minimum(np.minimum(xs % w, w - xs % w), np.minimum(y % h, h - y % h)); t = rg.standard_normal((round(M / h) + 1, round(M / w) + 1))[r % round(M / h), c]
    return t, np.clip(1 - (d - ek * .5) / ek, 0, 1)
def yaz(ad, C, H):
    for n, q in ((ad, C), (ad + '_n', H)):
        im = bpy.data.images.new(n, N, N); a = np.ones((N, N, 4), np.float32); a[..., :3] = np.clip(q, 0, 1); im.pixels.foreach_set(a.ravel()); im.update(); (im.scale(1024, 1024) if n != ad else None); im.file_format = 'WEBP'; sc = bpy.context.scene
        sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 80 if n == ad else 70; sc.view_settings.view_transform = 'Raw' if n != ad else 'Standard'; im.save(filepath=f'{KOK}/pismis/{n}.webp', quality=80)
def normal(h, g=1.0): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * g; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * g; n = np.stack([-gx, -gy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5
kir, ince, leke = gur(9, 1), gur(420, 1), gur(38, 1)
def bitir(C, derz, ad, derin=2.2):
    C = C * (1 - derz[..., None] * .5); C = C * (1 + kir * .045 + leke * .035 + ince * .035)[..., None]; C *= (1 - np.clip(leke - 1.7, 0, 1) * .25)[..., None]
    C *= (1 - np.clip((np.abs(x) - 6.1) / .9, 0, 1) ** 1.5 * .42)[..., None]
    yaz(ad, C, normal(-derz * derin + ince * .12))
# Ana cadde
t, d = tas(.7, .35); C = lin('c3b9a8') * (1 + t * .045)[..., None]
serit = np.zeros_like(x, bool)
for c in (-3.15, -1.05, 1.05, 3.15): serit |= np.abs(x - c) < .2
serit |= np.abs(y - 7) < .24
C[serit] = (lin('6d7073') * (1 + t * .07)[..., None])[serit]
kir_ = (np.abs(np.abs(x) - 4.75) < .15); C[kir_] = (lin('a06a57') * (1 + t * .06)[..., None])[kir_]
sari = np.abs(x + 5.55) < .2; cub = np.clip(np.cos((x + 5.55) / .05 * np.pi) * 1.6, 0, 1); C[sari] = (lin('c79a3c') * (.82 + .18 * cub + t * .04)[..., None])[sari]
for m, k in ((serit, .25), (kir_, .25)): pass
bitir(C, d, 'zemin_ana')
