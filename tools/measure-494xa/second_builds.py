#!/usr/bin/env python3
# Job 494xa (job 10, second part): counts the SECOND BUILDS ON THE DRAW PATH of a build-counter run (env DTE_CAUSE=1).
# A second build is a program linked on the draw path (not through the warm-up queue, see warmup_frames.py for how the
# two are told apart from outside), for a material NAME that the warm-up queue had already built a
# program for earlier in the same page (walk in and run out together). The table sorts them by what differs from the last program of that name
# (the probe's own note: defines added / removed), and lists them per frame over a given length.
# Read from outside the page; nothing under src/ is edited. Not a physical Quest.
# Usage: second_builds.py <least frame ms for the per-frame list> "<title>=<run.json>" ...
import json, sys, collections
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Escape start at the mask'}
import gzip, base64, bisect

def load(p):
    d = json.load(open(p)); s = d['summary']; ll = s.get('linkList') or []; use = s.get('progUse') or []
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
    ends = [r[0] for r in rows]; uby = {u[0]: u for u in use}
    fr = lambda t: min(bisect.bisect_left(ends, t), len(rows) - 1)
    out = []
    for l in ll:
        u = uby.get(l[1])
        if not u or abs(u[1] - l[0]) > 50: continue
        i = fr(l[0]); asked = len(u) > 8 and u[7] and u[8]
        out.append(dict(t=l[0], frame=i, name=l[2].split(' / ')[0], full=l[2], new=l[3], add=l[5], rem=l[6], warm=bool(asked) and fr(u[8]) - i <= 1, drawn=u[2]))
    return d, s, rows, out

least = float(sys.argv[1])
for arg in sys.argv[2:]:
    title, p = arg.split('=', 1)
    d, s, rows, links = load(p)
    marks = s.get('marks') or []
    warmed = set(); sec = []; first = 0; warmN = 0
    for l in links:
        if l['warm']: warmed.add(l['name']); warmN += 1; continue
        if l['name'] in warmed: sec.append(l)
        else: first += 1
    print(f"== {title} | {d['label']} | page {d.get('page_code')} | links {len(links)}: warm-up path {warmN}, draw path {len(links) - warmN}, of them SECOND BUILDS (name already warmed) {len(sec)}, other draw-path builds {first}")
    by = collections.Counter()
    for l in sec:
        key = ('+' + ','.join(sorted(l['add'])) if isinstance(l['add'], list) else '+' + str(l['add'])) + ' -' + (','.join(sorted(l['rem'])) if isinstance(l['rem'], list) else str(l['rem']))
        by[key] += 1
    for k, n in by.most_common(14): print(f"     {n:4}  {k[:200]}")
    perf = collections.defaultdict(list)
    for l in sec: perf[l['frame']].append(l)
    allf = collections.Counter(l['frame'] for l in links if not l['warm'])
    print('   frames of', least, 'ms or more that hold second builds: page s | gap ms | second builds of draw-path builds in the frame')
    for i in sorted(perf):
        r = rows[i]
        gap = r[1] if len(r) > 1 else None
        if gap is None or gap < least: continue
        print(f"     {r[0] / 1000:7.1f} | {gap:6.0f} | {len(perf[i])} of {allf[i]}")
