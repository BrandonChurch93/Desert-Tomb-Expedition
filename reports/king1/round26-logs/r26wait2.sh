#!/bin/bash
# waits for the first chain to end, then runs the second level (peak 0.52: a comparison only, between round 25's 0.45 and 0.60) through the same chain script without the probe
cd /home/user/workspace/dte; W=out/work/king1
while [ ! -f $W/r25_r26chain.done ]; do sleep 2; done
NOPROBE=1 bash $W/r26chain.sh S52 head,head34,front r26chain2
