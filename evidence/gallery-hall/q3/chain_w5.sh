#!/bin/bash
# chain_w5.sh: win-back 5 (shell liner): liner shown/hidden on one page (rough, film), fresh stills (film), page-vs-page pictures, 30-draw timing, gates.
# One browser job at a time. Served from /dev/shm (option C). dist_w3 = head 1752058b, dist_base = ccb370ec, dist_w5 = the trial tree.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W5=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
C() { for d in dist_base dist_w3 dist_w5; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C)"
[ "$(C)" = "dist_base=9ea7a636ef1b dist_w3=564cf73fd721 dist_w5=$W5 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
rm -rf $Q/w5h $Q/w5w
node out/work/q3/t/seal.mjs $Q/dist_w5 rough > $Q/seal_rough.log 2>&1; echo "rough shown/hidden rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
node out/work/q3/t/seal.mjs $Q/dist_w5 film > $Q/seal_film.log 2>&1; echo "film shown/hidden rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
node out/work/q3/t/sealstill.mjs $Q/dist_w5 film > $Q/sealstill_film.log 2>&1; echo "film fresh stills rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
node out/work/q3/t/sealstill.mjs $Q/dist_w5 rough > $Q/sealstill_rough.log 2>&1; echo "rough fresh stills rc $? $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
LEGS="head=$Q/dist_w3|trial=$Q/dist_w5|head2=$Q/dist_w3" DRAWS=3 node out/work/q3/t/w1.mjs $Q/w5h $Q/dist_w5 > $Q/w5h.log 2>&1; echo "pics rc $? $(T)"
LEGS="base=$Q/dist_base|trial=$Q/dist_w5|head=$Q/dist_w3|trial=$Q/dist_w5|base=$Q/dist_base" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs $Q/w5w $Q/dist_w5 > $Q/w5w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_w5 dist
npm run typecheck > out/work/q3/w5_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(T)"
npm test > out/work/q3/w5_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/w5_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) MB $(T) builds: $(C)"
