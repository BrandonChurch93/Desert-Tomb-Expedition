#!/bin/bash
# prevdir.sh <new dir under /dev/shm/q3> <source build under /dev/shm/q3> <dir with pack_0..3.png>: a LOOK PREVIEW folder, not a build of the tree.
# Every file a hard link to the source build's (inside /dev/shm), except the four light sheets and build-record.json, which are new files renamed into place.
D=$1; R=$2; PK=$3
case "$D" in /dev/shm/q3/prev*) ;; *) echo "REFUSED: $D"; exit 2;; esac
[ -e "$D" ] && { echo "REFUSED: $D exists"; exit 2; }
cp -al "$R" "$D" || exit 1
L=$D/assets/gallery/architecture/lightmaps
for i in 0 1 2 3; do cp "$PK/pack_$i.png" "$L/.new_pack_$i.png" && mv "$L/.new_pack_$i.png" "$L/pack_$i.png" || exit 1; done
cp "$R/build-record.json" "$D/.new_br" && mv "$D/.new_br" "$D/build-record.json"
echo "PREVDIR $D from $R; /dev/shm free $(df -k /dev/shm | tail -1 | awk '{print $4}') KB"
