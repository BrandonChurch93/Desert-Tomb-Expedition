#!/bin/bash
# prevglb.sh <new dir under /dev/shm/q3/prev*> <source build> <glb>: a LOOK PREVIEW folder: all hard links to the source build's files, except end_wall_south.glb and build-record.json (new files renamed into place).
D=$1; R=$2; G=$3
case "$D" in /dev/shm/q3/prev*) ;; *) echo "REFUSED: $D"; exit 2;; esac
[ -e "$D" ] && { echo "REFUSED: $D exists"; exit 2; }
cp -al "$R" "$D" || exit 1
L=$D/assets/gallery/architecture
cp "$G" "$L/.new_glb" && mv "$L/.new_glb" "$L/end_wall_south.glb" || exit 1
cp "$R/build-record.json" "$D/.new_br" && mv "$D/.new_br" "$D/build-record.json"
echo "PREVDIR $D from $R; /dev/shm free $(df -k /dev/shm | tail -1 | awk '{print $4}') KB"
