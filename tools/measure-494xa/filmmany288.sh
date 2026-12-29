#!/bin/bash
# Job 494xa, Lead order file 95: swaps in the tools carry of the film's commit, sends ONE app with one draw call a group, restores.
# Take 288 (Gallery Hall LIST 288 of Dec 29 12:08 PM): a NEW take, empty; takes 197, 216, 249 and 249b are not written to. Usage: filmmany288.sh <name> <label prefix> "<groups>" [limit]
name="$1"; label="$2"; groups="$3"; limit="${4:-3300}"; D=/home/user/workspace/dte; W=$D/out/work/494xa; L=$W/rw-$name
cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
log="$W/gpu/submit-$label.log"
[ -e "$log" ] && { echo "STOP: $label was already sent once (never a second copy)"; exit 1; }
[ -s "$W/overlays/$name.tar" ] && [ -s "$L/app-tools-$name.tar" ] || { echo "STOP: run ctrlprep.sh first"; exit 1; }
[ "$(sha256sum $W/app-tools.tar | cut -c1-8)" = 72d6e9ba ] || { echo "STOP: app-tools.tar is not the 121st (a swap is open?)"; exit 1; }
[ "$(sha256sum $W/overlays/film-preview-197.sh | cut -c1-16)" = 42891f8b93279e10 ] || { echo "STOP: wrapper is not the mailed one"; exit 1; }
cp "$W/app-tools.tar" "$W/app-tools-121.tar" && cp "$L/app-tools-$name.tar" "$W/app-tools.tar" || { echo "STOP: swap"; exit 1; }
restore(){ [ -f "$W/app-tools-121.tar" ] && mv "$W/app-tools-121.tar" "$W/app-tools.tar"; echo "app-tools.tar restored: $(sha256sum $W/app-tools.tar | cut -c1-8)"; }
trap restore EXIT
timeout 400 pplx gpu run -- modal run --detach tools/measure-494xa/job_film.py --mode drawmany --label "$label" --tree "$name" --pieces "$groups" --limit-s "$limit" --take-id 288 > "$log" 2>&1
ap=$(grep -o "ap-[0-9A-Za-z]*" "$log" | tail -1)
grep "^SPAWNED" "$log" | while read -r _ l _ rest; do echo "- $l: app $ap, job_film.py draw $rest, tree $name, limit $limit s, sent $(now)" | tee -a "$W/NOTES.md"; done
echo "APP $ap | calls $(grep -c '^SPAWNED' "$log") | END $(now)"
