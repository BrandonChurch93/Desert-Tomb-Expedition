#!/bin/bash
# Order 495bt by CPU (software drawing, after the GPU refusal of 2:18 PM): one recorder run. Usage: run-one.sh <name> <limit s> <worktree> <tool> <env or -> <args...>
name="$1"; limit="$2"; wt="$3"; tool="$4"; envw="$5"; shift 5
cd "/home/user/workspace/$wt" || exit 1
out="/home/user/workspace/dte/out/work/494xa/bt495/cpu"
rm -rf "out/work/preview/cpu-bt-$name"
t0=$(date +%s)
if [ "$envw" = "-" ]; then timeout "$limit" node "$tool" --size 320x180 --fps 5 --tier film "$@" --frames-dir "out/work/preview/cpu-bt-$name" > "$out/$name.log" 2>&1
else env "$envw" timeout "$limit" node "$tool" --size 320x180 --fps 5 --tier film "$@" --frames-dir "out/work/preview/cpu-bt-$name" > "$out/$name.log" 2>&1; fi
echo "exit $? after $(( $(date +%s) - t0 )) s, ended $(TZ=America/Denver date '+%-I:%M:%S %p')" >> "$out/$name.log"
