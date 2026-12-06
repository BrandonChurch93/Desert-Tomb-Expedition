#!/bin/bash
# r28play.sh: round 28's last render job, started when r28seq.sh has ended (one job at a time). The cost at the lighter tier a player's machine draws
# ('preview'; the tiers are rough, preview, film): the same walk, 6 frames, W (dist as r28seq.sh left it) and then C (the installed king, built again by this
# same tree before main is merged). Seconds a frame are read from the logs' last column.
cd /home/user/workspace/dte; W=out/work/king1; B=public/assets/gallery/bay1
while [ ! -f $W/r28_r28seq.done ]; do sleep 1; done
ok() { F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $((F - $2)) -lt 1050 ]; then echo "$(TZ=America/Boise date +%T) $1 NOT STARTED: free $F MB, peak $2 MB, reserve 1050 MB" >> $W/budget_r28.log; return 1; fi
  echo "$(TZ=America/Boise date +%T) $1 started: free $F MB, peak allowed $2 MB, left at the worst $((F - $2)) MB (reserve 1050 MB)" >> $W/budget_r28.log; }
done_() { echo "$(TZ=America/Boise date +%T) $1 ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r28.log; }
pw() { ok "preview walk $1 (6 frames)" 12 && { node $W/walk28.mjs --name k1_r28p_$1 --tier preview --n 6 > $W/r28_pwalk_$1.log 2>&1; done_ "preview walk $1"; }; }
pw W
git checkout -- public/assets; sha256sum $B/king_left1.glb > $W/r28_state_Cplay.sha
rm -rf dist && npm run build > $W/r28_build_Cplay.log 2>&1; echo "build exit $?" >> $W/r28_build_Cplay.log
pw C
git status --short > $W/r28_final_status_play.log
touch $W/r28_play.done
