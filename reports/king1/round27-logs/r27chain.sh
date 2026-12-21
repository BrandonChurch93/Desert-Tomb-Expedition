#!/bin/bash
# r27chain.sh "<states>": round 27, one render job at a time. States: C (untouched, installed), S (shape trial glb, installed maps), SS (shape trial glb + satin 0.45 sheet made on it).
# Per state: files swapped into public/assets/gallery/bay1, manifests synced, fresh build; gold stills head, head34 (three-quarter), headside (profile) from the fixed
# cameras (front.mjs) and the engine's own gallery camera ('gallery.look', tools/still.mjs); for C and S also the engine's clay view of that camera and, on a second
# build with the grey maps, the three fixed cameras in clay. My files are put back by git checkout after each state. Nothing is installed.
# Budget: 15 MB a still (round 26 measured 11 to 15 MB a still, build included); free disk less 15 MB x the state's stills must stay at or over 1300 MB (this round's reserve), or the state is not started.
# The watcher stops the job if free disk falls under 1000 MB.
cd /home/user/workspace/dte; W=out/work/king1; Z=${2:-r27chain}; V=head,head34,headside; B=public/assets/gallery/bay1
rm -f $W/r27_${Z}.done $W/r27_${Z}.stop; echo $$ > $W/r27_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r27_${Z}.stop 1000 $W/r27_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - 15 * $2)) -lt 1300 ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak 15 MB x $2 stills, reserve 1300 MB" >> $W/budget_r27.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed 15 MB x $2 stills, left at the worst $((F - 15 * $2)) MB (reserve 1300 MB)" >> $W/budget_r27.log; }
for M in $1; do
  NS=8; [ $M = SS ] && NS=4
  if ok $M $NS; then
    [ $M != C ] && cp $W/shape27/S/king_left1.glb $B/king_left1.glb
    [ $M = SS ] && cp $W/shape27/SS/king_left1_orm.png $B/maps/
    python3 pipeline/kings/sync_manifests.py > $W/r27_sync_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
    sha256sum $B/king_left1.glb $B/maps/king_left1_*.png > $W/r27_state_$M.sha
    rm -rf dist && npm run build > $W/r27_build_$M.log 2>&1; echo "build exit $?" >> $W/r27_build_$M.log
    node $W/front.mjs --name k1_r27_$M --tier film --views $V > $W/r27_still_$M.log 2>&1
    node tools/still.mjs --view gallery.look --tier film --name k1_r27_${M}_look > $W/r27_look_$M.log 2>&1
    if [ $M != SS ]; then
      node tools/still.mjs --view gallery.look.clay --tier film --name k1_r27_${M}_look_clay > $W/r27_lookclay_$M.log 2>&1
      cp $W/clay_maps/king_left1_*.png $B/maps/ && python3 pipeline/kings/sync_manifests.py > $W/r27_syncclay_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
      rm -rf dist && npm run build > $W/r27_buildclay_$M.log 2>&1; echo "build exit $?" >> $W/r27_buildclay_$M.log
      node $W/front.mjs --name k1_r27_${M}_clay --tier film --views $V > $W/r27_stillclay_$M.log 2>&1
    fi
    git status --short > $W/r27_status_$M.log
    git checkout -- public/assets src/world/gallery/kings/surface.ts
    echo "$(TZ=America/Boise date +%T) $M ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r27.log
    touch $W/r27_state_$M.done
  fi
done
touch $W/r27_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r27_final_status_$Z.log
git rev-parse HEAD > $W/r27_${Z}.done
