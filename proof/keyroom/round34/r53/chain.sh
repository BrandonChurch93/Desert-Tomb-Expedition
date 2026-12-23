#!/bin/sh
# Job 494ug (was 494tn item 2): the pull rows run one after another, never two at once; memory read before each. Git-ignored helper.
# usage: chain.sh <tag> <mode:part[:left]> [...]   mode = controller | hand | desktop; :left = the pull by the left hand
TAG="$1"; shift
D=out/work/keyroom_r53
n=$(ls $D/pull*-$TAG.log 2>/dev/null | wc -l)
for mp in "$@"; do
  mode=${mp%%:*}; rest=${mp#*:}; part=${rest%%:*}; hand=right; case "$rest" in *:left) hand=left;; esac; n=$((n+1))
  log=$D/pull$n-$mode-$part-$hand-$TAG.log
  while [ "$(ps aux | grep -c '[c]hrom')" != "0" ]; do sleep 5; done
  {
    echo "chain: $(TZ=America/Denver date '+%H:%M:%S MST') start $mode part $part pulling hand $hand; packs in dist/audio: $(ls -l dist/audio/pack_*.mp3 2>/dev/null | awk '{printf "%s %s B; ", $9, $5}'); HEAD $(git rev-parse HEAD); browsers running before the start: $(ps aux | grep -c '[c]hrom'); memory available $(free -m | awk '/^Mem:/{print $7}') MB"
  } > $log
  if [ "$mode" = "desktop" ]; then PART=$part timeout 1800 node $D/pull_rows_desktop.mjs >> $log 2>&1; rc=$?
  else MODE=$mode PART=$part HAND=$hand timeout 4300 node $D/pull_rows.mjs >> $log 2>&1; rc=$?; fi
  echo "chain: $(TZ=America/Denver date '+%H:%M:%S MST') end $mode part $part; exit code $rc" >> $log
done
echo "chain done $(TZ=America/Denver date '+%H:%M:%S MST')" >> $D/chain-$TAG.done
