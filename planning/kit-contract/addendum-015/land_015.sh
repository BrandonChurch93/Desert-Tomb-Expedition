#!/usr/bin/env bash
# Lands addendum 015 on the Swamp's main: one new file under kit/addenda/ and one README line. No force, no rewrite.
set -euo pipefail
T=<manager's machine>/kitgen/addenda/l015/TEXT_015_from_manager.md
R=<manager's machine>/repos/Swamp-Temple-Expedition
NAME=015-one-skin-the-rig-in-code-no-action-played.md
cd "$R"
test -z "$(git status --porcelain)" || { echo "clone not clean"; exit 2; }
git -c gc.auto=0 fetch origin 2>&1 | tail -n 3
PARENT=$(git rev-parse origin/main)
git -c gc.auto=0 checkout -q --detach "$PARENT"
test ! -e "kit/addenda/$NAME" || { echo "file exists already"; exit 3; }
DATE="$(TZ=America/Boise date '+%b %-d, %Y')"; CLOCK="$(TZ=America/Boise date '+%-I:%M %p')"
python3 - "$T" "kit/addenda/$NAME" kit/addenda/README.md "$DATE" "$CLOCK" <<'PY'
import sys
t, out, readme, date, clock = sys.argv[1:6]
L = open(t, encoding="utf-8").read().rstrip("\n").split("\n")
i = L.index("README line:")
body = "\n".join(L[:i]).rstrip("\n") + "\n"
line = [x for x in L[i+1:] if x.strip()]
assert len(line) == 1 and line[0].startswith("- `015-"), line
assert body.count("[DATE]") == 1 and body.count("[CLOCK]") == 1 and line[0].count("[DATE]") == 1
body = body.replace("[DATE]", date).replace("[CLOCK]", clock)
rl = line[0].replace("[DATE]", date)
assert "[" + "DATE" not in body + rl and "[CLOCK" not in body
open(out, "w", encoding="utf-8").write(body)
r = open(readme, encoding="utf-8").read()
assert r.endswith("\n") and "015-" not in r
open(readme, "w", encoding="utf-8").write(r + rl + "\n")
print("file lines", body.count("\n"), "words", len(body.split()), "| README line words", len(rl.split()))
PY
echo "stamp: $DATE, $CLOCK MT"
for f in "kit/addenda/$NAME" kit/addenda/README.md; do python3 <manager's machine>/kitgen/private-scan/scan_private.py "$f" | grep -E 'TOTAL' | sed "s|^|$f: |"; done
git diff --stat | tail -n 3; git status --short
