#!/usr/bin/env bash
# Does a browser hand a page the PNG's own bytes, with no decoder of ours? Uses a Chromium that
# is already on the machine (installs nothing), headless, on a local web server.
# Usage: browser_check.sh <sheet.halfzip.exr>   Writes out/work/bake/browser_check.json
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../../.." && pwd)"
BL="$REPO/.tools/blender-4.5.17-linux-x64/blender"; OUT="$REPO/out/work/bake"
CH="${CHROME:-$(ls -d "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell "$HOME"/.cache/ms-playwright/chromium-*/chrome-linux64/chrome 2>/dev/null | head -1)}"
[ -x "$CH" ] || { echo "no Chromium found on this machine; set CHROME"; exit 2; }
PYTHONDONTWRITEBYTECODE=1 "$BL" -b --factory-startup --python "$HERE/browser_prep.py" -- "$1" 2>&1 | grep -E 'PREP|Error|Traceback'
cp "$HERE/browser_check.html" "$OUT/browser/index.html"
PORT=8765; RES="$OUT/browser_check.json"; rm -f "$RES"
python3 "$HERE/browser_server.py" "$OUT/browser" "$PORT" "$RES" &
SRV=$!
sleep 1
"$CH" --headless --no-sandbox --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist \
   --remote-debugging-port=0 "http://127.0.0.1:$PORT/index.html" >/dev/null 2>&1 &
BR=$!
for i in $(seq 1 90); do [ -s "$RES" ] && break; sleep 1; done
kill $BR $SRV 2>/dev/null; wait $BR $SRV 2>/dev/null
"$CH" --version 2>/dev/null | head -1
cat "$OUT/browser_check.json"
