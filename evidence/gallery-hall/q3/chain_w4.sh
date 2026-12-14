#!/bin/bash
# chain_w4.sh: win-back 4 (doorway scissor): film on/off on one page, page-vs-page pictures, 30-draw timing, gates.
# One browser job at a time. Served from /dev/shm (option C). dist_w3 = head 1752058b, dist_base = ccb370ec, dist_w4 = the trial tree.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W4=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_base dist_w3 dist_w4; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_base=9ea7a636ef1b dist_w3=564cf73fd721 dist_w4=$W4 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
rm -rf $Q/w4h $Q/w4w
node out/work/q3/t/sc4.mjs $Q/dist_w4 film > $Q/sc4_film.log 2>&1; echo "film on/off rc $? $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
LEGS="head=$Q/dist_w3|trial=$Q/dist_w4|head2=$Q/dist_w3" DRAWS=3 node out/work/q3/t/w1.mjs $Q/w4h $Q/dist_w4 > $Q/w4h.log 2>&1; echo "pics rc $? $(T)"
LEGS="base=$Q/dist_base|trial=$Q/dist_w4|head=$Q/dist_w3|trial=$Q/dist_w4|base=$Q/dist_base" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs $Q/w4w $Q/dist_w4 > $Q/w4w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_w4 dist
npm run typecheck > out/work/q3/w4_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/w4_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/w4_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB $(T) builds: $(C)"
