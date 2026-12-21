#!/bin/bash
# r26chain.sh: round 26, one job at a time, after the original's session (r26o) has ended:
# 1) the independent trial (probe26.mjs) on the installed state's own build: one film still of the engine's close view + the dump of what the page loaded;
# 2) the selective satin candidate(s) named in $1 (folders under out/work/king1/satin26/): maps swapped in, fresh build, film stills of the views in $2 from the fixed cameras, my files put back by git checkout.
# Before each step: free disk less (40 MB x stills) must stay over 1500 MB (measured in round 25: a session's dip was at most about 25 MB a still, build included), or the step is not started.
cd /home/user/workspace/dte; W=out/work/king1; MODES=${1:-S45}; V=${2:-head,head34,front}; Z=${3:-r26chain}; T=r26s; NV=$(echo $V | tr "," "\n" | wc -l)
while [ ! -f $W/r25_r26o.done ]; do sleep 2; done
rm -f $W/r25_${Z}.done $W/r25_${Z}.stop
echo $$ > $W/r25_${Z}.pid
bash $W/dfwatch.sh $W/disk_${Z}.log $W/r25_${Z}.stop 1000 $W/r25_${Z}.pid &
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - 40 * $2)) -lt 1500 ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak 40 MB x $2 stills, reserve 1500 MB" >> $W/budget_${T}.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed 40 MB x $2 stills, left at the worst $((F - 40 * $2)) MB (reserve 1500 MB)" >> $W/budget_${T}.log; }
if [ -z "$NOPROBE" ] && ok probe 1; then
git status --short > $W/probe_status_before.log
node $W/probe26.mjs --name k1_r26p --tier film > $W/still_probe26.log 2>&1
echo "$(TZ=America/Boise date +%T) probe ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_${T}.log
touch $W/r26_probe.done
fi
for M in $MODES; do
if ok $M $NV; then
cp $W/satin26/$M/king_left1_*.png public/assets/gallery/bay1/maps/ && python3 pipeline/kings/sync_manifests.py > $W/s_sync_$M.log 2>&1
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
rm -rf dist && npm run build > $W/build_s_$M.log 2>&1; echo "build exit $?" >> $W/build_s_$M.log
node $W/front.mjs --name k1_${T}_$M --tier film --views $V > $W/still_s_$M.log 2>&1
git status --short > $W/s_status_$M.log
git checkout -- public/assets src/world/gallery/kings/surface.ts
echo "$(TZ=America/Boise date +%T) $M ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_${T}.log
fi
done
touch $W/r25_${Z}.stop; sleep 2
find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
git status --short > $W/final_status_$Z.log
git rev-parse HEAD > $W/r25_${Z}.done
