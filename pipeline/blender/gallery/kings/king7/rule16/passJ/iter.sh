#!/bin/bash
# pass I: build -> shape -> grey clay (tag $1; views $2, default abc) -> outline by code. Env: WD = work folder for the blend
# (default the kept one), XB = extra env for the build, XS = extra env for the shape step (both after the env files).
cd /home/user/workspace/dte; P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B=.tools/blender-4.5.17-linux-x64/blender; W=${WD:-out/work/king7_r16_t3/blend}; I=out/work/king7_J
mkdir -p $W
env K7_OUT=$PWD/$W $(cat $I/build_envI.txt) $XB $B -b --python $P/build_king7.py > $W/build.log 2>&1
grep -n "Error\|Traceback" $W/build.log | cut -c1-200
env K7_OUT=$PWD/$W K7_UV_ONLY=1 $(cat $I/bake_envI.txt) $XS $B -b $W/king7.blend --python $P/bake_king7.py > $W/shape.log 2>&1
grep -n "Error\|Traceback\|pass I" $W/shape.log | cut -c1-200
$B -b $W/king7_shape.blend --python $I/clay.py -- $PWD/$I/$1 ${2:-abc} > $I/$1.log 2>&1
python3 $I/closeprof.py $I/$1_verts.npz > $I/$1_prof.txt; python3 $I/apparent.py $I/$1_verts.npz >> $I/$1_prof.txt
echo ITER-END $1 $(TZ=America/Boise date +%H:%M:%S)
