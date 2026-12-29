#!/bin/bash
# Job 494xa, Lead order file 95: sends ONE call of job_film.py (Gallery Hall's film runner through its own wrapper) and
# prints its call id. One try; never in a loop.
# Usage: submit-film.sh draw <label> <tree> "<pieces, e.g. 1 2 3 4>" [limit seconds] [back, e.g. 3:60]
#        submit-film.sh join <label> <tree> [limit seconds] [--local-disk]
cd "$(dirname "$0")/../.." || exit 1
mode="$1"; label="$2"; tree="$3"
mkdir -p out/work/494xa/gpu
log="out/work/494xa/gpu/submit-$label.log"
if [ "$mode" = draw ]; then
  pieces="$4"; limit="${5:-3300}"; back="${6:-}"
  pplx gpu run -- modal run --detach tools/measure-494xa/job_film.py --mode draw --label "$label" --tree "$tree" --pieces "$pieces" --limit-s "$limit" --back "$back" > "$log" 2>&1
elif [ "$mode" = join ]; then
  pieces="join"; limit="${4:-3300}"; extra="${5:-}"   # extra: --local-disk = pieces copied to the container's own disk first
  pplx gpu run -- modal run --detach tools/measure-494xa/job_film.py --mode join --label "$label" --tree "$tree" --limit-s "$limit" $extra > "$log" 2>&1
else echo "mode must be draw or join"; exit 2; fi
id=$(grep -o "fc-[0-9A-Z]*" "$log" | head -1); ap=$(grep -o "ap-[0-9A-Za-z]*" "$log" | tail -1)
echo "- $label: call $id app $ap, job_film.py $mode pieces $pieces ${extra:-}, tree $tree, limit $limit s, sent $(TZ=America/Denver date '+%-I:%M %p %Z')" | tee -a out/work/494xa/NOTES.md
