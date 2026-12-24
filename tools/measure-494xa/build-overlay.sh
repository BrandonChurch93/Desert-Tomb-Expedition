#!/bin/bash
# Job 494xa, job 6: builds a candidate commit beside the clone (never in it) and keeps only the dist/ files that
# differ from the clone's own build (the 121st), as out/work/494xa/overlays/<name>.tar. The GPU job lays that tar
# over the 121st's dist/ (DTE_OVERLAY=<name>). The temp tree is deleted at the end. Measure only: nothing is merged.
# Usage: build-overlay.sh <commit> <name>     (time limit 30 minutes)
cd "$(dirname "$0")/../.." || exit 1
commit="$1"; name="$2"; repo="$PWD"; tmp="/tmp/dte-$name"
[ -n "$commit" ] && [ -n "$name" ] || { echo "usage: build-overlay.sh <commit> <name>"; exit 2; }
rm -rf "$tmp"; mkdir -p "$tmp" out/work/494xa/overlays
git archive "$commit" | tar -x -C "$tmp" --exclude=public --exclude=pipeline --exclude=planning --exclude=references --exclude=reports || exit 1
for d in node_modules pipeline planning public references reports; do [ -e "$repo/$d" ] && ln -s "$repo/$d" "$tmp/$d"; done
echo "build start $(TZ=America/Denver date '+%H:%M:%S %Z')"
( cd "$tmp" && timeout 1800 node tools/build.mjs 2>&1 | tail -4 ) || { echo BUILD FAILED; rm -rf "$tmp"; exit 1; }
echo "build end $(TZ=America/Denver date '+%H:%M:%S %Z')"
( cd "$tmp" && find dist -type f | sort | xargs md5sum ) > /tmp/ov-new.md5
( cd "$repo" && find dist -type f | sort | xargs md5sum ) > /tmp/ov-old.md5
# changed or new in the candidate's build
comm -23 <(sort /tmp/ov-new.md5) <(sort /tmp/ov-old.md5) | awk '{print $2}' > /tmp/ov-changed.txt
# in the 121st's build only
comm -23 <(awk '{print $2}' /tmp/ov-old.md5 | sort) <(awk '{print $2}' /tmp/ov-new.md5 | sort) > "out/work/494xa/overlays/$name.remove.txt"
tar -C "$tmp" -cf "out/work/494xa/overlays/$name.tar" -T /tmp/ov-changed.txt
echo "files in the candidate's dist: $(wc -l < /tmp/ov-new.md5); changed or new: $(wc -l < /tmp/ov-changed.txt); only in the 121st: $(wc -l < out/work/494xa/overlays/$name.remove.txt)"
cat /tmp/ov-changed.txt
grep -o '"codeHash"[^,]*' "$tmp/dist/build-record.json" | head -1
rm -rf "$tmp" /tmp/ov-new.md5 /tmp/ov-old.md5 /tmp/ov-changed.txt
