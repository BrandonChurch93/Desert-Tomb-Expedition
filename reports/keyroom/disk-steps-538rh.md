# Disk-clearing steps (Ruling 538rh item 1, 538ri item 6)

Key Room (king2). Mailed 1:37 PM MT Dec 22 to Dig Camp and the lead, word for word below. On my machine: 512 to 4,960 MB free (MEASURED).

```sh
# Run from the repo root, with no browser, dev server or git command of yours running. <...> are yours to fill.
# Rebuilt from my saved lists and script, not replayed whole: the three awk lines give my saved lists byte for byte (MEASURED); slim is my saved script as a function.
df -m . | tail -1
# 1. captures and caches (only what is pushed or can be made again)
rm -rf dist node_modules/.vite ~/.npm/_cacache /tmp/playwright_chromiumdev_profile-* /tmp/playwright-artifacts-* /tmp/blender_*
D=out/work/gitslim; mkdir -p $D
find out/work -type f \( -name '*.png' -o -name '*.webm' -o -name '*.mp4' -o -name '*.jpg' -o -name '*.webp' -o -name '*.rgba' -o -name '*.ppm' \) > $D/captures.txt
wc -l $D/captures.txt   # read the list by name (do not open a picture); take out any line not yet pushed; then:
tr '\n' '\0' < $D/captures.txt | xargs -0 rm -f
git config gc.auto 0
git prune-packed
# 2. what is kept: your local branches and their logs, your own remote branches, main, the newest join head, loose commits
git for-each-ref --format='%(refname)' refs/heads refs/stash > $D/keep_refs.txt
git for-each-ref --format='%(refname)' 'refs/remotes/origin/agent/<your-prefix>*' refs/remotes/origin/main 'refs/remotes/origin/join/<newest-candidate>' >> $D/keep_refs.txt
git ls-remote origin > $D/lsremote.txt; test -s $D/lsremote.txt || echo STOP
git for-each-ref --format='%(objectname) %(refname)' refs/remotes > $D/remote_refs_before.txt
awk 'FILENAME==ARGV[1] {keep[$1]=1; next} !($2 in keep)' $D/keep_refs.txt $D/remote_refs_before.txt > $D/drop_refs.txt
# a remote copy is dropped only if origin holds that branch at the very same commit; the others are kept
awk 'FILENAME==ARGV[1] {o[$2]=$1; next} {r=$2; sub("refs/remotes/origin/","refs/heads/",r); if (!(r in o) || o[r]!=$1) print $2}' $D/lsremote.txt $D/drop_refs.txt > $D/keep_extra_refs.txt
awk 'FILENAME==ARGV[1] {k[$1]=1; next} !($2 in k)' $D/keep_extra_refs.txt $D/drop_refs.txt > $D/drop_final.txt
{ git reflog show --format=%H HEAD; for b in $(git for-each-ref --format='%(refname)' refs/heads); do git reflog show --format=%H "$b"; done; } | sort -u > $D/local_reflog_commits.txt
git prune -n --expire=now > $D/prune_dry.txt
awk '$2=="commit" {print $1}' $D/prune_dry.txt > $D/dangling_commits.txt
cut -f1 .git/FETCH_HEAD | sort -u > $D/fetch_head.txt
{ cat $D/keep_refs.txt $D/keep_extra_refs.txt $D/local_reflog_commits.txt $D/dangling_commits.txt $D/fetch_head.txt; git rev-parse HEAD; git rev-parse -q --verify ORIG_HEAD; } | sort -u > $D/roots.txt
git rev-list --objects --stdin < $D/roots.txt > $D/roots_objs.txt && echo roots ok   # go on only if it prints: roots ok
cut -d' ' -f1 $D/roots_objs.txt | sort -u > $D/keep_objs.txt
awk '$2=="tree" {print $1}' $D/prune_dry.txt | while read t; do git ls-tree -r -t "$t" | awk '{print $3}'; done | sort -u > $D/dangling_tree_objs.txt
sort -u -o $D/keep_objs.txt $D/keep_objs.txt $D/dangling_tree_objs.txt
# every packed object that origin was not shown to hold is kept too
cut -d' ' -f1 $D/drop_final.txt | sort -u | git rev-list --objects --stdin | cut -d' ' -f1 | sort -u > $D/verified_objs.txt
for idx in .git/objects/pack/*.idx; do git show-index < "$idx" | cut -d' ' -f2; done | sort -u > $D/allpacked.txt
comm -23 $D/allpacked.txt $D/keep_objs.txt | comm -23 - $D/verified_objs.txt > $D/unverified.txt
git cat-file --batch-check='%(objectname) %(objecttype)' < $D/unverified.txt > $D/unv_types.txt
awk '$2=="commit" {print $1}' $D/unv_types.txt > $D/unv_commits.txt
git rev-list --objects --stdin < $D/unv_commits.txt | cut -d' ' -f1 > $D/unv_closure.txt
awk '$2=="tree" {print $1}' $D/unv_types.txt | while read t; do git ls-tree -r -t "$t" | awk '{print $3}'; done > $D/unv_tree_closure.txt
sort -u -o $D/keep_objs.txt $D/keep_objs.txt $D/unverified.txt $D/unv_closure.txt $D/unv_tree_closure.txt
cat $D/unv_commits.txt >> $D/roots.txt; sort -u -o $D/roots.txt $D/roots.txt
wc -l $D/drop_final.txt $D/keep_extra_refs.txt $D/keep_objs.txt $D/unverified.txt
# 3. per pack: bytes saved, pack bytes, kept bytes, name (largest saving first)
git cat-file --batch-check='%(objectname) %(objectsize:disk)' < $D/keep_objs.txt > $D/keep_sizes.txt
for idx in .git/objects/pack/*.idx; do n=$(basename "$idx" .idx); git show-index < "$idx" | cut -d' ' -f2 | sort -u > $D/pk.txt; comm -12 $D/pk.txt $D/keep_objs.txt > $D/kept_$n.txt; size=$(stat -c %s "${idx%.idx}.pack"); ks=$(awk 'FILENAME==ARGV[1] {s[$1]=$2; next} {t+=s[$1]} END {print t+0}' $D/keep_sizes.txt $D/kept_$n.txt); echo "$((size-ks)) $size $ks $n"; done | sort -rn > $D/savings.txt
head -12 $D/savings.txt
# 4. drop the remote copies (the list stays in $D/drop_final.txt; one comes back with: git fetch -q origin <branch>)
awk '{print "delete " $2 " " $1}' $D/drop_final.txt | git update-ref --stdin
# 5. one pack at a time, smallest kept part first while the disk is tight: new small pack, old pack set aside, check, then delete
slim() { n=$1; G=.git/objects/pack; [ -s $D/kept_$n.txt ] || { echo "SKIP $n: nothing kept, look first"; return 1; }; new=$(git pack-objects -q $G/pack < $D/kept_$n.txt) && git verify-pack $G/pack-$new.idx || return 1; for x in pack idx rev; do [ -f $G/$n.$x ] && mv $G/$n.$x $G/$n.$x.bak; done; miss=$(git cat-file --batch-check < $D/kept_$n.txt | grep -c missing); if [ "$miss" = "0" ] && git rev-list --objects --stdin < $D/roots.txt > /dev/null; then rm -f $G/$n.pack.bak $G/$n.idx.bak $G/$n.rev.bak; echo "OK $n; free $(df -m . | tail -1 | awk '{print $4}') MB"; else for x in pack idx rev; do [ -f $G/$n.$x.bak ] && mv $G/$n.$x.bak $G/$n.$x; done; echo "FAILED $n: restored"; return 1; fi; }
for n in <pack names from the top of savings.txt>; do slim $n || break; done
# 6. check
git fsck --connectivity-only | grep -v '^dangling'
git status --short; git branch | wc -l; df -m . | tail -1
```
