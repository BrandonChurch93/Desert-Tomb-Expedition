#!/bin/sh
# Git-ignored helper: runs the exit-slab test N times while H busy processes hold the processors. No pictures.
# usage: load.sh <label> <runs> <hogs>
D=out/work/keyroom_r44; L=$D/load-$1.log; : > $L
PIDS=""; i=0; while [ $i -lt $3 ]; do node -e "const e=Date.now()+1500000;while(Date.now()<e){}" & PIDS="$PIDS $!"; i=$((i+1)); done
r=0; while [ $r -lt $2 ]; do
  npx vitest run src/world/keyroom/keyroom.test.ts -t "builds exit slab relief maps" 2>&1 | grep -E "exitSlab A0|Tests  |AssertionError|keyroom.test.ts:[0-9]+:[0-9]+" | cut -c1-600 >> $L
  r=$((r+1)); done
kill $PIDS; echo "done $2 runs, $3 busy processes" >> $L
