#!/bin/bash
# push32.sh "<message>" <file in pic33> ...: adds the named pictures (unchanged) to agent/king1-proofs under proofs/king1/round33/, pushes that branch and the round's own ref, appends what git reads back to r24/proofs33.txt
cd /home/user/workspace/dte; W=out/work/king1; MSG="$1"; shift; A=()
for f in "$@"; do case "$f" in *=*) A+=("$f");; *) A+=("$W/pic33/$f=proofs/king1/round33/$f");; esac; done
bash $W/proof25.sh "$MSG" "${A[@]}" 2>&1 | tee -a $W/r24/proofs33_raw.txt | tail -n +1 | cut -c1-170
git -c gc.auto=0 push -q origin agent/king1-proofs:refs/heads/agent/king1-proofs-round33 2>&1 | grep -v "^remote:" || true
echo "round ref agent/king1-proofs-round33 = $(git ls-remote origin agent/king1-proofs-round33 | cut -c1-40) at $(TZ=America/Boise date +%T)" | tee -a $W/r24/proofs33_raw.txt
