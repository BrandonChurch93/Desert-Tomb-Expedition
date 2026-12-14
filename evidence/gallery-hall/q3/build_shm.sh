#!/bin/bash
# build_shm.sh: option C (lead, Dec 11, 4:16 AM MT): the tree AS IT STANDS built to memory, /dev/shm/q3/dist. Nothing on /.
# Conditions after the build: /dev/shm >= 800 MB free and MemAvailable >= 2,000 MB; else the build is removed.
cd /home/user/workspace/dte
echo "HEAD $(git rev-parse --short=8 HEAD) $(git status --short -uno | wc -l) tracked changes"
echo "BEFORE / free $(df -m / | tail -1 | awk '{print $4}') MB, /dev/shm free $(df -m /dev/shm | tail -1 | awk '{print $4}') MB, MemAvailable $(( $(grep MemAvailable /proc/meminfo | awk '{print $2}') / 1024 )) MB"
node out/work/q3/t/build_shm.mjs > out/work/q3/build_shm.txt 2>&1 || { tail -20 out/work/q3/build_shm.txt; echo BUILD_FAIL; exit 1; }
S=$(df -m /dev/shm | tail -1 | awk '{print $4}'); M=$(( $(grep MemAvailable /proc/meminfo | awk '{print $2}') / 1024 )); R=$(df -m / | tail -1 | awk '{print $4}')
echo "BUILT_SHM $(TZ=America/Boise date +%T) / free $R MB, /dev/shm free $S MB, MemAvailable $M MB, dist $(du -sm /dev/shm/q3/dist | cut -f1) MB"
if [ $S -lt 800 ] || [ $M -lt 2000 ]; then rm -rf /dev/shm/q3/dist; echo SHM_CONDITION_FAIL; exit 1; fi
exit 0
