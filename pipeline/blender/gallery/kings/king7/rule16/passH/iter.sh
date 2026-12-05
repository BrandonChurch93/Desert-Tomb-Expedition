#!/bin/bash
# build -> shape -> clay stills (tag $1)
cd /home/user/workspace/dte; P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B=.tools/blender-4.5.17-linux-x64/blender; W=out/work/king7_r16_t3/blend
env K7_OUT=$PWD/$W $(cat out/work/king7_H/build_envH.txt) $B -b --python $P/build_king7.py > $W/build.log 2>&1
grep -n "pass G\|Error\|Traceback" $W/build.log | cut -c1-200
out/work/king7_H/shape.sh
$B -b $W/king7_shape.blend --python out/work/king7_G/clay.py -- $PWD/out/work/king7_H/$1 ab > out/work/king7_H/$1.log 2>&1
python3 out/work/king7_H/lowface.py $1; python3 out/work/king7_H/faceprof2.py out/work/king7_H/$1_a.png; python3 out/work/king7_H/jawline.py out/work/king7_H/$1_a.png | sed -n 9,22p
echo ITER-END
