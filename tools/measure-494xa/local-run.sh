#!/bin/bash
# Job 494xa (measure only; ruling 538xf item 3c): one software-drawing crossing run on this machine, started only when
# the page on disk is proved to be the wanted build. It lays the pack (local-overlay.sh), stops if that fails, compares
# every file of the pack with the file on disk, and writes the first line of the run's log:
#   494XA PAGE | overlay <name> | built code <hash of the pack's own build record> | entry <file> | <n> of <n> pack files identical on disk
# local-overlay.sh stamps dist/build-record.json with the clone's own code so that the run tool does not rebuild the
# page; the run tool's line "emulator: dist/ code ..." therefore shows the clone's code, and "(rebuilt)" in it means the
# page was replaced and the run is NOT on the pack's build.
# Usage: local-run.sh <overlay name> <label> [limit s, default 1800]      (the run goes on in the background)
cd "$(dirname "$0")/../.." || exit 1
ov="$1"; label="$2"; limit="${3:-1800}"; pack="out/work/494xa/overlays/$ov.tar"; log="out/work/494xa/$label.log"
[ -f "$pack" ] && [ -n "$label" ] || { echo "usage: local-run.sh <overlay name> <label> [limit s]"; exit 2; }
pgrep -f "run-with-probe.mjs" > /dev/null && { echo "a run is going on this machine; nothing started"; exit 3; }
[ -e "out/work/494xa/$label" ] || [ -e "$log" ] && { echo "label $label is taken; nothing started"; exit 3; }
tar -tf "$pack" > /tmp/lr-members.txt || { echo "PACK NOT WHOLE; nothing started"; exit 1; }
bash tools/measure-494xa/local-overlay.sh "$ov" > /tmp/lr-overlay.txt 2>&1 || { echo "OVERLAY FAILED; nothing started"; cat /tmp/lr-overlay.txt; exit 1; }
built=$(tar -xOf "$pack" dist/build-record.json | grep -o '"codeHash": *"[0-9a-f]*"' | grep -o '[0-9a-f]\{64\}')
n=0; same=0
while read -r f; do [ "$f" = dist/build-record.json ] && continue; n=$((n+1))
  [ "$(tar -xOf "$pack" "$f" | md5sum | cut -c1-32)" = "$(md5sum < "$f" 2>/dev/null | cut -c1-32)" ] && same=$((same+1)); done < /tmp/lr-members.txt
entry=$(grep -o 'assets/index-[A-Za-z0-9_-]*\.js' dist/index.html | sort -u | tr '\n' ' ')
line="494XA PAGE | overlay $ov | built code $built | entry $entry| $same of $n pack files identical on disk | $(TZ=America/Denver date '+%-I:%M:%S %p %Z')"
rm -f /tmp/lr-members.txt /tmp/lr-overlay.txt
[ "$same" = "$n" ] || { echo "$line"; echo "PAGE IS NOT THE PACK; nothing started"; exit 1; }
echo "$line" | tee "$log"
( set -m; DTE_DRAW=software DTE_CAUSE=1 DTE_DRIVE_TREASURY=1 DTE_DRIVE_JEWEL=1 DTE_DRIVE_END_AFTER_TREASURY=1 timeout "$limit" node tools/measure-494xa/run-with-probe.mjs "$label" tools/emulator-full-playthrough-494tc-walltorches.generated.mjs controller >> "$log" 2>&1 & )
