#!/bin/bash
# r25.sh <tag> <views> [peak MB per still] [reserve MB]: round 25, one job at a time, everything committed first, the disk watched each second (stops itself under 1000 MB).
# 1) clay: plain grey maps and the shared default tune, fresh build, the views as film stills (k1_<tag>_clay_<view>.png); my files put back.
# 2) gold: the installed maps and left_1, fresh build, the same views from the same cameras (k1_<tag>_<view>.png).
# Before each session: free disk less (peak x views) must stay over the reserve, or the session is not started.
cd /home/user/workspace/dte; W=out/work/king1; T=$1; V=$2; PEAK=${3:-100}; RES=${4:-1500}
N=$(echo $V | tr ',' '\n' | wc -l)
rm -f $W/r25_${T}.done $W/r25_${T}.stop; : > $W/budget_${T}.log
echo $$ > $W/r25_${T}.pid
bash $W/dfwatch.sh $W/disk_${T}.log $W/r25_${T}.stop 1000 $W/r25_${T}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - PEAK * N)) -lt $RES ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak $PEAK MB x $N stills, reserve $RES MB" >> $W/budget_${T}.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started ($V): free $F MB, peak allowed $PEAK MB x $N stills, left at the worst $((F - PEAK * N)) MB (reserve $RES MB)" >> $W/budget_${T}.log; }
if [ -z "$NOCLAY" ] && ok clay; then
cp $W/clay_maps/king_left1_*.png public/assets/gallery/bay1/maps/
python3 pipeline/kings/sync_manifests.py > $W/clay_sync_$T.log 2>&1
sed -i "s/tune: KingSurfaceTune = kingTuneForSlot('left_1'),/tune: KingSurfaceTune = KING_TUNE_DEFAULT,/" src/world/gallery/kings/surface.ts
grep -c "tune: KingSurfaceTune = KING_TUNE_DEFAULT," src/world/gallery/kings/surface.ts > $W/clay_tune_$T.log
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
rm -rf dist && npm run build > $W/build_clay_$T.log 2>&1; echo "build exit $?" >>$W/build_clay_$T.log
node $W/front.mjs --name k1_${T}_clay --tier film --views $V > $W/still_clay_${T}.log 2>&1
git status --short > $W/clay_status_$T.log
git checkout -- public/assets src/world/gallery/kings/surface.ts
echo "$(TZ=America/Boise date +%T) clay ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_${T}.log
fi
if [ -z "$NOGOLD" ] && ok gold; then
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
rm -rf dist && npm run build >$W/build_$T.log 2>&1; echo "build exit $?" >>$W/build_$T.log
node $W/front.mjs --name k1_${T} --tier film --views $V > $W/still_${T}.log 2>&1
echo "$(TZ=America/Boise date +%T) gold ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_${T}.log
fi
touch $W/r25_${T}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/final_status_$T.log
git rev-parse HEAD > $W/r25_${T}.done
