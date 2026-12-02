#!/usr/bin/env bash
# Dry run of the whole RT1 chain against the MADE-UP local mock (fixtures/mock_atlas.py). No key, no paid call.
# Usage: bash dryrun.sh [run-folder]     Writes its own ledger inside the run folder, not the real ledger.json.
set -euo pipefail
cd "$(dirname "$0")"
RUN=${1:-runs/dryrun}; PORT=8765
PIC="/home/user/workspace/repos/Desert-Tomb-Expedition/references/drafts/scene-round-3/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png"
rm -rf "$RUN"; mkdir -p "$RUN"
export ATLAS_BASE_URL=http://127.0.0.1:$PORT/api/v2 ATLAS_LEDGER=$RUN/ledger.dryrun.json
python3 fixtures/mock_atlas.py --port $PORT > "$RUN/mock.log" 2>&1 & MOCK=$!
trap 'kill $MOCK 2>/dev/null || true' EXIT
for i in 1 2 3 4 5 6 7 8 9 10; do curl -s -o /dev/null $ATLAS_BASE_URL/health && break; sleep 0.3; done
A="python3 atlas.py"; R="python3 rt1.py"
step() { echo; echo "=== $* ==="; }
go() { # go <task> <stem> <fetchdir> [extra submit flags]
  local task=$1 stem=$2 dir=$3; shift 3
  $A submit $task --request $RUN/$stem.request.json --out $RUN/$stem.op.json "$@"
  $A poll $RUN/$stem.op.json --every 0.3 --timeout 60
  $A fetch $RUN/$stem.op.done.json --out $RUN/$dir
}
step "a prepare-picture";  $R prepare-picture --run $RUN --picture "$PIC"
step "b pose";             $R pose --run $RUN; go images2PosedRGBD 01_pose pose
step "retry of the same submit (must replay, not start a second operation)"
$A submit images2PosedRGBD --request $RUN/01_pose.request.json --out $RUN/01_pose.op.retry.json
step "c plan-views";       $R plan-views --run $RUN
step "d generate A";       $R generate --run $RUN --stage A; go atlasGenerate 02_generate_A genA
step "d generate B";       $R generate --run $RUN --stage B; go atlasGenerate 03_generate_B genB
step "e sheet";            $R sheet --run $RUN --depth
N=$(python3 -c "import json;print(json.load(open('$RUN/plan.json'))['counts']['total'])")
KEEP=$(python3 -c "print(','.join(str(i) for i in range(0, $N + 1) if i not in (7, 8)))")
step "f splat-draft (keep $KEEP)"; $R splat-draft --run $RUN --keep $KEEP
echo "--- without the switch (must refuse):"; $A submit posedImages2Splats --request $RUN/04_splat_draft.request.json --out $RUN/04_splat_draft.op.json || echo "exit code $?"
echo "--- with the switch:"; go posedImages2Splats 04_splat_draft draft --allow-undocumented-refine
step "f splat-refined";    $R splat-refined --run $RUN --keep $KEEP
echo "--- without --confirm-cost (must refuse):"; $A submit posedImages2Splats --request $RUN/05_splat_refined.request.json --out $RUN/05_splat_refined.op.json || echo "exit code $?"
echo "--- with --confirm-cost 5.00:"; go posedImages2Splats 05_splat_refined refined --confirm-cost 5.00
step "g mesh";             $R mesh --run $RUN --splat-op $RUN/05_splat_refined.op.done.json; go splats2Mesh 06_mesh mesh
step "refresh-urls then fetch"; $A refresh-urls $RUN/01_pose.op.done.json; $A fetch $RUN/01_pose.op.refreshed.done.json --out $RUN/pose_refetched
step "cap check: a second refined run must be refused at a 10 dollar cap"
cp $RUN/05_splat_refined.request.json $RUN/05b.request.json; python3 - <<PY
import json; p="$RUN/05b.request.json"; b=json.load(open(p)); b["prompt"]="second run"; json.dump(b, open(p,"w"))
PY
$A submit posedImages2Splats --request $RUN/05b.request.json --out $RUN/05b.op.json --confirm-cost 5.00 || echo "exit code $?"
step "ledger"; $A ledger
