#!/bin/bash
# pass Q: the maps' finish alone (raw maps of the last bake -> public), then a copy of public under the tag. usage: fin.sh <tag>; env XF
cd /home/user/workspace/dte; G=out/work/king7_J; W=out/work/king7_r16_t3/blend; K=public/assets/gallery/kings/king7
env $(cat $G/finish_envI.txt) $XF python3 out/work/king7_r16_t5/headmask.py > $W/headmask.log 2>&1; echo HEADMASK $?
env $(cat $G/finish_envI.txt) $XF python3 out/work/king7_r16_t3/finish_maps.py out/work/king7_r16_t3/raw $K > $W/finish.log 2>&1; echo FINISH $? $(TZ=America/Boise date +%H:%M:%S)
mkdir -p $G/$1_pub; cp $K/* $G/$1_pub/
