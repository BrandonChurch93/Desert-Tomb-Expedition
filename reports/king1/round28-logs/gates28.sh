#!/bin/bash
# gates28.sh: the three gates on the round-28 tree, one after the other; logs under out/work/king1/.
cd /home/user/workspace/dte; W=out/work/king1
echo "tree $(git rev-parse HEAD) start $(TZ=America/Boise date +%T)" > $W/gate_r28_summary.log
npm run typecheck > $W/gate_r28_typecheck.log 2>&1; echo "typecheck exit $?" >> $W/gate_r28_summary.log
npm run dist-check > $W/gate_r28_distcheck.log 2>&1; echo "dist-check exit $?" >> $W/gate_r28_summary.log
npx vitest run tools/still-fresh.test.mjs > $W/gate_r28_fresh.log 2>&1; echo "still-fresh exit $?" >> $W/gate_r28_summary.log
echo "end $(TZ=America/Boise date +%T)" >> $W/gate_r28_summary.log; touch $W/gate_r28.done
