#!/bin/bash
# Order 495bt (orders 33): the first-draw compare of Gallery film pieces on the T4, film tier, 1920x1080, 30 frames a
# second, ticks 16,821 and 16,833 (frames 0 and 6 of a piece from 16,821; frames 240 and 246 of the page from 16,341),
# walker's eye and camera S08. AFTER = candidate/film-piece-start-495bo-p2 @ 5018f17c (tree-bo, that head's own
# recorder; the first-draw-15,046 page by Gallery Hall's scratch recorder, env BJ_WARM=15046). BEFORE = the 132nd merge
# 0af05b5f (tree-132, its own recorder; first-draw-15,046 page by my patched copy, env BT_WARM=15046).
# ONE send, four calls, one T4 each, limit 3,000 s each, one try each. If a submit gives no call id, nothing more is sent.
cd /home/user/workspace/dte || exit 1
S=tools/measure-494xa/submit-first-draw-bt.sh
K="--kings-schedule tools/film-kings-schedule.json"
J="W:N,N:C,W:C"
go() { r=$(bash $S "$@"); echo "$r"; echo "$r" | grep -q "call fc-" || { echo "NO CALL ID: stop"; cat "out/work/494xa/gpu/submit-$1.log"; exit 3; }; }
go gpu-bt-1-after-walker tree-bo bt-after-tools.tar "N=--from-tick 16821 --ticks 14 $K;W=@tool=tools/_bo_diag_record.mjs @env=BJ_WARM=15046 --from-tick 16821 --ticks 14 $K;R=@tool=tools/_bo_diag_record.mjs @env=BJ_WARM= --from-tick 16821 --ticks 2 $K;C=--from-tick 16341 --ticks 494 $K" "$J" "N:0,W:0,C:240" 3000
go gpu-bt-2-after-s08 tree-bo bt-after-tools.tar "N=--camera S08 --from-tick 16821 --ticks 14 $K;W=@tool=tools/_bo_diag_record.mjs @env=BJ_WARM=15046 --camera S08 --from-tick 16821 --ticks 14 $K;F=--camera S08 --from-tick 16581 --ticks 120 $K;C=--from-tick 16341 --ticks 494 --cuts 16341:walker,16821:S08 $K" "$J" "N:0,W:0,C:240" 3000
go gpu-bt-3-before-walker tree-132 bt-before-tools.tar "N=--from-tick 16821 --ticks 14;W=@tool=tools/record-walk-warm-132.mjs @env=BT_WARM=15046 --from-tick 16821 --ticks 14;C=--from-tick 16341 --ticks 494" "$J" "N:0,W:0,C:240" 3000
go gpu-bt-4-before-s08 tree-132 bt-before-tools.tar "N=--camera S08 --from-tick 16821 --ticks 14;W=@tool=tools/record-walk-warm-132.mjs @env=BT_WARM=15046 --camera S08 --from-tick 16821 --ticks 14;F=--camera S08 --from-tick 16581 --ticks 120;C=--from-tick 16341 --ticks 494 --cuts 16341:walker,16821:S08" "$J" "N:0,W:0,C:240" 3000
