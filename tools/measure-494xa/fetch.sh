#!/bin/bash
# Job 494xa: asks once for the returned text of each sent job named in NOTES.md that has no result file yet.
# Usage: fetch.sh [timeout seconds] [only labels matching this grep pattern]
cd "$(dirname "$0")/../.." || exit 1
grep -o "^- gpu-[a-z0-9x-]*: call fc-[0-9A-Z]*" out/work/494xa/NOTES.md | while read -r _ label _ id; do
  label="${label%:}"; out="out/work/494xa/gpu/$label.json"
  [ -s "$out" ] && { echo "have $label"; continue; }
  [ -n "$2" ] && ! echo "$label" | grep -Eq "$2" && continue
  r=$(pplx gpu run -- modal run tools/measure-494xa/wait.py --call-id "$id" --out "$out" --timeout "${1:-5}" 2>&1 | grep -E "DONE|Still|rror" | head -1)
  echo "$label: $r"
done
