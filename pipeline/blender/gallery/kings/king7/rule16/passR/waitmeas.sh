#!/bin/bash
# pass R: waits for a still run's end (up to 25 s a call), then gives the numbers and the unmarked pair beside T-E. usage: waitmeas.sh <tag>
cd /home/user/workspace/dte
for i in $(seq 1 25); do grep -q "STILLS-END" out/work/king7_R/stills_$1.out && break; sleep 1; done
grep -q "STILLS-END" out/work/king7_R/stills_$1.out || { echo WAIT $(TZ=America/Boise date +%H:%M:%S); exit 0; }
bash out/work/king7_R/meas.sh $1 2>&1 | grep -v "^out/\|forearms\|whole\|brow \|^           dark third L\* 1\|L\* 10/25\|share with" | cut -c1-300
python3 out/work/king7_J/cmpI.py out/work/king7_R/cmp_front_TE_$1.png 1100 out/work/king7_goon/te_k7.png:67,60,667,1400 out/work/king7_L/gallery.king7.front.$1.png:1062,60,1662,1400 | tail -1; TZ=America/Boise date +%H:%M:%S
