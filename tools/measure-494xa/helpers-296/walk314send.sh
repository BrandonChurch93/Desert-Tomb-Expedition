#!/bin/bash
# Job 494xa, Lead Order 314 (orders file 135): ONE call, one machine, no rerun = four short controllers walks (mode pill310:
# Dig Camp to the open far door of the Hall of Pillars) of the trees given, in the order given. Limit 1,500 s for the whole
# call, 400 s a walk. Usage: walk314send.sh "<ready expr>" <tree1> <tree2> <tree3> <tree4>   (carry of tree1; tools equal)
ready="$1"; shift; D=/home/user/workspace/dte; W=$D/out/work/494xa
[ $# = 4 ] && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] || { echo "usage: walk314send.sh <ready> <t1> <t2> <t3> <t4>"; exit 2; }
cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
for n in "$@"; do [ -s "$W/overlays/$n.tar" ] && [ -s "$W/overlays/$n.sha256" ] || { echo "STOP: no overlay $n"; exit 1; }; done
[ -s "$W/rw-$1/app-tools-$1.tar" ] || { echo "STOP: no carry of $1"; exit 1; }
label="gpu-fx-ctrl-314-pillars-four"; L="$W/rw-314-pillars-four"
[ -e "$W/gpu/$label.json" ] || [ -e "$L/job.txt" ] && { echo "STOP: Order 314's one call was sent before (no second call without the Lead's word)"; exit 1; }
mkdir -p "$L"
export DTE_APP_TOOLS="$W/rw-$1/app-tools-$1.tar"
echo "START $(now) | $1 then $2 $3 $4 | controller | pill310 | carry $(sha256sum "$DTE_APP_TOOLS" | cut -c1-16)"
timeout 300 tools/measure-494xa/submit.sh "$label" tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs controller "DTE_DRAW=gl-egl,DTE_TREE=$1,DTE_MORE_TREES=$2;$3;$4,DTE_WALK_CAP=400,DTE_PAGE_QUERY=sessionReport=1,DTE_PLACES_296=pill310,DTE_SIZE=1280x720,DTE_READY=$ready" 1500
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
