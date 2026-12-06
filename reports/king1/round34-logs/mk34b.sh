#!/bin/bash
# mk34b.sh: the further test states (the sheet's own gold, flag A), made after cause34.py showed the far fist's colour map darker than its forearm's
cd /home/user/workspace/dte; W=out/work/king1; export PYTHONDONTWRITEBYTECODE=1
TG=$W/shape31/WH3eM2/king_left1.glb; TP=$W/shape31/WH3e/king_left1.glb; TM=$W/maps32/Td
FG=$W/shape33/F3M2/king_left1.glb; FP=$W/shape33/F3/king_left1.glb; FM=$W/maps32/Fd
for s in FA:A FLONMA:LONMA TLONMA:LONMA TA:A FLA:LA TLA:LA; do
  n=${s%%:*}; f=${s##*:}
  case $n in T*) nice python3 $W/mk34.py $n $TG $TP $TM $f > /dev/shm/k1r34/logs/mk_$n.log 2>&1;; *) nice python3 $W/mk34.py $n $FG $FP $FM $f > /dev/shm/k1r34/logs/mk_$n.log 2>&1;; esac
  echo "$(TZ=America/Boise date +%T) $n $f exit $?"
done
