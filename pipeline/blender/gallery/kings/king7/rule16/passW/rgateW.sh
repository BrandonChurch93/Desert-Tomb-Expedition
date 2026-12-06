#!/bin/bash
# pass W: the two-slot gate of pass V (rgate.sh) made portable for a render worker: the same logic, the root not fixed.
# On the lead's disk the gate stays out/work/king7_V/rgate.sh; this one is for another machine. At most two jobs run at once:
# a job runs only while it holds one of two lock files (flock). A third waits GATE_WAIT seconds (default 900), then exit 75.
# Refused (exit 76) under GATE_MIN_MB free (default 400). Every take and release is written to <gate folder>/gate.log.
# usage: [K7_ROOT=<repo root>] rgateW.sh <command ...>
R=${K7_ROOT:-/home/user/workspace/dte}; G=$R/out/work/king7_W/gate; mkdir -p $G
free=$(df -B1M --output=avail $R | tail -1 | tr -d ' ')
if [ "$free" -lt "${GATE_MIN_MB:-400}" ]; then echo "$(date +%H:%M:%S) REFUSED pid $$ free ${free} MB: $(echo "$*" | cut -c1-120)" | tee -a $G/gate.log; exit 76; fi
t0=$(date +%s)
while :; do
  for s in 1 2; do
    exec 9>>$G/slot$s
    if flock -n 9; then
      echo "$(date +%H:%M:%S) TAKE slot$s pid $$ free ${free} MB: $(echo "$*" | cut -c1-140)" >> $G/gate.log
      "$@"; rc=$?
      echo "$(date +%H:%M:%S) FREE slot$s pid $$ exit $rc" >> $G/gate.log
      exit $rc
    fi
    exec 9>&-
  done
  if [ $(( $(date +%s) - t0 )) -gt ${GATE_WAIT:-900} ]; then echo "$(date +%H:%M:%S) TIMEOUT pid $$: $(echo "$*" | cut -c1-120)" | tee -a $G/gate.log; exit 75; fi
  sleep 1
done
