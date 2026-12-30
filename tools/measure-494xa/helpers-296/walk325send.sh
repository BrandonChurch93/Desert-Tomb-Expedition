#!/bin/bash
# Job 494xa, Lead Order 325 (orders file 139): ONE call, one machine, no rerun = one whole controllers walk, Dig Camp to the
# escape (mode main325: the whole walk of main301 plus the two prompt-line checks: Hall of Pillars oil-trough line at the far
# end of the right trough from three stands, Gallery of Kings scorpion strike line on an approach in 0.3 m steps with the pry
# bar in the hand). The probe reads the words of the world messages (DTE_PROMPTS=1). Limit 900 s.
# Usage: walk325send.sh "<ready expr>" <tree>
ready="$1"; shift; D=/home/user/workspace/dte; W=$D/out/work/494xa
[ $# = 1 ] && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] || { echo "usage: walk325send.sh <ready> <tree>"; exit 2; }
cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
[ -s "$W/overlays/$1.tar" ] && [ -s "$W/overlays/$1.sha256" ] || { echo "STOP: no overlay $1"; exit 1; }
[ -s "$W/rw-$1/app-tools-$1.tar" ] || { echo "STOP: no carry of $1"; exit 1; }
label="gpu-fx-ctrl-325-whole-$1"; L="$W/rw-325-whole-$1"
[ -e "$W/gpu/$label.json" ] || [ -e "$L/job.txt" ] && { echo "STOP: Order 325's one call was sent before (a second only if the first failed to record)"; exit 1; }
mkdir -p "$L"
export DTE_APP_TOOLS="$W/rw-$1/app-tools-$1.tar"
echo "START $(now) | $1 | controller | main325 | prompts read | carry $(sha256sum "$DTE_APP_TOOLS" | cut -c1-16)"
timeout 300 tools/measure-494xa/submit.sh "$label" tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs controller "DTE_DRAW=gl-egl,DTE_TREE=$1,DTE_PROMPTS=1,DTE_PAGE_QUERY=sessionReport=1,DTE_PLACES_296=main325,DTE_SIZE=1280x720,DTE_READY=$ready" 900
fc=$(grep -o "fc-[0-9A-Z]*" "$W/gpu/submit-$label.log" | head -1); ap=$(grep -o "ap-[0-9A-Za-z]*" "$W/gpu/submit-$label.log" | tail -1)
echo "JOB SENT $(now) | call $fc | app $ap"; echo "$fc $ap" > "$L/job.txt"
[ -n "$fc" ] || { echo "STOP: no call id; see $W/gpu/submit-$label.log (do not resend blind)"; exit 1; }
for k in 1 2; do
  timeout 590 pplx gpu run -- modal run tools/measure-494xa/wait.py --call-id "$fc" --out "$W/gpu/$label.json" --timeout 540 > "$L/3-wait-$k.log" 2>&1
  grep -q "DONE saved" "$L/3-wait-$k.log" && break
done
echo "WAIT END $(now) | $(grep -h -o 'DONE saved.*\|Still running' "$L"/3-wait-*.log | tail -1)"
[ -n "$ap" ] && echo "stop: $(timeout 60 pplx gpu stop "$ap" 2>&1 | tail -1) $(now)"
[ -s "$W/gpu/$label.json" ] || { echo "STOP: no result file (job may still run: call $fc app $ap)"; exit 1; }
echo "END $(now)"
