#!/bin/bash
# chain_t22.sh <code>: trial 22 (chip the plinths' upper bevels). head = dist_t21 (62bbfc97 tree), trial = dist_p22a (LINKED build), timing base dist_t16.
# chain_t22.sh <code>: trial 22 (chip the plinths' upper bevels). head = dist_t21 (62bbfc97 tree), trial = dist_p22a (LINKED build), timing base dist_t16.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W7=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_t21 dist_p22a; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_t21=15dac3a5c5e4 dist_p22a=$W7 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
LEGS="head=$Q/dist_t21|trial=$Q/dist_p22a|head2=$Q/dist_t21" DRAWS=3 node out/work/q3/t/w1s.mjs /dev/shm/q3/pics/t22h $Q/dist_p22a > out/work/q3/t22h.log 2>&1; echo "pics rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="base=$Q/dist_t16|trial=$Q/dist_p22a|base=$Q/dist_t16|trial=$Q/dist_p22a|base=$Q/dist_t16" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs out/work/q3/t22w $Q/dist_p22a > out/work/q3/t22w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="head=$Q/dist_t21|trial=$Q/dist_p22a" node out/work/q3/t/plinthw.mjs out/work/q3/p22/walk > out/work/q3/t22walk.log 2>&1; echo "walk rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_p22a dist
npm run typecheck > out/work/q3/t22_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/t22_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/t22_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB /dev/shm $(df -m /dev/shm | tail -1 | awk '{print $4}') MB $(T) builds: $(C)"
