#!/bin/bash
# build.sh: fresh build of the tree AS IT STANDS; disk gate: the lead's word of 01:22 Dec 11: build while / has at least 1,000 MB free; so 1,400 before the build (a dist is about 385 MB).
cd /home/user/workspace/dte
echo "HEAD $(git rev-parse --short=8 HEAD) $(git status --short -uno | wc -l) tracked changes"
rm -rf dist; F=$(df -m / | tail -1 | awk '{print $4}'); echo "DISK free $F MB"; [ $F -lt 1400 ] && { echo DISK_SHORT_FAIL; exit 1; }
npm run build > out/work/q3/build.txt 2>&1 || { tail -20 out/work/q3/build.txt; echo BUILD_FAIL; exit 1; }
echo BUILT $(TZ=America/Boise date +%T) free $(df -m / | tail -1 | awk '{print $4}') MB
F2=$(df -m / | tail -1 | awk '{print $4}'); [ $F2 -lt 1000 ] && { echo DISK_UNDER_1000_STOP; exit 1; }
