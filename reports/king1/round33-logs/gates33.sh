#!/bin/bash
# gates33.sh: the three gates on the round-33 tree, one after the other; logs under out/work/king1/.
cd /home/user/workspace/dte; W=out/work/king1
echo "tree $(git rev-parse HEAD) start $(TZ=America/Boise date +%T)" > $W/gate_r33_summary.log
echo "git status public src pipeline before: $(git status --short -- public src pipeline | wc -l) changed files" >> $W/gate_r33_summary.log
rm -rf dist && npm run build > $W/gate_r33_build.log 2>&1; echo "build (dist from the committed tree, installed king) exit $?" >> $W/gate_r33_summary.log
npm run typecheck > $W/gate_r33_typecheck.log 2>&1; echo "typecheck exit $?" >> $W/gate_r33_summary.log
npm run dist-check > $W/gate_r33_distcheck.log 2>&1; echo "dist-check exit $?" >> $W/gate_r33_summary.log
npx vitest run tools/still-fresh.test.mjs > $W/gate_r33_fresh.log 2>&1; echo "still-fresh exit $?" >> $W/gate_r33_summary.log
echo "end $(TZ=America/Boise date +%T)" >> $W/gate_r33_summary.log; touch $W/gate_r33.done
