#!/usr/bin/env python3
"""Job 494xa (measure only; ruling 538xg item 2): the whole-tree check of a served dist/ against a fresh build.

Usage: tree_check.py <fresh dist folder> <other dist folder> [title]

Fresh to other: every file of the fresh build must be in the other tree at the same path with the same sha256.
Other to fresh: every file that is only in the other tree is listed, with whether its name stands anywhere inside a
file of the fresh build (if no file of the fresh build names it, a page made of the fresh build's files cannot ask
for it). Files that differ are listed; for a .json or .html the differing lines are shown, so that "only the build
record's time lines" can be read and not assumed. Reads only; writes nothing.
"""
import hashlib, os, sys, difflib

def tree(root):
    out = {}
    for d, _, fs in os.walk(root):
        for f in fs:
            p = os.path.join(d, f)
            h = hashlib.sha256()
            with open(p, 'rb') as fh:
                for b in iter(lambda: fh.read(1 << 20), b''):
                    h.update(b)
            out[os.path.relpath(p, root)] = h.hexdigest()
    return out

fresh_root, other_root = sys.argv[1], sys.argv[2]
title = sys.argv[3] if len(sys.argv) > 3 else other_root
fresh, other = tree(fresh_root), tree(other_root)
both = sorted(set(fresh) & set(other))
same = [p for p in both if fresh[p] == other[p]]
diff = [p for p in both if fresh[p] != other[p]]
only_fresh = sorted(set(fresh) - set(other))
only_other = sorted(set(other) - set(fresh))
print(f'WHOLE-TREE CHECK | {title}')
print(f'files in the fresh build: {len(fresh)} | files in the other tree: {len(other)} | identical (same path, same sha256): {len(same)} | different: {len(diff)} | only in the other tree: {len(only_other)} | only in the fresh build: {len(only_fresh)}')
for p in diff:
    print(f'DIFFERENT: {p}')
    if p.endswith(('.json', '.html', '.txt')):
        a = open(os.path.join(fresh_root, p), errors='replace').read().splitlines()
        b = open(os.path.join(other_root, p), errors='replace').read().splitlines()
        for line in difflib.unified_diff(a, b, 'fresh', 'other', lineterm='', n=0):
            if not line.startswith(('---', '+++', '@@')):
                print('    ' + line[:200])
for p in only_fresh:
    print(f'ONLY IN THE FRESH BUILD: {p}')
if only_other:
    # one read of every text-like file of the fresh build, to look for the names of the files that are only in the other tree
    names = {p: os.path.basename(p).encode() for p in only_other}
    named = {p: [] for p in only_other}
    for q in sorted(fresh):
        if not q.endswith(('.js', '.html', '.json', '.css', '.txt', '.webmanifest', '.map')):
            continue
        data = open(os.path.join(fresh_root, q), 'rb').read()
        for p, n in names.items():
            if n in data:
                named[p].append(q)
    for p in only_other:
        size = os.path.getsize(os.path.join(other_root, p))
        print(f'ONLY IN THE OTHER TREE: {p} ({size} B) | named in the fresh build: ' + (('YES, in ' + ', '.join(named[p][:3])) if named[p] else 'no (0 files name it)'))
