#!/bin/bash
# chain for the scripts-and-recipe commit: build (disk gated) -> npm test -> gate -> delete dist. No browser capture, no bake.
cd /home/user/workspace/dte
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
bash out/work/q3/build.sh > out/work/q3/t2b_build.txt 2>&1
grep -q '^BUILT' out/work/q3/t2b_build.txt || { echo NO_BUILD; cat out/work/q3/t2b_build.txt; rm -rf dist; exit 1; }
grep -q DISK_UNDER_1000_STOP out/work/q3/t2b_build.txt && { echo DISK_STOP; rm -rf dist; exit 1; }
npm test > out/work/q3/t2b_test.txt 2>&1; echo "npm test exit $? free $(df -m / | tail -1 | awk '{print $4}') MB $(TZ=America/Boise date +%T)"
node tools/gate.mjs --start > out/work/q3/t2b_gate.txt 2>&1; echo "gate exit $? $(TZ=America/Boise date +%T)"
rm -rf dist; echo "CHAIN_T2B_DONE free $(df -m / | tail -1 | awk '{print $4}') MB $(TZ=America/Boise date +%T)"
