#!/bin/bash
# writes r24/gates33.md from the gate logs (read, not typed)
cd /home/user/workspace/dte; W=out/work/king1
{
echo "Run on the committed tree with the installed (untouched) king, after every render job had ended; \`dist\` re-built from that tree first."
echo
echo "Three runs. The first, at 10:23, on tree 076561b2, before the light test was drawn: all four exit 0. The second, after the last render job, on the head tree (only files under reports/king1/ differ from the first tree): build, typecheck and dist-check exit 0, still-fresh exit 1 with ONE pixel differing between the reused and the fresh engine. The third, still-fresh alone on the same tree straight after, nothing else running: exit 0. The failure is kept and its cause is UNKNOWN; tools/still-fresh.test.mjs is not mine to change and was not touched."
echo
echo '```'
echo "--- first run"; cat $W/gate_r33_summary_first.log
echo "--- second run"; cat $W/gate_r33_summary_second.log
echo "--- second run, still-fresh as it failed (tail)"; tail -22 $W/gate_r33_fresh_fail.log | sed 's/\x1b\[[0-9;]*m//g' | head -12
echo "--- third run, still-fresh alone"; cat $W/gate_r33_fresh_rerun.sum
echo "--- logs below are the second run's typecheck and dist-check and the third run's still-fresh"
echo "--- typecheck (tail)"; tail -3 $W/gate_r33_typecheck.log
echo "--- dist-check (tail)"; tail -4 $W/gate_r33_distcheck.log
echo "--- still-fresh (tail)"; tail -12 $W/gate_r33_fresh_rerun.log | sed 's/\x1b\[[0-9;]*m//g'
echo '```'
echo
echo "- \`git status\` after the last job: $(git status --short -- public src pipeline | wc -l) changed files under \`public\`, \`src\`, \`pipeline\`."
echo "- \`__pycache__\` under \`pipeline\`: $(find pipeline -name __pycache__ | wc -l)."
echo "- No file imports \`bpy\`: $(rg -l '^\s*(import|from) bpy' pipeline/kings/king1 | wc -l) under \`pipeline/kings/king1\`."
} > $W/r24/gates33.md
cat $W/r24/gates33.md | tail -8
