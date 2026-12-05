#!/bin/bash
# pass I. usage: chainI.sh <tag> ["views"] : full bake -> maps -> light -> (fresh build + dist-check before every still) -> film stills
# env: BLEND (the built blend to bake; default the kept work folder's), XS (extra env for the bake, after bake_envI.txt),
#      XF (extra env for the maps' finish, after finish_envI.txt)
cd /home/user/workspace/dte
T=$1; G=out/work/king7_J
P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; W=out/work/king7_r16_t3/blend; B=.tools/blender-4.5.17-linux-x64/blender; K=public/assets/gallery/kings/king7
env K7_OUT=$PWD/$W $(cat $G/bake_envI.txt) $XS $B -b ${BLEND:-$W/king7.blend} --python $P/bake_king7.py > $W/bake.log 2>&1
echo BAKE-END $(TZ=America/Boise date +%H:%M:%S)
grep -q "exported" $W/bake.log || { echo BAKE-FAILED; exit 1; }
mkdir -p out/work/king7_r16_t3/raw; cp $K/king7_albedo.png $K/king7_orm.png $K/king7_normal.png out/work/king7_r16_t3/raw/
env $(cat $G/finish_envI.txt) $XF python3 out/work/king7_r16_t5/headmask.py > $W/headmask.log 2>&1; echo HEADMASK $? $(TZ=America/Boise date +%H:%M:%S)
env $(cat $G/finish_envI.txt) $XF python3 out/work/king7_r16_t3/finish_maps.py out/work/king7_r16_t3/raw $K > $W/finish.log 2>&1; echo FINISH $? $(TZ=America/Boise date +%H:%M:%S)
$B -b $W/king7_baked.blend --python $P/bake_king7_light.py > $W/light.log 2>&1; echo LIGHT $? $(TZ=America/Boise date +%H:%M:%S)
echo ASSETS-READY $(TZ=America/Boise date +%H:%M:%S)
mkdir -p $G/${T}_pub; cp $K/* $G/${T}_pub/
[ -n "$NOSTILL" ] && { echo CHAIN-END nostill $(TZ=America/Boise date +%H:%M:%S); exit 0; }
for v in ${2:-gallery.king7.close gallery.look gallery.test}; do
  rm -rf dist && npm run build > $W/npmbuild-$v.log 2>&1; echo NPMBUILD $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run dist-check > $W/distcheck-$v.log 2>&1; echo DISTCHECK $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run still -- --view $v --tier film --size 2720x1530 > $G/still-$v-$T.log 2>&1; echo STILL $v $? $(TZ=America/Boise date +%H:%M:%S)
  cp out/work/stills/$v.film.2720x1530.png $G/$v.$T.png
done
echo CHAIN-END $(TZ=America/Boise date +%H:%M:%S)
