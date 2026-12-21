#!/bin/bash
# r27hand.sh: when state S of r27chain.sh has ended, stop that chain before its full C state and go on with r27chain2.sh (C only where round 26 has no still, then SS)
cd /home/user/workspace/dte; W=out/work/king1
while [ ! -f $W/r27_state_S.done ]; do sleep 1; done
kill -- -$(cat $W/r27_r27chain.pid) 2>/dev/null; touch $W/r27_r27chain.stop; sleep 3
pkill -f "front.mjs|tools/still.mjs" 2>/dev/null; sleep 1
git checkout -- public/assets src/world/gallery/kings/surface.ts
echo "$(TZ=America/Boise date +%T) hand-over: r27chain.sh stopped after S; r27chain2.sh goes on (C: profile + head check; SS)" >> $W/budget_r27.log
rm -f $W/r27_r27chain.stop
exec bash $W/r27chain2.sh
