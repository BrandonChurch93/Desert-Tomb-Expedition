#!/bin/bash
# pass L: fresh build + dist-check before every still; film stills of the given views, one at a time. usage: stills4.sh <tag> "<views>"
cd /home/user/workspace/dte; T=$1; G=out/work/king7_L; mkdir -p $G/logs
for v in $2; do
  rm -rf dist && npm run build > $G/logs/npmbuild-$v-$T.log 2>&1; echo NPMBUILD $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run dist-check > $G/logs/distcheck-$v-$T.log 2>&1; echo DISTCHECK $v $? $(TZ=America/Boise date +%H:%M:%S)
  npm run still -- --view $v --tier film --size 2720x1530 > $G/logs/still-$v-$T.log 2>&1; echo STILL $v $? $(TZ=America/Boise date +%H:%M:%S)
  cp out/work/stills/$v.film.2720x1530.png $G/$v.$T.png; ls -la $G/$v.$T.png | awk '{print $5}'
done
echo STILLS-END $(TZ=America/Boise date +%H:%M:%S)
