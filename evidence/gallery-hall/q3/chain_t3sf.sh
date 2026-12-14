#!/bin/bash
# still-fresh ALONE for Trial 3: build (disk gated) -> the one test -> delete dist.
cd /home/user/workspace/dte
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
bash out/work/q3/build.sh > out/work/q3/t3sf_build.txt 2>&1
grep -q '^BUILT' out/work/q3/t3sf_build.txt || { echo NO_BUILD; cat out/work/q3/t3sf_build.txt; rm -rf dist; exit 1; }
grep -q DISK_UNDER_1000_STOP out/work/q3/t3sf_build.txt && { echo DISK_STOP; rm -rf dist; exit 1; }
npx vitest run tools/still-fresh.test.mjs > out/work/q3/t3_stillfresh.txt 2>&1; echo "SF_EXIT $? free $(df -m / | tail -1 | awk '{print $4}') MB $(TZ=America/Boise date +%T)"
rm -rf dist; echo "CHAIN_T3SF_DONE free $(df -m / | tail -1 | awk '{print $4}') MB $(TZ=America/Boise date +%T)"
