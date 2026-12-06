#!/bin/bash
# mk34all.sh: makes round 34's test states in memory, in the queue's order (mk34.py; logs beside each state)
cd /home/user/workspace/dte; W=out/work/king1; export PYTHONDONTWRITEBYTECODE=1
TG=$W/shape31/WH3eM2/king_left1.glb; TP=$W/shape31/WH3e/king_left1.glb; TM=$W/maps32/Td
FG=$W/shape33/F3M2/king_left1.glb; FP=$W/shape33/F3/king_left1.glb; FM=$W/maps32/Fd
for s in TL:L FL:L Fctl:- FO:O FNM:NM FLO:LO FLONM:LONM TLONM:LONM FM:M TO:O TNM:NM FLNM:LNM FONM:ONM FN:N TLO:LO; do
  n=${s%%:*}; f=${s##*:}
  case $n in T*) python3 $W/mk34.py $n $TG $TP $TM $f > /dev/shm/k1r34/logs/mk_$n.log 2>&1;; *) python3 $W/mk34.py $n $FG $FP $FM $f > /dev/shm/k1r34/logs/mk_$n.log 2>&1;; esac
  echo "$(TZ=America/Boise date +%T) $n $f exit $?"
done
