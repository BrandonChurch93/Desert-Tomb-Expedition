#!/bin/bash
# build_shm_linked_to.sh <new dir under /dev/shm/q3> <reference build under /dev/shm/q3>: option C, LINKED build of the tree AS IT STANDS.
# Unchanged public files are hard links to the reference build's; nothing on /, nothing removed or moved.
cd /home/user/workspace/dte
D=$1; R=$2
case "$D" in /dev/shm/q3/*) ;; *) echo "REFUSED: $D is not under /dev/shm/q3"; exit 2;; esac
[ -d "$R" ] || { echo "REFUSED: no reference build $R"; exit 2; }
echo "HEAD $(git rev-parse --short=8 HEAD) $(git status --short -uno | wc -l) tracked changes"
B=$(df -m /dev/shm | tail -1 | awk '{print $4}')
echo "BEFORE / free $(df -m / | tail -1 | awk '{print $4}') MB, /dev/shm free $B MB, MemAvailable $(( $(grep MemAvailable /proc/meminfo | awk '{print $2}') / 1024 )) MB"
DTE_DIST_DIR=$D DTE_REF_DIR=$R node out/work/q3/t/build_shm_linked2.mjs > $D.build.txt 2>&1 || { tail -20 $D.build.txt; echo BUILD_FAIL; exit 1; }
S=$(df -m /dev/shm | tail -1 | awk '{print $4}'); M=$(( $(grep MemAvailable /proc/meminfo | awk '{print $2}') / 1024 )); R2=$(df -m / | tail -1 | awk '{print $4}')
echo "BUILT_SHM_LINKED $(TZ=America/Boise date +%T) $D / free $R2 MB, /dev/shm free $S MB (took $((B - S)) MB), MemAvailable $M MB; $(tail -3 $D.build.txt | tr '\n' ' ')"
K=$(df -k /dev/shm | tail -1 | awk '{print $4}'); echo "/dev/shm free $K KB"; if [ $K -lt 819200 ] || [ $M -lt 2000 ]; then echo SHM_CONDITION_FAIL; exit 1; fi
exit 0
