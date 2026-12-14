#!/bin/bash
# The south doorway pictures twice more on the SAME build (Trial 3, /dev/shm/q3/dist) to see whether the Key Room jamb view is steady.
cd /home/user/workspace/dte
for n in a b; do
  while [ "$(pgrep -fc '[c]hrom')" != "0" ]; do sleep 1; done
  node out/work/q3/t/door.mjs /dev/shm/q3/keep/t3door_$n pics > /dev/shm/q3/keep/t3door_$n.txt 2>&1
done
echo CHAIN_DOOR2_DONE > /dev/shm/q3/keep/door2_done.txt
