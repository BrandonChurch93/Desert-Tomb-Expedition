#!/bin/bash
# measure29.sh: every number of the round read again from the stills and the glbs, into wan29.log, fist29.log, cost29.log (no picture written)
cd /home/user/workspace/dte/out/work/king1; export PYTHONDONTWRITEBYTECODE=1; S=../stills; M=shape28/W/king_left1.glb
{ echo "== W against W+A, W+B (WB2), A+B (WAB) =="; python3 wan29.py W WA WB2 WAB; echo; echo "== C against W (round 28's controls; eye frame this round's) =="; python3 wan29.py C W; } > wan29.log 2>&1
{
echo "== gallery look camera =="; python3 fistdist29.py look $M $S/k1_r28_C_look.png $S/k1_r28_W_look.png $S/k1_r29_WA_look.png $S/k1_r29_WB2_look.png $(ls $S/k1_r29_WAB_look.png $S/k1_r29_Bt145_look.png 2>/dev/null) $S/k1_r29_WB_look.png
echo; echo "== front camera =="; python3 fistdist29.py front $M $S/k1_r28_W_front.png $S/k1_r29_WA_front.png $S/k1_r29_Bt145_front.png $S/k1_r29_Bt175_front.png $S/k1_r29_Bt192_front.png $(ls $S/k1_r29_WAB_front.png $S/k1_r29_WA16_front.png 2>/dev/null) $S/k1_r29_WB_front.png
echo; echo "== walker's eye (1.65 m), one frame a state =="; python3 fistdist29.py eye $M $(ls $S/k1_r29e_C.png $S/k1_r29e_W.png $S/k1_r29e_WA.png $S/k1_r29e_WB2.png $S/k1_r29e_WAB.png 2>/dev/null)
echo; echo "== walk frames 0, 6, 12, 19: per hand, fist against wrist (fistlum29.py) =="
for i in 00 06 12 19; do python3 fistlum29.py walk:$((10#$i)) $M $S/k1_r28w_W_$i.png $S/k1_r29w_WA_$i.png $(ls $S/k1_r29w_WB2_$i.png 2>/dev/null); done
} > fist29.log 2>&1
python3 - > cost29.log 2>&1 <<'PY'
import json, struct, os, hashlib
W='/home/user/workspace/dte/out/work/king1/'
for n,p in (('C (installed)','shape27/C'),('W','shape28/W'),('W+A','shape29/WA'),('W+B (175)','shape29/WB'),('A+B','shape29/WAB'),('B at 145','shape29/Bt145'),('B at 192','shape29/Bt192'),('A at 1.6','shape29/WA16')):
    f=W+p+'/king_left1.glb'
    if not os.path.exists(f): continue
    b=open(f,'rb').read(); n0=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n0]); tri=pts=0
    for m in j['meshes']:
        for pr in m['primitives']:
            tri+=j['accessors'][pr['indices']]['count']//3; pts+=j['accessors'][pr['attributes']['POSITION']]['count']
    print('%-14s %9d bytes  %6d triangles  %6d points  %2d meshes  %d images in file  sha256 %s' % (n,len(b),tri,pts,len(j['meshes']),len(j.get('images',[])),hashlib.sha256(b).hexdigest()))
PY
rm -rf __pycache__; wc -l wan29.log fist29.log cost29.log
