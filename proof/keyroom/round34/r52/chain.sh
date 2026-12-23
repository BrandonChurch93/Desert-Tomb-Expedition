#!/bin/sh
# Job 494tn item 2: the pull rows run one after another, never two at once; memory read before each. Git-ignored helper.
# usage: chain.sh <tag> <mode:part> [<mode:part> ...]   mode = controller | hand | desktop
TAG="$1"; shift
D=out/work/keyroom_r52
n=$(ls $D/pull*-$TAG.log 2>/dev/null | wc -l)
for mp in "$@"; do
  mode=${mp%%:*}; part=${mp#*:}; n=$((n+1))
  log=$D/pull$n-$mode-$part-$TAG.log
  while [ "$(ps aux | grep -c '[c]hrom')" != "0" ]; do sleep 5; done
  {
    echo "chain: $(TZ=America/Denver date '+%H:%M:%S MST') start $mode part $part; HEAD $(git rev-parse HEAD); browsers running before the start: $(ps aux | grep -c '[c]hrom'); memory available $(free -m | awk '/^Mem:/{print $7}') MB"
  } > $log
  if [ "$mode" = "desktop" ]; then PART=$part timeout 1800 node $D/pull_rows_desktop.mjs >> $log 2>&1; rc=$?
  else MODE=$mode PART=$part timeout 4300 node $D/pull_rows.mjs >> $log 2>&1; rc=$?; fi
  echo "chain: $(TZ=America/Denver date '+%H:%M:%S MST') end $mode part $part; exit code $rc" >> $log
done
echo "chain done $(TZ=America/Denver date '+%H:%M:%S MST')" >> $D/chain-$TAG.done
