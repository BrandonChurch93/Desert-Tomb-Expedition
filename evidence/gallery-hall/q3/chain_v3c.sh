#!/bin/bash
# trial 1 (v3c: no sill): build, then the door pictures + in-page timings, then the eight views. ONE browser job at a time.
cd /home/user/workspace/dte
grep -q BUILT out/work/q3/build_v3c.log || exit 1
node out/work/q3/t/door.mjs out/work/q3/t1v3cdoor aba > out/work/q3/t1v3cdoor_run.txt 2>&1
while [ "$(pgrep -fc '[c]hrom')" != "0" ]; do sleep 2; done
node out/work/q3/t/views.mjs out/work/q3/t1v3c all > out/work/q3/t1v3c_run.txt 2>&1
while [ "$(pgrep -fc '[c]hrom')" != "0" ]; do sleep 2; done
echo CHAIN_DONE >> out/work/q3/t1v3c_run.txt
