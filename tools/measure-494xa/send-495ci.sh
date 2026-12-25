#!/bin/bash
# Order 495ci (orders 38): ONE job, one T4, one try. The "after, walker's eye" piece-start proof of order 495bt
# (gpu-bt-1-after-walker) run again, unchanged but for the build and the carried tools:
#   build  = candidate/film-fix-runner-on-133-495ca @ 1b2f7b8cbbe27eea0b9c04d6c46745a4634ecbe5 (tree-ca: dist of a
#            real checkout, laid and hashed on the T4)
#   tools  = ca-after-tools.tar: that head's own tools/record-walk.mjs (the same bytes as 5018f17c's), its own
#            tools/film-run.mjs (the judge) with tools/lib/film-preview.mjs and tools/lib/film-kings.mjs, its own
#            tools/film-kings-schedule.json, and Gallery Hall's scratch recorder tools/_bo_diag_record.mjs
#            (sha256 2ddbdfa4...078c, the same file as in 495bt) for the first-draw-15,046 page.
# Film tier, 1920x1080, 30 frames a second. Pieces N (no draw before), W (first draw 15,046), R (run-up line),
# C (continuous from 16,341). Limit 3,000 s. If the submit gives no call id, nothing more is sent.
cd /home/user/workspace/dte || exit 1
S=tools/measure-494xa/submit-first-draw-bt.sh
K="--kings-schedule tools/film-kings-schedule.json"
r=$(bash $S gpu-ci-1-after-walker-ca tree-ca ca-after-tools.tar "N=--from-tick 16821 --ticks 14 $K;W=@tool=tools/_bo_diag_record.mjs @env=BJ_WARM=15046 --from-tick 16821 --ticks 14 $K;R=@tool=tools/_bo_diag_record.mjs @env=BJ_WARM= --from-tick 16821 --ticks 2 $K;C=--from-tick 16341 --ticks 494 $K" "W:N,N:C,W:C" "N:0,W:0,C:240" 3000)
echo "$r"; echo "$r" | grep -q "call fc-" || { echo "NO CALL ID: stop"; cat out/work/494xa/gpu/submit-gpu-ci-1-after-walker-ca.log; exit 3; }
