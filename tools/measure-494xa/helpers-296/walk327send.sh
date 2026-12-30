#!/bin/bash
# Job 494xa, Lead Order 327 (orders file 139; the unchanged W1 walk of Order 317): ONE call, one machine, no rerun = two short controllers walks (mode pill310:
# Dig Camp to the open far door of the Hall of Pillars) of the trees given, in the order given. Limit 800 s for the whole
# call, 350 s a walk. Usage: walk327send.sh "<ready expr>" <tree1> <tree2>   (carry of tree1; tools equal)
ready="$1"; shift; D=/home/user/workspace/dte; W=$D/out/work/494xa
[ $# = 2 ] && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] || { echo "usage: walk327send.sh <ready> <t1> <t2>"; exit 2; }
cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
for n in "$@"; do [ -s "$W/overlays/$n.tar" ] && [ -s "$W/overlays/$n.sha256" ] || { echo "STOP: no overlay $n"; exit 1; }; done
[ -s "$W/rw-$1/app-tools-$1.tar" ] || { echo "STOP: no carry of $1"; exit 1; }
label="gpu-fx-ctrl-327-warmup-two"; L="$W/rw-327-warmup-two"
[ -e "$W/gpu/$label.json" ] || [ -e "$L/job.txt" ] && { echo "STOP: Order 327's one call was sent before (no second call without the Lead's word)"; exit 1; }
mkdir -p "$L"
export DTE_APP_TOOLS="$W/rw-$1/app-tools-$1.tar"
echo "START $(now) | $1 then $2 | controller | pill310 | carry $(sha256sum "$DTE_APP_TOOLS" | cut -c1-16)"
timeout 300 tools/measure-494xa/submit.sh "$label" tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs controller "DTE_DRAW=gl-egl,DTE_TREE=$1,DTE_MORE_TREES=$2,DTE_WALK_CAP=350,DTE_PAGE_QUERY=sessionReport=1,DTE_PLACES_296=pill310,DTE_SIZE=1280x720,DTE_READY=$ready" 800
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
