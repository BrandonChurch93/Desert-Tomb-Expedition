#!/bin/bash
# chain_t6cap.sh: Trial 6 (ceiling soot) captures, one browser job after another. The Trial 5 build is kept as dist_t5;
# the tree as it stands is built in memory to /dev/shm/q3/dist; then the judge + walking views, then the game-light views.
cd /home/user/workspace/dte
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo CHAIN_FAIL chrom; exit 1; }
[ -d /dev/shm/q3/dist_t5 ] || mv /dev/shm/q3/dist /dev/shm/q3/dist_t5
bash out/work/q3/build_shm.sh || { echo CHAIN_FAIL build; exit 1; }
echo "code $(python3 -c "import json;print(json.load(open('/dev/shm/q3/dist/build-record.json')).get('codeHash','?')[:12])")"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo CHAIN_FAIL chrom; exit 1; }
node out/work/q3/t/views.mjs /dev/shm/q3/t6 all > /dev/shm/q3/t6.log 2>&1
node out/work/q3/t/game.mjs /dev/shm/q3/game6 t6=/dev/shm/q3/dist > /dev/shm/q3/game6_t6.log 2>&1
echo "CHAIN_DONE $(TZ=America/Boise date +%T) / $(df -m / | tail -1 | awk '{print $4}') MB shm $(df -m /dev/shm | tail -1 | awk '{print $4}') MB"
