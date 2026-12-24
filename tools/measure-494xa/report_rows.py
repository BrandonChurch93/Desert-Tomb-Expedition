#!/usr/bin/env python3
# Job 494xa: prints Markdown tables for the report from result files. Usage: report_rows.py <title>=<file>[,<file>...] ...
# One table per group: a row per area, a column per run, each cell "median / 95th / worst (frames over 1 s)" in ms.
import json, sys, gzip, base64, os, statistics
ORDER = [('1', 'Dig Camp'), ('2', 'Tomb Front'), ('3', 'Entry Ramp'), ('4', 'Hall of Pillars'), ('4a', 'Treasury'), ('5', 'Blade Bridge'), ('6', 'Key Room'), ('7', 'Gallery of Kings'), ('8', 'Burial Chamber')]
def load(p):
    if os.path.isdir(p):
        s = json.load(open(os.path.join(p, 'summary.json'))); lg = p.rstrip('/') + '.log'
        d = {'exit': None, 'wall_s': s.get('wallS'), 'log': open(lg).read() if os.path.exists(lg) else ''}
        rows = [json.loads(l) for l in open(os.path.join(p, 'frames.ndjson')) if l.strip().endswith(']')]
    else:
        d = json.load(open(p)); s = d['summary']
        rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip()]
    return d, s, rows
def spikes(s, rows):
    samples = s['samples']; pres = any(x.get('p') for x in samples)
    keep = [(dt, samples[si] if si < len(samples) else {}) for t, dt, si, *_ in rows]
    keep = [(dt, x) for dt, x in keep if x.get('a') is not None and bool(x.get('p')) == pres]
    out = []
    for i, (dt, x) in enumerate(keep):
        if dt < 1000: continue
        around = [v[0] for v in keep[max(0, i - 20):i] + keep[i + 1:i + 21]]
        if dt >= 3 * (statistics.median(around) if around else 0):
            esc = bool(x.get('esc')) or str(x.get('s')).startswith('escape_')
            out.append((x['a'], esc, dt))
    return out
cell = lambda a: f"{a['medianMs']:.1f} / {a['p95Ms']:.1f} / {a['worstMs']:,.0f} ({a['over1000']})" if a and a.get('frames') else 'not reached'
for g in sys.argv[1:]:
    title, files = g.split('=', 1); files = files.split(',')
    runs = [load(f) for f in files]
    print(f"\n**{title}**\n")
    print('| Area | ' + ' | '.join(f'run {i + 1}' for i in range(len(runs))) + ' |')
    print('|---|' + '---|' * len(runs))
    Ps = [(s['presenting'] if s['presenting']['all']['frames'] else s['notPresenting']) for d, s, r in runs]
    for k, n in ORDER:
        if any(k in P['walkByArea'] for P in Ps): print(f"| {n} | " + ' | '.join(cell(P['walkByArea'].get(k)) for P in Ps) + ' |')
    print('| Escape run, whole | ' + ' | '.join(cell(P['escapeWhole']) for P in Ps) + ' |')
    g7 = lambda P, b: (P[b].get('7') or {})
    print('| Gallery, first entry: frames over 1 s / longest frame | ' + ' | '.join(f"{g7(P, 'walkByArea').get('over1000', 'n/a')} / {g7(P, 'walkByArea').get('worstMs', 0):,.0f} ms" if g7(P, 'walkByArea') else 'not reached' for P in Ps) + ' |')
    print('| Gallery, return: frames over 1 s / longest frame | ' + ' | '.join(f"{g7(P, 'escapeByArea').get('over1000', 'n/a')} / {g7(P, 'escapeByArea').get('worstMs', 0):,.0f} ms" if g7(P, 'escapeByArea') else 'not reached' for P in Ps) + ' |')
    sp = [spikes(s, r) for d, s, r in runs]
    print('| Frames over 1 s, whole run (1 to 3 s + over 3 s) | ' + ' | '.join(f"{P['freezes1to3s'] + P['freezesOver3s']} ({P['freezes1to3s']} + {P['freezesOver3s']})" for P in Ps) + ' |')
    print('| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | ' + ' | '.join(f"{len(x)} ({sum(1 for v in x if v[2] <= 3000)} + {sum(1 for v in x if v[2] > 3000)})" for x in sp) + ' |')
    print('| Standing out in the Gallery: entry / return (longest) | ' + ' | '.join(f"{sum(1 for v in x if v[0] == '7' and not v[1])} / {sum(1 for v in x if v[0] == '7' and v[1])} ({max([v[2] for v in x if v[0] == '7'] or [0]):,.0f} ms)" for x in sp) + ' |')
    def mask(s):
        m = {x['label']: x for x in s.get('marks', [])}
        if 'mask_in_hand_state' not in m: return 'not reached'
        r = m.get('mask_pickup_refused_first'); h = m['mask_in_hand_state']; v = m.get('mask_mesh_visible')
        return (f"refused first, wait {(h['t'] - r['t']) / 1000:.1f} s to in-hand" if r else 'accepted at first press, 0 s') + (f"; mesh drawn {(v['t'] - h['t'])} ms after" if v else '; mesh flag not readable')
    print('| Mask pickup | ' + ' | '.join(mask(s) for d, s, r in runs) + ' |')
    print('| Run: finished / wall time | ' + ' | '.join(f"{'yes' if (d.get('exit') == 0 or 'completed=true' in str(d.get('log'))) else 'no'} / {d.get('wall_s')} s" for d, s, r in runs) + ' |')
