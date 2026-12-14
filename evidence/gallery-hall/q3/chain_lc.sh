#!/bin/bash
# chain_lc.sh: the engine trial's measurements, one browser job after another (never two at once).
cd /home/user/workspace/dte
L=/dev/shm/q3/lc
run() { while [ "$(pgrep -fc '[c]hrom')" != "0" ]; do sleep 1; done; node out/work/q3/t/lc.mjs "$@" > $L/$5.txt 2>&1; echo "$(TZ=America/Boise date +%T) $5 exit $? / free $(df -m / | tail -1 | awk '{print $4}')" >> $L/chain.txt; }
run $L/cross_base  /dev/shm/q3/dist_base cross asbuilt cross_base
run $L/cross_trial /dev/shm/q3/dist_lc   cross asbuilt cross_trial
run $L/pix_walk    /dev/shm/q3/dist_lc   pix walk      pix_walk
run $L/time        /dev/shm/q3/dist_lc   time asbuilt  time
run $L/pix_rough   /dev/shm/q3/dist_lc   pix rough     pix_rough
run $L/pix_film    /dev/shm/q3/dist_lc   pix film      pix_film
echo CHAIN_LC_DONE >> $L/chain.txt
