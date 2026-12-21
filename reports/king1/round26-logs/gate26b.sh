#!/bin/bash
# gate26b.sh: the freshness check again, alone (nothing else running on the machine).
cd /home/user/workspace/dte; W=out/work/king1
echo "tree $(git rev-parse HEAD) start $(TZ=America/Boise date +%T)" > $W/gate_r26_fresh_alone.sum
npx vitest run tools/still-fresh.test.mjs > $W/gate_r26_fresh_alone.log 2>&1; echo "still-fresh alone exit $?" >> $W/gate_r26_fresh_alone.sum
echo "end $(TZ=America/Boise date +%T)" >> $W/gate_r26_fresh_alone.sum; touch $W/gate_r26b.done
