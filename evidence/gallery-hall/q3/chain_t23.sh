#!/bin/bash
# chain_t23.sh <code>: trial 23 (key-room doorway architrave, shader band on end_wall_south). head = dist_p22a (f5c1fac0 tree), trial = dist_p23d (LINKED build), timing base dist_t16.
cd /home/user/workspace/dte
Q=/dev/shm/q3
W7=$1
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { echo BROWSER_RUNNING_STOP; exit 1; }
[ -e dist ] && { echo DIST_EXISTS_STOP; exit 1; }
F() { df -k / | tail -1 | awk '{print $4}'; }
S() { df -k /dev/shm | tail -1 | awk '{print $4}'; }
T() { TZ=America/Boise date +%T; }
FLOOR() { [ "$(F)" -ge $((1228800 + $1)) ] && [ "$(S)" -ge 716800 ] || { echo "DISK_FLOOR_STOP / $(F) KB shm $(S) KB before $2"; [ -L dist ] && rm dist; exit 1; }; }
C() { for d in dist_p22a dist_p23d; do printf "%s=%s " $d $(python3 -c "import json;print(json.load(open('$Q/$d/build-record.json')).get('codeHash','?')[:12])"); done; echo; }
echo "CHAIN start $(T) builds: $(C) free / $(F) KB shm $(S) KB"
[ "$(C)" = "dist_p22a=a483ba9ae55c dist_p23d=$W7 " ] || { echo BUILD_CODES_WRONG_STOP; exit 1; }
FLOOR 14000 pics
REF=$Q/pics/t22h/w1.jsonl REFLEG=2 REFDIR=$Q/pics/t22h REFTAGS=2-trial,1-head LEGS="head=$Q/dist_p22a|trial=$Q/dist_p23d" DRAWS=3 node out/work/q3/t/w1t.mjs out/work/q3/p23/h $Q/dist_p23d > out/work/q3/t23h.log 2>&1; echo "pics rc $? $(T) free / $(F)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
LEGS="base=$Q/dist_t16|trial=$Q/dist_p23d|base=$Q/dist_t16|trial=$Q/dist_p23d|base=$Q/dist_t16" PICS=0 DRAWS=30 node out/work/q3/t/w1.mjs out/work/q3/t23w $Q/dist_p23d > out/work/q3/t23w.log 2>&1; echo "time rc $? $(T)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
FLOOR 6000 walk
LEGS="head=$Q/dist_p22a|trial=$Q/dist_p23d" node out/work/q3/t/doorw.mjs out/work/q3/p23/door > out/work/q3/t23walk.log 2>&1; echo "walk rc $? $(T) free / $(F)"
[ "$(pgrep -fc "[c]hrom")" = "0" ] || { pkill -f "[c]hrom"; sleep 3; echo "killed a left-over browser"; }
FLOOR 3000 tests
ln -s $Q/dist_p23d dist
npm run typecheck > out/work/q3/t23_typecheck.txt 2>&1; echo "typecheck exit $? free $(F) KB $(T)"
npm test > out/work/q3/t23_test.txt 2>&1; echo "npm test exit $? free $(F) KB $(T)"
[ "$(pgrep -fc '[c]hrom')" = "0" ] || { pkill -f '[c]hrom'; sleep 3; echo "killed a left-over browser"; }
node tools/gate.mjs --start > out/work/q3/t23_gate.txt 2>&1; echo "gate exit $? $(T)"
[ -L dist ] && rm dist
echo "CHAIN_DONE free / $(F) KB /dev/shm $(S) KB $(T) builds: $(C)"
