#!/bin/bash
# chain_w7.sh <code>: step 7 (the hall's stone built in one fixed order): page-vs-page pictures against head, 30-draw timing against head, gates.
# One browser job at a time. Served from /dev/shm (option C). dist_w6 = head 10e61a20, dist_w7 = the trial tree.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W7=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_w6 dist_w7; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_w6=5bd153d02412 dist_w7=$W7 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
LEGS="head=$Q/dist_w6|trial=$Q/dist_w7|head2=$Q/dist_w6" DRAWS=3 node out/work/q3/t/w1.mjs $Q/w7h $Q/dist_w7 > $Q/w7h.log 2>&1; echo "pics rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="base=$Q/dist_w6|trial=$Q/dist_w7|base=$Q/dist_w6|trial=$Q/dist_w7|base=$Q/dist_w6" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs $Q/w7w $Q/dist_w7 > $Q/w7w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_w7 dist
npm run typecheck > out/work/q3/w7_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/w7_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/w7_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB /dev/shm $(df -m /dev/shm | tail -1 | awk '{print $4}') MB $(T) builds: $(C)"
