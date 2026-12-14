#!/bin/bash
# chain_w6b.sh: win-back 6, what the first chain left: second half of the rough list (the browser closed at view 177), fresh pages for the strays, still-fresh alone.
cd /home/user/workspace/dte
Q=/dev/shm/q3
T() { TZ=America/Boise date +%T; }
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
SKIP=1 node out/work/q3/t/sc6b.mjs $Q/dist_w6 rough > $Q/sc6_rough2.log 2>&1; echo "rough second half rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="head=$Q/dist_w5|trial=$Q/dist_w6|head=$Q/dist_w5|trial=$Q/dist_w6|head=$Q/dist_w5|trial=$Q/dist_w6|head=$Q/dist_w5|trial=$Q/dist_w6" node out/work/q3/t/stray.mjs > $Q/stray.log 2>&1; echo "strays rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
ln -s $Q/dist_w6 dist
npx vitest run tools/still-fresh.test.mjs > out/work/q3/w6_stillfresh_alone.txt 2>&1; echo "still-fresh alone exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAINB_DONE $(T)"
