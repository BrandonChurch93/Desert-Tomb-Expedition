#!/bin/bash
# passdiff32b.sh <untreated prefix> <treated prefix> <tag>: pass frames 06, 09, 12, 17 (for a state whose frames 00 to 05 were not drawn) of the same take, untreated against treated, by code (diff32.py; fist30 for the treated frames)
cd /home/user/workspace/dte/out/work/king1; U=$1; T=$2; TAG=$3
for i in 6 9 12 17; do f=$(printf %02d $i); PYTHONDONTWRITEBYTECODE=1 nice -n 8 python3 diff32.py pass:$i shape31/WH3e/king_left1.glb ../stills/${U}_$f.png ../stills/${T}_$f.png > r32_diff_pass_${TAG}_$f.json 2>&1; done
{ echo "== pass frames 09 and 17 of the take, trial H3e treated ($T; masks from shape31/WH3e)"; for i in 9 17; do PYTHONDONTWRITEBYTECODE=1 nice -n 8 python3 -c "
import sys; sys.dont_write_bytecode=True; sys.path.insert(0,'.'); import diff32cam, fist30, json
r=fist30.dist('pass:$i','shape31/WH3e/king_left1.glb','../stills/${T}_%02d.png'%$i); print('${T}_%02d'%$i); [print('   %-16s %s'%(k,json.dumps(v))) for k,v in r.items()]"; done; } > r32_fist_pass_$TAG.log 2>&1
python3 - $TAG <<'PY'
import json,sys
for f in ('06','09','12','17'):
    d=json.load(open('r32_diff_pass_%s_%s.json'%(sys.argv[1],f)))
    for h in ('fist z+','fist z-'):
        v=d[h]; print(f,h,v['px'],v['L10_50_90_untreated'],v['L10_50_90_treated'],v['mean_change_L'],v['pct_darker_by_3'],v['pct_darker_by_8'],v['pct_under_L25_untreated_treated'])
    print('   wrists max',d['wrist z+']['max_abs_change_L'] if d['wrist z+'] else None,d['wrist z-']['max_abs_change_L'] if d['wrist z-'] else None,'rest max',d['rest of frame']['max_abs_change_L'],'px over 3:',d['rest of frame']['pixels_changed_over_3'])
PY
grep -E "^k1|fist z" r32_fist_pass_$TAG.log | sed 's/"chroma.*"grain"/... "grain"/' | cut -c1-200; rm -rf __pycache__
