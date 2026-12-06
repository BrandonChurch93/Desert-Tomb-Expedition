#!/bin/bash
# gitpush28.sh "<subject>" <path> ...: round 28's work branch push. Stages only the paths given, logs the staged list with sizes, commits (co-author once),
# fetches main alone (a plain fetch of every branch needs more disk than is free) and merges it if it moved, then pushes agent/king1-round28. Never main.
cd /home/user/workspace/dte; W=out/work/king1; MSG="$1"; shift
[ "$(git branch --show-current)" = agent/king1-round28 ] || { echo "wrong branch"; exit 1; }
git add -- "$@" || exit 1
{ echo "== $(TZ=America/Boise date +%T) staged for: $MSG"; git diff --cached --name-status | while read s f; do echo "$s $([ "$s" = D ] && echo 0 || git cat-file -s ":$f") $f"; done; } | tee -a $W/r28_staged.log | tail -n +2 | awk '{n++; b+=$2} END{print n " files, " b " bytes staged"}'
git -c gc.auto=0 commit -q -m "$MSG

Trial only: nothing installed; rows stay stand-in.

Co-authored-by: Perplexity <noreply@perplexity.ai>" || exit 1
timeout 120 git -c gc.auto=0 fetch -q origin main 2>&1 | tail -1
RUN=$(pgrep -f "r28chain|r28seq" | wc -l); TOUCH=$(git diff --name-only HEAD...origin/main -- src public config tools package.json | wc -l)
if ! git merge-base --is-ancestor origin/main HEAD && [ "$RUN" -gt 0 ] && [ "$TOUCH" -gt 0 ]; then
  echo "main moved to $(git rev-parse --short=8 origin/main) with $TOUCH files under src, public, config or tools while a render chain runs: merge held until the chain ends, so every state is drawn by one tree" | tee -a $W/r28_staged.log
elif ! git merge-base --is-ancestor origin/main HEAD; then
  git -c gc.auto=0 merge --no-edit -q origin/main -m "Merge remote-tracking branch 'origin/main' into agent/king1-round28

Co-authored-by: Perplexity <noreply@perplexity.ai>" 2>&1 | tail -2; echo "merged main $(git rev-parse --short=8 origin/main)" | tee -a $W/r28_staged.log
fi
git -c gc.auto=0 push -q origin agent/king1-round28 2>&1 | grep -v "^remote:"
echo "pushed $(git rev-parse --short=8 HEAD); remote $(git ls-remote origin agent/king1-round28 | cut -c1-8); main $(git rev-parse --short=8 origin/main) $(TZ=America/Boise date +%T)" | tee -a $W/r28_staged.log
