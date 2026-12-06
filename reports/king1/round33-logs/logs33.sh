#!/bin/bash
# logs33.sh: copies round 33's small logs and working scripts (text only) into reports/king1/round33-logs/
cd /home/user/workspace/dte; W=out/work/king1; D=reports/king1/round33-logs; mkdir -p $D
for n in F1 F2 F3; do for f in far_hand.json graft.log handbuild.log seen.json; do [ -f $W/shape33/$n/$f ] && cp $W/shape33/$n/$f $D/${n}_$f; done; done
cp $W/shape33/h3e_params.json $D/; cp $W/shape33/F3M2/eq_to_WH3eM2.json $D/F3M2_eq_to_WH3eM2.json 2>/dev/null
cp $W/shape33/F3M2/king_left1.handover.json $D/F3M2_handover.json 2>/dev/null
cp $W/maps32/Fd.log $D/tool_Fd.log 2>/dev/null; cp $W/maps32/Fd/fistgaps.json $D/fistgaps_Fd.json 2>/dev/null; cp $W/maps32/Fdclay/clay.json $D/clay_Fd.json 2>/dev/null
for f in seen33.py hide33.py graft33.py far33.sh cams33.mjs r33chain.sh prev33.py prevz33.py crop33.py eq33.py meas33.py comp30.py clay32.py fist30.py handover31.py gitpush33.sh push33.sh gates33.sh gatesmd33.sh logs33.sh commits33.sh details33.py r33_queue.txt budget_r33.log r33_room.log r33_staged.log r33_seen_sweep.json r33_fist.json r33_fist_F.json r33_fist_Fplain.json r33_fist_clayC.json r33_fist_clayTd.json r33_fist_clayF.json r33_hide_F3.log r33_hide_R32.log facing33.py azim33.py above33.py lm33.py lmstill33.py lmdir33.py r33_lm.json r33_lmstill.json r33_lmdir.json lit33.py r33chain2.sh disk_q.log disk_q2.log final33.sh final33_tpl.md gate_r33_fresh_fail.log gate_r33_summary_first.log gate_r33_summary_second.log gate_r33_fresh_rerun.sum r33_queue2.txt r33_lmstill_Flit.json r33_fist_Flit.json orm33.py cells33.py r33_cells.log r33_above.json r33_azim.json r33_facing_Fplain_C.json r33_facing_Td_F.json r33_handsize.json r33_maps_TdFd.json r33_orm.json; do [ -f $W/$f ] && cp $W/$f $D/; done
for f in out/work/stills/k1_r33_*.json; do [ -f "$f" ] && cp $f $D/still_$(basename $f); done
for n in Flit Tlit; do [ -f $W/shape33/$n/lit.json ] && cp $W/shape33/$n/lit.json $D/${n}_lit.json; done
cp $W/r24/asked33.md $D/ 2>/dev/null; cp $W/r24/proofs33_raw.txt $D/ 2>/dev/null
du -sb $D | cut -f1; ls $D | wc -l
