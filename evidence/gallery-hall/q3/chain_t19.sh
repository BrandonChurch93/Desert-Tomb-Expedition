#!/bin/bash
# chain_t13.sh <code>: trial 19 (fires-out lip repair). head = dist_t18, trial = dist_p19a (LINKED build), timing base dist_t18.
# chain_t13.sh <code>: trial 19 (fires-out lip repair). head = dist_t18, trial = dist_p19a (LINKED build), timing base dist_t18.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W7=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_t18 dist_p19a; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_t18=edb8d5db8c10 dist_p19a=$W7 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
LEGS="head=$Q/dist_t18|trial=$Q/dist_p19a|head2=$Q/dist_t18" DRAWS=3 node out/work/q3/t/w1s.mjs /dev/shm/q3/pics/t19h $Q/dist_p19a > out/work/q3/t19h.log 2>&1; echo "pics rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="base=$Q/dist_t16|trial=$Q/dist_p19a|base=$Q/dist_t16|trial=$Q/dist_p19a|base=$Q/dist_t16" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs out/work/q3/t19w $Q/dist_p19a > out/work/q3/t19w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="t19=$Q/dist_p19a" node out/work/q3/t/sandw.mjs /dev/shm/q3/pics/t19walk > out/work/q3/t19walk.log 2>&1; echo "walk rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_p19a dist
npm run typecheck > out/work/q3/t19_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/t19_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/t19_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB /dev/shm $(df -m /dev/shm | tail -1 | awk '{print $4}') MB $(T) builds: $(C)"
