#!/bin/bash
# push28.sh "<message>" <file in pic28> ...: adds the named pictures (unchanged) to agent/king1-proofs under proofs/king1/round28/, pushes that branch and the round's own ref, appends what git reads back to r24/proofs28.txt
cd /home/user/workspace/dte; W=out/work/king1; MSG="$1"; shift; A=()
for f in "$@"; do case "$f" in *=*) A+=("$f");; *) A+=("$W/pic28/$f=proofs/king1/round28/$f");; esac; done
bash $W/proof25.sh "$MSG" "${A[@]}" 2>&1 | tee -a $W/r24/proofs28_raw.txt | tail -n +1 | cut -c1-170
git -c gc.auto=0 push -q origin agent/king1-proofs:refs/heads/agent/king1-proofs-round28 2>&1 | grep -v "^remote:" || true
echo "round ref agent/king1-proofs-round28 = $(git ls-remote origin agent/king1-proofs-round28 | cut -c1-40) at $(TZ=America/Boise date +%T)" | tee -a $W/r24/proofs28_raw.txt
