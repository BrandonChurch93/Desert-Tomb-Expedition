#!/bin/bash
# Job 494xa, ruling 538xi item 3 (measure only): prepares the dist/ of a REAL CHECKOUT for the T4, whole and exact.
# The T4 image holds the 121st's dist/ (app-static.tar, not altered). This writes, beside the overlays:
#   <name>.tar         every file of the checkout's dist/ that the image's dist/ does not hold with the same content
#                      (the checkout's own build-record.json among them, as built, not edited)
#   <name>.sha256      every file of the checkout's dist/ with its sha256 (the T4 checks its tree against this list)
# and then does on this machine what job_run.py does on the T4 (modal_common.lay_tree) on a copy of the image's
# dist/ in the RAM disk, and checks the result against the checkout with tree_check.py. Nothing is stamped.
# Usage: build-tree.sh <checkout folder with a built dist/> <name>      (time limit 10 minutes)
cd "$(dirname "$0")/../.." || exit 1
co="$(cd "$1" && pwd)"; name="$2"; W="$PWD/out/work/494xa"; B=/dev/shm/t4base-$name
[ -s "$co/dist/build-record.json" ] && [ -n "$name" ] || { echo "usage: build-tree.sh <checkout folder> <name>"; exit 2; }
echo "checkout: $co @ $(git -C "$co" rev-parse HEAD) | status: $(git -C "$co" status --short | grep -v -E '^\?\? (audio/private|node_modules|tools/measure-494xa/|out/)' | wc -l) changed tracked or stray files | $(grep -o '"codeHash"[^,]*' "$co/dist/build-record.json")"
rm -rf "$B"; mkdir -p "$B" || exit 1
timeout 300 tar -xf "$W/app-static.tar" -C "$B" dist || { echo "BASE NOT READ"; rm -rf "$B"; exit 1; }
( cd "$co" && find dist -type f | sort | xargs sha256sum ) > "$W/overlays/$name.sha256" || exit 1
( cd "$B" && find dist -type f | sort | xargs sha256sum ) > /tmp/tree-base-$name.sha256 || exit 1
comm -23 <(sort "$W/overlays/$name.sha256") <(sort /tmp/tree-base-$name.sha256) | sed 's/^[0-9a-f]*  //' > /tmp/tree-changed-$name.txt
tar -C "$co" -cf "$W/overlays/$name.tar" -T /tmp/tree-changed-$name.txt && tar -tf "$W/overlays/$name.tar" > /dev/null || { echo "PACK FAILED: $name.tar is not whole; do not use it"; rm -rf "$B"; exit 1; }
echo "files in the checkout's dist: $(wc -l < "$W/overlays/$name.sha256"); in the image's dist: $(wc -l < /tmp/tree-base-$name.sha256); carried in $name.tar: $(wc -l < /tmp/tree-changed-$name.txt) ($(du -k "$W/overlays/$name.tar" | cut -f1) kB)"
python3 - "$B" "$W/overlays" "$name" <<'PY' || { echo "LAY FAILED"; rm -rf "$B"; exit 1; }
import json, sys
sys.path.insert(0, 'tools/measure-494xa')
from modal_common import lay_tree
r = lay_tree(sys.argv[1], sys.argv[2], sys.argv[3])
print('lay_tree on the copy:', json.dumps({k: v for k, v in r.items() if k != 'build_record'}))
print('build record after laying:', json.dumps(r['build_record']))
sys.exit(0 if r['identical'] == r['files_in_checkout'] == r['files_in_dist_now'] and not r['different'] and not r['missing'] else 1)
PY
python3 tools/measure-494xa/tree_check.py "$co/dist" "$B/dist" "the image's dist/ made equal to the real checkout ($name)" | head -3
rm -rf "$B" /tmp/tree-base-$name.sha256 /tmp/tree-changed-$name.txt
