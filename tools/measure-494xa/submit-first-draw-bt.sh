#!/bin/bash
# Job 494xa, order 495bt: sends ONE call of job_first_draw_bt.py to one T4 and prints its call id.
# Usage: submit-first-draw-bt.sh <label> <tree> <carry tar> "<pieces>" "<judges>" "<keep>" [limit seconds]
# One try; never in a loop.
cd "$(dirname "$0")/../.." || exit 1
label="$1"; tree="$2"; carry="$3"; pieces="$4"; judges="$5"; keep="$6"; limit="${7:-3000}"
mkdir -p out/work/494xa/gpu
log="out/work/494xa/gpu/submit-$label.log"
pplx gpu run -- modal run --detach tools/measure-494xa/job_first_draw_bt.py --label "$label" --tree "$tree" --carry "$carry" --pieces "$pieces" --judges "$judges" --keep "$keep" --limit-s "$limit" > "$log" 2>&1
id=$(grep -o "fc-[0-9A-Z]*" "$log" | head -1)
echo "- $label: call $id, job_first_draw_bt.py pieces $pieces judges $judges keep $keep, tree $tree, carry $carry, limit $limit s, sent $(TZ=America/Denver date '+%-I:%M %p %Z')" | tee -a out/work/494xa/NOTES.md
