#!/bin/bash
# commits32.sh: writes r24/commits32.txt from git (read, not typed)
cd /home/user/workspace/dte; W=out/work/king1
{
echo "Work branch \`agent/king1-round32\` (never merged into main by me), commits of this round up to the one before the final's:"
git log --format='- %H %s' 374a403d..HEAD
echo
echo "Proof ref \`agent/king1-proofs-round32\` = $(git ls-remote origin agent/king1-proofs-round32 | cut -f1) (earlier commits of the ref are kept under it; never merged)."
echo
echo "Earlier refs, unmoved (read from the remote now):"
for r in agent/king1-round31 agent/king1-proofs-round31 agent/king1-round30 agent/king1-proofs-round30 agent/king1-round29 agent/king1-proofs-round29 agent/king1-round28 agent/king1-proofs-round28; do echo "- $r = $(git ls-remote origin $r | cut -f1)"; done
echo
echo "main as merged: $(git rev-parse origin/main) (fetched alone at $(TZ=America/Boise date +%T); it is an ancestor of the work branch: $(git merge-base --is-ancestor origin/main HEAD && echo yes || echo NO))"
echo
echo "The gates ran on tree a3fc99e32a4154b6b67d7f3bb4a714f1ba1e2b8f; the commits after it change only files under \`reports/king1/\`: $(git diff --name-only a3fc99e32a4154b6b67d7f3bb4a714f1ba1e2b8f HEAD | grep -vc '^reports/king1/') other files changed."
echo
echo "The commit that carries the notes, this file and the final report is named in the final report's last line."
} > $W/r24/commits32.txt; cat $W/r24/commits32.txt | cut -c1-200
