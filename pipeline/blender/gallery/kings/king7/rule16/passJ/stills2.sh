#!/bin/bash
# usage: stills2.sh <tag> : look and test film stills of the assets as they stand in public/, a fresh build and dist-check before each
cd /home/user/workspace/dte; T=$1; G=out/work/king7_J; W=out/work/king7_r16_t3/blend
for v in ${2:-gallery.look gallery.test}; do
  rm -rf dist && npm run build > $W/npmbuild-$v.log 2>&1; echo NPMBUILD $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run dist-check > $W/distcheck-$v.log 2>&1; echo DISTCHECK $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run still -- --view $v --tier film --size 2720x1530 > $G/still-$v-$T.log 2>&1; echo STILL $v $? $(TZ=America/Boise date +%H:%M:%S)
  cp out/work/stills/$v.film.2720x1530.png $G/$v.$T.png
done
echo STILLS-END $(TZ=America/Boise date +%H:%M:%S)
