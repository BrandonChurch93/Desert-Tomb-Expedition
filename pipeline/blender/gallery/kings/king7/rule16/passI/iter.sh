#!/bin/bash
# pass I: build -> shape -> grey clay (tag $1; views $2, default abc) -> outline by code
cd /home/user/workspace/dte; P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B=.tools/blender-4.5.17-linux-x64/blender; W=out/work/king7_r16_t3/blend; I=out/work/king7_I
env K7_OUT=$PWD/$W $(cat $I/build_envI.txt) $B -b --python $P/build_king7.py > $W/build.log 2>&1
grep -n "Error\|Traceback" $W/build.log | cut -c1-200
$I/shape.sh
$B -b $W/king7_shape.blend --python $I/clay.py -- $PWD/$I/$1 ${2:-abc} > $I/$1.log 2>&1
python3 $I/closeprof.py $I/$1_verts.npz; python3 $I/apparent.py $I/$1_verts.npz
echo ITER-END $(TZ=America/Boise date +%H:%M:%S)
