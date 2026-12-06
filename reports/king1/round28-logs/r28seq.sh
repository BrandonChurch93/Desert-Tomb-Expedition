#!/bin/bash
# r28seq.sh: round 28's second part, started when r28chain.sh has ended (one job at a time). State W = the installed king C with the fists shorter along
# their rods (fists_king1.py, a separate glb; the lips are C's: the lip trials are NOT mixed in). Original finish. Control: C drawn by this same tree.
# Stills at film tier: C's whole figure at T-D's framing (from the chain's last build, which is C); then W: gallery camera, whole figure, head; then the walk.
cd /home/user/workspace/dte; W=out/work/king1; Z=r28seq; B=public/assets/gallery/bay1
while [ ! -f $W/r28_r28chain.done ]; do sleep 1; done
rm -f $W/r28_${Z}.done $W/r28_${Z}.stop; echo $$ > $W/r28_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r28_${Z}.stop 900 $W/r28_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - $2)) -lt 1050 ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak $2 MB, reserve 1050 MB" >> $W/budget_r28.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed $2 MB, left at the worst $((F - $2)) MB (reserve 1050 MB)" >> $W/budget_r28.log; }
done_() { echo "$(TZ=America/Boise date +%T) $1 ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r28.log; }
state() { M=$1; G=$2
  [ -n "$G" ] && cp $G $B/king_left1.glb
  sha256sum $B/king_left1.glb $B/maps/king_left1_*.png > $W/r28_state_$M.sha
  python3 pipeline/kings/sync_manifests.py > $W/r28_sync_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  rm -rf dist && npm run build > $W/r28_build_$M.log 2>&1; echo "build exit $?" >> $W/r28_build_$M.log; }
back() { git checkout -- public/assets; touch $W/r28_$1.done; }
look() { ok "look $1" 15 && { node tools/still.mjs --view gallery.look --tier film --name k1_r28_$1_look > $W/r28_look_$1.log 2>&1; done_ "look $1"; }; }
head_() { ok "still $1 ($2)" 30 && { node $W/front.mjs --name k1_r28_$1 --tier film --views $2 > $W/r28_still_$1_$2.log 2>&1; done_ "still $1 ($2)"; }; }
walk() { ok "walk $1" 45 && { node $W/walk28.mjs --name k1_r28w_$1 --tier film --n 20 > $W/r28_walk_$1.log 2>&1; done_ "walk $1"; }; }
head_ C front; touch $W/r28_frontC.done
state W $W/shape28/W/king_left1.glb; look W; touch $W/r28_lookW.done; head_ W front; head_ W head; touch $W/r28_stillsW.done; walk W; back W
touch $W/r28_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r28_final_status_$Z.log
git rev-parse HEAD > $W/r28_${Z}.done
