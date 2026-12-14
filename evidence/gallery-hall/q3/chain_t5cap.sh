#!/bin/bash
# chain_t5cap.sh: Trial 5 (heap silhouette) captures, one browser job after another. Build in memory, game-light views of the trial and of Trial 4, then the judge views.
cd /home/user/workspace/dte
bash out/work/q3/build_shm.sh || { echo CHAIN_FAIL build; exit 1; }
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo CHAIN_FAIL chrom; exit 1; }
node out/work/q3/t/game.mjs /dev/shm/q3/game5 t5=/dev/shm/q3/dist > /dev/shm/q3/game5_t5.log 2>&1
STILL=0 node out/work/q3/t/game.mjs /dev/shm/q3/game5 t4=/dev/shm/q3/dist_t4 > /dev/shm/q3/game5_t4.log 2>&1
node out/work/q3/t/views.mjs /dev/shm/q3/t5b all > /dev/shm/q3/t5b.log 2>&1
echo "CHAIN_DONE $(TZ=America/Boise date +%T) / $(df -m / | tail -1 | awk '{print $4}') MB shm $(df -m /dev/shm | tail -1 | awk '{print $4}') MB"
