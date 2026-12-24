#!/usr/bin/env python3
# Job 494xa: prints one Markdown table of WHERE the frames over 1 s fall, a row per place on the walk and on the
# run out, a column per group of runs, each cell the frame lengths in seconds, runs separated by " ; ".
# Only frames that stand out 3x from the 40 frames around them are listed (the same rule as spikes.py).
# Usage: where_table.py "<column title>=<file>[,<file>...]" ...
import json, sys, gzip, base64, os, statistics
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Burial Chamber, the mask-lift frame'}
ORDER = [('walk', a) for a in ['1', '2', '3', '4', '4a', '5', '6', '7', '8']] + [('out', a) for a in ['9', '8', '7', '6', '5', '4', '3', '2', '1']]
def load(p):
    if os.path.isdir(p):
        s = json.load(open(os.path.join(p, 'summary.json')))
        rows = [json.loads(l) for l in open(os.path.join(p, 'frames.ndjson')) if l.strip().endswith(']')]
    else:
        d = json.load(open(p)); s = d['summary']
        rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip()]
    samples = s['samples']; pres = any(x.get('p') for x in samples)
    keep = [(dt, samples[si] if si < len(samples) else {}) for t, dt, si, *_ in rows]
    keep = [(dt, x) for dt, x in keep if x.get('a') is not None and bool(x.get('p')) == pres]
    out = {}
    for i, (dt, x) in enumerate(keep):
        if dt < 1000: continue
        around = [v[0] for v in keep[max(0, i - 20):i] + keep[i + 1:i + 21]]
        if around and dt < 3 * statistics.median(around): continue
        esc = bool(x.get('esc')) or str(x.get('s')).startswith('escape_')
        out.setdefault(('out' if esc else 'walk', x['a']), []).append(round(dt / 1000, 1))
    return out
groups = []
for a in sys.argv[1:]:
    title, files = a.split('=', 1)
    groups.append((title, [load(f) for f in files.split(',')]))
print('| Place | ' + ' | '.join(t for t, _ in groups) + ' |')
print('|---|' + '---|' * len(groups))
for k in ORDER:
    if not any(k in r for _, runs in groups for r in runs): continue
    cells = [' ; '.join((' + '.join(f'{v:.1f}' for v in r[k]) if k in r else 'none') for r in runs) for _, runs in groups]
    print(f"| {'Run out, ' if k[0] == 'out' else ''}{NAMES[k[1]]} | " + ' | '.join(cells) + ' |')
print('| Frames over 1 s, whole play | ' + ' | '.join(' ; '.join(str(sum(len(v) for v in r.values())) for r in runs) for _, runs in groups) + ' |')
