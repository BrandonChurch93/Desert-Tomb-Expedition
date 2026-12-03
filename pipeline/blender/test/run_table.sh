#!/usr/bin/env bash
# Step 3 of the bake timing test: one fire, three sheet sizes, several sample counts,
# with and without the denoiser. One bake at a time, so the seconds are clean.
# Usage: run_table.sh [threads]
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../../.." && pwd)"
BL="$REPO/.tools/blender-4.5.17-linux-x64/blender"
OUT="$REPO/out/work/bake"; mkdir -p "$OUT/runs"
T="${1:-4}"
bake() { # size samples [fire] [tag] [keep]
  local size=$1 s=$2 fire=${3:-0} tag=${4:-t${1}_s${2}} keep=${5:-half_zip}
  if [ -f "$OUT/runs/$tag.json" ]; then echo "have $tag"; return; fi
  local free_gb; free_gb=$(df -BG --output=avail "$REPO" | tail -1 | tr -dc 0-9)
  if [ "$free_gb" -lt 11 ]; then echo "STOP: only ${free_gb} GB free, 10 must stay free"; exit 3; fi
  echo "$(TZ=America/Boise date +%H:%M:%S) bake $tag (free ${free_gb} GB)"
  PYTHONDONTWRITEBYTECODE=1 "$BL" -b "$OUT/hall.blend" --python "$HERE/bake_fire.py" -- --fire "$fire" --size "$size" \
     --samples "$s" --denoise 1 --threads "$T" --tag "$tag" --keep "$keep" 2>&1 \
     | grep -E 'BAKE_|Error|error|Traceback|STOP|  File '
}
if [ "${BAKE_LIB_ONLY:-0}" = "1" ]; then return 0 2>/dev/null || exit 0; fi
bake 1024 16
bake 1024 64 0 t1024_s64 half_zip,png_rgbm8
bake 1024 256
bake 2048 16
bake 2048 64
bake 4096 16
bake 4096 64
# 4a: the same bake again, same seed and threads
bake 1024 64 0 repeat_t1024_s64 half_zip,png_rgbm8
echo "TABLE DONE $(TZ=America/Boise date +%H:%M:%S)"
