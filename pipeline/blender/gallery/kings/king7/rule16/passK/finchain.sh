#!/bin/bash
# pass K: the maps' finish alone on the kept raw bake (no new bake), then the light, then the film stills, each after a fresh build and dist-check
# usage: finchain.sh <tag> ["views"]; env XF = extra env for the finish (after finish_envI.txt)
cd /home/user/workspace/dte
T=$1; G=out/work/king7_J
P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; W=out/work/king7_r16_t3/blend; B=.tools/blender-4.5.17-linux-x64/blender; K=public/assets/gallery/kings/king7
env $(cat $G/finish_envI.txt) $XF python3 out/work/king7_r16_t5/headmask.py > $W/headmask.log 2>&1; echo HEADMASK $? $(TZ=America/Boise date +%H:%M:%S)
env $(cat $G/finish_envI.txt) $XF python3 out/work/king7_r16_t3/finish_maps.py out/work/king7_r16_t3/raw $K > $W/finish.log 2>&1; echo FINISH $? $(TZ=America/Boise date +%H:%M:%S)
$B -b $W/king7_baked.blend --python $P/bake_king7_light.py > $W/light.log 2>&1; echo LIGHT $? $(TZ=America/Boise date +%H:%M:%S)
echo ASSETS-READY $(TZ=America/Boise date +%H:%M:%S)
mkdir -p $G/${T}_pub; cp $K/* $G/${T}_pub/
for v in ${2:-gallery.king7.close gallery.look gallery.test}; do
  rm -rf dist && npm run build > $W/npmbuild-$v.log 2>&1; echo NPMBUILD $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run dist-check > $W/distcheck-$v.log 2>&1; echo DISTCHECK $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run still -- --view $v --tier film --size 2720x1530 > $G/still-$v-$T.log 2>&1; echo STILL $v $? $(TZ=America/Boise date +%H:%M:%S)
  cp out/work/stills/$v.film.2720x1530.png $G/$v.$T.png
done
echo CHAIN-END $(TZ=America/Boise date +%H:%M:%S)
