#!/bin/bash
# pass R: every number of the brief on one front film (and the close film if it lies there). usage: meas.sh <tag>
cd /home/user/workspace/dte; F=out/work/king7_L/gallery.king7.front.$1.png; C=out/work/king7_L/gallery.king7.close.$1.png
echo "== goldlabP (face, arms, block, band: L* chroma hue; face's 1 % over the median)"; python3 out/work/king7_P/goldlabP.py $F 1350 1210 1362 2>&1 | cut -c1-400
echo "== goldlabR (percentiles, dark share, thirds)"; python3 out/work/king7_R/goldlabR.py $F 1350 1210 1362 2>&1 | cut -c1-400
echo "== robe in T-E's frame"; python3 out/work/king7_Q/robechroma.py te $F 1350 1210 1362 2>&1 | cut -c1-400
echo "== robe classes"; python3 out/work/king7_R/robehist.py $F 1350 1210 1362 2>&1 | cut -c1-400
[ -f $C ] && { echo "== robe, close film"; python3 out/work/king7_Q/robechroma.py close $C 2>&1 | cut -c1-400; }
echo "== eyes"; python3 out/work/king7_R/eyeline.py $F 1350 1210 1362 ${EZ:-0.858} ${EL:--0.028} ${ER:-0.020} 2>&1 | cut -c1-330
