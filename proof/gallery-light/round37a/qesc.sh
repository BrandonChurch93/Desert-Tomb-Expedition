#!/bin/bash
# qesc.sh <label>: escape controls from the build of the tree as it stands (fresh build first): stills escape.s12 and
# escape.s13a (rough 640x360) and escape.walk frames 141,177,213,249 (rough 640x360, one fresh page). ONE at a time.
cd /home/user/workspace/dte; L=$1
bash out/work/r37/build.sh || exit 1
bash out/work/r37/still.sh $L escape.s12 640x360 rough
bash out/work/r37/still.sh $L escape.s13a 640x360 rough
rm -rf out/work/r37/esc/$L
TRIAL_REV=$(git rev-parse --short=8 HEAD) TRIAL_DIRTY=$(git status --short -uno | wc -l) node out/work/r37/t/emov.mjs $L 141,177,213,249
echo QESC_DONE $L $(TZ=America/Boise date +%T)
