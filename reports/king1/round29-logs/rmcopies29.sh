#!/bin/bash
# rmcopies29.sh <dir> ...: frees disk by removing WORKING COPIES only: a file is removed only when a blob of the same bytes (same git object id) is in the tree of the
# proof branch's tip AND that tip is what the remote holds (read back with ls-remote). Nothing else is touched: no original, no scene, no still, no unpushed file.
cd /home/user/workspace/dte; W=out/work/king1
T=$(git rev-parse agent/king1-proofs); R=$(git ls-remote origin agent/king1-proofs | cut -c1-40)
[ "$T" = "$R" ] || { echo "local proof tip $T is not the remote's $R: nothing removed"; exit 1; }
git ls-tree -r $T | awk '{print $3}' | sort -u > /tmp/k1_proof_blobs.txt
B=$(df -m --output=avail / | tail -1 | tr -d ' '); n=0; k=0
for d in "$@"; do for f in $(find "$d" -maxdepth 1 -type f); do
  h=$(git hash-object "$f")
  if grep -q "^$h$" /tmp/k1_proof_blobs.txt; then echo "$(TZ=America/Boise date +%T) removed working copy $f (blob $h is in the pushed proof tip $T; sha256 $(sha256sum "$f" | cut -c1-64))" >> $W/r29_removed_copies.log; rm -f "$f"; n=$((n+1)); else k=$((k+1)); fi
done; done
echo "$(TZ=America/Boise date +%T) working copies removed: $n (kept, not in the pushed tip: $k); free $B -> $(df -m --output=avail / | tail -1 | tr -d ' ') MB" | tee -a $W/r29_removed_copies.log | tee -a $W/budget_r29.log
