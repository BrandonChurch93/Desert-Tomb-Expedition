#!/bin/bash
# gates34.sh: the three gates on the round-34 tree (installed king R25), after the test queue ended and public/assets was restored. dist/ stays the link into memory (a build on disk dipped under the 600 MB reserve at 11:02:39).
cd /home/user/workspace/dte; W=out/work/king1; L=/dev/shm/k1r34/logs
echo "tree $(git rev-parse HEAD) start $(TZ=America/Boise date +%T)" > $W/gate_r34_summary.log
echo "git status public src pipeline before: $(git status --short -- public src pipeline | wc -l) changed files" >> $W/gate_r34_summary.log
npm run build > $L/gate_r34_build.log 2>&1; echo "build (dist from the committed tree, installed king) exit $?" >> $W/gate_r34_summary.log
npm run typecheck > $L/gate_r34_typecheck.log 2>&1; echo "typecheck exit $?" >> $W/gate_r34_summary.log
npm run dist-check > $L/gate_r34_distcheck.log 2>&1; echo "dist-check exit $?" >> $W/gate_r34_summary.log
npx vitest run tools/still-fresh.test.mjs > $L/gate_r34_fresh.log 2>&1; echo "still-fresh exit $?" >> $W/gate_r34_summary.log
find pipeline tools -name __pycache__ -exec rm -rf {} + 2>/dev/null
echo "git status public src pipeline after: $(git status --short -- public src pipeline | wc -l) changed files; free disk $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/gate_r34_summary.log
echo "end $(TZ=America/Boise date +%T)" >> $W/gate_r34_summary.log; touch $W/gate_r34.done
