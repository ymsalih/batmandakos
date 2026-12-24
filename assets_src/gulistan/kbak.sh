#!/bin/bash
# kbak.sh ad ad ... — oynanan karakterleri üretir (TASLAK=1 hızlı bakış)
cd "$(dirname "$(realpath "$0")")"; "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python kosan.py -- "$@" "$(cygpath -m "$PWD")" 2>&1 | grep -E "KISI|Error|File |line"
