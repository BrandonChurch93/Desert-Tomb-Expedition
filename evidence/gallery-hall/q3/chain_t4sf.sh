#!/bin/bash
# still-fresh ALONE, N times, for Trial 4; dist is a link to the memory build for the length of the chain.
cd /home/user/workspace/dte
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
ln -s ${2:-/dev/shm/q3/dist} dist
for k in $(seq 1 ${1:-2}); do
  npx vitest run tools/still-fresh.test.mjs > out/work/q3/${3:-t4}_stillfresh_$k.txt 2>&1; echo "still-fresh alone run $k exit $? free $(df -m / | tail -1 | awk '{print $4}') MB $(TZ=America/Boise date +%T)"
done
[ -L dist ] && rm dist
echo "CHAIN_SF_DONE $(TZ=America/Boise date +%T)"
