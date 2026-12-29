#!/bin/bash
# Job 494xa, Order 296: one headset run with DTE_PLACES_296=<mode> (make-places-296.mjs), limit 900 s.
# Usage: walk296send.sh <full sha> <name> <controller|hand> <main|bar|nokey> "<ready expr>"
sha="$1"; name="$2"; kind="$3"; mode="$4"; ready="$5"; D=/home/user/workspace/dte; W=$D/out/work/494xa; L=$W/rw-$name
[ ${#sha} = 40 ] && [ -n "$name" ] && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] || { echo "usage: walk296send.sh <full sha> <name> <kind> <mode> <ready>"; exit 2; }
case "$kind" in controller) k=ctrl;; hand) k=hand;; *) echo "kind?"; exit 2;; esac
case "$mode" in main|bar|nokey|close|dropkey) ;; *) echo "mode?"; exit 2;; esac
cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
[ -s "$W/overlays/$name.tar" ] && [ -s "$L/app-tools-$name.tar" ] || { echo "STOP: run ctrlprep first"; exit 1; }
C="$L"; L="$W/rw-$name-296-$k-$mode"; mkdir -p "$L"
echo "START $(now) | $sha | $name | $kind | $mode"; export DTE_APP_TOOLS="$C/app-tools-$name.tar"; echo "carry $(sha256sum "$DTE_APP_TOOLS" | cut -c1-16) via DTE_APP_TOOLS"
label="gpu-fx-$k-296-$mode-$name"
timeout 300 tools/measure-494xa/submit.sh "$label" tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs "$kind" "DTE_DRAW=gl-egl,DTE_TREE=$name,DTE_PAGE_QUERY=sessionReport=1,DTE_PLACES_296=$mode,DTE_SIZE=1280x720,DTE_READY=$ready" 900
fc=$(grep -o "fc-[0-9A-Z]*" "$W/gpu/submit-$label.log" | head -1); ap=$(grep -o "ap-[0-9A-Za-z]*" "$W/gpu/submit-$label.log" | tail -1)
echo "JOB SENT $(now) | call $fc | app $ap"; echo "$fc $ap" > "$L/job.txt"
[ -n "$fc" ] || { echo "STOP: no call id; see $W/gpu/submit-$label.log (do not resend blind)"; exit 1; }
for i in 1 2; do
  timeout 590 pplx gpu run -- modal run tools/measure-494xa/wait.py --call-id "$fc" --out "$W/gpu/$label.json" --timeout 540 > "$L/3-wait-$i.log" 2>&1
  grep -q "DONE saved" "$L/3-wait-$i.log" && break
done
echo "WAIT END $(now) | $(grep -h -o 'DONE saved.*\|Still running' "$L"/3-wait-*.log | tail -1)"
[ -n "$ap" ] && echo "stop: $(timeout 60 pplx gpu stop "$ap" 2>&1 | tail -1) $(now)"
[ -s "$W/gpu/$label.json" ] || { echo "STOP: no result file (job may still run: call $fc app $ap)"; exit 1; }
python3 "$W/hm495/sr.py" "$W/gpu/$label.json" > "$L/5-session-report.txt" 2>&1
echo "END $(now)"
