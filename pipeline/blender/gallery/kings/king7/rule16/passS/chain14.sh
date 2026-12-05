#!/bin/bash
# chain S14: builds first (public untouched), waits until the running films' last build is behind, then bakes, finishes, lights; no still
cd /home/user/workspace/dte; P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; B=.tools/blender-4.5.17-linux-x64/blender; W=out/work/king7_r16_t3/blend; I=out/work/king7_J
env K7_OUT=$PWD/$W $(cat $I/build_envI.txt) $XB $B -b --python $P/build_king7.py > $W/build.log 2>&1
grep -n "Error\|Traceback" $W/build.log | cut -c1-200
cp $W/king7.blend $I/king7_S14.blend; echo BUILD-END $(TZ=America/Boise date +%H:%M:%S)
until grep -q "^DISTCHECK gallery.look" out/work/king7_S/stills_S13.out; do sleep 3; done; echo LOOK-BUILD-BEHIND $(TZ=America/Boise date +%H:%M:%S)
NOSTILL=1 BLEND=$I/king7_S14.blend XS="$(cat out/work/king7_S/xs_S14.txt)" $I/chainI.sh S14
python3 out/work/king7_S/mend_tris.py; echo MEND $? $(TZ=America/Boise date +%H:%M:%S)
