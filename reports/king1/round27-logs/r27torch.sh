#!/bin/bash
# r27torch.sh "<states>": round 27, the short moving torch pass (torch27.mjs), one state at a time, after r27chain has ended. 17 frames of 1360 x 765 a state.
# Budget: 30 MB a state (17 small frames of about 1 MB + the build); free disk less 30 MB must stay at or over 1300 MB, or the state is not started. Watcher stops under 1000 MB.
cd /home/user/workspace/dte; W=out/work/king1; Z=r27torch; B=public/assets/gallery/bay1
while [ ! -f $W/r27_r27chain.done ]; do sleep 2; done
rm -f $W/r27_${Z}.done $W/r27_${Z}.stop; echo $$ > $W/r27_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r27_${Z}.stop 1000 $W/r27_${Z}.pid &
for M in $1; do
  F=$(df -m --output=avail / | tail -1 | tr -d ' ')
  if [ $((F - 30)) -lt 1300 ]; then echo "$(TZ=America/Boise date +%T) torch $M NOT STARTED: free $F MB, peak 30 MB, reserve 1300 MB" >> $W/budget_r27.log; continue; fi
  echo "$(TZ=America/Boise date +%T) torch $M started: free $F MB, peak allowed 30 MB, left at the worst $((F - 30)) MB (reserve 1300 MB)" >> $W/budget_r27.log
  [ $M != C ] && cp $W/shape27/S/king_left1.glb $B/king_left1.glb
  [ $M = SS ] && cp $W/shape27/SS/king_left1_orm.png $B/maps/
  python3 pipeline/kings/sync_manifests.py > $W/r27_tsync_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  rm -rf dist && npm run build > $W/r27_tbuild_$M.log 2>&1; echo "build exit $?" >> $W/r27_tbuild_$M.log
  node $W/torch27.mjs --name k1_r27t_$M --tier film --n ${N:-17} > $W/r27_torch_$M.log 2>&1
  git checkout -- public/assets src/world/gallery/kings/surface.ts
  echo "$(TZ=America/Boise date +%T) torch $M ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r27.log
  touch $W/r27_torch_$M.done
done
touch $W/r27_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r27_final_status_$Z.log
git rev-parse HEAD > $W/r27_${Z}.done
