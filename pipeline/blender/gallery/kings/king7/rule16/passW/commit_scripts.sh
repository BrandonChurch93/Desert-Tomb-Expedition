#!/bin/bash
# commits the scripts as they stand onto the local branch agent/king7-mpfb by plumbing (no checkout), fetches, pushes by fast forward only
cd /home/user/workspace/dte; set -e
P=out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7; G=out/work/king7_G; Hh=out/work/king7_H; D=pipeline/blender/gallery/kings/king7
export GIT_INDEX_FILE=/tmp/k7_scripts.idx; rm -f $GIT_INDEX_FILE
git read-tree agent/king7-mpfb
add() { h=$(git hash-object -w "$1"); git update-index --add --cacheinfo 100644,$h,"$2"; }
add $P/build_king7.py $D/build_king7.py
add $P/bake_king7.py $D/bake_king7.py
add out/work/king7_r16_t3/finish_maps.py $D/rule16/finish_maps.py
add out/work/king7_r16_t5/headmask.py $D/rule16/headmask.py
for f in build_envG.txt bake_envG.txt finish_envG.txt facecmp.py iter.sh chainG.sh fin.sh shares.py clay.py; do add $G/$f $D/rule16/$f; done
for f in $(ls $Hh/*.py $Hh/*.sh $Hh/build_envH*.txt $Hh/bake_envH*.txt $Hh/finish_envH.txt 2>/dev/null); do add $f $D/rule16/passH/$(basename $f); done
for f in $(ls out/work/king7_I/*.py out/work/king7_I/*.sh out/work/king7_I/*env*.txt 2>/dev/null); do add $f $D/rule16/passI/$(basename $f); done
for f in $(ls out/work/king7_J/*.py out/work/king7_J/*.sh out/work/king7_J/*env*.txt 2>/dev/null); do add $f $D/rule16/passJ/$(basename $f); done
for f in $(ls out/work/king7_K/*.py out/work/king7_K/*.sh out/work/king7_K/x*.txt 2>/dev/null); do add $f $D/rule16/passK/$(basename $f); done
for f in $(ls out/work/king7_L/*.py out/work/king7_L/*.sh out/work/king7_L/x*.txt 2>/dev/null); do add $f $D/rule16/passL/$(basename $f); done
for f in $(ls out/work/king7_M/*.py out/work/king7_M/*.sh out/work/king7_M/x*.txt 2>/dev/null); do add $f $D/rule16/passM/$(basename $f); done
for f in $(ls out/work/king7_N/*.py out/work/king7_N/*.sh out/work/king7_N/x*.txt 2>/dev/null); do add $f $D/rule16/passN/$(basename $f); done
for f in $(ls out/work/king7_O/*.py out/work/king7_O/*.sh out/work/king7_O/x*.txt 2>/dev/null); do add $f $D/rule16/passO/$(basename $f); done
for f in $(ls out/work/king7_P/*.py out/work/king7_P/*.sh out/work/king7_P/x*.txt 2>/dev/null); do add $f $D/rule16/passP/$(basename $f); done
for f in $(ls out/work/king7_Q/*.py out/work/king7_Q/*.sh out/work/king7_Q/*.mjs out/work/king7_Q/x*.txt 2>/dev/null | grep -v before); do add $f $D/rule16/passQ/$(basename $f); done
for f in $(ls out/work/king7_R/*.py out/work/king7_R/*.sh out/work/king7_R/*.mjs out/work/king7_R/x*.txt 2>/dev/null | grep -v before); do add $f $D/rule16/passR/$(basename $f); done
for f in $(ls out/work/king7_S/*.py out/work/king7_S/*.sh out/work/king7_S/x*.txt 2>/dev/null | grep -v before); do add $f $D/rule16/passS/$(basename $f); done
for f in $(ls out/work/king7_T/*.py out/work/king7_T/*.sh out/work/king7_T/x*.txt 2>/dev/null | grep -v before); do add $f $D/rule16/passT/$(basename $f); done
for f in $(ls out/work/king7_U/*.py out/work/king7_U/*.sh out/work/king7_U/x*.txt 2>/dev/null | grep -v before); do add $f $D/rule16/passU/$(basename $f); done
for f in $(ls out/work/king7_V/*.py out/work/king7_V/*.sh out/work/king7_V/x*.txt 2>/dev/null | grep -v before); do add $f $D/rule16/passV/$(basename $f); done
for f in $(ls out/work/king7_W/*.py out/work/king7_W/*.sh out/work/king7_W/x*.txt 2>/dev/null | grep -v before); do add $f $D/rule16/passW/$(basename $f); done
for f in $(ls out/work/king7_U/reports/*.md 2>/dev/null); do add $f reports/king7/$(basename $f); done
t=$(git write-tree)
if [ "$t" = "$(git rev-parse agent/king7-mpfb^{tree})" ]; then echo NO-CHANGE; exit 0; fi
c=$(git commit-tree $t -p agent/king7-mpfb -m "$1" -m "Co-authored-by: Perplexity <noreply@perplexity.ai>")
git update-ref refs/heads/agent/king7-mpfb $c
unset GIT_INDEX_FILE
git fetch -q origin agent/king7-mpfb
git merge-base --is-ancestor origin/agent/king7-mpfb agent/king7-mpfb
git push -q origin agent/king7-mpfb
echo "pushed agent/king7-mpfb $(git rev-parse agent/king7-mpfb | cut -c1-8) remote $(git ls-remote origin refs/heads/agent/king7-mpfb | cut -c1-8)"
echo "- $(TZ=America/Boise date +%H:%M:%S) pushed agent/king7-mpfb $(git rev-parse agent/king7-mpfb | cut -c1-8) (fast forward): $1" >> out/work/king7_r16/clock.md
