#!/usr/bin/env python3
"""Find, in a repo, the line of each phrase in phrases_001.json. Prints file, key, line number.
Usage: locate_001.py <repo> [--show N]   (N = how many characters of each line to print)"""
import json, sys
from pathlib import Path
here = Path(__file__).parent
ph = json.loads((here/'phrases_001.json').read_text())['phrases']
repo = Path(sys.argv[1])
show = int(sys.argv[sys.argv.index('--show')+1]) if '--show' in sys.argv else 0
only = sys.argv[sys.argv.index('--only')+1].split(',') if '--only' in sys.argv else None
out = {}
bad = 0
for rel, keys in ph.items():
    if only and not any(rel.endswith(o) for o in only): continue
    lines = (repo/rel).read_text().split('\n')
    for k, p in keys.items():
        if k == 'g_xr': hits = [i+1 for i, l in enumerate(lines) if p in l]
        else: hits = [i+1 for i, l in enumerate(lines) if l.startswith(p)]
        if len(hits) != 1 and k != 'k_open':
            bad += 1; print('NOT ONE:', rel, k, hits)
        out[k] = hits[0] if hits else None
        if show and hits:
            print(f'--- {rel}:{hits[0]} [{k}]'); print(lines[hits[0]-1][:show])
        elif not show: print(rel, k, hits)
if '--json' in sys.argv: print(json.dumps(out))
print('bad:', bad)
