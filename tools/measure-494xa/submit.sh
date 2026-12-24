#!/bin/bash
# Job 494xa: sends one measuring run to one T4 and prints its call id. Usage: submit.sh <label> <tool.mjs> "<args>" "<K=V,K=V>" [limit seconds]
# Every job has a time limit (default 1,500 s; the function's own hard limit is 3,600 s).
cd "$(dirname "$0")/../.." || exit 1
label="$1"; tool="$2"; args="$3"; env="$4"; limit="${5:-1500}"
mkdir -p out/work/494xa/gpu
log="out/work/494xa/gpu/submit-$label.log"
pplx gpu run -- modal run --detach tools/measure-494xa/job_run.py --label "$label" --tool "$tool" --args "$args" --env "$env" --limit-s "$limit" > "$log" 2>&1
id=$(grep -o "fc-[0-9A-Z]*" "$log" | head -1)
echo "- $label: call $id, env $env, limit $limit s, sent $(TZ=America/Denver date '+%-I:%M %p %Z')" | tee -a out/work/494xa/NOTES.md
