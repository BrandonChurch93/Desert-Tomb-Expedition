#!/bin/bash
# Job 494xa, Lead Order 329 (orders file 140): ONE call, one machine = whole controllers walks, Dig Camp to the canyon mouth
# (mode main329: the whole walk of Order 325 with its two line checks, plus the mirror-count line read after each of the first
# three mirror turns), of the trees given, in the order given. The probe reads the words of the world messages
# (DTE_PROMPTS=1); the wait for Enter VR is watched (DTE_CARD_WATCH=1: the card's line once a second, stills at 6, 14, 22 s).
# Limit: 900 s for one walk, 1500 s for two (450 s a walk at most).
# Usage: walk329send.sh "<ready expr>" <A|B> <tree1> [<tree2>]   (carry of tree1)
ready="$1"; which="$2"; shift 2; D=/home/user/workspace/dte; W=$D/out/work/494xa
{ [ $# = 1 ] || [ $# = 2 ]; } && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] && { [ "$which" = A ] || [ "$which" = B ]; } || { echo "usage: walk329send.sh <ready> <A|B> <t1> [<t2>]"; exit 2; }
cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
for n in "$@"; do [ -s "$W/overlays/$n.tar" ] && [ -s "$W/overlays/$n.sha256" ] || { echo "STOP: no overlay $n"; exit 1; }; done
[ -s "$W/rw-$1/app-tools-$1.tar" ] || { echo "STOP: no carry of $1"; exit 1; }
try="${DTE_TRY:-1}"; [ "$try" = 1 ] || [ "$try" = 2 ] || { echo "STOP: at most one retry"; exit 1; }
label="gpu-fx-ctrl-329-$which-whole-$1"; [ "$try" = 2 ] && label="$label-retry"; L="$W/rw-329-$which-$1-try$try"
[ -e "$W/gpu/$label.json" ] || [ -e "$L/job.txt" ] && { echo "STOP: this call of Order 329 was sent before"; exit 1; }
mkdir -p "$L"
export DTE_APP_TOOLS="$W/rw-$1/app-tools-$1.tar"
more=""; limit=900; [ $# = 2 ] && { more="DTE_MORE_TREES=$2,DTE_WALK_CAP=450,"; limit=1500; }
echo "START $(now) | walk $which try $try | $* | controller | main329 | carry $(sha256sum "$DTE_APP_TOOLS" | cut -c1-16) | limit $limit s"
timeout 300 tools/measure-494xa/submit.sh "$label" tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs controller "DTE_DRAW=gl-egl,DTE_TREE=$1,${more}DTE_PROMPTS=1,DTE_CARD_WATCH=1,DTE_PAGE_QUERY=sessionReport=1,DTE_PLACES_296=main329,DTE_SIZE=1280x720,DTE_READY=$ready" $limit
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
