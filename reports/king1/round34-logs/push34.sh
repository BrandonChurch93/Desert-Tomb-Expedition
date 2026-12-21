#!/bin/bash
# push34.sh "<message>" <file in /dev/shm/k1r34/pic> ...: adds the named pictures (unchanged) to agent/king1-proofs under proofs/king1/round34/, pushes that branch and the round's own ref, appends what git reads back to r34/proofs34_raw.txt
cd /home/user/workspace/dte; W=out/work/king1; MSG="$1"; shift; A=()
for f in "$@"; do A+=("/dev/shm/k1r34/pic/$f=proofs/king1/round34/$f"); done
bash $W/proof25.sh "$MSG" "${A[@]}" 2>&1 | tee -a $W/r34/proofs34_raw.txt | cut -c1-170
git -c gc.auto=0 push -q origin agent/king1-proofs:refs/heads/agent/king1-proofs-round34 2>&1 | grep -v "^remote:" || true
echo "round ref agent/king1-proofs-round34 = $(git ls-remote origin agent/king1-proofs-round34 | cut -c1-40) at $(TZ=America/Boise date +%T); round 33's ref $(git ls-remote origin agent/king1-proofs-round33 | cut -c1-40)" | tee -a $W/r34/proofs34_raw.txt
