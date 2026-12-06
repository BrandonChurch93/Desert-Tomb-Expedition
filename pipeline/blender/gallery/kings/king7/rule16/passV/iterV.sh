#!/bin/bash
# pass V (every Blender job through the one gate rgate.sh): shape -> grey clay of the head (views G, q, p) -> measures by code. The build is not run again unless XB is given
# (then the build runs first into the work folder). usage: WD=<work folder> XS="<bake env>" [XB="<build env>"] iterU.sh <tag> [views]
cd /home/user/workspace/dte; P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B="out/work/king7_V/rgate.sh .tools/blender-4.5.17-linux-x64/blender"; I=out/work/king7_J; U=out/work/king7_U; V=out/work/king7_V
W=${WD:-out/work/king7_V/wa}; mkdir -p $W; BL=${BLEND:-$I/king7_T31.blend}
if [ -n "$XB" ]; then
  env K7_OUT=$PWD/$W $(cat $I/build_envI.txt) $XB $B -b --python $P/build_king7.py > $W/build.log 2>&1
  grep -n "Error\|Traceback" $W/build.log | cut -c1-200; BL=$W/king7.blend; cp $BL $U/king7_$1.blend
fi
env K7_OUT=$PWD/$W K7_UV_ONLY=1 $(cat $I/bake_envI.txt) $XS $B -b $BL --python $P/bake_king7.py > $W/shape.log 2>&1
grep -n "Error\|Traceback\|pass U" $W/shape.log | cut -c1-220
$B -b $W/king7_shape.blend --python $I/clay.py -- $PWD/$I/$1 ${2:-Gqp} > $I/$1.log 2>&1
python3 $U/headU.py $1 > $U/head_$1.txt 2>&1
echo "$XS" > $V/xs_$1.txt; [ -n "$XB" ] && echo "$XB" > $V/xb_$1.txt
python3 $U/mkclayU.py $1 > /dev/null 2>&1
echo ITER-END $1 $(TZ=America/Boise date +%H:%M:%S)
