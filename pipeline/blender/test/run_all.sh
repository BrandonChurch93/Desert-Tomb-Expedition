#!/usr/bin/env bash
# The whole bake timing test, one command. Usage: run_all.sh [fires-size] [fires-samples] [threads]
# Everything it makes goes to out/work/bake/ (git-ignored); Blender goes to .tools/ (git-ignored).
# One bake at a time: never more than one heavy process from this script.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../../.." && pwd)"
FS="${1:-1024}"; FN="${2:-64}"; T="${3:-4}"
BL="$REPO/.tools/blender-4.5.17-linux-x64/blender"; OUT="$REPO/out/work/bake"
export PYTHONDONTWRITEBYTECODE=1
show() { grep -E "$1|Error|Traceback|  File " | cut -c1-400; }
[ -x "$BL" ] || bash "$HERE/fetch_blender.sh" || exit 1
mkdir -p "$OUT/runs"
[ -f "$OUT/hall.blend" ] || "$BL" -b --factory-startup --python "$HERE/build_hall.py" 2>&1 | show HALL

# step 3 and 4a: the table, and the same bake a second time
bash "$HERE/run_table.sh" "$T"
"$BL" -b --factory-startup --python "$HERE/exr_date_check.py" -- t1024_s64 repeat_t1024_s64 2>&1 | show DATECHECK
BAKE_LIB_ONLY=1 source "$HERE/run_table.sh" "$T"
one() { # tag fire threads cap keep
  [ -f "$OUT/runs/$1.json" ] || "$BL" -b "$OUT/hall.blend" --python "$HERE/bake_fire.py" -- --fire "$2" --size 1024 --samples 64 \
     --threads "$3" --clamp-indirect "$4" --tag "$1" --keep "$5" 2>&1 | show BAKE_RESULT
}
one threads2_t1024_s64 0 2 0 half_zip                 # the same bake on 2 threads
for c in 10 1 0.25; do one "clamp${c}_t1024_s64" 0 "$T" "$c" half_zip; done    # a cap on bounce samples

# how close the cheap bakes are to the dear one
for n in 1024 2048 4096; do
  [ -f "$OUT/position_$n.exr" ] || "$BL" -b "$OUT/hall.blend" --python "$HERE/position_bake.py" -- --size "$n" 2>&1 | show POSITION
  "$BL" -b --factory-startup --python "$HERE/compare_quality.py" -- --size "$n" 2>&1 | show QUALITY
done

# step 4b: every fire on its own, its reach, and what would cut its bytes
bash "$HERE/run_sixteen.sh" "$FS" "$FN" "$T"
"$BL" -b --factory-startup --python "$HERE/cut_options.py" -- --size "$FS" --samples "$FN" 2>&1 | show CUT

# step 4c: six fires, baked with the cap of 1, added together
TAGS=""
for i in 0 9 2 11 4 13; do
  tag=$(printf 'cap1_f%02d_1024_s64' "$i"); TAGS="$TAGS,$tag"
  one "$tag" "$i" "$T" 1 half_zip,png_rgbm8
done
"$BL" -b "$OUT/hall.blend" --python "$HERE/beauty.py" -- --tags "${TAGS#,}" 2>&1 | show BEAUTY

"$BL" -b --factory-startup --python "$HERE/look_png.py" -- "$OUT/runs/t${FS}_s${FN}.dn.halfzip.exr" \
   "$OUT/Desert Tomb Expedition - Bake Test One Fire Lightmap - ${FS}.png" 2>&1 | show LOOK
bash "$HERE/browser_check.sh" "$OUT/runs/t1024_s64.dn.halfzip.exr" | tail -3     # needs a Chromium on the machine; skipped if none
python3 "$HERE/report.py" --fires-size "$FS" --fires-samples "$FN"   # tables and step 5
