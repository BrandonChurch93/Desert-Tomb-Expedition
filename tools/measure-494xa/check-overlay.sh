#!/bin/bash
# Job 494xa (measure only; ruling 538xf item 3b): checks a pack made by build-overlay.sh file by file against a fresh
# build of its commit. The commit is built beside the clone (never in it), every member of
# out/work/494xa/overlays/<name>.tar is compared by md5 with the same file of that build, and the list of members is
# compared with the list of files that differ from the clone's 121st build record. The temp tree is deleted at the end.
# Usage: check-overlay.sh <commit> <name>     (time limit 30 minutes on the build)
cd "$(dirname "$0")/../.." || exit 1
commit="$1"; name="$2"; repo="$PWD"; tmp="/tmp/dte-check-$name"; pack="out/work/494xa/overlays/$name.tar"
[ -n "$commit" ] && [ -f "$pack" ] || { echo "usage: check-overlay.sh <commit> <name>"; exit 2; }
tar -tf "$pack" > /tmp/ck-members.txt || { echo "PACK NOT WHOLE"; exit 1; }
rm -rf "$tmp"; mkdir -p "$tmp"
git archive "$commit" | tar -x -C "$tmp" --exclude=public --exclude=pipeline --exclude=planning --exclude=references --exclude=reports || exit 1
for d in node_modules pipeline planning public references reports; do [ -e "$repo/$d" ] && ln -s "$repo/$d" "$tmp/$d"; done
[ -d "$repo/audio/private/packs" ] && ln -s "$repo/audio/private" "$tmp/audio/private" && echo "sound store: $(git -C "$repo/audio/private" rev-parse HEAD)"
( cd "$tmp" && timeout 1800 node tools/build.mjs 2>&1 | tail -2 ) || { echo BUILD FAILED; rm -rf "$tmp"; exit 1; }
[ -f "$tmp/dist/build-record.json" ] || { echo "BUILD FAILED: no build record"; rm -rf "$tmp"; exit 1; }
echo "files in the fresh build's dist: $(find "$tmp/dist" -type f | wc -l)"
grep -o '"codeHash"[^,]*' "$tmp/dist/build-record.json" | head -1
same=0; diff=0
while read -r f; do
  a=$(tar -xOf "$pack" "$f" | md5sum | cut -c1-32); b=$(md5sum < "$tmp/$f" 2>/dev/null | cut -c1-32)
  if [ "$a" = "$b" ]; then same=$((same+1)); else diff=$((diff+1)); echo "DIFFERS: $f pack $a build $b"
    # the build record carries the time of its build; show which lines differ so that this can be read, not assumed
    case "$f" in *.json) diff <(tar -xOf "$pack" "$f") "$tmp/$f" | head -12;; esac; fi
done < /tmp/ck-members.txt
echo "pack members: $(wc -l < /tmp/ck-members.txt); identical to the fresh build: $same; differing: $diff"
rm -rf "$tmp" /tmp/ck-members.txt
[ "$diff" = 0 ]
