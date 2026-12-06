#!/bin/bash
# writes r24/gates29.md from the gate logs (read, not typed)
cd /home/user/workspace/dte; W=out/work/king1
{
echo "Run on the committed tree with the installed (untouched) king, after every render job had ended; \`dist\` re-built from that tree first."
echo
echo '```'
cat $W/gate_r29_summary.log
echo "--- typecheck (tail)"; tail -3 $W/gate_r29_typecheck.log
echo "--- dist-check (tail)"; tail -4 $W/gate_r29_distcheck.log
echo "--- still-fresh (tail)"; tail -12 $W/gate_r29_fresh.log | sed 's/\x1b\[[0-9;]*m//g'
echo '```'
echo
echo "- \`git status\` after the last job: $(git status --short -- public src pipeline | wc -l) changed files under \`public\`, \`src\`, \`pipeline\`."
echo "- \`__pycache__\` under \`pipeline\`: $(find pipeline -name __pycache__ | wc -l)."
echo "- No file imports \`bpy\`: $(rg -l '^\s*(import|from) bpy' pipeline/kings/king1 | wc -l) under \`pipeline/kings/king1\`."
} > $W/r24/gates29.md
cat $W/r24/gates29.md | tail -8
