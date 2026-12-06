#!/bin/bash
# r26lookclay.sh: the engine's own clay view of the same gallery camera ('gallery.look.clay'), installed maps, film tier, one still, by the shared still tool.
# Budget: free disk less 25 MB must stay at or over 1500 MB, or it is not started.
cd /home/user/workspace/dte; W=out/work/king1; Z=r26lookclay
rm -f $W/r25_${Z}.done $W/r25_${Z}.stop; echo $$ > $W/r25_${Z}.pid
F=$(df -m --output=avail / | tail -1 | tr -d ' ')
if [ $((F - 25)) -lt 1500 ]; then echo "$(TZ=America/Boise date +%T) look clay NOT STARTED: free $F MB, peak 25 MB x 1 still, reserve 1500 MB" >> $W/budget_r26g.log; echo notstarted > $W/r25_${Z}.done; exit 0; fi
echo "$(TZ=America/Boise date +%T) look clay started: free $F MB, peak allowed 25 MB x 1 still, left at the worst $((F - 25)) MB (reserve 1500 MB)" >> $W/budget_r26g.log
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r25_${Z}.stop 1000 $W/r25_${Z}.pid &
rm -rf dist && npm run build > $W/build_g_clay.log 2>&1; echo "build exit $?" >> $W/build_g_clay.log
node tools/still.mjs --view gallery.look.clay --tier film --name k1_r26g_original_look_clay > $W/still_g_clay.log 2>&1
echo "$(TZ=America/Boise date +%T) look clay ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r26g.log
touch $W/r25_${Z}.stop; sleep 2
git status --short > $W/final_status_$Z.log
git rev-parse HEAD > $W/r25_${Z}.done
