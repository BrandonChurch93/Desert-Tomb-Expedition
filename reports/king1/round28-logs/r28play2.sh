#!/bin/bash
# r28play2.sh: the preview-tier walk of W drawn again, this time with W's glb in place while it is drawn. (r28play.sh's first walk was drawn after public/assets
# had been restored: the session saw the build inputs changed and built C again, so that walk is a second C, kept as k1_r28p_C2: it gives the noise.)
cd /home/user/workspace/dte; W=out/work/king1; B=public/assets/gallery/bay1
F=$(df -m --output=avail / | tail -1 | tr -d ' '); [ $((F - 12)) -lt 1050 ] && { echo "$(TZ=America/Boise date +%T) preview walk W NOT STARTED: free $F MB" >> $W/budget_r28.log; exit 1; }
echo "$(TZ=America/Boise date +%T) preview walk W (6 frames, W in place) started: free $F MB, peak allowed 12 MB, left at the worst $((F - 12)) MB (reserve 1050 MB)" >> $W/budget_r28.log
cp $W/shape28/W/king_left1.glb $B/king_left1.glb; python3 pipeline/kings/sync_manifests.py > $W/r28_sync_Wplay.log 2>&1; find pipeline -name __pycache__ -exec rm -rf {} + 2>/dev/null
rm -rf dist && npm run build > $W/r28_build_Wplay.log 2>&1
node $W/walk28.mjs --name k1_r28p_W --tier preview --n 6 > $W/r28_pwalk_W.log 2>&1
git checkout -- public/assets
echo "$(TZ=America/Boise date +%T) preview walk W ended: free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" >> $W/budget_r28.log
git status --short > $W/r28_final_status_play2.log; touch $W/r28_play2.done
