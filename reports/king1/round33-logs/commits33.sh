#!/bin/bash
# commits33.sh: writes r24/commits33.txt from git (read, not typed)
cd /home/user/workspace/dte; W=out/work/king1
lsr() { for i in 1 2 3 4 5; do h=$(git ls-remote origin $1 2>/dev/null | cut -f1); [ -n "$h" ] && { echo $h; return 0; }; sleep 3; done; echo "UNREAD (the remote did not answer)"; return 1; }
{
echo "Work branch \`agent/king1-round33\` (never merged into main by me), commits of this round up to the one before the final's:"
git log --format='- %H %s' b3e67034..HEAD
echo
echo "Proof ref \`agent/king1-proofs-round33\` = $(lsr agent/king1-proofs-round33) (earlier commits of the ref are kept under it; never merged)."
echo
echo "Earlier refs, unmoved (read from the remote now):"
for r in agent/king1-round32 agent/king1-proofs-round32 agent/king1-round31 agent/king1-proofs-round31 agent/king1-round30 agent/king1-proofs-round30 agent/king1-round29 agent/king1-proofs-round29 agent/king1-round28 agent/king1-proofs-round28; do echo "- $r = $(lsr $r)"; done
echo
echo "main as merged: $(git rev-parse origin/main) (origin/main as the push script last fetched it, alone, at $(grep "^pushed" $W/r33_staged.log | tail -1 | awk "{print \$NF}"); it is an ancestor of the work branch: $(git merge-base --is-ancestor origin/main HEAD && echo yes || echo NO))"
echo
echo "The gates ran first on commit 076561b25e99a55fe57918f4c042dc986b18032f and again, after the last render job, on commit 6f74ebc48dcb1a61bce7e633b82677df8c2ef2f2; between the first and HEAD only files under \`reports/king1/\` change: $(git diff --name-only 076561b25e99a55fe57918f4c042dc986b18032f HEAD | grep -vc '^reports/king1/') other files changed."
echo
echo "The commit that carries the notes, this file and the final report is named in the final report's last line."
} > $W/r24/commits33.txt; cat $W/r24/commits33.txt | cut -c1-200
