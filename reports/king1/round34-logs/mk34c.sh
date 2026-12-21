#!/bin/bash
# mk34c.sh: test states with flag o (occlusion made even at 205, not removed); in the states' names the letter E stands for that flag (so no two names differ by case only)
cd /home/user/workspace/dte; W=out/work/king1; export PYTHONDONTWRITEBYTECODE=1
TG=$W/shape31/WH3eM2/king_left1.glb; TP=$W/shape31/WH3e/king_left1.glb; TM=$W/maps32/Td
FG=$W/shape33/F3M2/king_left1.glb; FP=$W/shape33/F3/king_left1.glb; FM=$W/maps32/Fd
for s in FE:o FLENMA:LoNMA FLENM:LoNM TLENMA:LoNMA TE:o TLENM:LoNM FENM:oNM FEA:oA; do
  n=${s%%:*}; f=${s##*:}
  case $n in T*) nice python3 $W/mk34.py $n $TG $TP $TM $f > /dev/shm/k1r34/logs/mk_$n.log 2>&1;; *) nice python3 $W/mk34.py $n $FG $FP $FM $f > /dev/shm/k1r34/logs/mk_$n.log 2>&1;; esac
  echo "$(TZ=America/Boise date +%T) $n $f exit $?"
done
