#!/bin/bash
# writes r24/commits28.txt and r24/proofs28.txt from git (read back, not typed)
cd /home/user/workspace/dte; W=out/work/king1
{
echo "- Work branch \`agent/king1-round28\` (never merged into main), made from round 27's branch \`agent/king1-robe-crown\` at \`b34c8341\`, which stays where it was (remote \`$(git ls-remote origin agent/king1-robe-crown | cut -c1-8)\`). Round 28's commits, oldest first:"
git log --reverse --first-parent --format='  - `%h` %s' b34c8341..HEAD -- | head -60
echo "- Main merged first, by merge (no rebase): \`88350284\` (main \`bcfa363d\`); later merges of main as it moved are in the list. Only \`main\` is fetched (a fetch of every branch does not fit this disk)."
echo "- Proof branch \`agent/king1-proofs\`; this round's own ref \`agent/king1-proofs-round28\` = \`$(git ls-remote origin agent/king1-proofs-round28 | cut -c1-40)\`. Earlier rounds' refs untouched: round 27 \`$(git ls-remote origin agent/king1-proofs-round27 | cut -c1-8)\`, round 26 \`$(git ls-remote origin agent/king1-proofs-round26 | cut -c1-8)\`, round 25 \`$(git ls-remote origin agent/king1-proofs-round25 | cut -c1-8)\`."
echo "- Installed king (untouched, C): glb sha256 \`$(git show HEAD:public/assets/gallery/bay1/king_left1.glb | sha256sum | cut -c1-64)\`; maps orm \`$(git show HEAD:public/assets/gallery/bay1/maps/king_left1_orm.png | sha256sum | cut -c1-64)\`."
echo "- Files under \`public/assets\` and \`src\` changed by this round's own commits (first parent, merges of main aside): $(for c in $(git log --first-parent --no-merges --format=%h b34c8341..HEAD); do git show --name-only --format= $c -- public src; done | sort -u | wc -l)."
echo "- S (round 27's lower-lip-only trial, not installed): glb sha256 \`$(sha256sum $W/shape27/S/king_left1.glb | cut -c1-64)\`."
echo "- U (S with the upper lip's rim eased, not installed): \`pipeline/kings/king1/upperlip_king1.py\` (blob \`$(git rev-parse --short=12 HEAD:pipeline/kings/king1/upperlip_king1.py)\`) writes glb sha256 \`$(sha256sum $W/shape28/U/king_left1.glb | cut -c1-64)\`, $(stat -c %s $W/shape28/U/king_left1.glb) bytes."
echo "- W (C with the fists shorter along their rods, not installed): \`pipeline/kings/king1/fists_king1.py\` (blob \`$(git rev-parse --short=12 HEAD:pipeline/kings/king1/fists_king1.py)\`) writes glb sha256 \`$(sha256sum $W/shape28/W/king_left1.glb | cut -c1-64)\`, $(stat -c %s $W/shape28/W/king_left1.glb) bytes."
} > $W/r24/commits28.txt
C=$(git rev-parse agent/king1-proofs)
{
echo "Commit \`$C\`. Each file's sha256 is read back from git (\`git cat-file\`):"
echo
echo "| File under \`proofs/king1/round28/\` | sha256 | bytes |"
echo "|---|---|---|"
git ls-tree -r --name-only $C -- proofs/king1/round28 | while read f; do echo "| \`${f#proofs/king1/round28/}\` | \`$(git cat-file -p $C:"$f" | sha256sum | cut -c1-64)\` | $(git cat-file -s $C:"$f") |"; done
echo
echo "C = the installed king; S = round 27's lower-lip-only trial; U = S with the upper lip's rim eased; W = C with the fists shorter along their rods. Original finish in all. Strips are native cuts side by side in the order of the file's name, no marks. \`*_full_*\` are whole frames as rendered. \`S27tree\` = S as round 27's tree drew it (the first looks, before this tree's S was drawn). The mp4 files have no audio stream; \`x4\` in a name = enlarged four times (lanczos), otherwise native."
} > $W/r24/proofs28.txt
wc -l $W/r24/commits28.txt $W/r24/proofs28.txt
