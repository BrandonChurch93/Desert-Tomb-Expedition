#!/bin/bash
# chain_w1.sh: win-back 1 (lamp list) browser jobs, one after another, never two at once. Served from /dev/shm (option C).
cd /home/user/workspace/dte
Q=/dev/shm/q3
echo "CHAIN start $(TZ=America/Boise date +%T)"
# 1. pictures at every judged view: head build and trial build (3 draws only)
LEGS="head=$Q/dist_t5|trial=$Q/dist_w1" DRAWS=3 node out/work/q3/t/w1.mjs $Q/w1g $Q/dist_w1 > $Q/w1g.log 2>&1; echo "pics rc $? $(TZ=America/Boise date +%T)"
# 2. walk through the doorway: head, trial, and the switchable build in the trial's mode for the lamp names
node out/work/q3/t/walk.mjs $Q/w1walk2 head=$Q/dist_t5 trial=$Q/dist_w1 head2=$Q/dist_t5 > $Q/w1walk2.log 2>&1; echo "walk rc $? $(TZ=America/Boise date +%T)"
# 3. 30 draws a leg, same session: base, trial, head, trial, base
LEGS="base=$Q/dist_base|trial=$Q/dist_w1|head=$Q/dist_t5|trial=$Q/dist_w1|base=$Q/dist_base" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs $Q/w1u $Q/dist_w1 > $Q/w1u.log 2>&1; echo "time rc $? $(TZ=America/Boise date +%T)"
echo "CHAIN_DONE free / $(df -m / | tail -1 | awk '{print $4}') MB"
