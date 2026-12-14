#!/bin/bash
# chain_lc2.sh: after the walking pictures, the same-page frame times only (the long still runs are held: the crossing test found a new hitch).
cd /home/user/workspace/dte
L=/dev/shm/q3/lc
while [ "$(pgrep -fc '[c]hrom')" != "0" ] || pgrep -f "lc.mjs" > /dev/null; do sleep 2; done
echo "$(TZ=America/Boise date +%T) pix_walk over / free $(df -m / | tail -1 | awk '{print $4}')" >> $L/chain.txt
node out/work/q3/t/lc.mjs $L/time /dev/shm/q3/dist_lc time asbuilt > $L/time.txt 2>&1; echo "$(TZ=America/Boise date +%T) time exit $? / free $(df -m / | tail -1 | awk '{print $4}')" >> $L/chain.txt
echo CHAIN_LC2_DONE >> $L/chain.txt
