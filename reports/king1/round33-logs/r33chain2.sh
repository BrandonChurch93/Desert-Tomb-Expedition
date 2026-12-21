#!/bin/bash
# r33chain2.sh (r33chain.sh with its own queue file r33_queue2.txt, for the light test after the first queue ended): round 33's render queue, one job at a time (round 32's, with cams33.mjs's unforced views p1,p2,t1,t2). It reads out/work/king1/r33_queue2.txt line by line
# ("<state> <glb> <maps folder or -> <views>"; "END" ends it). For each state: the trial glb (and maps) put in place, manifests synced, dist built, the views drawn at film tier,
# then public/assets restored from git. Nothing is installed. Reserve 600 MB (a job is refused if free - its counted peak < 600; 2 MB a still + 2); the watcher stops the queue under 500.
cd /home/user/workspace/dte; W=out/work/king1; Z=q2; B=public/assets/gallery/bay1; RES=600
rm -f $W/r33_${Z}.done $W/r33_${Z}.stop; echo $$ > $W/r33_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r33_${Z}.stop 500 $W/r33_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - $2)) -lt $RES ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak $2 MB, reserve $RES MB" >> $W/budget_r33.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed $2 MB, left at the worst $((F - $2)) MB (reserve $RES MB)" >> $W/budget_r33.log; }
done_() { echo "$(TZ=America/Boise date +%T) $1 ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r33.log; }
n=0
while true; do
  L=$(sed -n "$((n+1))p" $W/r33_queue2.txt 2>/dev/null)
  if [ -z "$L" ]; then sleep 2; continue; fi
  n=$((n+1)); [ "$L" = END ] && break
  set -- $L; M=$1; G=$2; MAPS=$3; V=$4
  cp $G $B/king_left1.glb; [ "$MAPS" != "-" ] && cp $MAPS/king_left1_albedo.png $MAPS/king_left1_normal.png $MAPS/king_left1_orm.png $B/maps/
  sha256sum $B/king_left1.glb $B/maps/king_left1_*.png > $W/r33_state_$M.sha
  python3 pipeline/kings/sync_manifests.py > $W/r33_sync_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  rm -rf dist && npm run build > $W/r33_build_$M.log 2>&1; echo "build exit $?" >> $W/r33_build_$M.log
  NV=$(echo $V | tr ',' '\n' | wc -l); PK=$((NV * 2 + 2))
  ok "views $M ($V)" $PK && { node $W/cams33.mjs --name k1_r33_$M --tier film --views $V > $W/r33_views_$M.log 2>&1; done_ "views $M ($V)"; }
  git checkout -- public/assets; touch $W/r33_$M.done
done
touch $W/r33_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r33_final_status_$Z.log
git rev-parse HEAD > $W/r33_${Z}.done
