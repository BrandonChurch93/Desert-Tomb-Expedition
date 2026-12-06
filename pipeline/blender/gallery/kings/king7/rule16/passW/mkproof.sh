#!/bin/bash
# pass W: puts the three clay pictures mailed with the pass V final (and the nine single clay views they were laid from: U18 and V21,
# front G / three-quarter q / profile p, plus T-E's crop used beside them) into ONE commit with no parent, under an annotated tag.
# Read-only for the pictures: git hash-object copies their bytes into the object store; nothing is moved, changed or deleted.
# The tag is pushed to origin once; it is never moved (a later proof gets a new tag name).
cd /home/user/workspace/dte; set -e
W=out/work/king7_W; TAG=proof/king7-passV-clay-V21
git rev-parse -q --verify refs/tags/$TAG >/dev/null && { echo "tag exists: $TAG -> $(git rev-parse $TAG^{commit})"; exit 0; }
export GIT_INDEX_FILE=/tmp/k7_proof.idx; rm -f $GIT_INDEX_FILE
M=$W/proof/MANIFEST.txt
{ echo "King 7, pass V clay proof (clay-only; nothing of this is in the room; rows stay stand-in)"
  echo "made $(TZ=America/Boise date '+%Y-%m-%d %H:%M:%S') MST by out/work/king7_W/mkproof.sh; sha256 | bytes | pixels | path in this commit | file it was read from | what it is"; } > $M
add() { h=$(git hash-object -w "$1"); git update-index --add --cacheinfo 100644,$h,"$2"
  echo "$(sha256sum "$1" | cut -c1-64) | $(stat -c %s "$1") | $(python3 -c "import sys;from PIL import Image;print('%dx%d'%Image.open(sys.argv[1]).size)" "$1") | $2 | $1 | $3" >> $M; }
add out/work/king7_V/king7_V_clay_U18_above_V21_below_same_camera_2720x1530.png sent/king7_V_clay_U18_above_V21_below_same_camera_2720x1530.png "SENT 1 of 3: T-E's crop left; U18 row above, V21 row below; front, three-quarter, profile; unmarked"
add out/work/king7_U/clay_head_V21_TE_front_threequarter_profile.png sent/clay_head_V21_TE_front_threequarter_profile.png "SENT 2 of 3: T-E's crop beside V21's three views; unmarked"
add out/work/king7_V/king7_V_clay_eyes_ear_U18_V21_V22_enlarged.png sent/king7_V_clay_eyes_ear_U18_V21_V22_enlarged.png "SENT 3 of 3: enlarged crops of the same clay views (eyes front, eye three-quarter, ear); rows U18, V21, V22; unmarked"
for t in V21 U18 V22; do for v in G q p; do add out/work/king7_J/${t}_$v.png views/${t}_$v.png "single clay view as Blender wrote it: take $t, view $v (G front, q three-quarter, p profile); original"; done; done
add out/work/king7_goon/te_k7.png views/te_k7.png "crop of T-E (King 7's head) used beside the clay; a crop made in an earlier pass, not the approved file itself"
add out/work/king7_V/xs_V21.txt recipe/xs_V21.txt "bake env line of V21 (U18's line + pass V words)"
add out/work/king7_U/xs_U18.txt recipe/xs_U18.txt "bake env line of U18"
add out/work/king7_U/xb_U18.txt recipe/xb_U18.txt "build env words of U18 (after build_envI.txt)"
echo "not in this commit (6.5 MB scene, not pushed): out/work/king7_U/king7_U18.blend sha256 $(sha256sum out/work/king7_U/king7_U18.blend | cut -c1-64) bytes $(stat -c %s out/work/king7_U/king7_U18.blend)" >> $M
echo "T-E approved file (in git on the asset branch): references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png sha256 $(sha256sum 'references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png' | cut -c1-64)" >> $M
h=$(git hash-object -w $M); git update-index --add --cacheinfo 100644,$h,MANIFEST.txt
t=$(git write-tree)
c=$(git commit-tree $t -m "king7 pass V clay proof (in work, stand-in): the three clay pictures mailed with the pass V final, the single views of U18, V21, V22, env lines; no parent, no asset, no scene; gate red on the asset branch: tools/still-fresh.test.mjs, pushed as it is" -m "Co-authored-by: Perplexity <noreply@perplexity.ai>")
unset GIT_INDEX_FILE
git tag -a $TAG $c -m "King 7 pass V clay proof: V21 against U18 (clay-only). Full sha256 and byte lengths in MANIFEST.txt. Not to be moved."
git push -q origin refs/tags/$TAG
echo "tag $TAG -> commit $c tree $t; remote: $(git ls-remote origin refs/tags/$TAG | cut -c1-40)"
