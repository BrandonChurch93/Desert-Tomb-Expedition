#!/bin/bash
# Job 494xa, take 249b: one pass over the film draw calls of out/work/494xa/film249b/calls.txt that have no result file yet (one short app). Usage: filmwait197.sh [per-call timeout s]
cd /home/user/workspace/dte || exit 1
pairs=""
while read -r label id; do
  out="out/work/494xa/gpu/$label.json"; [ -s "$out" ] && continue
  pairs="$pairs${pairs:+,}$id=$out"
done < out/work/494xa/film249b/calls.txt
[ -z "$pairs" ] && { echo "ALL BACK"; exit 0; }
timeout 580 pplx gpu run -- modal run tools/measure-494xa/wait_many.py --pairs "$pairs" --timeout "${1:-5}" 2>&1 | grep -E "DONE|Still|Error" | sed 's/\.json//' | tr '\n' ' '
echo; echo "back: $(ls out/work/494xa/gpu/film-249b-p*.json 2>/dev/null | wc -l) of $(wc -l < out/work/494xa/film249b/calls.txt) | $(TZ=America/Denver date '+%-I:%M:%S %p')"
