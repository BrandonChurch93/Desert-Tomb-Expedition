#!/bin/bash
# r34chain.sh: round 34's render queue, ONE render process at a time (r33chain2.sh, with these differences): the trial states and the stills live in memory (/dev/shm/k1r34), not on disk;
# a job is refused unless free disk - its counted disk need >= 600 MB (need = what the trial's four files add over the installed ones in public/, plus 8 MB; dist/ is in memory);
# the watcher stops the queue under 600 MB free. Queue: out/work/king1/r34_queue.txt, lines "<state> <views>", "END" ends. Nothing is installed; public/assets is restored from git after each state.
cd /home/user/workspace/dte; W=out/work/king1; T=/dev/shm/k1r34; B=public/assets/gallery/bay1; RES=600
trap 'git -c gc.auto=0 checkout -- public/assets; touch $T/chain.stop; exit 1' TERM INT
rm -f $T/chain.done $T/chain.stop; echo $$ > $T/chain.pid
# dist/ in memory for the tests (second slip, 11:02:39): the build's output is remade by every job; at the round's end the link is removed and dist/ is built on disk again
if [ ! -L dist ]; then rm -rf dist; mkdir -p $T/dist; ln -s $T/dist dist; fi
bash $W/dfwatch.sh $W/disk_r34.log $T/chain.stop 600 $T/chain.pid &
n=0
while true; do
  L=$(sed -n "$((n+1))p" $W/r34_queue.txt 2>/dev/null)
  if [ -z "$L" ]; then sleep 2; continue; fi
  n=$((n+1)); [ "$L" = END ] && break
  set -- $L; M=$1; V=$2; S=$T/states/$M
  while [ ! -e $S/state.json ]; do sleep 1; done
  ADD=0; for f in king_left1.glb:king_left1.glb king_left1_albedo.png:maps/king_left1_albedo.png king_left1_normal.png:maps/king_left1_normal.png king_left1_orm.png:maps/king_left1_orm.png; do
    a=$(stat -L -c %s $S/${f%%:*}); b=$(stat -c %s $B/${f##*:}); ADD=$((ADD + a - b)); done
  NEED=$(( ADD / 1048576 + 8 )); [ $NEED -lt 1 ] && NEED=1; F=$(df -m --output=avail / | tail -1 | tr -d ' ')
  if [ $((F - NEED)) -lt $RES ]; then echo "$(TZ=America/Boise date +%T) $M NOT STARTED: free $F MB, need $NEED MB (trial adds $ADD bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), reserve $RES MB" >> $W/budget_r34.log; touch $T/$M.refused; continue; fi
  echo "$(TZ=America/Boise date +%T) $M started: free $F MB, need $NEED MB (trial adds $ADD bytes in public/, dist/ is in memory, 7 MB for the browser's temporary files), left at the worst $((F - NEED)) MB (reserve $RES MB)" >> $W/budget_r34.log
  cp $S/king_left1.glb $B/king_left1.glb; cp $S/king_left1_albedo.png $S/king_left1_normal.png $S/king_left1_orm.png $B/maps/
  sha256sum $B/king_left1.glb $B/maps/king_left1_*.png > $T/logs/state_$M.sha
  python3 pipeline/kings/sync_manifests.py > $T/logs/sync_$M.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
  npm run build > $T/logs/build_$M.log 2>&1; echo "build exit $?" >> $T/logs/build_$M.log
  node $W/cams34.mjs --name k1_r34_$M --tier film --views $V > $T/logs/views_$M.log 2>&1; echo "views exit $?" >> $T/logs/views_$M.log
  git -c gc.auto=0 checkout -- public/assets; touch $T/$M.done
  echo "$(TZ=America/Boise date +%T) $M ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r34.log
done
touch $T/chain.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $T/logs/final_status.log
git rev-parse HEAD > $T/chain.done
