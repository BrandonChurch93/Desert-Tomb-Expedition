#!/bin/bash
# pass W: gold proof of the clay take V21 for King 7 alone, for a render WORKER with room. NOT run on the lead's disk (0.46 GB free).
# What it shows: U22 (the films' state of pass U, asset commit 388df58a, head U16) against V21 (the U18 scene shaped with
# xs_V21.txt), both under U22's UNCHANGED material: finish words xf_U22.txt (K7_T_BLOCK_DESAT=0.35 K7_T_UARM_DESAT=0.40), the same
# room, the same three cameras. It changes no shared file: only the nine files under public/assets/gallery/kings/king7/ are
# rewritten by the bake, after a copy of U22's nine is kept, and "restore" puts U22's nine back and checks their sha256.
# Place: a clone at /home/user/workspace/dte (the pipeline scripts use that fixed path; a link of that name will do), the asset
# branch agent/king7-rule16-to-bar at 388df58a checked out, the scripts laid out from the scripts branch by
#   git show <scripts rev>:pipeline/blender/gallery/kings/king7/rule16/passV/layoutV.sh > /tmp/layoutV.sh; bash /tmp/layoutV.sh <scripts rev>
# Blender 4.5.17 at .tools/blender-4.5.17-linux-x64/blender, npm ci done. Every Blender job and every still goes through the
# ONE gate rgateW.sh (two slots); this script itself runs them one after another.
# usage: goldproofW.sh <step> [<path to the transferred king7_U18.blend>]
#   steps, in this order, each stops on a fault: check | u22films | bake | v21films | restore
# Every film made here is a RECONSTRUCTION unless its sha256 equals the original's; "u22films" prints which.
cd /home/user/workspace/dte || exit 2; set -u
S=${2:-out/work/king7_W/transfer/king7_V21_goldproof_handoff/scene/king7_U18.blend}
SCENE_SHA=ad2d1c2e7845c0570bd9f249616f02561382e531db00577243ad378409ab1a1f; SCENE_BYTES=6467752; ASSET_REV=388df58a
P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; G="out/work/king7_W/rgateW.sh"; B="$G .tools/blender-4.5.17-linux-x64/blender"
Wd=out/work/king7_r16_t3/blend; I=out/work/king7_J; K=public/assets/gallery/kings/king7; O=out/work/king7_W; X=$O/transfer/king7_V21_goldproof_handoff/env
[ -d $X ] || X=$O/env
now() { date +%H:%M:%S; }
orig() { case $1 in gallery.king7.front) echo 93849b6fd3a22668622285aa92aaac7b1496b267ada417a2aaaabf224c14ebbb;; gallery.look) echo 3a6a134a6b746cb3e6d7de9d0ef8c0e76f787a41d15bf6631da2d373c9e80c2c;; gallery.king7.close) echo d7332dd7eea6264dc9656038cdc5207bb0a9d195558bc9e9b537f265fdd7d82a;; esac; }
films() { # <tag>
  mkdir -p $O/films
  for v in gallery.king7.front gallery.look gallery.king7.close; do
    rm -rf dist && npm run build > $O/films/build_$1_$v.log 2>&1 || { echo "BUILD-FAILED $v"; exit 1; }
    npm run dist-check >> $O/films/build_$1_$v.log 2>&1 || { echo "DISTCHECK-FAILED $v"; exit 1; }
    $G npm run still -- --view $v --tier film --size 2720x1530 > $O/films/still_$1_$v.log 2>&1 || { echo "STILL-FAILED $v"; exit 1; }
    cp out/work/stills/$v.film.2720x1530.png $O/films/$v.$1.png
    s=$(sha256sum $O/films/$v.$1.png | cut -c1-64); b=$(stat -c %s $O/films/$v.$1.png)
    if [ "$1" = U22w ]; then if [ "$s" = "$(orig $v)" ]; then w="EQUAL to pass U's original"; else w="RECONSTRUCTION: differs from pass U's original $(orig $v)"; fi; else w="new film of V21 under U22's finish (no original exists)"; fi
    echo "FILM $1 $v sha256 $s bytes $b: $w ($(now))" | tee -a $O/films/FILMS.txt
  done
}
case $1 in
check)
  [ "$(sha256sum $S | cut -c1-64)" = $SCENE_SHA ] && [ "$(stat -c %s $S)" = $SCENE_BYTES ] && echo "scene: sha256 and bytes equal the logged ones" || { echo "SCENE DIFFERS: stop"; exit 1; }
  git diff --quiet $ASSET_REV -- $K && echo "nine files: equal to $ASSET_REV" || { echo "NINE FILES DIFFER from $ASSET_REV: stop"; exit 1; }
  git diff --quiet $ASSET_REV -- src world config && echo "app source, world, config: equal to $ASSET_REV" || { echo "SOURCE DIFFERS from $ASSET_REV: stop"; exit 1; }
  for f in $X/bake_envI.txt $X/finish_envI.txt $X/xs_V21.txt $X/xf_U22.txt $P/bake_king7.py $P/bake_king7_light.py out/work/king7_r16_t3/finish_maps.py out/work/king7_r16_t5/headmask.py out/work/king7_S/mend_tris.py; do [ -f $f ] || { echo "MISSING $f"; exit 2; }; done
  free=$(df -B1M --output=avail . | tail -1 | tr -d ' '); echo "free $free MB (asked: ${PROOF_MIN_MB:-15000}; the still tool itself warns under 10 GB)"; [ "$free" -ge ${PROOF_MIN_MB:-15000} ] || { echo "TOO LITTLE ROOM: stop"; exit 76; }
  $B --version | head -1; node -v; echo CHECK-END $(now);;
