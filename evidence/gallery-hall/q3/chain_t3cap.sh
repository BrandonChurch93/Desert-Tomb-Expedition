#!/bin/bash
# chain_t3cap.sh: Trial 3 captures, one browser job after another, served from /dev/shm/q3/dist (option C).
cd /home/user/workspace/dte
node out/work/q3/t/views.mjs out/work/q3/t3 all > out/work/q3/t3_views.txt 2>&1
echo "after views / free $(df -m / | tail -1 | awk '{print $4}') MB" >> out/work/q3/t3_views.txt
while [ "$(pgrep -fc '[c]hrom')" != "0" ]; do sleep 1; done
node out/work/q3/t/door.mjs out/work/q3/t3door pics > out/work/q3/t3door_run.txt 2>&1
echo "after door / free $(df -m / | tail -1 | awk '{print $4}') MB" >> out/work/q3/t3door_run.txt
echo CHAIN_T3CAP_DONE >> out/work/q3/t3door_run.txt
