#!/bin/bash
# Job 494xa, job 494zz: sends ONE run of tools/record-walk.mjs to one T4 and prints its call id (job_record.py).
# Usage: submit-record.sh <label> <tree> "<the tool's arguments>" [limit seconds] [tool, default tools/record-walk.mjs]
# One try; never in a loop.
cd "$(dirname "$0")/../.." || exit 1
label="$1"; tree="$2"; args="$3"; limit="${4:-3300}"; tool="${5:-tools/record-walk.mjs}"
mkdir -p out/work/494xa/gpu
log="out/work/494xa/gpu/submit-$label.log"
pplx gpu run -- modal run --detach tools/measure-494xa/job_record.py --label "$label" --tree "$tree" --args "$args" --limit-s "$limit" --tool "$tool" > "$log" 2>&1
id=$(grep -o "fc-[0-9A-Z]*" "$log" | head -1)
echo "- $label: call $id, $tool args $args, tree $tree, limit $limit s, sent $(TZ=America/Denver date '+%-I:%M %p %Z')" | tee -a out/work/494xa/NOTES.md
