#!/bin/bash
# Job 494xa, Lead Order 324 (orders file 138): ONE call, one machine, no rerun = the short controllers walk of Order 317's W1
# (mode pill310: Dig Camp to past the open far door of the Hall of Pillars) of ONE tree, with the frame-profile recording on
# (DTE_CAUSE=1, DTE_LT=1, DTE_FP=1: main-thread CPU samples, timeline, V8, and the GPU process's own events of the categories
# gpu and gpu.angle; per-frame upload counters). Per-command GPU tracing stays OFF (it cost 3.7 to 4.2 microseconds a command
# in the local tool test). Limit 900 s for the call, 700 s for the walk and the reading of its trace.
# Usage: walk324send.sh "<ready expr>" <tree>
ready="$1"; shift; D=/home/user/workspace/dte; W=$D/out/work/494xa
[ $# = 1 ] && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] || { echo "usage: walk324send.sh <ready> <tree>"; exit 2; }
cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
[ -s "$W/overlays/$1.tar" ] && [ -s "$W/overlays/$1.sha256" ] || { echo "STOP: no overlay $1"; exit 1; }
[ -s "$W/rw-$1/app-tools-$1.tar" ] || { echo "STOP: no carry of $1"; exit 1; }
label="gpu-fx-ctrl-324-freeze-causes"; L="$W/rw-324-freeze-causes"
[ -e "$W/gpu/$label.json" ] || [ -e "$L/job.txt" ] && { echo "STOP: Order 324's one call was sent before (a second only if the first failed to record)"; exit 1; }
mkdir -p "$L"
export DTE_APP_TOOLS="$W/rw-$1/app-tools-$1.tar"
echo "START $(now) | $1 | controller | pill310 | frame profile | carry $(sha256sum "$DTE_APP_TOOLS" | cut -c1-16)"
timeout 300 tools/measure-494xa/submit.sh "$label" tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs controller "DTE_DRAW=gl-egl,DTE_TREE=$1,DTE_WALK_CAP=700,DTE_CLOSE_HOLD_S=500,DTE_CAUSE=1,DTE_LT=1,DTE_FP=1,DTE_PAGE_QUERY=sessionReport=1,DTE_PLACES_296=pill310,DTE_SIZE=1280x720,DTE_READY=$ready" 900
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
