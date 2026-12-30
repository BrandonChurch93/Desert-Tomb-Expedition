#!/bin/bash
# Job 494xa, Lead Order 333 (orders file 142): ONE call, one machine = ONE whole controllers walk, Dig Camp to the canyon
# mouth, of the tree given (mode main333: the whole walk of Order 329 unchanged, plus the words beside the 16 Gallery wall
# torches read before and after each is lit, and one still of the line at the first torch). The probe reads the words of
# the world messages (DTE_PROMPTS=1); the wait for Enter VR is watched as in Order 329 (DTE_CARD_WATCH=1) and, new, every
# change of the card's line is noted by the page and a still is kept from the last read before Enter VR is allowed
# (DTE_CARD_LAST=1). Limit 900 s. One walk only: no retry.
# Usage: walk333send.sh "<ready expr>" <tree>
ready="$1"; D=/home/user/workspace/dte; W=$D/out/work/494xa
[ $# = 2 ] && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] || { echo "usage: walk333send.sh <ready> <tree>"; exit 2; }
shift 1; cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
[ -s "$W/overlays/$1.tar" ] && [ -s "$W/overlays/$1.sha256" ] || { echo "STOP: no overlay $1"; exit 1; }
[ -s "$W/rw-$1/app-tools-$1.tar" ] || { echo "STOP: no carry of $1"; exit 1; }
label="gpu-fx-ctrl-333-whole-$1"; L="$W/rw-333-$1"
[ -e "$W/gpu/$label.json" ] || [ -e "$L/job.txt" ] && { echo "STOP: this call of Order 333 was sent before (one walk only)"; exit 1; }
mkdir -p "$L"
export DTE_APP_TOOLS="$W/rw-$1/app-tools-$1.tar"
limit=900
echo "START $(now) | Order 333 | $1 | controller | main333 | carry $(sha256sum "$DTE_APP_TOOLS" | cut -c1-16) | limit $limit s"
timeout 300 tools/measure-494xa/submit.sh "$label" tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs controller "DTE_DRAW=gl-egl,DTE_TREE=$1,DTE_PROMPTS=1,DTE_CARD_WATCH=1,DTE_CARD_LAST=1,DTE_PAGE_QUERY=sessionReport=1,DTE_PLACES_296=main333,DTE_SIZE=1280x720,DTE_READY=$ready" $limit
fc=$(grep -o "fc-[0-9A-Z]*" "$W/gpu/submit-$label.log" | head -1); ap=$(grep -o "ap-[0-9A-Za-z]*" "$W/gpu/submit-$label.log" | tail -1)
echo "JOB SENT $(now) | call $fc | app $ap"; echo "$fc $ap" > "$L/job.txt"
[ -n "$fc" ] || { echo "STOP: no call id; see $W/gpu/submit-$label.log (do not resend blind)"; exit 1; }
for k in 1 2 3; do
  timeout 590 pplx gpu run -- modal run tools/measure-494xa/wait.py --call-id "$fc" --out "$W/gpu/$label.json" --timeout 540 > "$L/3-wait-$k.log" 2>&1
  grep -q "DONE saved" "$L/3-wait-$k.log" && break
done
echo "WAIT END $(now) | $(grep -h -o 'DONE saved.*\|Still running' "$L"/3-wait-*.log | tail -1)"
[ -n "$ap" ] && echo "stop: $(timeout 60 pplx gpu stop "$ap" 2>&1 | tail -1) $(now)"
[ -s "$W/gpu/$label.json" ] || { echo "STOP: no result file (job may still run: call $fc app $ap)"; exit 1; }
echo "END $(now)"
