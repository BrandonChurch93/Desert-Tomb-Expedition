#!/bin/bash
# chain_w1g.sh: win-back 1: film/rough control pictures (head again), then typecheck -> npm test -> still-fresh alone -> start gate.
# dist is a link to the memory build /dev/shm/q3/dist_w1 (option C) for the length of the gates and removed after.
cd /home/user/workspace/dte
Q=/dev/shm/q3
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
LEGS="head2=$Q/dist_t5" DRAWS=3 node out/work/q3/t/w1.mjs $Q/w1g $Q/dist_w1 > $Q/w1g2.log 2>&1; echo "control pics rc $? $(TZ=America/Boise date +%T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_w1 dist
npm run typecheck > out/work/q3/w1_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(TZ=America/Boise date +%T)"
npm test > out/work/q3/w1_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(TZ=America/Boise date +%T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
npx vitest run tools/still-fresh.test.mjs > out/work/q3/w1_stillfresh.txt 2>&1; echo "still-fresh alone exit $? free $(F) MB $(TZ=America/Boise date +%T)"
node tools/gate.mjs --start > out/work/q3/w1_gate.txt 2>&1; echo "gate exit $? $(TZ=America/Boise date +%T)"
[ -L dist ] && rm dist
echo "CHAIN_W1G_DONE free $(F) MB $(TZ=America/Boise date +%T)"
