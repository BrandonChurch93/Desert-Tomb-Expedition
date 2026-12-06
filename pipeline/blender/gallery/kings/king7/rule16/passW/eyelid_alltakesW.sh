#!/bin/bash
# pass W (diagnostic only, numpy on saved meshes; no Blender): eyelidW.py over the saved meshes of clay takes, two at a time.
cd /home/user/workspace/dte; W=out/work/king7_W
for t in "$@"; do echo $t; done | xargs -P 2 -I{} sh -c "python3 $W/eyelidW.py {} 1.5 $W/takes/eyelid_{}.json > $W/takes/eyelid_{}.txt 2>&1"
echo ALL-END $(TZ=America/Boise date +%H:%M:%S)
