#!/bin/bash
# usage: fin.sh <tag> : finish maps only (from the raw bake) -> fresh build -> close still
cd /home/user/workspace/dte
T=$1; G=out/work/king7_G; W=out/work/king7_r16_t3/blend; K=public/assets/gallery/kings/king7
env $(cat $G/finish_envG.txt) python3 out/work/king7_r16_t3/finish_maps.py out/work/king7_r16_t3/raw $K > $W/finish.log 2>&1; echo FINISH $? $(TZ=America/Boise date +%H:%M:%S)
for v in gallery.king7.close; do
  rm -rf dist && npm run build > $W/npmbuild-$v.log 2>&1; echo NPMBUILD $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run dist-check > $W/distcheck-$v.log 2>&1; echo DISTCHECK $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run still -- --view $v --tier film --size 2720x1530 > $G/still-$v-$T.log 2>&1; echo STILL $v $? $(TZ=America/Boise date +%H:%M:%S)
  cp out/work/stills/$v.film.2720x1530.png $G/$v.$T.png
done
python3 $G/shares.py $G/gallery.king7.close.$T.png | tail -1
echo FIN-END $(TZ=America/Boise date +%H:%M:%S)
