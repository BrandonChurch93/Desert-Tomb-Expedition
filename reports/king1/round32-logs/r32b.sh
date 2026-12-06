#!/bin/bash
# r32b.sh: round 32's second queue (run only after the first has ended; adds passone: ONE frame from where pass frame 09 stands, z -74.975, at the engine's first tick, a cheap in-engine comparison of states in a passing position, NOT a frame of the 18-frame take).
# r32chain.sh: round 32's render queue (round 30's, with a reserve of 600 MB, the watcher's floor 500 MB, and pass18: 18 frames of the walk past the king from z -74.0), one job at a time. It reads out/work/king1/r32_queue.txt line by line
# ("<state> <glb> <maps folder or -> <views of cams30.mjs, or walk20 for the 20-frame walk>"; "END" ends it) and waits for the next line.
# For each state: the trial glb (and, if a folder is given, the three trial maps) put in place, manifests synced, dist built, the views drawn at film tier,
# then public/assets restored from git. Nothing is installed. Reserve 750 MB (a job is refused if free - its peak < 750); the watcher stops the queue under 650.
cd /home/user/workspace/dte; W=out/work/king1; Z=r32b; B=public/assets/gallery/bay1; RES=600
rm -f $W/r32_${Z}.done $W/r32_${Z}.stop; echo $$ > $W/r32_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r32_${Z}.stop 500 $W/r32_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - $2)) -lt $RES ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak $2 MB, reserve $RES MB" >> $W/budget_r32.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed $2 MB, left at the worst $((F - $2)) MB (reserve $RES MB)" >> $W/budget_r32.log; }
done_() { echo "$(TZ=America/Boise date +%T) $1 ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r32.log; }
n=0
while true; do
  L=$(sed -n "$((n+1))p" $W/r32_queue_b.txt 2>/dev/null)
  if [ -z "$L" ]; then sleep 2; continue; fi
  n=$((n+1)); [ "$L" = END ] && break
  set -- $L; M=$1; G=$2; MAPS=$3; V=$4
  cp $G $B/king_left1.glb; [ "$MAPS" != "-" ] && cp $MAPS/king_left1_albedo.png $MAPS/king_left1_normal.png $MAPS/king_left1_orm.png $B/maps/
  sha256sum $B/king_left1.glb $B/maps/king_left1_*.png > $W/r32_state_$M.sha
  python3 pipeline/kings/sync_manifests.py > $W/r32_sync_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  rm -rf dist && npm run build > $W/r32_build_$M.log 2>&1; echo "build exit $?" >> $W/r32_build_$M.log
  if [ "$V" = passone ]; then ok "one pass frame $M" 4 && { node $W/walk32.mjs --name k1_r32q_$M --tier film --n 1 --z0 -74.975 --y -1.85 > $W/r32_pass_$M.log 2>&1; done_ "one pass frame $M"; }
  elif [ "$V" = pass06to17 ]; then ok "pass frames 06 to 17 of the take $M" 34 && { node $W/walk32b.mjs --name k1_r32p_$M --tier film --n 18 --from 6 --z0 -74.0 --y -1.85 > $W/r32_pass_$M.log 2>&1; done_ "pass frames 06 to 17 of the take $M"; }
  elif [ "$V" = pass18 ]; then ok "pass $M" 44 && { node $W/walk32.mjs --name k1_r32p_$M --tier film --n 18 --z0 -74.0 --y -1.85 > $W/r32_pass_$M.log 2>&1; done_ "pass $M"; }
  elif [ "$V" = walk20 ]; then ok "walk $M" 45 && { node $W/walk28.mjs --name k1_r32w_$M --tier film --n 20 > $W/r32_walk_$M.log 2>&1; done_ "walk $M"; }
  else PK=0; case ,$V, in *,walk,*) PK=$((PK+3));; esac; case ,$V, in *,close,*) PK=$((PK+8));; esac; case ,$V, in *,front,*) PK=$((PK+8));; esac
    ok "views $M ($V)" $PK && { node $W/cams30.mjs --name k1_r32_$M --tier film --views $V > $W/r32_views_$M.log 2>&1; done_ "views $M ($V)"; }; fi
  git checkout -- public/assets; touch $W/r32_$M.done
done
touch $W/r32_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r32_final_status_$Z.log
git rev-parse HEAD > $W/r32_${Z}.done
