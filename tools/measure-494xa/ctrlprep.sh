#!/bin/bash
# Job 494xa, Lead order file 91 (Dec 28 8:37 PM): part 1 of the ONE traced T4 CONTROLLERS walk: checks, checkout, sound pin, build, tree, tools carry. The build (dist) is left in dte-pre for a short local check of the measuring tool. Usage: ctrlprep.sh <full sha> <name>
ready=x
sha="$1"; name="$2"; ready="$3"; q=",DTE_PAGE_QUERY=${4:-sessionReport=1}"; [ "$4" = none ] && q=""; D=/home/user/workspace/dte; P=/home/user/workspace/dte-pre; W=$D/out/work/494xa; L=$W/rw-$name
[ ${#sha} = 40 ] && [ -n "$name" ] && [ -n "$ready" ] && [ "${ready#*,}" = "$ready" ] || { echo "usage: rewalk.sh <full sha> <name>"; exit 2; }
mkdir -p "$L"; cd "$D" || exit 1
now(){ TZ=America/Denver date '+%-I:%M:%S %p %Z'; }
mem=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo); disk=$(df -m "$D" | awk 'END{print $4}')
echo "START $(now) | $sha | $name | MemAvailable $mem MB | disk free $disk MB"
[ "$mem" -ge 3000 ] && [ "$disk" -ge 3000 ] || { echo "STOP: memory or disk under 3,000 MB"; exit 1; }
[ "$(sha256sum $W/app-tools.tar | cut -c1-8)" = 72d6e9ba ] || { echo "STOP: app-tools.tar is not the 121st's (a swap is open?)"; exit 1; }
git -C "$P" checkout -q --detach "$sha" || { echo "STOP: checkout"; exit 1; }
[ "$(git -C "$P" rev-parse HEAD)" = "$sha" ] && [ -z "$(git -C "$P" status --short --untracked-files=no)" ] || { echo "STOP: worktree not clean at $sha"; exit 1; }
rm -rf "$P/dist"
# the private sound clone is moved (free fetch, no paid call) to the commit this build pins, if it is not there already
pc=$(grep -o '"privateRepoCommit": *"[0-9a-f]*"' "$P/audio/pack-digests.json" | grep -o '[0-9a-f]\{40\}')
if [ -n "$pc" ] && [ "$(git -C "$D/audio/private" rev-parse HEAD)" != "$pc" ]; then timeout 120 git -C "$D/audio/private" fetch -q origin; git -C "$D/audio/private" checkout -q --detach "$pc" || { echo "STOP: private sound commit $pc not fetched"; exit 1; }; echo "private sound clone moved to $pc"; fi
# sound pin: every pack named in audio/pack-digests.json must be present in the private clone with the pinned sha256
python3 - "$P" "$D" <<'PY' || { echo "STOP: private sound packs do not match the pin of this commit (move the private clone first)"; exit 1; }
import json, hashlib, sys, re, os
p = open(sys.argv[1] + '/audio/pack-digests.json').read()
pins = dict(re.findall(r'"(pack_[a-z_]+\.mp3)"\s*:\s*"([0-9a-f]{64})"', p))
ok = bool(pins)
for n, h in pins.items():
    f = sys.argv[2] + '/audio/private/packs/' + n
    g = hashlib.sha256(open(f, 'rb').read()).hexdigest() if os.path.exists(f) else 'MISSING'
    ok = ok and g == h
print('sound pin:', len(pins), 'packs,', 'match' if ok else 'MISMATCH', '| private clone at', os.popen('git -C ' + sys.argv[2] + '/audio/private rev-parse HEAD').read().strip())
sys.exit(0 if ok else 1)
PY
( cd "$P" && timeout 600 npm run build ) > "$L/1-build.log" 2>&1; b=$?
echo "build exit $b $(now) | $(grep -o '"codeHash"[^,]*' "$P/dist/build-record.json" 2>/dev/null) | $(grep -o '"status": *"[a-z]*"' "$P/dist/build-record.json" 2>/dev/null | head -1)"
[ $b = 0 ] || { echo "STOP: build"; tail -5 "$L/1-build.log"; exit 1; }
timeout 600 tools/measure-494xa/build-tree.sh "$P" "$name" > "$L/2-build-tree.log" 2>&1 || { echo "STOP: tree"; tail -5 "$L/2-build-tree.log"; exit 1; }
tail -1 "$L/2-build-tree.log"
( cd "$P" && git ls-files -- audio config cut parts references/approved sound src tools world index.html 'package*.json' 'tsconfig*.json' 'vite.config.*' > /tmp/rw-$name.lst ) && tar -C "$P" -cf "$L/app-tools-$name.tar" -T /tmp/rw-$name.lst && tar -C "$D" -rf "$L/app-tools-$name.tar" audio/private/packs && tar -tf "$L/app-tools-$name.tar" > "$L/app-tools-$name.lst" || { echo "STOP: tools carry"; exit 1; }
echo "tools carry: $(wc -l < "$L/app-tools-$name.lst") entries, sha256 $(sha256sum "$L/app-tools-$name.tar" | cut -c1-16)"
echo "PREP END $(now)"
