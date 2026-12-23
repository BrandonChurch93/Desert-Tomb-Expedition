#!/bin/sh
# Job 494vs part A: live jam rows, one after another, never two browsers at once; memory read before each. Git-ignored helper.
# usage: chainA.sh <tag> <spec> ...   spec = desktop:<spots,comma>[:face]  |  controller:<act>:<spots>[:left]  |  hand:<act>:<spots>[:left]
TAG="$1"; shift
D=out/work/keyroom_r56
n=$(ls $D/a*-$TAG.log 2>/dev/null | wc -l)
for sp in "$@"; do
  mode=$(echo "$sp" | cut -d: -f1); n=$((n+1))
  while [ "$(ps aux | grep -c '[c]hrom')" != "0" ]; do sleep 5; done
  while [ "$(free -m | awk '/^Mem:/{print $7}')" -lt 3000 ]; do sleep 10; done
  if [ "$mode" = "desktop" ]; then
    spots=$(echo "$sp" | cut -d: -f2); facev=$(echo "$sp" | cut -d: -f3)
    log=$D/a$n-desktop-$(echo $spots | tr ',' '_')-${facev:-aswalked}-$TAG.log
    echo "chain: $(TZ=America/Denver date '+%H:%M:%S MST') start desktop spots $spots face ${facev:-as walked}; HEAD $(git rev-parse HEAD); browsers running before the start: $(ps aux | grep -c '[c]hrom'); memory available $(free -m | awk '/^Mem:/{print $7}') MB" > $log
    SPOTS=$spots FACE="${facev:-as walked}" timeout 1800 node $D/jam_rows_desktop.mjs >> $log 2>&1; rc=$?
  else
    act=$(echo "$sp" | cut -d: -f2); spots=$(echo "$sp" | cut -d: -f3); hand=$(echo "$sp" | cut -d: -f4)
    log=$D/a$n-$mode-$act-$(echo $spots | tr ',' '_')-${hand:-right}-$TAG.log
    echo "chain: $(TZ=America/Denver date '+%H:%M:%S MST') start $mode act $act spots $spots hand ${hand:-right}; HEAD $(git rev-parse HEAD); browsers running before the start: $(ps aux | grep -c '[c]hrom'); memory available $(free -m | awk '/^Mem:/{print $7}') MB" > $log
    MODE=$mode ACT=$act SPOTS=$spots HAND=${hand:-right} PART=A timeout 4300 node $D/jam_rows.mjs >> $log 2>&1; rc=$?
  fi
  echo "chain: $(TZ=America/Denver date '+%H:%M:%S MST') end $sp; exit code $rc" >> $log
done
echo "chain done $(TZ=America/Denver date '+%H:%M:%S MST'): $*" >> $D/chainA-$TAG.done
