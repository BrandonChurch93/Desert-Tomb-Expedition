#!/bin/bash
# r29chain2.sh: round 29's second render queue (as r29chain.sh, with the job "eye": one frame from the walker's eye height, eye29.mjs), one job at a time. It reads out/work/king1/r29_queue2.txt line by line ("<state> <glb>"; "END" ends it) and waits
# for the next line. For each state: the trial glb is put in place, manifests synced, dist built, then at film tier the gallery camera still, the whole
# figure at T-D's framing and the 20-frame walk under the engine's own flicker (walk28.mjs, the same path, lens and clock as round 28's C and W);
# then public/assets is restored. Original finish and maps in every state. Reserve this round: 900 MB (a job is refused if free - its peak < 900).
cd /home/user/workspace/dte; W=out/work/king1; Z=r29chain2; B=public/assets/gallery/bay1; RES=900
rm -f $W/r29_${Z}.done $W/r29_${Z}.stop; echo $$ > $W/r29_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r29_${Z}.stop 800 $W/r29_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - $2)) -lt $RES ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak $2 MB, reserve $RES MB" >> $W/budget_r29.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed $2 MB, left at the worst $((F - $2)) MB (reserve $RES MB)" >> $W/budget_r29.log; }
done_() { echo "$(TZ=America/Boise date +%T) $1 ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r29.log; }
n=0
while true; do
  L=$(sed -n "$((n+1))p" $W/r29_queue2.txt 2>/dev/null)
  if [ -z "$L" ]; then sleep 2; continue; fi
  n=$((n+1)); [ "$L" = END ] && break
  set -- $L; M=$1; G=$2; JOBS=${3:-look,front,walk,eye}
  cp $G $B/king_left1.glb; sha256sum $B/king_left1.glb $B/maps/king_left1_*.png > $W/r29_state_$M.sha
  python3 pipeline/kings/sync_manifests.py > $W/r29_sync_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  rm -rf dist && npm run build > $W/r29_build_$M.log 2>&1; echo "build exit $?" >> $W/r29_build_$M.log
  case ,$JOBS, in *,look,*) ok "look $M" 15 && { node tools/still.mjs --view gallery.look --tier film --name k1_r29_${M}_look > $W/r29_look_$M.log 2>&1; done_ "look $M"; }; touch $W/r29_look_$M.done;; esac
  case ,$JOBS, in *,front,*) ok "still $M (front)" 30 && { node $W/front.mjs --name k1_r29_$M --tier film --views front > $W/r29_still_${M}_front.log 2>&1; done_ "still $M (front)"; }; touch $W/r29_front_$M.done;; esac
  case ,$JOBS, in *,walk,*) ok "walk $M" 45 && { node $W/walk28.mjs --name k1_r29w_$M --tier film --n 20 > $W/r29_walk_$M.log 2>&1; done_ "walk $M"; };; esac
  case ,$JOBS, in *,eye,*) ok "eye $M" 5 && { node $W/eye29.mjs --name k1_r29e_$M --tier film > $W/r29_eye_$M.log 2>&1; done_ "eye $M"; };; esac
  git checkout -- public/assets; touch $W/r29_$M.done
done
touch $W/r29_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r29_final_status_$Z.log
git rev-parse HEAD > $W/r29_${Z}.done
