#!/bin/bash
# chain_t13.sh <code>: trial 15 (the near end wall: light sheets shaded, pool round the doorway). head = dist_t13, trial = dist_t15 (LINKED build), timing base dist_w6.
# chain_t13.sh <code>: trial 15 (the near end wall: light sheets shaded, pool round the doorway). head = dist_t13, trial = dist_t15 (LINKED build), timing base dist_w6.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W7=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_t13 dist_t15; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_t13=eb95e8ce65f7 dist_t15=$W7 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
LEGS="head=$Q/dist_t13|trial=$Q/dist_t15|head2=$Q/dist_t13" DRAWS=3 node out/work/q3/t/w1.mjs /dev/shm/q3/pics/t15h $Q/dist_t15 > out/work/q3/t15h.log 2>&1; echo "pics rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="base=$Q/dist_w6|trial=$Q/dist_t15|base=$Q/dist_w6|trial=$Q/dist_t15|base=$Q/dist_w6" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs out/work/q3/t15w $Q/dist_t15 > out/work/q3/t15w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="head=$Q/dist_t13|trial=$Q/dist_t15" EXTRA=1 node out/work/q3/t/near.mjs /dev/shm/q3/pics/t15x > out/work/q3/t15x.log 2>&1; echo "extra rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_t15 dist
npm run typecheck > out/work/q3/t15_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/t15_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/t15_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB /dev/shm $(df -m /dev/shm | tail -1 | awk '{print $4}') MB $(T) builds: $(C)"
