#!/bin/bash
# dfwatch.sh <log> <stop file> [floor MB] [pid file]: each second, free MB on / ; keeps the lowest; if free falls under the floor, kills the job named in the pid file (its whole group) and says so
LOG=$1; STOP=$2; FLOOR=${3:-0}; PIDF=$4; MIN=999999
echo "start $(TZ=America/Boise date +%T) free $(df -m --output=avail / | tail -1 | tr -d ' ') MB" > $LOG
while [ ! -e $STOP ]; do F=$(df -m --output=avail / | tail -1 | tr -d ' '); if [ $F -lt $MIN ]; then MIN=$F; echo "$(TZ=America/Boise date +%T) lowest $MIN MB" >> $LOG; fi
  if [ $F -lt $FLOOR ] && [ -n "$PIDF" ] && [ -e "$PIDF" ]; then echo "$(TZ=America/Boise date +%T) UNDER FLOOR $FLOOR MB: job stopped" >> $LOG; kill -- -$(cat $PIDF) 2>/dev/null; touch $STOP; fi
  sleep 1; done
echo "end $(TZ=America/Boise date +%T) free $(df -m --output=avail / | tail -1 | tr -d ' ') MB lowest $MIN MB" >> $LOG
