#!/bin/sh
# Job 494vh item 1 (ruling 538tl; was 494ug): the key rows run one after another, never two at once; memory read before each. Git-ignored helper.
# usage: chain.sh <tag> <mode:part[:left]> [...]   mode = controller | hand | desktop; :left = the pull by the left hand
TAG="$1"; shift
D=out/work/keyroom_r55
n=$(ls $D/key*-$TAG.log 2>/dev/null | wc -l)
for mp in "$@"; do
  mode=${mp%%:*}; rest=${mp#*:}; part=${rest%%:*}; hand=right; case "$rest" in *:left) hand=left;; esac; n=$((n+1))
  log=$D/key$n-$mode-$part-$hand-$TAG.log
  while [ "$(ps aux | grep -c '[c]hrom')" != "0" ]; do sleep 5; done
  {
    echo "chain: $(TZ=America/Denver date '+%H:%M:%S MST') start $mode part $part key-taking hand $hand; packs in dist/audio: $(ls -l dist/audio/pack_*.mp3 2>/dev/null | awk '{printf "%s %s B; ", $9, $5}'); HEAD $(git rev-parse HEAD); browsers running before the start: $(ps aux | grep -c '[c]hrom'); memory available $(free -m | awk '/^Mem:/{print $7}') MB"
  } > $log
  if [ "$mode" = "bar" ]; then PART=$part timeout 1800 node $D/bar_row_desktop.mjs >> $log 2>&1; rc=$?
  elif [ "$mode" = "desktop" ]; then PART=$part timeout 1800 node $D/key_rows_desktop.mjs >> $log 2>&1; rc=$?
  else MODE=$mode PART=$part HAND=$hand timeout 4300 node $D/key_rows.mjs >> $log 2>&1; rc=$?; fi
  echo "chain: $(TZ=America/Denver date '+%H:%M:%S MST') end $mode part $part; exit code $rc" >> $log
done
echo "chain done $(TZ=America/Denver date '+%H:%M:%S MST')" >> $D/chain-$TAG.done
