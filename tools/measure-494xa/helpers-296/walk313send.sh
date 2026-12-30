#!/bin/bash
# Job 494xa, Order 313 (orders file 134): ONE call = the tracked-hands whole walk (mode main301) of tree A first, then of tree B
# on the SAME machine (DTE_THIRD_TREE), stills of both returned. Limit 2,400 s for the whole call.
# Usage: walk313send.sh <nameA> <nameB> "<ready expr>"   (carry of A is used: A and B differ in src/walk only, tools equal)
na="$1"; nb="$2"; ready="$3"; D=/home/user/workspace/dte; W=$D/out/work/494xa
[ -n "$na" ] && [ -n "$nb" ] && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] || { echo "usage: walk313send.sh <nameA> <nameB> <ready>"; exit 2; }
cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
for n in "$na" "$nb"; do [ -s "$W/overlays/$n.tar" ] && [ -s "$W/overlays/$n.sha256" ] || { echo "STOP: no overlay $n"; exit 1; }; done
[ -s "$W/rw-$na/app-tools-$na.tar" ] || { echo "STOP: no carry of $na"; exit 1; }
L="$W/rw-313-hand-$na-then-$nb"; mkdir -p "$L"
label="gpu-fx-hand-313-$na-then-$nb"
[ -e "$W/gpu/$label.json" ] || [ -e "$L/job.txt" ] && { echo "STOP: this pair was sent before (one pair only)"; exit 1; }
export DTE_APP_TOOLS="$W/rw-$na/app-tools-$na.tar"
echo "START $(now) | A $na then B $nb | hand | main301 | carry $(sha256sum "$DTE_APP_TOOLS" | cut -c1-16)"
timeout 300 tools/measure-494xa/submit.sh "$label" tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs hand "DTE_DRAW=gl-egl,DTE_TREE=$na,DTE_THIRD_TREE=$nb,DTE_THIRD_PICS=1,DTE_PAGE_QUERY=sessionReport=1,DTE_PLACES_296=main301,DTE_SIZE=1280x720,DTE_READY=$ready" 2400
fc=$(grep -o "fc-[0-9A-Z]*" "$W/gpu/submit-$label.log" | head -1); ap=$(grep -o "ap-[0-9A-Za-z]*" "$W/gpu/submit-$label.log" | tail -1)
echo "JOB SENT $(now) | call $fc | app $ap"; echo "$fc $ap" > "$L/job.txt"
[ -n "$fc" ] || { echo "STOP: no call id; see $W/gpu/submit-$label.log (do not resend blind)"; exit 1; }
for i in 1 2 3 4 5; do
  timeout 590 pplx gpu run -- modal run tools/measure-494xa/wait.py --call-id "$fc" --out "$W/gpu/$label.json" --timeout 540 > "$L/3-wait-$i.log" 2>&1
  grep -q "DONE saved" "$L/3-wait-$i.log" && break
  echo "wait $i ended $(now): $(tail -1 "$L/3-wait-$i.log" | cut -c1-80)"
done
echo "WAIT END $(now) | $(grep -h -o 'DONE saved.*\|Still running' "$L"/3-wait-*.log | tail -1)"
[ -n "$ap" ] && echo "stop: $(timeout 60 pplx gpu stop "$ap" 2>&1 | tail -1) $(now)"
[ -s "$W/gpu/$label.json" ] || { echo "STOP: no result file (job may still run: call $fc app $ap)"; exit 1; }
echo "END $(now)"
