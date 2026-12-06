#!/bin/bash
# walk30.sh <prefix> <mask glb> <label>: fist against wrist in every second frame of a 20-frame walk (fist30.py walk:i), one line a frame, appended to walk30.log
cd /home/user/workspace/dte/out/work/king1; export PYTHONDONTWRITEBYTECODE=1; S=../stills
for i in 0 2 4 6 8 10 12 14 16 18 19; do f=$S/$1_$(printf %02d $i).png; [ -f $f ] || continue
  nice -n 8 python3 fist30.py walk:$i $2 $f > /tmp/walk30_$3.txt 2>&1
  echo "$3 frame $i: fist-wrist $(grep 'minus' /tmp/walk30_$3.txt | sed -E 's/.*"L50": ([-0-9.]+), "span": ([-0-9.]+), "chroma": ([-0-9.]+), "hue": ([-0-9.]+).*/L50 \1 span \2 hue \4/'); z+ $(grep 'fist z+' /tmp/walk30_$3.txt | sed -E 's/.*"px": ([0-9]+).*"L50": ([0-9.]+).*"line": ([0-9.]+).*/px \1 L50 \2 line \3/'); z- $(grep 'fist z-' /tmp/walk30_$3.txt | sed -E 's/.*"px": ([0-9]+).*"L50": ([0-9.]+).*"line": ([0-9.]+).*/px \1 L50 \2 line \3/')" >> walk30.log
done
