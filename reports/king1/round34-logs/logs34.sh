#!/bin/bash
# logs34.sh: copies round 34's small logs and working scripts (text only) into reports/king1/round34-logs/
cd /home/user/workspace/dte; W=out/work/king1; T=/dev/shm/k1r34; D=reports/king1/round34-logs; mkdir -p $D
for f in mk34.py mk34all.sh mk34b.sh mk34c.sh cams34.mjs r34chain.sh dfwatch.sh meas34.py cause34.py shadow34.py norm34.py sheet34.py r34_sheet.json tab34.py gitpush34.sh gates34.sh logs34.sh details34.py push34.sh comp30.py crop33.py seen33.py r34_queue.txt \
  r34_slips.txt budget_r34.log disk_r34.log r34_ref.json r34_fist.json r34_cause.json r34_shadow.json r34_norm.json r34_staged.log gate_r34_summary.log; do [ -f $W/$f ] && cp $W/$f $D/; done
[ -f $W/r34/notes_draft.md ] && cp $W/r34/notes_draft.md $D/working-notes.md; [ -f $W/r34/proofs34_raw.txt ] && cp $W/r34/proofs34_raw.txt $D/
for d in $T/states/*/; do n=$(basename $d); cp $d/state.json $D/state_$n.json; done
for f in $T/stills/k1_r34_*.json; do cp $f $D/still_$(basename $f); done
for f in $T/logs/state_*.sha; do cp $f $D/$(basename $f .sha)_files.sha256; done
cp $T/logs/mk34all.log $T/logs/mk34b.log $T/logs/mk34c.log $D/ 2>/dev/null; cp $T/ref.json $D/ref_in_memory.json 2>/dev/null
for f in $T/logs/gate_r34_*.log; do [ -f $f ] && tail -c 6000 $f > $D/$(basename $f); done
tail -c 20000 $T/logs/shadow34.log > $D/shadow34.log 2>/dev/null; tail -c 20000 $T/logs/cause34.log > $D/cause34.log 2>/dev/null
( cd $T/stills && sha256sum k1_r34_*.png ) > $D/stills_png.sha256
du -sb $D | cut -f1; ls $D | wc -l