u22films) films U22w; echo U22FILMS-END $(now);;
bake)
  mkdir -p $Wd out/work/king7_r16_t3/raw $O/U22_pub $O/V21w_pub
  git diff --quiet $ASSET_REV -- $K || { echo "NINE FILES DIFFER from $ASSET_REV before the bake: stop"; exit 1; }
  cp -n $K/* $O/U22_pub/; cp $S $O/king7_V21w_start.blend   # the bake opens a copy; the transferred scene is never opened
  env K7_OUT=$PWD/$Wd $(cat $X/bake_envI.txt) $(cat $X/xs_V21.txt) $B -b $O/king7_V21w_start.blend --python $P/bake_king7.py > $Wd/bake.log 2>&1
  grep -q "exported" $Wd/bake.log || { echo BAKE-FAILED; exit 1; }; echo BAKE-END $(now)
  cp $K/king7_albedo.png $K/king7_orm.png $K/king7_normal.png out/work/king7_r16_t3/raw/
  XF="$(cat $X/xf_U22.txt)"
  env $(cat $X/finish_envI.txt) $XF python3 out/work/king7_r16_t5/headmask.py > $Wd/headmask.log 2>&1; echo HEADMASK $? $(now)
  env $(cat $X/finish_envI.txt) $XF python3 out/work/king7_r16_t3/finish_maps.py out/work/king7_r16_t3/raw $K > $Wd/finish.log 2>&1; echo FINISH $? $(now)
  $B -b $Wd/king7_baked.blend --python $P/bake_king7_light.py > $Wd/light.log 2>&1; echo LIGHT $? $(now)
  python3 out/work/king7_S/mend_tris.py; echo MEND $? $(now)
  cp $K/* $O/V21w_pub/; (cd $K && sha256sum *) | tee $O/pub_sha_V21w.txt; echo BAKE-CHAIN-END $(now);;
v21films) films V21w; echo V21FILMS-END $(now);;
restore)
  [ -f $O/V21w_pub/king7.glb ] || { echo "no kept copy of the V21 bake: stop"; exit 1; }
  cp $O/U22_pub/* $K/; git diff --quiet $ASSET_REV -- $K && echo "nine files: equal to $ASSET_REV again" || { echo "RESTORE DIFFERS"; exit 1; };;
*) echo "steps: check | u22films | bake | v21films | restore";;
esac
