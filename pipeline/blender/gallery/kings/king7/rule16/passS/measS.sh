#!/bin/bash
# pass S: every number of the report on one tag's three films. usage: measS.sh <tag> [clay tag]
cd /home/user/workspace/dte; L=out/work/king7_L; T=$1
S09="references/approved/Desert Tomb Expedition - SR3 09 Scorpion A - 2720x1530.png"; LOOK="references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png"
LB="upper_arm:2490,370,2670,550 forearm:2440,500,2600,540 face:2420,210,2520,310 block:2400,1090,2640,1130"
CB="face:1320,360,1420,450 upper_arm:1490,560,1535,700 forearm:1225,685,1335,745 block:1275,1360,1480,1420"
echo "#### hall's keys: S09's king"; python3 out/work/king7_S/goldS.py "$S09" upper_arm:2490,470,2550,600 forearm:2400,600,2510,640 chest:2440,440,2490,490 face:2370,320,2420,400 block:2400,1130,2520,1190 2>&1 | cut -c1-260
echo "#### hall's keys: LOOK's statues"; python3 out/work/king7_S/goldS.py "$LOOK" L_face:320,170,390,270 R_face:2410,240,2470,340 R_arm:2490,400,2550,580 R_body:2400,840,2520,1120 2>&1 | cut -c1-260
echo "#### ours, look film, pass R"; python3 out/work/king7_S/goldS.py $L/gallery.look.RG.png $LB 2>&1 | cut -c1-260
echo "#### ours, look film, $T"; python3 out/work/king7_S/goldS.py $L/gallery.look.$T.png $LB 2>&1 | cut -c1-260
echo "#### ours, close film, pass R"; python3 out/work/king7_S/goldS.py $L/gallery.king7.close.RG.png $CB 2>&1 | cut -c1-260
echo "#### ours, close film, $T"; python3 out/work/king7_S/goldS.py $L/gallery.king7.close.$T.png $CB 2>&1 | cut -c1-260
echo "#### front film $T: pass R's readings"; bash out/work/king7_R/meas.sh $T 2>&1
echo "#### band along its length"; python3 out/work/king7_R/bandrows.py $T $L/gallery.king7.front.$T.png 1350 1210 1362 2>&1 | cut -c1-400
echo "#### look film against QB0 outside his box"; python3 out/work/king7_P/lookeq.py $L/gallery.look.QB0.png $L/gallery.look.$T.png 2>&1 | cut -c1-400; python3 out/work/king7_R/lookwhere.py $L/gallery.look.QB0.png $L/gallery.look.$T.png 2>&1 | cut -c1-400
echo "#### glb"; python3 out/work/king7_J/glbcount.py public/assets/gallery/kings/king7/king7.glb; grep -n triangles public/assets/gallery/kings/king7/manifest.json
[ -n "$2" ] && { echo "#### head's outline by row (clay $2)"; python3 out/work/king7_S/rowwidth.py $2; echo "#### blades"; python3 out/work/king7_R/bladeclear.py out/work/king7_J/$2_verts.npz 2>&1 | cut -c1-300; grep "upper arm\|arm [lr]:\|blade" out/work/king7_S/blendA/build.log | cut -c1-200 | tail -8; }
