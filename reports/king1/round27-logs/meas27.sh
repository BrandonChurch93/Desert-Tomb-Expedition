#!/bin/bash
# meas27.sh: round 27, every number of the comparison, by code only (run when the stills exist; missing states are left out)
cd /home/user/workspace/dte/out/work/king1; export PYTHONDONTWRITEBYTECODE=1; ST=../stills; G=shape27/S/king_left1.glb
have() { [ -f $ST/$1.png ] && [ -f $ST/$1.json ]; }
arg() { have $2 && echo "$1=$2$3"; }
{
for v in head head34 headside; do
  C=k1_r26o_$v; CC=k1_r26o_clay_$v; [ $v = headside ] && C=k1_r27_C_headside && CC=k1_r27_C_clay_headside
  python3 lip27.py $v $(arg Cclay $CC) $(arg Sclay k1_r27_S_clay_$v @$G) $(arg C $C) $(arg S k1_r27_S_$v @$G) $(arg SS k1_r27_SS_$v @$G) $([ $v = head ] && arg C_this_build k1_r27_C_head) 2>&1 | tail -8
  cp r24/lip27_$v.json r24/lip27_${v}_final.json
  have $C && have k1_r27_S_$v && python3 diff27.py $v $C k1_r27_S_$v $G
  have $C && have k1_r27_SS_$v && python3 diff27.py $v $C k1_r27_SS_$v $G
  have $CC && have k1_r27_S_clay_$v && python3 diff27.py $v $CC k1_r27_S_clay_$v $G
done
have k1_r27_C_head && python3 diff27.py head k1_r26o_head k1_r27_C_head

python3 lip27.py look Cclay=k1_r26g_original_look_clay $([ -f $ST/k1_r27_S_look_clay.png ] && echo Sclay=k1_r27_S_look_clay@$G) C=k1_r26g_original_look $([ -f $ST/k1_r27_S_look.png ] && echo S=k1_r27_S_look@$G) $([ -f $ST/k1_r27_SS_look.png ] && echo SS=k1_r27_SS_look@$G) C_satin26=k1_r26g_S45_look 2>&1 | tail -8
[ -f $ST/k1_r27_S_look.png ] && python3 diff27.py look k1_r26g_original_look k1_r27_S_look $G
[ -f $ST/k1_r27_SS_look.png ] && python3 diff27.py look k1_r26g_original_look k1_r27_SS_look $G
[ -f $ST/k1_r27_S_look_clay.png ] && python3 diff27.py look k1_r26g_original_look_clay k1_r27_S_look_clay $G
echo "--- round 26's measure of the line under the mouth (head camera: strongest up-down step per column in the box under the parting)"
python3 mouthline26.py head $(arg Cclay k1_r26o_clay_head) $(arg Sclay k1_r27_S_clay_head) $(arg C k1_r26o_head) $(arg S k1_r27_S_head) $(arg SS k1_r27_SS_head) $(arg C_satin26 k1_r26s_S45_head) 2>&1 | sed -n 1,12p
} > meas27.log 2>&1
cat meas27.log
