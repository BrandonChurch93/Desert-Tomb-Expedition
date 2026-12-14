#!/bin/bash
# chain_t13.sh <code>: trial 18 (sand edge). head = dist_t17, trial = dist_t18 (LINKED build), timing base dist_t17.
# chain_t13.sh <code>: trial 18 (sand edge). head = dist_t17, trial = dist_t18 (LINKED build), timing base dist_t17.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W7=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_t17 dist_t18; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_t17=bc5bef81acd1 dist_t18=$W7 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
LEGS="head=$Q/dist_t17|trial=$Q/dist_t18|head2=$Q/dist_t17" DRAWS=3 node out/work/q3/t/w1s.mjs /dev/shm/q3/pics/t18h $Q/dist_t18 > out/work/q3/t18h.log 2>&1; echo "pics rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="base=$Q/dist_t16|trial=$Q/dist_t18|base=$Q/dist_t16|trial=$Q/dist_t18|base=$Q/dist_t16" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs out/work/q3/t18w $Q/dist_t18 > out/work/q3/t18w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_t18 dist
npm run typecheck > out/work/q3/t18_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/t18_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/t18_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB /dev/shm $(df -m /dev/shm | tail -1 | awk '{print $4}') MB $(T) builds: $(C)"
