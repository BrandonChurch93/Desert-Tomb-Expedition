#!/bin/bash
# chain_lc3.sh: engine trial, second set: hash check on the trial build, then pictures and frame times on the BASELINE build with
# the trial's rule emulated in the page (lamps of rooms left out get layer mask 0 for the drawing). One browser job at a time.
cd /home/user/workspace/dte
L=/dev/shm/q3/lc
run() { while [ "$(pgrep -fc '[c]hrom')" != "0" ]; do sleep 1; done; node out/work/q3/t/lc.mjs "$@" > $L/$5.txt 2>&1; echo "$(TZ=America/Boise date +%T) $5 exit $? / free $(df -m / | tail -1 | awk '{print $4}')" >> $L/chain.txt; }
run $L/shas_lc   /dev/shm/q3/dist_lc   shas asbuilt shas_lc
run $L/shas_emu  /dev/shm/q3/dist_base shas trial   shas_emu
run $L/pix_walk  /dev/shm/q3/dist_base pix walk     pix_walk
run $L/time      /dev/shm/q3/dist_base time asbuilt time
run $L/pix_rough /dev/shm/q3/dist_base pix rough    pix_rough
echo CHAIN_LC3_DONE >> $L/chain.txt
