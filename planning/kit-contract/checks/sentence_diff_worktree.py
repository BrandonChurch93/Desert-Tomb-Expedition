#!/usr/bin/env python3
"""Every sentence that changed between two commits of a repo, file by file.
Usage: sentence_diff_worktree.py <repo dir> <old commit> [path under the repo]  (the files as they stand against <old commit>)
Reads only. Prints, for each changed place, the new file's line number, then the sentences taken out (-) and put in (+)."""
import subprocess, sys, re, difflib
repo, old = sys.argv[1], sys.argv[2]
path = sys.argv[3] if len(sys.argv) > 3 else 'planning/kit-draft'
files = subprocess.run(['git', '-C', repo, 'diff', '--name-only', old, '--', path], capture_output=True, text=True).stdout.split('\n')
def sents(t):
    parts = re.split(r'(?<=[.!?:;"\)])\s+(?=[A-Z`"\(\[0-9|])|\s\|\s', t)
    return [p.strip() for p in parts if p.strip()]
for f in [x for x in files if x]:
    out = subprocess.run(['git', '-C', repo, 'diff', '-U0', old, '--', f], capture_output=True, text=True).stdout
    hunks = re.split(r'^@@.*@@.*$', out, flags=re.M)[1:]
    heads = re.findall(r'^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@', out, flags=re.M)
    print(f'\n==================== {f} ({len(heads)} changed places)')
    for (o, n), h in zip(heads, hunks):
        ol = [l[1:] for l in h.splitlines() if l.startswith('-')]
        nl = [l[1:] for l in h.splitlines() if l.startswith('+')]
        so = sents(' '.join(ol)); sn = sents(' '.join(nl))
        print(f'--- new line {n} ({len(ol)} old lines, {len(nl)} new lines)')
        sm = difflib.SequenceMatcher(None, so, sn, autojunk=False)
        for tag, i1, i2, j1, j2 in sm.get_opcodes():
            if tag == 'equal': continue
            for s in so[i1:i2]: print('   - ' + s)
            for s in sn[j1:j2]: print('   + ' + s)
