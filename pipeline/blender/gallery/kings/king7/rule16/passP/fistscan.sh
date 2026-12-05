#!/bin/bash
# pass P, point 3: build only (no shape, no clay), into a folder of its own, to read the fist's own numbers for several finger turns
cd /home/user/workspace/dte; P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B=.tools/blender-4.5.17-linux-x64/blender; I=out/work/king7_J
for spec in "$@"; do
  W=/tmp/k7fist; mkdir -p $W
  env K7_OUT=$W $(cat $I/build_envI.txt) $(echo $spec | tr '+' ' ') $B -b --python $P/build_king7.py > $W/build.log 2>&1
  echo "== $spec"; grep -a "Error\|Traceback\|pass O: grip\|MEASURE fingers\|pass P" $W/build.log | cut -c1-900
done
echo SCAN-END $(TZ=America/Boise date +%H:%M:%S)
