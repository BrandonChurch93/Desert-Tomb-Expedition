#!/bin/bash
# r25z.sh <view> <modes> [marker name]: as r25y.sh, with mode T added (the whole statue under the shared default finish in place of left_1: a diagnostic, not local, not a proposal) and H, H8 (see ftrial25.py).
# r25y.sh <view> <modes>: round 25, the finish-only local trial (see ftrial25.py). Same mesh (as installed), same camera, same lights, left_1 unchanged;
# for each mode the three maps are swapped for copies changed on the face only, one film still is taken (k1_r25y_<mode>_<view>.png), and my files are put back by git checkout. Nothing is kept or installed.
# One job at a time, everything committed first, the disk watched (stops itself under 1000 MB); each still: free disk less 100 MB must stay over 1500 MB, or it is not started.
cd /home/user/workspace/dte; W=out/work/king1; V=${1:-head}; MODES=${2:-"A C N R"}; T=r25y; Z=${3:-r25v}; NV=$(echo $V | tr "," "\n" | wc -l)
rm -f $W/r25_${Z}.done $W/r25_${Z}.stop
echo $$ > $W/r25_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r25_${Z}.stop 1000 $W/r25_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - 100 * NV)) -lt 1500 ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak 100 MB x $NV stills, reserve 1500 MB" >> $W/budget_${T}.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started ($V): free $F MB, peak allowed 100 MB x $NV stills, left at the worst $((F - 100 * NV)) MB (reserve 1500 MB)" >> $W/budget_${T}.log; }
for M in $MODES; do
if ok $M; then
if [ $M = K ]; then sed -i 's/    contrast: 1.75,/    contrast: 1,/' src/world/gallery/kings/surface.ts; git diff --stat src/world/gallery/kings/surface.ts > $W/y_tune_$M.log
elif [ $M = M ]; then sed -i 's/mirrorFill: 0.68,/mirrorFill: 0.2,/' src/world/gallery/kings/surface.ts; git diff --stat src/world/gallery/kings/surface.ts > $W/y_tune_$M.log
else
[ -f $W/ftrial/$M/king_left1_orm.png ] || PYTHONDONTWRITEBYTECODE=1 python3 $W/ftrial25.py $M $W/ftrial/$M > $W/y_maps_$M.log 2>&1
cp $W/ftrial/$M/king_left1_*.png public/assets/gallery/bay1/maps/ && python3 pipeline/kings/sync_manifests.py > $W/y_sync_$M.log 2>&1
fi
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
rm -rf dist && npm run build > $W/build_y_$M.log 2>&1; echo "build exit $?" >> $W/build_y_$M.log
node $W/front.mjs --name k1_${T}_$M --tier film --views $V > $W/still_y_$M.log 2>&1
git status --short > $W/y_status_$M.log
git checkout -- public/assets src/world/gallery/kings/surface.ts
echo "$(TZ=America/Boise date +%T) $M ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_${T}.log
fi
done
touch $W/r25_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/final_status_$Z.log
git rev-parse HEAD > $W/r25_${Z}.done
