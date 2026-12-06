#!/bin/bash
# final28.sh: after every render job has ended: main fetched alone and merged (no rebase), dist built from the merged tree with the installed king, then the gates.
cd /home/user/workspace/dte; W=out/work/king1
timeout 120 git -c gc.auto=0 fetch -q origin main 2>&1 | tail -1
if ! git merge-base --is-ancestor origin/main HEAD; then git -c gc.auto=0 merge --no-edit -q origin/main -m "Merge remote-tracking branch 'origin/main' into agent/king1-round28

Co-authored-by: Perplexity <noreply@perplexity.ai>" > $W/r28_merge_final.log 2>&1; echo "merge exit $? main $(git rev-parse --short=8 origin/main) head $(git rev-parse --short=8 HEAD) $(TZ=America/Boise date +%T)" >> $W/r28_merge_final.log; fi
rm -rf dist && npm run build > $W/r28_build_final.log 2>&1; echo "build exit $?" >> $W/r28_build_final.log
bash $W/gates28.sh
