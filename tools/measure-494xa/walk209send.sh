#!/bin/bash
# Job 494xa, Lead order file 103 (Order 209, Dec 29 12:15 AM): ONE traced T4 CONTROLLERS walk with the wall-torch touch step, stills fight+fightprompt+fightlate+torchall+torchclose, viewport-scale asks counted. After ctrlprep.sh. Usage: walk190send.sh <full sha> <name> "<ready expression>"
sha="$1"; name="$2"; ready="$3"; q=",DTE_PAGE_QUERY=${4:-sessionReport=1}"; [ "$4" = none ] && q=""; D=/home/user/workspace/dte; P=/home/user/workspace/dte-pre; W=$D/out/work/494xa; L=$W/rw-$name
[ ${#sha} = 40 ] && [ -n "$name" ] && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] || { echo "usage: rewalk.sh <full sha> <name>"; exit 2; }
mkdir -p "$L"; cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
[ -s "$W/overlays/$name.tar" ] && [ -s "$L/app-tools-$name.tar" ] || { echo "STOP: run ctrlprep.sh first"; exit 1; }
echo "START $(now) | $sha | $name"
[ "$(sha256sum $W/app-tools.tar | cut -c1-8)" = 72d6e9ba ] || { echo "STOP: app-tools.tar is not the 121st (a swap is open?)"; exit 1; }
rm -rf "$P/dist"
cp "$W/app-tools.tar" "$W/app-tools-121.tar" && cp "$L/app-tools-$name.tar" "$W/app-tools.tar" || { echo "STOP: swap"; exit 1; }
restore(){ [ -f "$W/app-tools-121.tar" ] && mv "$W/app-tools-121.tar" "$W/app-tools.tar"; echo "app-tools.tar restored: $(sha256sum $W/app-tools.tar | cut -c1-8)"; }
trap restore EXIT
label="gpu-fx-ctrl-209-$name"
timeout 300 tools/measure-494xa/submit.sh "$label" tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs controller "DTE_DRAW=gl-egl,DTE_TREE=$name,DTE_CAUSE=1,DTE_LT=1,DTE_PROMPTS=1,DTE_STILLWANT=fightprompt+fight+lid+burial+escape$q,DTE_SIZE=1280x720,DTE_READY=$ready" 1800
fc=$(grep -o "fc-[0-9A-Z]*" "$W/gpu/submit-$label.log" | head -1); ap=$(grep -o "ap-[0-9A-Za-z]*" "$W/gpu/submit-$label.log" | tail -1)
echo "JOB SENT $(now) | call $fc | app $ap"; echo "$fc $ap" > "$L/job.txt"
[ -n "$fc" ] || { echo "STOP: no call id; see $W/gpu/submit-$label.log (do not resend blind)"; exit 1; }
for i in 1 2 3 4; do
  timeout 590 pplx gpu run -- modal run tools/measure-494xa/wait.py --call-id "$fc" --out "$W/gpu/$label.json" --timeout 540 > "$L/3-wait-$i.log" 2>&1
  grep -q "DONE saved" "$L/3-wait-$i.log" && break
done
echo "WAIT END $(now) | $(grep -h -o 'DONE saved.*\|Still running' "$L"/3-wait-*.log | tail -1)"
[ -n "$ap" ] && echo "stop: $(timeout 60 pplx gpu stop "$ap" 2>&1 | tail -1) $(now)"
[ -s "$W/gpu/$label.json" ] || { echo "STOP: no result file (job may still run: call $fc app $ap)"; exit 1; }
python3 "$W/hm495/lt78.py" "$W/gpu/$label.json" 5 | tee "$L/4-long-tasks.txt"
python3 "$W/hm495/sr.py" "$W/gpu/$label.json" | tee "$L/5-session-report.txt"
echo "END $(now)"
