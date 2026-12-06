#!/bin/bash
# pass V: lays the king 7 scripts out on another machine in the places the chain scripts expect (they use fixed paths under
# /home/user/workspace/dte/out/work/). Reads ONLY from git (branch agent/king7-mpfb, or the revision given); overwrites no file that
# already exists unless FORCE=1; deletes nothing. DRY=1 lists what it would write and writes nothing.
# usage (in a clone at /home/user/workspace/dte, or with a link of that name): [DRY=1] [FORCE=1] layoutV.sh [<revision>]
set -e; R=${1:-origin/agent/king7-mpfb}; D=pipeline/blender/gallery/kings/king7
put() { # <path in the revision> <path on disk>
  if [ -n "$DRY" ]; then echo "$1 -> $2"; return; fi
  if [ -e "$2" ] && [ -z "$FORCE" ]; then echo "KEPT (exists) $2"; return; fi
  mkdir -p "$(dirname "$2")"; git show "$R:$1" > "$2"; case "$2" in *.sh) chmod +x "$2";; esac
}
git ls-tree -r --name-only "$R" -- $D | while read f; do
  rel=${f#$D/}
  case "$rel" in
    rule16/pass?/*) p=${rel#rule16/pass}; X=${p%%/*}; put "$f" "out/work/king7_$X/${p#*/}";;
    rule16/finish_maps.py) put "$f" out/work/king7_r16_t3/finish_maps.py;;
    rule16/headmask.py) put "$f" out/work/king7_r16_t5/headmask.py;;
    rule16/glbio.py|rule16/graft_feet.py|rule16/prep_k7.py) put "$f" "out/work/king7_r16/${rel#rule16/}";;
    rule16/*) put "$f" "out/work/king7_G/${rel#rule16/}";;
    *) put "$f" "out/work/king7_r16/pipe/$f";;
  esac
done
[ -n "$DRY" ] || mkdir -p out/work/king7_r16_t3/blend out/work/king7_r16_t3/raw out/work/king7_V/gate out/work/king7_V/wa out/work/king7_V/wb
echo LAYOUT-END
