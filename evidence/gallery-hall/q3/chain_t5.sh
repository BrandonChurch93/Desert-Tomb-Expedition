#!/bin/bash
# chain for Trial 5 (heap skirt): typecheck -> npm test -> still-fresh alone -> start gate. The built site is NOT written on /:
# dist is a link to the memory build /dev/shm/q3/dist (option C) for the length of this chain and removed after. No capture.
cd /home/user/workspace/dte
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -m / | tail -1 | awk '{print $4}'; }
ln -s /dev/shm/q3/dist dist
npm run typecheck > out/work/q3/t5_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) MB $(TZ=America/Boise date +%T)"
npm test > out/work/q3/t5_test.txt 2>&1; echo "npm test exit $? free $(F) MB $(TZ=America/Boise date +%T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
npx vitest run tools/still-fresh.test.mjs > out/work/q3/t5_stillfresh.txt 2>&1; echo "still-fresh alone exit $? free $(F) MB $(TZ=America/Boise date +%T)"
node tools/gate.mjs --start > out/work/q3/t5_gate.txt 2>&1; echo "gate exit $? $(TZ=America/Boise date +%T)"
[ -L dist ] && rm dist
echo "code now $(python3 -c "import json;print(json.load(open('/dev/shm/q3/dist/build-record.json')).get('codeHash','?')[:12])") CHAIN_T5_DONE free $(F) MB $(TZ=America/Boise date +%T)"
