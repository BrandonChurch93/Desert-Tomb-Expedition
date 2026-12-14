#!/bin/bash
# chain_t12.sh <code>: trial 12 (the small net by the Bay 1 column foot taken away): pictures head/trial/head, 30-draw timing against head, gates.
# One browser job at a time. Served from /dev/shm (option C). dist_w7 = head 20c79aaf, dist_t12 = the trial tree. Pictures go to / (out/work/q3/t12h).
cd /home/user/workspace/dte
Q=/dev/shm/q3
W7=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_w7 dist_t12; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_w7=131eb46c4eee dist_t12=$W7 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
LEGS="head=$Q/dist_w7|trial=$Q/dist_t12|head2=$Q/dist_w7" DRAWS=3 node out/work/q3/t/w1.mjs out/work/q3/t12h $Q/dist_t12 > $Q/t12h.log 2>&1; echo "pics rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="base=$Q/dist_w6|trial=$Q/dist_t12|base=$Q/dist_w6|trial=$Q/dist_t12|base=$Q/dist_w6" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs out/work/q3/t12w $Q/dist_t12 > $Q/t12w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_t12 dist
npm run typecheck > out/work/q3/t12_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/t12_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/t12_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB /dev/shm $(df -m /dev/shm | tail -1 | awk '{print $4}') MB $(T) builds: $(C)"
