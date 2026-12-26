#!/bin/bash
# NOT SUBMITTED. Job 494xa, order 495fi (measure only; changes nothing in the game).
# The capture job for a rented card, and the same job on this machine in software drawing (the offline proof).
# It calls the head's own recorder tools/record-walk.mjs, as that tool is, once per row, one after the other,
# each row with its own time limit, every frame written as PNG (--frames-dir). Nothing is drawn over a frame.
#
# Usage: card-job-495fi.sh <checkout with a built dist/> <out folder> <set>
#   set   proof   one still: Tomb Front, film camera S02, tick 3,051
#         stills  the 13 areas through the 14 film cameras S01 to S13b, one frame each
#         pieces  motion for the three weak areas: Tomb Front (S02), Treasury (S05), Escape Outside (S13a, S13b)
#         all     stills, then pieces
#   env   DTE_DRAW=software (default: the repo's own software flags, unchanged) | gpu (ANGLE gl-egl on the card)
#         SIZE=1920x1080 (default)   TIER=film (default)   LIMIT=900 (seconds a row, default)
# Ticks: the first tick of the film shot that uses the camera (tools/film-shot-map.json). S05 (tick 10,000) and
# S07 (tick 16,200) are in no film shot: those two ticks are MY ASSUMPTION until the area's builder names one.
# In gpu mode the job stops (exit 3) at the first row whose record names a software renderer, so no card time
# is spent on software drawing. Rows are written to <out>/rows.txt: name, exit code, wall seconds, frames, renderer.
co="$(cd "$1" && pwd)" || exit 2; out="$2"; set_="${3:-proof}"
[ -s "$co/dist/build-record.json" ] && [ -n "$out" ] || { echo "usage: card-job-495fi.sh <checkout> <out folder> <proof|stills|pieces|all>"; exit 2; }
mkdir -p "$out" && out="$(cd "$out" && pwd)" || exit 2
SIZE="${SIZE:-1920x1080}"; TIER="${TIER:-film}"; LIMIT="${LIMIT:-900}"; DRAW="${DTE_DRAW:-software}"
if [ "$DRAW" = gpu ]; then
  export DTE_CHROMIUM_DROP_ARGS="--use-angle=swiftshader --enable-unsafe-swiftshader"
  export DTE_CHROMIUM_ARGS="--use-angle=gl-egl --enable-gpu"
fi
STILLS="S01:0:2 S02:3051:2 S03:5584:2 S04:7560:2 S05:10000:2 S06:14298:2 S07:16200:2 S08:16581:2 S09:18573:2 S10:19383:2 S11:20510:2 S12:21216:2 S13a:23844:2 S13b:24174:2"
PIECES="S02:3051:360 S05:10000:240 S13a:23654:360 S13b:24174:360"
case "$set_" in
  proof) ROWS="S02:3051:2" ;;
  stills) ROWS="$STILLS" ;;
  pieces) ROWS="$PIECES" ;;
  all) ROWS="$STILLS $PIECES" ;;
  *) echo "unknown set $set_"; exit 2 ;;
esac
[ -n "${ROWS_OVERRIDE:-}" ] && ROWS="$ROWS_OVERRIDE"   # order 495fk: a part of a set, so two halves can run side by side
cd "$co" || exit 2
echo "card-job-495fi: head $(git rev-parse HEAD 2>/dev/null || echo UNKNOWN) | $(grep -o '"codeHash"[^,]*' dist/build-record.json) | set $set_ | $SIZE tier $TIER | draw $DRAW | limit $LIMIT s a row | $(TZ=America/Denver date)" | tee -a "$out/rows.txt"
bad=0
for row in $ROWS; do
  cam="${row%%:*}"; rest="${row#*:}"; tick="${rest%%:*}"; ticks="${rest#*:}"
  name="$cam-$tick-$ticks"; ks=""
  [ "$tick" -ge 15046 ] && ks="--kings-schedule tools/film-kings-schedule.json"
  s=$(date +%s.%N)
  timeout "$LIMIT" node tools/record-walk.mjs --from-tick "$tick" --ticks "$ticks" --size "$SIZE" --fps 30 --tier "$TIER" --camera "$cam" $ks --frames-dir "$out/$name" > "$out/$name.log" 2>&1
  code=$?
  wall=$(python3 -c "import time,sys; print(round(time.time()-float(sys.argv[1]),1))" "$s")
  frames=$(ls "$out/$name"/frame-*.png 2>/dev/null | wc -l)
  rend=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1])).get('renderer','UNKNOWN'))" "$out/$name/record.json" 2>/dev/null || echo UNKNOWN)
  echo "$name | exit $code | wall $wall s | frames $frames | renderer $rend" | tee -a "$out/rows.txt"
  [ "$code" -eq 0 ] || bad=1
  if [ "$DRAW" = gpu ] && echo "$rend" | grep -qiE "swiftshader|llvmpipe|UNKNOWN"; then echo "STOP: the card is not drawing ($rend)" | tee -a "$out/rows.txt"; exit 3; fi
done
echo "card-job-495fi: done, exit $bad | $(TZ=America/Denver date)" | tee -a "$out/rows.txt"
exit $bad
