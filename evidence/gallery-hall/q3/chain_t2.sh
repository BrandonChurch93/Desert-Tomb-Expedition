#!/bin/bash
# trial 2 (the hood): build, door pictures (slab raised/half/lowered, hall + key room), in-page flush/hood timing, the eight views.
cd /home/user/workspace/dte
bash out/work/q3/build.sh > out/work/q3/build_t2.log 2>&1
grep -q BUILT out/work/q3/build_t2.log || { echo CHAIN_STOPPED_NO_BUILD > out/work/q3/t2_run.txt; exit 1; }
wait0() { while [ "$(pgrep -fc '[c]hrom')" != "0" ]; do sleep 2; done; }
node out/work/q3/t/door.mjs out/work/q3/t2door pics > out/work/q3/t2door_run.txt 2>&1; wait0
node out/work/q3/t/hood_time.mjs out/work/q3/t2door > out/work/q3/t2time_run.txt 2>&1; wait0
node out/work/q3/t/views.mjs out/work/q3/t2 all > out/work/q3/t2_run.txt 2>&1; wait0
echo CHAIN_DONE >> out/work/q3/t2_run.txt
