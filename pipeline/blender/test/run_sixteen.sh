#!/usr/bin/env bash
# Step 4b: every fire of the hall, each stored on its own. Usage: run_sixteen.sh <size> <samples> [threads]
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../../.." && pwd)"
SIZE="${1:-2048}"; S="${2:-16}"; T="${3:-4}"
BAKE_LIB_ONLY=1 source "$HERE/run_table.sh" "$T"
BL="$REPO/.tools/blender-4.5.17-linux-x64/blender"; OUT="$REPO/out/work/bake"
N=$(python3 -c "import json;L=json.load(open('$REPO/world/layout.json'));print(len([a for a in L['areas'] if a.get('unit')=='gallery'][0]['fires']))")
START=$(date +%s.%N)
for i in $(seq 0 $((N-1))); do
  bake "$SIZE" "$S" "$i" "$(printf 'f%02d_%d_s%d' "$i" "$SIZE" "$S")" half_zip,png_rgbm8
done
END=$(date +%s.%N)
python3 -c "import json;json.dump({'size':$SIZE,'samples':$S,'threads':$T,'fires':$N,'wall_seconds_all_processes':$END-$START},open('$OUT/sixteen_${SIZE}_s${S}_wall.json','w'))"
[ -f "$OUT/position_$SIZE.exr" ] || PYTHONDONTWRITEBYTECODE=1 "$BL" -b "$OUT/hall.blend" --python "$HERE/position_bake.py" -- --size "$SIZE" 2>&1 | grep -E 'POSITION|Error|Traceback'
PYTHONDONTWRITEBYTECODE=1 "$BL" -b --factory-startup --python "$HERE/analyse_fires.py" -- --size "$SIZE" --samples "$S" 2>&1 | grep -E 'FIRE|SIXTEEN|Error|Traceback|  File '
echo "SIXTEEN DONE $(TZ=America/Boise date +%H:%M:%S)"
