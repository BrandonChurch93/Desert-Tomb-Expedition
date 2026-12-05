#!/bin/bash
# pass I: builds the figure with build_envI.txt (+XB) into the kept work folder, keeps the blend under the tag, then runs chainI.sh
cd /home/user/workspace/dte; P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B=.tools/blender-4.5.17-linux-x64/blender; W=out/work/king7_r16_t3/blend; I=out/work/king7_I
env K7_OUT=$PWD/$W $(cat $I/build_envI.txt) $XB $B -b --python $P/build_king7.py > $W/build.log 2>&1
grep -n "Error\|Traceback" $W/build.log | cut -c1-200
cp $W/king7.blend $I/king7_$1.blend; echo BUILD-END $(TZ=America/Boise date +%H:%M:%S)
BLEND=$I/king7_$1.blend $I/chainI.sh "$@"
