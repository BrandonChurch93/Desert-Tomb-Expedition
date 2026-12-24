#!/bin/bash
# Job 494xa, order 495aq task 3: sends ONE call of job_join.py to one T4 and prints its call id.
# Usage: submit-join.sh <label> <tree> "<pieces>" "<compares>" "<keep>" [limit seconds]
# One try; never in a loop.
cd "$(dirname "$0")/../.." || exit 1
label="$1"; tree="$2"; pieces="$3"; compares="$4"; keep="$5"; limit="${6:-3300}"
mkdir -p out/work/494xa/gpu
log="out/work/494xa/gpu/submit-$label.log"
pplx gpu run -- modal run --detach tools/measure-494xa/job_join.py --label "$label" --tree "$tree" --pieces "$pieces" --compares "$compares" --keep "$keep" --limit-s "$limit" > "$log" 2>&1
id=$(grep -o "fc-[0-9A-Z]*" "$log" | head -1)
echo "- $label: call $id, job_join.py pieces $pieces compares $compares keep $keep, tree $tree, limit $limit s, sent $(TZ=America/Denver date '+%-I:%M %p %Z')" | tee -a out/work/494xa/NOTES.md
