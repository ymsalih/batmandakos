#!/bin/bash
# acilis.sh — açılış ekranının resmini çizer: public/m/t/acilis_dik.webp ve acilis_yan.webp. Taslak için: acilis.sh .4 40 klasör
cd "$(dirname "$(realpath "$0")")"; O="${3:-ara}"; H="${3:-../../yetistir/public/m/t}"
for y in yan dik; do "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python-exit-code 1 --python acilis.py -- $y "$(cygpath -am "$O")/_acilis_$y.png" "${1:-1}" "${2:-200}" 2>&1 | grep -E "RESIM|Error|File|kart" | grep -v HIP & done; wait
python - "$O" "$H" <<'P'
import sys, numpy as np
from PIL import Image, ImageEnhance, ImageFilter
for y in ('yan', 'dik'):
    I = Image.open(f'{sys.argv[1]}/_acilis_{y}.png').convert('RGB'); W, H = I.size; a = np.asarray(I, np.float32) / 255
    # Güneşin ve parlak göğün ışıması
    p = np.clip((a.max(2, keepdims=True) - .8) / .2, 0, 1) * a; isi = sum(np.asarray(Image.fromarray((p * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(H * r)), np.float32) / 255 * k for r, k in ((.012, .5), (.05, .55), (.13, .5)))
    a = 1 - (1 - a) * (1 - np.clip(isi, 0, 1) * (1, .86, .62)); I = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); I = ImageEnhance.Color(I).enhance(1.12)
    en = {'yan': 1600, 'dik': 900}[y]
    if W > en: I = I.resize((en, round(H * en / W)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 45, 2))
    if y == 'dik':  # altı düğmelerin arkasında kalır: bulanıklaşınca dosya küçülür
        w, h = I.size; m = np.clip((np.arange(h) / h - .64) / .08, 0, 1) * 255; I = Image.composite(I.filter(ImageFilter.GaussianBlur(7)), I, Image.fromarray(np.repeat(m[:, None], w, 1).astype(np.uint8)))
    I.save(f'{sys.argv[2]}/acilis_{y}.webp', quality=78, method=6); print(y, I.size)
P
[ -z "$3" ] && rm -f ara/_acilis_*.png; ls -la "$H"/acilis_*.webp | awk '{print $5,$9}'
