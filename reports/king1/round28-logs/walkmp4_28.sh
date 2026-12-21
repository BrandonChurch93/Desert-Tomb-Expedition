#!/bin/bash
# walkmp4_28.sh <out.mp4> <w> <h> <dx> <dy> <scale> <prefix> ...: the walk's frames of each state side by side in the order given, unmarked and SILENT (no audio stream).
# Each state's cell is a cut of w x h about the frame's middle moved by dx, dy (the camera looks at the king's chest), enlarged by <scale> (1 = native; lanczos otherwise).
# 12 frames a second (the walk's own step: 5 ticks of the 60 Hz clock a frame), the 20 frames played three times over.
cd /home/user/workspace/dte/out/work/stills; OUT=$1; CW=$2; CH=$3; DX=$4; DY=$5; SC=$6; shift 6; IN=(); F=""; n=0
for p in "$@"; do IN+=(-framerate 12 -stream_loop 2 -i ${p}_%02d.png); F="$F[$n:v]crop=$CW:$CH:(iw-$CW)/2+$DX:(ih-$CH)/2+$DY,scale=iw*$SC:ih*$SC:flags=lanczos[v$n];"; n=$((n+1)); done
L=""; for i in $(seq 0 $((n-1))); do L="$L[v$i]"; done
/usr/bin/ffmpeg -loglevel error -y "${IN[@]}" -filter_complex "${F}${L}hstack=inputs=$n,format=yuv420p[o]" -map "[o]" -an -c:v libx264 -crf 14 -preset medium -r 12 "$OUT"
/usr/bin/ffprobe -loglevel error -show_entries stream=codec_type,codec_name,width,height,nb_frames,r_frame_rate -of csv=p=0 "$OUT"; ls -la "$OUT" | awk '{print $5, $9}'
