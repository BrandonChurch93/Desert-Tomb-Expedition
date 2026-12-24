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
# Job 494yp: when the private sound store is cloned at audio/private/, the candidate is built with its packs
# (tools/build.mjs copies audio/private/packs/ into public/audio/), so the code hash is the gated one.
if [ -d "$repo/audio/private/packs" ]; then ln -s "$repo/audio/private" "$tmp/audio/private"; echo "sound store: $(git -C "$repo/audio/private" rev-parse HEAD)"; else echo "sound store: none (silent build)"; fi
echo "build start $(TZ=America/Denver date '+%H:%M:%S %Z')"
( cd "$tmp" && timeout 1800 node tools/build.mjs 2>&1 | tail -4 ) || { echo BUILD FAILED; rm -rf "$tmp"; exit 1; }
echo "build end $(TZ=America/Denver date '+%H:%M:%S %Z')"
( cd "$tmp" && find dist -type f | sort | xargs md5sum ) > /tmp/ov-new.md5
# The clone's dist/ may carry files laid over it by local-overlay.sh; they are not the 121st's, so leave them out of
# the comparison. That keeps the tar whole for a machine that holds the plain 121st (the GPU machine).
for t in out/work/494xa/overlays/*.tar; do [ -e "$t" ] && tar -tf "$t"; done | sort -u > /tmp/ov-laid.txt
( cd "$repo" && find dist -type f | sort | grep -v -x -F -f /tmp/ov-laid.txt | xargs md5sum ) > /tmp/ov-old.md5
# changed or new in the candidate's build
comm -23 <(sort /tmp/ov-new.md5) <(sort /tmp/ov-old.md5) | awk '{print $2}' > /tmp/ov-changed.txt
# in the 121st's build only
comm -23 <(awk '{print $2}' /tmp/ov-old.md5 | sort) <(awk '{print $2}' /tmp/ov-new.md5 | sort) > "out/work/494xa/overlays/$name.remove.txt"
# A full disk once cut this pack short in its last file (job 494yq, 1:41 AM Dec 24): stop loudly, then read it back.
tar -C "$tmp" -cf "out/work/494xa/overlays/$name.tar" -T /tmp/ov-changed.txt && tar -tf "out/work/494xa/overlays/$name.tar" > /dev/null || { echo "PACK FAILED: out/work/494xa/overlays/$name.tar is not whole; do not use it"; rm -rf "$tmp"; exit 1; }
echo "files in the candidate's dist: $(wc -l < /tmp/ov-new.md5); changed or new: $(wc -l < /tmp/ov-changed.txt); only in the 121st: $(wc -l < out/work/494xa/overlays/$name.remove.txt)"
cat /tmp/ov-changed.txt
grep -o '"codeHash"[^,]*' "$tmp/dist/build-record.json" | head -1
rm -rf "$tmp" /tmp/ov-new.md5 /tmp/ov-old.md5 /tmp/ov-changed.txt /tmp/ov-laid.txt
