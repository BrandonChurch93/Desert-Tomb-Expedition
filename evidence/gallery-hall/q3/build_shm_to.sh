#!/bin/bash
# build_shm_to.sh <dir under /dev/shm>: option C: the tree AS IT STANDS built to memory at <dir>. Nothing on /. Never removes a build.
cd /home/user/workspace/dte
D=$1; case "$D" in /dev/shm/q3/*) ;; *) echo "REFUSED: $D is not under /dev/shm/q3"; exit 2;; esac
echo "HEAD $(git rev-parse --short=8 HEAD) $(git status --short -uno | wc -l) tracked changes"
echo "BEFORE / free $(df -m / | tail -1 | awk '{print $4}') MB, /dev/shm free $(df -m /dev/shm | tail -1 | awk '{print $4}') MB, MemAvailable $(( $(grep MemAvailable /proc/meminfo | awk '{print $2}') / 1024 )) MB"
DTE_DIST_DIR=$D node out/work/q3/t/build_shm.mjs > $D.build.txt 2>&1 || { tail -20 $D.build.txt; echo BUILD_FAIL; exit 1; }
S=$(df -m /dev/shm | tail -1 | awk '{print $4}'); M=$(( $(grep MemAvailable /proc/meminfo | awk '{print $2}') / 1024 )); R=$(df -m / | tail -1 | awk '{print $4}')
echo "BUILT_SHM $(TZ=America/Boise date +%T) $D / free $R MB, /dev/shm free $S MB, MemAvailable $M MB, dist $(du -sm $D | cut -f1) MB; $(tail -1 $D.build.txt)"
if [ $S -lt 800 ] || [ $M -lt 2000 ]; then echo SHM_CONDITION_FAIL; exit 1; fi
exit 0
