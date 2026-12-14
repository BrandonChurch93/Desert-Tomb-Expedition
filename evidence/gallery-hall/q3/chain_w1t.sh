#!/bin/bash
# chain_w1t.sh: win-back 1 timing only, repeated with nothing else running. Served from /dev/shm (option C).
cd /home/user/workspace/dte
Q=/dev/shm/q3
echo "CHAIN start $(TZ=America/Boise date +%T)"
LEGS="base=$Q/dist_base|trial=$Q/dist_w1|head=$Q/dist_t5|trial=$Q/dist_w1|base=$Q/dist_base" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs $Q/w1v $Q/dist_w1 > $Q/w1v.log 2>&1; echo "time rc $? $(TZ=America/Boise date +%T)"
echo "CHAIN_DONE free / $(df -m / | tail -1 | awk '{print $4}') MB"
