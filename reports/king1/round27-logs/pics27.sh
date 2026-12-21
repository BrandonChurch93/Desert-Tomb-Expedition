#!/bin/bash
# pics27.sh: round 27's unmarked pictures: native crops side by side (comp26.py: no scaling, no marks), the gallery camera's whole frames as rendered, the whole T-D reference.
cd /home/user/workspace/dte/out/work/king1; P=pic27; ST=../stills; mkdir -p $P
h() { for n in "$@"; do [ -f $ST/${n%@*}.png ] || return 1; done; }
h k1_r26o_head k1_r27_S_head k1_r27_SS_head && python3 comp26.py $P/r27_head_gold_C_S_SS.png strips 1360 k1_r26o_head k1_r27_S_head k1_r27_SS_head
h k1_r27_C_clay_head k1_r27_S_clay_head && python3 comp26.py $P/r27_head_clay_C_S.png strips 1360 k1_r27_C_clay_head k1_r27_S_clay_head
h k1_r26o_head34 k1_r27_S_head34 k1_r27_SS_head34 && python3 comp26.py $P/r27_threequarter_gold_C_S_SS.png strips 1360 k1_r26o_head34 k1_r27_S_head34 k1_r27_SS_head34
h k1_r27_C_clay_head34 k1_r27_S_clay_head34 && python3 comp26.py $P/r27_threequarter_clay_C_S.png strips 1360 k1_r27_C_clay_head34 k1_r27_S_clay_head34
h k1_r27_C_headside k1_r27_S_headside k1_r27_SS_headside && python3 comp26.py $P/r27_profile_gold_C_S_SS.png strips 1360 k1_r27_C_headside k1_r27_S_headside k1_r27_SS_headside
h k1_r27_C_clay_headside k1_r27_S_clay_headside && python3 comp26.py $P/r27_profile_clay_C_S.png strips 1360 k1_r27_C_clay_headside k1_r27_S_clay_headside
h k1_r26g_original_look k1_r27_S_look k1_r27_SS_look && python3 comp26.py $P/r27_gallery_gold_C_S_SS.png strips 453 k1_r26g_original_look k1_r27_S_look k1_r27_SS_look
h k1_r26g_original_look_clay k1_r27_S_look_clay && python3 comp26.py $P/r27_gallery_clay_C_S.png strips 680 k1_r26g_original_look_clay k1_r27_S_look_clay
h k1_r26g_original_look && cp $ST/k1_r26g_original_look.png $P/r27_gallery_full_C.png
h k1_r27_S_look && cp $ST/k1_r27_S_look.png $P/r27_gallery_full_S.png
h k1_r27_SS_look && cp $ST/k1_r27_SS_look.png $P/r27_gallery_full_SS.png
cp "../../../references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png" $P/T-D_reference_full.png
ls -la $P | tail -n +2
