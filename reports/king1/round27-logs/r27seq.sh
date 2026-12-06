#!/bin/bash
# r27seq.sh: round 27, after r27chain2 has ended, one job at a time: the moving torch pass for C, then S (torch27.mjs, 17 frames of 1360 x 765 each);
# then S in clay at the head and three-quarter cameras as rounds 25 and 26 made clay (grey maps AND the shared default tune, a build-only edit that git checkout puts back),
# so that S can stand beside round 26's clay stills of C (k1_r26o_clay_*); then the torch pass for SS.
# Budget: 30 MB a torch state, 15 MB a still; free disk less the peak must stay at or over 1300 MB, or the step is not started. Watcher stops under 1000 MB.
cd /home/user/workspace/dte; W=out/work/king1; Z=r27seq; B=public/assets/gallery/bay1
while [ ! -f $W/r27_r27chain.done ]; do sleep 2; done
rm -f $W/r27_${Z}.done $W/r27_${Z}.stop; echo $$ > $W/r27_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r27_${Z}.stop 1000 $W/r27_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - $2)) -lt 1300 ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak $2 MB, reserve 1300 MB" >> $W/budget_r27.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed $2 MB, left at the worst $((F - $2)) MB (reserve 1300 MB)" >> $W/budget_r27.log; }
torch() { M=$1
  if ok "torch $M" 30; then
    [ $M != C ] && cp $W/shape27/S/king_left1.glb $B/king_left1.glb
    [ $M = SS ] && cp $W/shape27/SS/king_left1_orm.png $B/maps/
    python3 pipeline/kings/sync_manifests.py > $W/r27_tsync_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
    rm -rf dist && npm run build > $W/r27_tbuild_$M.log 2>&1; echo "build exit $?" >> $W/r27_tbuild_$M.log
    node $W/torch27.mjs --name k1_r27t_$M --tier film --n 17 > $W/r27_torch_$M.log 2>&1
    git checkout -- public/assets src/world/gallery/kings/surface.ts
    echo "$(TZ=America/Boise date +%T) torch $M ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r27.log
    touch $W/r27_torch_$M.done
  fi; }
torch C
torch S
if [ ! -f $W/r27_skip_clayd ] && ok "S clay, default tune, head and three-quarter" 30; then
  cp $W/shape27/S/king_left1.glb $B/king_left1.glb; cp $W/clay_maps/king_left1_*.png $B/maps/
  python3 pipeline/kings/sync_manifests.py > $W/r27_syncclayd.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  sed -i "s/tune: KingSurfaceTune = kingTuneForSlot('left_1'),/tune: KingSurfaceTune = KING_TUNE_DEFAULT,/" src/world/gallery/kings/surface.ts
  grep -c "tune: KingSurfaceTune = KING_TUNE_DEFAULT," src/world/gallery/kings/surface.ts > $W/r27_clayd_tune.log
  rm -rf dist && npm run build > $W/r27_buildclayd.log 2>&1; echo "build exit $?" >> $W/r27_buildclayd.log
  node $W/front.mjs --name k1_r27_Sd_clay --tier film --views head,head34 > $W/r27_stillclayd.log 2>&1
  git checkout -- public/assets src/world/gallery/kings/surface.ts
  echo "$(TZ=America/Boise date +%T) S clay (default tune) ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r27.log
  touch $W/r27_clayd.done
fi
[ ! -f $W/r27_skip_torchSS ] && torch SS
touch $W/r27_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r27_final_status_$Z.log
git rev-parse HEAD > $W/r27_${Z}.done
