#!/bin/bash
# r27chain2.sh: round 27, after state S: C (untouched) only where round 26 has no still (profile, gold and clay) plus the head camera in gold as a same-build check
# against round 26's still (MEASURED before this was written: round 26's untouched head still and this round's S head still differ by over 4 levels only at the mouth),
# then SS (shape + satin sheet): head, three-quarter, profile, gallery camera. Same budget rule as r27chain.sh (15 MB a still, reserve 1300 MB, watcher stop 1000 MB).
cd /home/user/workspace/dte; W=out/work/king1; Z=r27chain; B=public/assets/gallery/bay1
rm -f $W/r27_${Z}.done $W/r27_${Z}.stop; echo $$ > $W/r27_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}2.log $W/r27_${Z}.stop 1000 $W/r27_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - 15 * $2)) -lt 1300 ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak 15 MB x $2 stills, reserve 1300 MB" >> $W/budget_r27.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed 15 MB x $2 stills, left at the worst $((F - 15 * $2)) MB (reserve 1300 MB)" >> $W/budget_r27.log; }
if ok C 5; then
  python3 pipeline/kings/sync_manifests.py > $W/r27_sync_C.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  sha256sum $B/king_left1.glb $B/maps/king_left1_*.png > $W/r27_state_C.sha
  rm -rf dist && npm run build > $W/r27_build_C.log 2>&1; echo "build exit $?" >> $W/r27_build_C.log
  node $W/front.mjs --name k1_r27_C --tier film --views headside,head > $W/r27_still_C.log 2>&1
  cp $W/clay_maps/king_left1_*.png $B/maps/ && python3 pipeline/kings/sync_manifests.py > $W/r27_syncclay_C.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  rm -rf dist && npm run build > $W/r27_buildclay_C.log 2>&1; echo "build exit $?" >> $W/r27_buildclay_C.log
  node $W/front.mjs --name k1_r27_C_clay --tier film --views head,head34,headside > $W/r27_stillclay_C.log 2>&1
  git status --short > $W/r27_status_C.log
  git checkout -- public/assets src/world/gallery/kings/surface.ts
  echo "$(TZ=America/Boise date +%T) C ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r27.log
  touch $W/r27_state_C.done
fi
if ok SS 4; then
  cp $W/shape27/S/king_left1.glb $B/king_left1.glb; cp $W/shape27/SS/king_left1_orm.png $B/maps/
  python3 pipeline/kings/sync_manifests.py > $W/r27_sync_SS.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  sha256sum $B/king_left1.glb $B/maps/king_left1_*.png > $W/r27_state_SS.sha
  rm -rf dist && npm run build > $W/r27_build_SS.log 2>&1; echo "build exit $?" >> $W/r27_build_SS.log
  node tools/still.mjs --view gallery.look --tier film --name k1_r27_SS_look > $W/r27_look_SS.log 2>&1
  node $W/front.mjs --name k1_r27_SS --tier film --views head,head34,headside > $W/r27_still_SS.log 2>&1
  git status --short > $W/r27_status_SS.log
  git checkout -- public/assets src/world/gallery/kings/surface.ts
  echo "$(TZ=America/Boise date +%T) SS ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r27.log
  touch $W/r27_state_SS.done
fi
touch $W/r27_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r27_final_status_$Z.log
git rev-parse HEAD > $W/r27_${Z}.done
