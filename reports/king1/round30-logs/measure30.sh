#!/bin/bash
# measure30.sh: round 30's numbers read again from the stills (no picture written): fist30.py for every state and camera, into fist30.log
cd /home/user/workspace/dte/out/work/king1; export PYTHONDONTWRITEBYTECODE=1; S=../stills; M=shape28/W/king_left1.glb; E=shape30/WE4/king_left1.glb; E5=shape30/WE5/king_left1.glb
ex() { for f in "$@"; do [ -f "$f" ] && echo "$f"; done; }
{
echo "== close approach (1.5 m, eye height), gold; masks from W's shape =="; nice -n 8 python3 fist30.py close $M $(ex $S/k1_r30_C_close.png $S/k1_r30_W_close.png $S/k1_r30_WM205_close.png $S/k1_r30_WM2_close.png $S/k1_r30_WM2o240_close.png)
echo; echo "== close approach, gold; masks from E4's shape =="; nice -n 8 python3 fist30.py close $E $(ex $S/k1_r30_WE4_close.png $S/k1_r30_WE4M2_close.png)
echo; echo "== walker's eye (walk distance), gold; masks from W's shape =="; nice -n 8 python3 fist30.py eye $M $(ex $S/k1_r29e_C.png $S/k1_r29e_W.png $S/k1_r29e_WA.png $S/k1_r29e_WB2.png $S/k1_r29e_WAB.png $S/k1_r30_WM205_walk.png $S/k1_r30_WM2_walk.png $S/k1_r30_WM2o240_walk.png)
echo; echo "== walker's eye, gold; masks from E4's shape =="; nice -n 8 python3 fist30.py eye $E $(ex $S/k1_r30_WE4_walk.png $S/k1_r30_WE4M2_walk.png)
echo; echo "== close approach and walker's eye, gold; masks from E5's shape =="; nice -n 8 python3 fist30.py close $E5 $(ex $S/k1_r30_WE5M2_close.png); nice -n 8 python3 fist30.py eye $E5 $(ex $S/k1_r30_WE5M2_walk.png)
echo; echo "== front (T-D's framing), gold; masks from W's shape =="; nice -n 8 python3 fist30.py front $M $(ex $S/k1_r28_C_front.png $S/k1_r28_W_front.png $S/k1_r30_WM205_front.png $S/k1_r30_WM2_front.png)
echo; echo "== front, gold; masks from E4's shape =="; nice -n 8 python3 fist30.py front $E $(ex $S/k1_r30_WE4_front.png $S/k1_r30_WE4M2_front.png)
echo; echo "== clay: close, walker's eye, front; masks from W's shape (C, W), E4's (E4) and E5's (E5) =="
nice -n 8 python3 fist30.py close $M $(ex $S/k1_r30_Cclay_close.png $S/k1_r30_Wclay_close.png); nice -n 8 python3 fist30.py close $E $(ex $S/k1_r30_WE4clay_close.png); nice -n 8 python3 fist30.py close $E5 $(ex $S/k1_r30_WE5clay_close.png)
nice -n 8 python3 fist30.py eye $M $(ex $S/k1_r30_Cclay_walk.png $S/k1_r30_Wclay_walk.png); nice -n 8 python3 fist30.py eye $E $(ex $S/k1_r30_WE4clay_walk.png); nice -n 8 python3 fist30.py eye $E5 $(ex $S/k1_r30_WE5clay_walk.png)
nice -n 8 python3 fist30.py front $M $(ex $S/k1_r30_Cclay_front.png $S/k1_r30_Wclay_front.png); nice -n 8 python3 fist30.py front $E $(ex $S/k1_r30_WE4clay_front.png)
} > fist30.log 2>&1
