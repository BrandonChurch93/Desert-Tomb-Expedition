#!/bin/bash
# pass V: THE gate for every render process of King 7 (every Blender job: build, shape, clay, bake, finish, light; every film
# still). At most two run at once: a job runs only while it holds one of two lock files (flock; the lock lives as long as the
# job and its children). A third job waits (GATE_WAIT seconds, default 900) and then gives up with exit 75. A job is refused
# (exit 76) when the disk has less than GATE_MIN_MB free (default 400). Every take and release is written to gate/gate.log.
# usage: rgate.sh <command ...>
G=/home/user/workspace/dte/out/work/king7_V/gate; mkdir -p $G
free=$(df -B1M --output=avail /home/user/workspace/dte | tail -1 | tr -d ' ')
if [ "$free" -lt "${GATE_MIN_MB:-400}" ]; then echo "$(TZ=America/Boise date +%H:%M:%S) REFUSED pid $$ free ${free} MB: $(echo "$*" | cut -c1-120)" | tee -a $G/gate.log; exit 76; fi
t0=$(date +%s)
while :; do
  for s in 1 2; do
    exec 9>>$G/slot$s
    if flock -n 9; then
      echo "$(TZ=America/Boise date +%H:%M:%S) TAKE slot$s pid $$ free ${free} MB: $(echo "$*" | cut -c1-140)" >> $G/gate.log
      "$@"; rc=$?
      echo "$(TZ=America/Boise date +%H:%M:%S) FREE slot$s pid $$ exit $rc" >> $G/gate.log
      exit $rc
    fi
    exec 9>&-
  done
  if [ $(( $(date +%s) - t0 )) -gt ${GATE_WAIT:-900} ]; then echo "$(TZ=America/Boise date +%H:%M:%S) TIMEOUT pid $$: $(echo "$*" | cut -c1-120)" | tee -a $G/gate.log; exit 75; fi
  sleep 1
done
