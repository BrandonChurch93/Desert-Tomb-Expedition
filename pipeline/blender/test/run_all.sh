#!/usr/bin/env bash
# The whole bake timing test, one command. Usage: run_all.sh [fires-size] [fires-samples] [threads]
# Everything it makes goes to out/work/bake/ (git-ignored); Blender goes to .tools/ (git-ignored).
# One bake at a time: never more than one heavy process from this script.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../../.." && pwd)"
FS="${1:-1024}"; FN="${2:-64}"; T="${3:-4}"
BL="$REPO/.tools/blender-4.5.17-linux-x64/blender"; OUT="$REPO/out/work/bake"
export PYTHONDONTWRITEBYTECODE=1
[ -x "$BL" ] || bash "$HERE/fetch_blender.sh" || exit 1
mkdir -p "$OUT/runs"
[ -f "$OUT/hall.blend" ] || "$BL" -b --factory-startup --python "$HERE/build_hall.py" 2>&1 | grep -E 'HALL|Error|Traceback|  File '
bash "$HERE/run_table.sh" "$T"                       # step 3 and 4a
for n in 1024 2048; do                               # how close the cheap bakes are to the dear one
  [ -f "$OUT/position_$n.exr" ] || "$BL" -b "$OUT/hall.blend" --python "$HERE/position_bake.py" -- --size "$n" 2>&1 | grep -E 'POSITION|Error|Traceback'
  "$BL" -b --factory-startup --python "$HERE/compare_quality.py" -- --size "$n" 2>&1 | grep -E 'QUALITY|Error|Traceback|  File '
done
bash "$HERE/run_sixteen.sh" "$FS" "$FN" "$T"         # step 4b
"$BL" -b "$OUT/hall.blend" --python "$HERE/beauty.py" -- --size "$FS" --samples "$FN" 2>&1 | grep -E 'BEAUTY|Error|Traceback|  File '   # step 4c
"$BL" -b --factory-startup --python "$HERE/look_png.py" -- "$OUT/runs/t${FS}_s${FN}.dn.halfzip.exr" \
   "$OUT/Desert Tomb Expedition - Bake Test One Fire Lightmap - ${FS}.png" 2>&1 | grep -E 'LOOK|Error|Traceback'
python3 "$HERE/report.py" --fires-size "$FS" --fires-samples "$FN"   # tables and step 5
