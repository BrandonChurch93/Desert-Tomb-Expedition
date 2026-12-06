#!/bin/bash
cd /home/user/workspace/dte; W=out/work/front_r5; rm -f $W/walks.done
for run in "dist_orig run walk_orig_run" "dist_fix run walk_fix_run" "dist_orig walk walk_orig_walk" "dist_fix walk walk_fix_walk"; do set -- $run; timeout 1500 node $W/walk.mjs $1 $2 $3 > $W/$3.log 2>&1; echo "exit $?" >> $W/$3.log; done
echo done > $W/walks.done
