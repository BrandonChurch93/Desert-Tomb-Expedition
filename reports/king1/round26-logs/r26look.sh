#!/bin/bash
# r26look.sh: round 26, the engine's own gallery camera ('gallery.look', world/layout.json's look-sample camera) by the shared still tool, film tier:
# once on the installed (original) maps, once with the candidate's maps swapped in; my files put back by git checkout. One render at a time.
# Budget: 25 MB a still (the largest dip per still measured in rounds 25 and 26, build included); free disk less 25 MB x 2 must stay at or over 1500 MB, or nothing is started.
cd /home/user/workspace/dte; W=out/work/king1; Z=r26look; M=${1:-S45}
rm -f $W/r25_${Z}.done $W/r25_${Z}.stop; echo $$ > $W/r25_${Z}.pid
F=$(df -m --output=avail / | tail -1 | tr -d ' ')
if [ $((F - 50)) -lt 1500 ]; then echo "$(TZ=America/Boise date +%T) look NOT STARTED: free $F MB, peak 25 MB x 2 stills, reserve 1500 MB" >> $W/budget_r26g.log; echo notstarted > $W/r25_${Z}.done; exit 0; fi
echo "$(TZ=America/Boise date +%T) look started: free $F MB, peak allowed 25 MB x 2 stills, left at the worst $((F - 50)) MB (reserve 1500 MB)" >> $W/budget_r26g.log
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r25_${Z}.stop 1000 $W/r25_${Z}.pid &
git status --short > $W/g_status_before.log
rm -rf dist && npm run build > $W/build_g_orig.log 2>&1; echo "build exit $?" >> $W/build_g_orig.log
node tools/still.mjs --view gallery.look --tier film --name k1_r26g_original_look > $W/still_g_orig.log 2>&1
echo "$(TZ=America/Boise date +%T) original ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r26g.log
cp $W/satin26/$M/king_left1_*.png public/assets/gallery/bay1/maps/ && python3 pipeline/kings/sync_manifests.py > $W/g_sync_$M.log 2>&1
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
rm -rf dist && npm run build > $W/build_g_$M.log 2>&1; echo "build exit $?" >> $W/build_g_$M.log
node tools/still.mjs --view gallery.look --tier film --name k1_r26g_${M}_look > $W/still_g_$M.log 2>&1
git status --short > $W/g_status_$M.log
git checkout -- public/assets src/world/gallery/kings/surface.ts
echo "$(TZ=America/Boise date +%T) $M ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r26g.log
touch $W/r25_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/final_status_$Z.log
git rev-parse HEAD > $W/r25_${Z}.done
