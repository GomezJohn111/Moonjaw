#!/bin/sh
# Bakes at the same time, one process per word of V (join with + to share one): F=cove.py V="cast+fish quay" sh art/bake.sh [--draft]
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; L="${TMPDIR:-/tmp}"
F=${F:-versions.py}
for v in ${V:-a b c}; do "$B" --background --factory-startup --python-exit-code 1 --python art/$F -- $(echo $v | tr + " ") "$@" > "$L/bake_$v.log" 2>&1 & done; wait
for v in ${V:-a b c}; do echo "== $v"; grep -E "BAKED|TRIS|DONE|^[A-Za-z]*Error|art.[a-z]*.py\", line" "$L/bake_$v.log"; done
