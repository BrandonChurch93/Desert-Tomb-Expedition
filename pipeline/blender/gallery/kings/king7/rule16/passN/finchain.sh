#!/bin/bash
# pass N: the maps' finish alone on the kept raw maps of the last bake (no new bake): mask -> finish -> light -> copy under the tag. usage: finchain.sh <tag>
cd /home/user/workspace/dte
T=$1; G=out/work/king7_J
P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; W=out/work/king7_r16_t3/blend; B=.tools/blender-4.5.17-linux-x64/blender; K=public/assets/gallery/kings/king7
env $(cat $G/finish_envI.txt) $XF python3 out/work/king7_r16_t5/headmask.py > $W/headmask.log 2>&1; echo HEADMASK $? $(TZ=America/Boise date +%H:%M:%S)
env $(cat $G/finish_envI.txt) $XF python3 out/work/king7_r16_t3/finish_maps.py out/work/king7_r16_t3/raw $K > $W/finish.log 2>&1; echo FINISH $? $(TZ=America/Boise date +%H:%M:%S)
$B -b $W/king7_baked.blend --python $P/bake_king7_light.py > $W/light.log 2>&1; echo LIGHT $? $(TZ=America/Boise date +%H:%M:%S)
mkdir -p $G/${T}_pub; cp $K/* $G/${T}_pub/
echo CHAIN-END finish-only $(TZ=America/Boise date +%H:%M:%S)
