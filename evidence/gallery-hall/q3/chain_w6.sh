#!/bin/bash
# chain_w6.sh <code>: win-back 6 (doorway clip on the liner): clip on / held off on one page (rough, film), page-vs-page pictures, 30-draw timing, gates.
# One browser job at a time. Served from /dev/shm (option C). dist_w5 = head 7cfd8879, dist_base = ccb370ec, dist_w6 = the trial tree.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W6=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_base dist_w5 dist_w6; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_base=9ea7a636ef1b dist_w5=1dae8d61ba88 dist_w6=$W6 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
rm -rf $Q/w6h $Q/w6w
node out/work/q3/t/sc6.mjs $Q/dist_w6 rough > $Q/sc6_rough.log 2>&1; echo "rough clip on/off rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
node out/work/q3/t/sc6.mjs $Q/dist_w6 film > $Q/sc6_film.log 2>&1; echo "film clip on/off rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="head=$Q/dist_w5|trial=$Q/dist_w6|head2=$Q/dist_w5" DRAWS=3 node out/work/q3/t/w1.mjs $Q/w6h $Q/dist_w6 > $Q/w6h.log 2>&1; echo "pics rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="base=$Q/dist_base|trial=$Q/dist_w6|head=$Q/dist_w5|trial=$Q/dist_w6|base=$Q/dist_base" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs $Q/w6w $Q/dist_w6 > $Q/w6w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_w6 dist
npm run typecheck > out/work/q3/w6_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/w6_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/w6_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB $(T) builds: $(C)"
