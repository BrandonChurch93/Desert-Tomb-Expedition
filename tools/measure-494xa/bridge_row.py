#!/usr/bin/env python3
# Job 494xa, Orders No. 3 job 7: one row per run for ONE area of the walk in, in the measures of the Treasury helper's
# Part B recipe (job 494wy): frame gaps p50 / p95 / p99 / worst, and the count of gaps of 250 ms and of 500 ms or
# more. Reads the frames of a GPU job result (frames_gz_b64 rows = [page ms, gap ms, sample index, ...]).
# Usage: bridge_row.py [--area 5] "<name>=<result.json>" [...]
import json, sys, gzip, base64
args = sys.argv[1:]; area = '5'
if args and args[0] == '--area': area = args[1]; args = args[2:]
def pct(v, p): return v[min(len(v) - 1, int(len(v) * p))] if v else 0
print('| Run | Play mode | Link | Frames in the area | Gap ms: median / 95th / 99th / worst | Gaps of 250 ms or more | Gaps of 500 ms or more | Gaps over 1 s (seconds) | Time in the area | Play finished / wall |')
print('|---|---|---|---|---|---|---|---|---|---|')
for a in args:
    name, p = a.split('=', 1); d = json.load(open(p)); s = d['summary']; sm = s['samples']
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
    pres = any(x.get('p') for x in sm); g = []
    for r in rows:
        x = sm[r[2]] if r[2] < len(sm) else {}
        if str(x.get('a')) != area or bool(x.get('p')) != pres: continue
        if bool(x.get('esc')) or str(x.get('s')).startswith('escape_'): continue
        g.append(r[1])
    v = sorted(g); lk = s.get('link') or {}
    link = f"{lk.get('mbps')} Mbit/s, {lk.get('latencyMs')} ms, cache {lk.get('cache')}" if lk.get('mbps') else 'not throttled'
    log = str(d['log']); done = 'completed=true' in log or '"completed":true' in log
    mode = (d.get('args') or '').strip() or 'desktop keys'
    big = ' + '.join(f"{x / 1000:.1f}" for x in g if x >= 1000) or 'none'
    print(f"| {name} | {mode} | {link} | {len(g):,} | {pct(v, .5):.1f} / {pct(v, .95):.1f} / {pct(v, .99):.1f} / {max(v) if v else 0:,.0f} | {sum(1 for x in g if x >= 250)} | {sum(1 for x in g if x >= 500)} | {big} | {sum(g) / 1000:.1f} s | {'yes' if done else 'no'} / {d['wall_s']} s |")
