#!/bin/bash
# film32b.sh <out.mp4 (absolute)> <first frame> <prefix> ...: the frames of the pass from <first frame> on (film32.sh with a start number) of each state side by side in the order given, whole frames at native size (1360 wide; the frame's
# last pixel row, 765, left off because the codec wants an even height), unmarked and SILENT (no audio stream), uncut: the one take of 18 frames played once through, 12 frames a second (1.5 s; set the player to repeat).
cd /home/user/workspace/dte/out/work/stills; OUT=$1; START=$2; shift; shift; IN=(); F=""; n=0
for p in "$@"; do IN+=(-framerate 12 -start_number $START -i ${p}_%02d.png); F="$F[$n:v]crop=1360:764:0:0[v$n];"; n=$((n+1)); done
L=""; for i in $(seq 0 $((n-1))); do L="$L[v$i]"; done
if [ $n -gt 1 ]; then ST="${L}hstack=inputs=$n,format=yuv420p[o]"; else ST="[v0]format=yuv420p[o]"; fi
nice -n 5 /usr/bin/ffmpeg -loglevel error -y "${IN[@]}" -filter_complex "${F}${ST}" -map "[o]" -an -c:v libx264 -crf 18 -preset medium -r 12 "$OUT"
/usr/bin/ffprobe -loglevel error -show_entries stream=codec_type,codec_name,width,height,nb_frames,r_frame_rate -of csv=p=0 "$OUT"; ls -la "$OUT" | awk '{print $5, $9}'
