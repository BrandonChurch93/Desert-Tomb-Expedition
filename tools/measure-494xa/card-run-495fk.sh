#!/bin/bash
# NOT SUBMITTED. Job 494xa, order 495fk (measure only). Runs ON THE CARD from the carried folder, one stage a call,
# started in the background from my machine and read back by its stage log (out/card/stage.log).
# Usage (on the card, in the carried folder): bash tools/measure-494xa/card-run-495fk.sh <gpulog|proof|stills|pieces|walks>
#   gpulog  the card's memory in use and busy share, every 2 s, into out/card/gpu-mem.log (until killed)
#   proof   ONE frame, film detail 1920x1080, the card's drawing path (stops with exit 3 if the record names software)
#   stills  the 14 film-camera stills of the 13 areas, in two halves side by side
#   pieces  the motion frames of Tomb Front, Treasury, Escape Outside, one row after the other (clean seconds a frame)
#   walks   the two gate walks (tracked hands, then controllers), the repo's own 23-step drive, 320x180, one after the other
# After a stage: out/card/<stage>.sha256 (every file of the stage) and one line in out/card/stage.log.
cd "$(dirname "$0")/../.." || exit 2
O=out/card; mkdir -p $O; st="$1"; J=tools/measure-494xa/card-job-495fi.sh
case "$st" in
  gpulog) while true; do echo "$(date -u +%T) $(nvidia-smi --query-gpu=memory.used,utilization.gpu --format=csv,noheader,nounits)" >> $O/gpu-mem.log; sleep 2; done ;;
  proof) SIZE=1920x1080 DTE_DRAW=gpu LIMIT=600 bash $J . $O/proof proof; code=$? ;;
  stills)
    ROWS_OVERRIDE="S01:0:2 S02:3051:2 S03:5584:2 S04:7560:2 S05:10000:2 S06:14298:2 S07:16200:2" SIZE=1920x1080 DTE_DRAW=gpu LIMIT=600 bash $J . $O/stills stills > $O/stills-a.log 2>&1 & a=$!
    ROWS_OVERRIDE="S08:16581:2 S09:18573:2 S10:19383:2 S11:20510:2 S12:21216:2 S13a:23844:2 S13b:24174:2" SIZE=1920x1080 DTE_DRAW=gpu LIMIT=600 bash $J . $O/stills stills > $O/stills-b.log 2>&1 & b=$!
    wait $a; ca=$?; wait $b; cb=$?; code=$(( ca > cb ? ca : cb )) ;;
  pieces) SIZE=1920x1080 DTE_DRAW=gpu LIMIT=900 bash $J . $O/pieces pieces; code=$? ;;
  walks)
    code=0
    for m in hand controller; do
      s=$(date +%s)
      DTE_DRAW=gl-egl DTE_GPU_UTIL=1 DTE_OUT="$PWD/$O/walks" timeout 1500 node tools/measure-494xa/run-with-probe.mjs walk-$m tools/emulator-full-playthrough-494tc.mjs $m > $O/walk-$m.log 2>&1; c=$?
      echo "walk-$m | exit $c | wall $(( $(date +%s)-s )) s" | tee -a $O/walks-rows.txt; [ $c -eq 0 ] || code=1
    done ;;
  *) echo "unknown stage"; exit 2 ;;
esac
( cd $O && find "$st" -type f | sort | xargs -r sha256sum > "$st.sha256" )
echo "STAGE $st DONE exit $code | files $(find $O/$st -type f | wc -l) | $(du -sm $O/$st | cut -f1) MB | $(date -u +%T) UTC" >> $O/stage.log
exit $code
