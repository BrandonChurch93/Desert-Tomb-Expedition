#!/bin/bash
# writes r24/commits29.txt and r24/proofs29.txt from git and from the files (read back, not typed)
cd /home/user/workspace/dte; W=out/work/king1
sh() { sha256sum "$1" | cut -c1-64; }
{
echo "- Work branch \`agent/king1-round29\` (never merged into main), made from round 28's branch \`agent/king1-round28\` at \`e5ba5777\`, which stays where it was (remote \`$(git ls-remote origin agent/king1-round28 | cut -c1-8)\`). Round 29's commits, oldest first:"
git log --reverse --first-parent --format='  - `%h` %s' e5ba5777..HEAD -- | head -60
echo "- Main merged first, by merge (no rebase): \`75004220\` (main \`5a5d81f4\`). Main then moved to \`$(git rev-parse --short=8 origin/main)\` while renders ran; that merge was held until the last render had ended, so every state was drawn by one tree, and made before the gates. Only \`main\` is fetched (a fetch of every branch does not fit this disk)."
echo "- Proof branch \`agent/king1-proofs\`; this round's own ref \`agent/king1-proofs-round29\` = \`$(git ls-remote origin agent/king1-proofs-round29 | cut -c1-40)\`. Earlier rounds' refs untouched: round 28 \`$(git ls-remote origin agent/king1-proofs-round28 | cut -c1-8)\`, round 27 \`$(git ls-remote origin agent/king1-proofs-round27 | cut -c1-8)\`."
echo "- Installed king (untouched, C): glb sha256 \`$(git show HEAD:public/assets/gallery/bay1/king_left1.glb | sha256sum | cut -c1-64)\`; maps orm \`$(git show HEAD:public/assets/gallery/bay1/maps/king_left1_orm.png | sha256sum | cut -c1-64)\`."
echo "- Files under \`public/assets\` and \`src\` changed by this round's own commits (first parent, merges of main aside): $(for c in $(git log --first-parent --no-merges --format=%h e5ba5777..HEAD); do git show --name-only --format= $c -- public src; done | sort -u | wc -l)."
echo "- Kept as they were: S \`$(sh $W/shape27/S/king_left1.glb)\`, U \`$(sh $W/shape28/U/king_left1.glb)\`, W (this round's baseline) \`$(sh $W/shape28/W/king_left1.glb)\`."
echo "- W+A (fingers only, not installed): \`pipeline/kings/king1/fingers_king1.py\` (blob \`$(git rev-parse --short=12 HEAD:pipeline/kings/king1/fingers_king1.py)\`) on W writes glb sha256 \`$(sh $W/shape29/WA/king_left1.glb)\`, $(stat -c %s $W/shape29/WA/king_left1.glb) bytes. At strength 1.6: \`$(sh $W/shape29/WA16/king_left1.glb)\`."
echo "- W+B (fist surface only, not installed): \`pipeline/kings/king1/fistgold_king1.py\` (blob \`$(git rev-parse --short=12 HEAD:pipeline/kings/king1/fistgold_king1.py)\`) on W with open faces at 175 writes glb sha256 \`$(sh $W/shape29/WB/king_left1.glb)\`, $(stat -c %s $W/shape29/WB/king_left1.glb) bytes. At 145: \`$(sh $W/shape29/Bt145/king_left1.glb)\`; at 192: \`$(sh $W/shape29/Bt192/king_left1.glb)\`. Withdrawn first try: \`$(sh $W/shape29/WB1/king_left1.glb)\`."
echo "- A+B (the second script on W+A's glb, 175): glb sha256 \`$(sh $W/shape29/WAB/king_left1.glb)\`, $(stat -c %s $W/shape29/WAB/king_left1.glb) bytes."
echo "- To make any of them again: \`python3 pipeline/kings/king1/fists_king1.py <installed glb> W.glb 0.66\`, then \`fingers_king1.py W.glb WA.glb\` and/or \`fistgold_king1.py <W.glb or WA.glb> out.glb 175\`. Each is a switch: the installed glb is replaced by the trial glb, nothing else changes."
} > $W/r24/commits29.txt
C=$(git rev-parse agent/king1-proofs)
{
echo "Commit \`$C\`. Each file's sha256 is read back from git (\`git cat-file\`):"
echo
echo "| File under \`proofs/king1/round29/\` | sha256 | bytes |"
echo "|---|---|---|"
git ls-tree -r --name-only $C -- proofs/king1/round29 | while read f; do echo "| \`${f#proofs/king1/round29/}\` | \`$(git cat-file -p $C:"$f" | sha256sum | cut -c1-64)\` | $(git cat-file -s $C:"$f") |"; done
echo
echo "C = the installed king; W = C with the fists shorter along their rods (round 28's trial, this round's baseline); WA = W with trial A (fingers); WB = W with trial B (fist surface, open faces at 175); AB = both (A+B's glb); B145, B175, B192 = trial B with open faces at 145, 175 (= WB), 192; TD = the approved T-D's own pixels; walker_eye = one frame from the walker's eye height (1.65 m), the others named gallery_eye are the gallery look camera; Bfirst = the withdrawn first try of B. Original finish, maps and room in all. Strips are native cuts side by side in the order of the file's name, no marks. Motion is silent."
} > $W/r24/proofs29.txt
wc -l $W/r24/commits29.txt $W/r24/proofs29.txt
