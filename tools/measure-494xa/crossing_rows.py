#!/usr/bin/env python3
# Job 494xa (jobs 494ye, 494yp, 494yq): the Treasury crossing of several runs side by side, as two markdown tables.
# Table 1, one row per run: wall, frames over 1 s in the crossing and in the whole run, the worst frame on the two
# entry legs with its programs, its seconds inside shader build calls and the point-light counts, the jewel step.
# (What the same materials were written for at their build before is in light_count.py.)
# Table 2, one row per leg, the runs joined by " ; ": programs built, most in one frame, seconds inside shader build
# calls, longest frame. Needs the marks of make-torch-drive.mjs (DTE_DRIVE_TREASURY=1) and a cause run (DTE_CAUSE=1).
# Usage: crossing_rows.py "<title>=<gpu result json | local run folder>" ...
import base64, gzip, json, os, sys
from collections import Counter
LEGS = [('start', 'aisle', 'Hall of Pillars, aisle to the Treasury turn'), ('aisle', 'gap', 'Hall of Pillars doorway (aisle to the gap in the trough)'),
        ('gap', 'door', 'Treasury approach (trough gap to the door)'), ('door', 'chest', 'First Treasury entry (door to the chests)'),
        ('chest', 'looked', 'First Treasury entry (looking round)'), ('looked', 'pried', 'Jewel pickup (to the chest, lid pried)'),
        ('pried', 'jewel', 'Jewel pickup (jewel taken)'), ('jewel', 'wall', 'Inside, after the pickup'),
        ('wall', 'out_door', 'Back out (to the door)'), ('out_door', 'out_aisle', 'Back out (door to the aisle)')]
def load(p):
    if os.path.isdir(p):
        s = json.load(open(os.path.join(p, 'summary.json')))
        rows = [json.loads(l) for l in open(os.path.join(p, 'frames.ndjson')) if l.strip().endswith(']')]
        logp = p.rstrip('/') + '.log'; log = open(logp).read() if os.path.exists(logp) else ''
        return s, rows, log, s.get('wallS')
    d = json.load(open(p)); s = d['summary']
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
    return s, rows, d.get('log') or '', d.get('wall_s')
def lights(got):
    c = Counter(l[8] for l in got if len(l) > 8 and l[8] is not None)
    if not c: return 'not recorded' if got else ''
    return ', '.join(f"{n} for {k}" if k else f"{n} none" for k, n in sorted(c.items(), key=lambda kv: -kv[0]))
runs = []
for a in sys.argv[1:]:
    title, p = a.split('=', 1); s, rows, log, wall = load(p)
    marks = {m['label'][3:]: m['t'] for m in s.get('marks') or [] if str(m['label']).startswith('tr:')}
    runs.append((title, s, rows, log, wall, marks, s.get('linkList') or []))
print('| Run | Drawing | Wall, s | Frames over 1 s in the crossing | Frames over 1 s in the whole run | Worst frame on the two entry legs, s | Programs built in it | Seconds inside shader build calls in it | Point lights its programs are written for | Jewel step |')
print('|---|---|---|---|---|---|---|---|---|---|')
for title, s, rows, log, wall, marks, links in runs:
    if 'door' not in marks: print(f'| {title} | the run did not reach the Treasury door | | | | | | | | |'); continue
    end = marks.get('out_aisle', rows[-1][0]); reached = 'out_aisle' in marks
    cross = [r for r in rows if marks['start'] < r[0] <= end + 1]
    over = [r for r in cross if r[1] >= 1000]
    entry = [r for r in rows if marks['door'] < r[0] <= marks.get('looked', end) + 1]
    top = max(entry, key=lambda r: r[1])
    got = [l for l in links if top[0] - top[1] <= l[0] < top[0]]
    ovs = ', '.join(f'{r[1] / 1000:.2f}' for r in over) or 'none'
    if len(over) > 8: ovs = 'the 3 longest: ' + ', '.join(f'{r[1] / 1000:.2f}' for r in sorted(over, key=lambda r: -r[1])[:3])
    jewel = 'PASS' if 'treasury_jewel_494xa | PASS' in log else ('not reached' if 'jewel' not in marks else 'see the log')
    draw = 'T4' if 'T4' in ((s.get('gl') or {}).get('unmaskedRenderer') or '') else 'software'
    print(f"| {title} | {draw} | {wall:,.0f}{'' if reached else ' (limit, before the end of the crossing)'} | {len(over)} ({ovs}) | {sum(1 for r in rows if r[1] >= 1000)} | {top[1] / 1000:.2f} | {len(got)} | {top[5] / 1000:.2f} | {lights(got)} | {jewel} |")
print()
print('| Leg | Programs built | Most in one frame | Seconds inside shader build calls | Longest frame, s | Frames over 1 s |')
print('|---|---|---|---|---|---|')
for a0, a1, name in LEGS:
    cells = [[], [], [], [], []]
    for title, s, rows, log, wall, marks, links in runs:
        if a0 not in marks or a1 not in marks:
            for c in cells: c.append('not reached')
            continue
        fr = [r for r in rows if marks[a0] < r[0] <= marks[a1] + 1]
        got = [l for l in links if marks[a0] <= l[0] < marks[a1]]
        per = [sum(1 for l in links if r[0] - r[1] <= l[0] < r[0]) for r in fr]
        cells[0].append(str(len(got))); cells[1].append(str(max(per or [0])))
        cells[2].append(f"{sum(r[5] for r in fr) / 1000:.2f}"); cells[3].append(f"{max([r[1] for r in fr] or [0]) / 1000:.2f}")
        cells[4].append(str(sum(1 for r in fr if r[1] >= 1000)))
    print(f"| {name} | " + ' | '.join(' ; '.join(c) for c in cells) + ' |')
