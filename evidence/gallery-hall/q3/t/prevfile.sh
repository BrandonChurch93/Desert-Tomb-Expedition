#!/bin/bash
# prevfile.sh <new dir under /dev/shm/q3/prev*> <source build> <path inside the build> <file>: a LOOK PREVIEW folder: all hard links to the source build's files, except the one named file and build-record.json (new files renamed into place).
D=$1; R=$2; REL=$3; G=$4
case "$D" in /dev/shm/q3/prev*) ;; *) echo "REFUSED: $D"; exit 2;; esac
[ -e "$D" ] && { echo "REFUSED: $D exists"; exit 2; }
[ -f "$R/$REL" ] || { echo "REFUSED: no $R/$REL"; exit 2; }
cp -al "$R" "$D" || exit 1
cp "$G" "$D/$REL.new_tmp" && mv "$D/$REL.new_tmp" "$D/$REL" || exit 1
cp "$R/build-record.json" "$D/.new_br" && mv "$D/.new_br" "$D/build-record.json"
echo "PREVDIR $D from $R; /dev/shm free $(df -k /dev/shm | tail -1 | awk '{print $4}') KB"
