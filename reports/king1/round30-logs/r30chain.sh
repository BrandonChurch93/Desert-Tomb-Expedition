#!/bin/bash
# r30chain.sh: round 30's render queue, one job at a time. It reads out/work/king1/r30_queue.txt line by line
# ("<state> <glb> <maps folder or -> <views of cams30.mjs, or walk20 for the 20-frame walk>"; "END" ends it) and waits for the next line.
# For each state: the trial glb (and, if a folder is given, the three trial maps) put in place, manifests synced, dist built, the views drawn at film tier,
# then public/assets restored from git. Nothing is installed. Reserve 750 MB (a job is refused if free - its peak < 750); the watcher stops the queue under 650.
cd /home/user/workspace/dte; W=out/work/king1; Z=r30chain; B=public/assets/gallery/bay1; RES=750
rm -f $W/r30_${Z}.done $W/r30_${Z}.stop; echo $$ > $W/r30_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r30_${Z}.stop 650 $W/r30_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - $2)) -lt $RES ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak $2 MB, reserve $RES MB" >> $W/budget_r30.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed $2 MB, left at the worst $((F - $2)) MB (reserve $RES MB)" >> $W/budget_r30.log; }
done_() { echo "$(TZ=America/Boise date +%T) $1 ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r30.log; }
n=0
while true; do
  L=$(sed -n "$((n+1))p" $W/r30_queue.txt 2>/dev/null)
  if [ -z "$L" ]; then sleep 2; continue; fi
  n=$((n+1)); [ "$L" = END ] && break
  set -- $L; M=$1; G=$2; MAPS=$3; V=$4
  cp $G $B/king_left1.glb; [ "$MAPS" != "-" ] && cp $MAPS/king_left1_albedo.png $MAPS/king_left1_normal.png $MAPS/king_left1_orm.png $B/maps/
  sha256sum $B/king_left1.glb $B/maps/king_left1_*.png > $W/r30_state_$M.sha
  python3 pipeline/kings/sync_manifests.py > $W/r30_sync_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  rm -rf dist && npm run build > $W/r30_build_$M.log 2>&1; echo "build exit $?" >> $W/r30_build_$M.log
  if [ "$V" = walk20 ]; then ok "walk $M" 45 && { node $W/walk28.mjs --name k1_r30w_$M --tier film --n 20 > $W/r30_walk_$M.log 2>&1; done_ "walk $M"; }
  else PK=0; case ,$V, in *,walk,*) PK=$((PK+3));; esac; case ,$V, in *,close,*) PK=$((PK+8));; esac; case ,$V, in *,front,*) PK=$((PK+8));; esac
    ok "views $M ($V)" $PK && { node $W/cams30.mjs --name k1_r30_$M --tier film --views $V > $W/r30_views_$M.log 2>&1; done_ "views $M ($V)"; }; fi
  git checkout -- public/assets; touch $W/r30_$M.done
done
touch $W/r30_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/r30_final_status_$Z.log
git rev-parse HEAD > $W/r30_${Z}.done
