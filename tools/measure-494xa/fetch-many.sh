#!/bin/bash
# Job 494xa: like fetch.sh, but asks for all the missing results that match in ONE call (one short-lived app).
# Usage: fetch-many.sh <timeout seconds per call> "<label regex>"
cd "$(dirname "$0")/../.." || exit 1
pairs=""
while read -r _ label _ id; do
  label="${label%:}"; out="out/work/494xa/gpu/$label.json"
  [ -s "$out" ] && continue
  echo "$label" | grep -Eq "${2:-.}" || continue
  pairs="$pairs,$id=$out"
done < <(grep -o "^- gpu-[a-z0-9x-]*: call fc-[0-9A-Z]*" out/work/494xa/NOTES.md)
[ -n "$pairs" ] || { echo "nothing to fetch"; exit 0; }
pplx gpu run -- modal run tools/measure-494xa/wait_many.py --pairs "${pairs#,}" --timeout "${1:-5}" 2>&1 | grep -E "DONE|Still|rror"
