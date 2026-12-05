#!/bin/bash
# pass T chain: build -> kept blend copy -> bake, finish, light (no still) -> manifest's triangle count from the glb.
# usage: chainT.sh <tag>; reads out/work/king7_T/xb_<tag>.txt (build), xs_<tag>.txt (bake), xf_<tag>.txt (finish)
cd /home/user/workspace/dte; P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B=.tools/blender-4.5.17-linux-x64/blender; W=out/work/king7_r16_t3/blend; I=out/work/king7_J; T=out/work/king7_T
env K7_OUT=$PWD/$W $(cat $I/build_envI.txt) $(cat $T/xb_$1.txt) $B -b --python $P/build_king7.py > $W/build.log 2>&1
grep -n "Error\|Traceback" $W/build.log | cut -c1-200
cp $W/king7.blend $I/king7_$1.blend; echo BUILD-END $(TZ=America/Boise date +%H:%M:%S)
NOSTILL=1 BLEND=$I/king7_$1.blend XS="$(cat $T/xs_$1.txt)" XF="$(cat $T/xf_$1.txt 2>/dev/null)" $I/chainI.sh $1
python3 out/work/king7_S/mend_tris.py; echo MEND $? $(TZ=America/Boise date +%H:%M:%S)
