#!/bin/bash
# far33.sh <name> [key=value ...]: round 33 trial of the FAR hand (z-) only. handbuild_king1.py lays the z- hand anew on round 28's W (the glb H3e was laid on) with H3e's own
# parameters and the overrides given; graft33.py then puts ONLY that hand's points into a copy of H3e (shape31/WH3e), so the near hand and all else are H3e's bytes. Not installed.
cd /home/user/workspace/dte/out/work/king1; N=$1; shift; mkdir -p shape33/$N shape33/_zm
P=$(python3 -c "
import json,sys
d=json.load(open('shape33/h3e_params.json'))
for kv in sys.argv[1:]:
    k,v=kv.split('='); d[k]=json.loads(v)
print(' '.join('%s=%s'%(k,json.dumps(v).replace(' ','')) for k,v in d.items()))" "$@")
PYTHONDONTWRITEBYTECODE=1 python3 ../../../pipeline/kings/king1/handbuild_king1.py shape28/W/king_left1.glb shape33/_zm/king_left1.glb zm $P > shape33/$N/handbuild.log 2>&1 || { tail -3 shape33/$N/handbuild.log; exit 1; }
cp shape33/_zm/king_left1.hand.json shape33/$N/far_hand.json
PYTHONDONTWRITEBYTECODE=1 python3 graft33.py shape31/WH3e/king_left1.glb shape33/_zm/king_left1.glb shape33/$N/king_left1.glb | tee shape33/$N/graft.log
rm -rf shape33/_zm ../../../pipeline/kings/king1/__pycache__ __pycache__
