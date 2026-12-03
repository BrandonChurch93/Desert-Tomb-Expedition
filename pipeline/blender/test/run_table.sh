#!/usr/bin/env bash
# Step 3 of the bake timing test: one fire, three sheet sizes, several sample counts,
# with and without the denoiser. One bake at a time, so the seconds are clean.
# Usage: run_table.sh [threads]
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../../.." && pwd)"
BL="$REPO/.tools/blender-4.5.17-linux-x64/blender"
OUT="$REPO/out/work/bake"; mkdir -p "$OUT/runs"
T="${1:-4}"
bake() { # size samples denoise [fire] [tag] [keep]
  local size=$1 s=$2 d=$3 fire=${4:-0} tag=${5:-t${1}_s${2}_d${3}} keep=${6:-half_zip}
  if [ -f "$OUT/runs/$tag.json" ]; then echo "have $tag"; return; fi
  local free_gb; free_gb=$(df -BG --output=avail "$REPO" | tail -1 | tr -dc 0-9)
  if [ "$free_gb" -lt 11 ]; then echo "STOP: only ${free_gb} GB free, 10 must stay free"; exit 3; fi
  echo "$(TZ=America/Boise date +%H:%M:%S) bake $tag (free ${free_gb} GB)"
  "$BL" -b "$OUT/hall.blend" --python "$HERE/bake_fire.py" -- --fire "$fire" --size "$size" \
     --samples "$s" --denoise "$d" --threads "$T" --tag "$tag" --keep "$keep" 2>&1 \
     | grep -E 'BAKE_|Error|error|Traceback|STOP' 
}
if [ "${BAKE_LIB_ONLY:-0}" = "1" ]; then return 0 2>/dev/null || exit 0; fi
bake 1024 16 0; bake 1024 16 1
bake 1024 64 0 0 t1024_s64_d0 half_zip,png_rgbm8; bake 1024 64 1
bake 1024 256 0; bake 1024 256 1
bake 2048 16 0; bake 2048 16 1
bake 2048 64 0; bake 2048 64 1
bake 4096 16 0; bake 4096 16 1
bake 4096 64 0
# 4a: the same bake again, same seed and threads
bake 1024 64 0 0 repeat_t1024_s64_d0
echo "TABLE DONE $(TZ=America/Boise date +%H:%M:%S)"
