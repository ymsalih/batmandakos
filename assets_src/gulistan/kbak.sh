#!/bin/bash
# kbak.sh ad ad ... — kişileri üçer üçer üretir (TASLAK=1 hızlı bakış)
cd "$(dirname "$(realpath "$0")")"; K="$(cygpath -m "$PWD")"
printf '%s\n' "$@" | xargs -P 3 -I{} bash -c '"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --python-exit-code 1 --python kisi.py -- {} "'"$K"'" 2>&1 | grep -E "KISI|Error|File .*(kisi|giysi|kabuk)|^    |line" | grep -vE "Deprec|INFO|WARN"'
for a in "$@"; do python - "$a" <<'P'
import sys;from PIL import Image
a=sys.argv[1];I=[Image.open(f'ara/k_{a}_{y}.png').convert('RGB') for y in('on','arka','yuz')];o=Image.new('RGB',(sum(i.width for i in I),900));x=0
for i in I:o.paste(i,(x,0));x+=i.width
o.save(f'ara/_{a}.jpg',quality=88)
P
done
