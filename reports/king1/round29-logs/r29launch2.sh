#!/bin/bash
# waits for the first queue to end, then starts the second (never two chains at once: one tree, one dist)
cd /home/user/workspace/dte; W=out/work/king1
while [ ! -f $W/r29_r29chain.done ]; do sleep 2; done
exec bash $W/r29chain2.sh > $W/r29chain2.out 2>&1
