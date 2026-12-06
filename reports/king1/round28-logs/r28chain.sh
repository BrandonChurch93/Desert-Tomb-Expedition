#!/bin/bash
# r28chain.sh: round 28, one job at a time. States: C = the installed king (control), S = round 27's lower-lip trial, U = S with the upper lip's rim eased (round 28).
# Original finish in every state (the installed maps; no satin). Stills at film tier: the engine's gallery camera (tools/still.mjs gallery.look), the head camera
# (front.mjs); the walk under flicker (walk28.mjs, 20 frames of 1360 x 765). The working tree's public/assets is put back by git checkout after each state.
# Budget: 15 MB a still, 45 MB a walk; free disk less the peak must stay at or over 1050 MB, or the step is not started. Watcher stops under 900 MB.
cd /home/user/workspace/dte; W=out/work/king1; Z=r28chain; B=public/assets/gallery/bay1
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
head_() { ok "head $1 ($2)" 30 && { node $W/front.mjs --name k1_r28_$1 --tier film --views $2 > $W/r28_still_$1.log 2>&1; done_ "head $1"; }; }
walk() { ok "walk $1" 45 && { node $W/walk28.mjs --name k1_r28w_$1 --tier film --n 20 > $W/r28_walk_$1.log 2>&1; done_ "walk $1"; }; }
state C ""; look C; back lookC
state U $W/shape28/U/king_left1.glb; look U; head_ U head; touch $W/r28_stillsU.done; walk U; back U
state S $W/shape27/S/king_left1.glb; walk S; [ -f $W/r28_want_S_stills ] && { look S; head_ S head; }; back S
state C ""; walk C; [ -f $W/r28_want_C_head ] && head_ C head; back C
touch $W/r28_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r28_final_status_$Z.log
git rev-parse HEAD > $W/r28_${Z}.done
