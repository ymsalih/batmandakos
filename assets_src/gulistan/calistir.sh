#!/bin/bash
# calistir.sh <bak|pisir> ad ad ...  — Blender'ı penceresiz çalıştırır, yalnız önemli satırları gösterir
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; K="$(cygpath -m "$(dirname "$(realpath "$0")")")"
timeout "${SURE:-100}" "$B" -b --factory-startup --python "$K/pisir.py" -- "$1" "$K" "${@:2}" 2>&1 | grep -E "BAKTI|PISTI|Error|RENK|HATA|File" | grep -v HIP
