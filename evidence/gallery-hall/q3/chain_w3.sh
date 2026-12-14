#!/bin/bash
# chain_w3.sh: win-back 3 (air cards not drawn inside their own near fade): pictures, walk, 30-draw timing, gates.
# One browser job at a time. Served from /dev/shm (option C). dist_w1 = head c181ef38, dist_t5 = 53f9fc8e, dist_base = ccb370ec.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W3=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_base dist_t5 dist_w1 dist_w3; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_base=9ea7a636ef1b dist_t5=f04d41cc4388 dist_w1=1cb7702338f7 dist_w3=$W3 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
rm -rf $Q/w3h $Q/w3walk $Q/w3w $Q/w3hall
LEGS="head=$Q/dist_w1|trial=$Q/dist_w3|head2=$Q/dist_w1|t5=$Q/dist_t5" DRAWS=3 node out/work/q3/t/w1.mjs $Q/w3h $Q/dist_w3 > $Q/w3h.log 2>&1; echo "pics rc $? $(T)"
node out/work/q3/t/walk.mjs $Q/w3walk head=$Q/dist_w1 trial=$Q/dist_w3 head2=$Q/dist_w1 > $Q/w3walk.log 2>&1; echo "walk rc $? $(T)"
HALL=1 STEP=0.6 node out/work/q3/t/walk.mjs $Q/w3hall head=$Q/dist_w1 trial=$Q/dist_w3 > $Q/w3hall.log 2>&1; echo "hallwalk rc $? $(T)"
LEGS="base=$Q/dist_base|trial=$Q/dist_w3|head=$Q/dist_w1|trial=$Q/dist_w3|base=$Q/dist_base" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs $Q/w3w $Q/dist_w3 > $Q/w3w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_w3 dist
npm run typecheck > out/work/q3/w3_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/w3_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/w3_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB $(T) builds: $(C)"
