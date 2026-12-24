#!/usr/bin/env python3
# Job 494ye / 494yh: the point-light count the programs of a frame are written for.
# Runs made with the probe of Dec 23 9:27 PM or later carry the count itself (link row [8]): MEASURED.
# Older runs carry only the length of each program text. three.js writes one block of text per point light into the
# fragment text, so the count can be worked out from the length against a build of the same material whose count is
# known: a run of candidate 494xw, where the count is fixed at 14 (Gallery Hall's words). That figure is STATED
# (worked out), not read. The block lengths below are from three.js 0.185.0's own text (lights_pars_begin +
# lights_fragment_begin, loops unrolled as three.js does): P[n] = extra characters for n point lights.
# Usage: light_count.py [--names] <anchor run.json (494xw)> "<title>=<run.json or local run folder>" ...
import json, sys, re, gzip, base64, os, collections
P = [0, 731, 1462, 2193, 2924, 3655, 4386, 5117, 5848, 6579, 7313, 8049, 8785, 9521, 10257, 10993, 11729, 12465, 13201, 13937, 14673]
def load(p):
    if os.path.isdir(p):
        s = json.load(open(os.path.join(p, 'summary.json')))
        rows = [json.loads(l) for l in open(os.path.join(p, 'frames.ndjson')) if l.strip().endswith(']')]
        return s, rows
    d = json.load(open(p)); s = d['summary']
    return s, [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
def flen(h):
    m = re.search(r'f[0-9a-z]+:(\d+)', h or ''); return int(m.group(1)) if m else None
UNLIT = re.compile(r'MeshBasicMaterial|ShaderMaterial|PointsMaterial|SpriteMaterial|LineBasicMaterial|MeshDepthMaterial|MeshDistanceMaterial')
FEATURE = (0, 3688, -3688)  # one more block of text that some builds carry and some do not (not a light); both forms are tried
def lit(l): return not UNLIT.search(l[2]) and (flen(l[7]) or 0) > 30000
# The anchor run: per material, text length -> count. The longest text of a material in the 494xw run is taken as 14
# lights; its other lengths are placed against that one.
anchor = collections.defaultdict(dict)
ARGS = [v for v in sys.argv[1:] if not v.startswith("--")]
if ARGS[0] != "-":
    tmp = collections.defaultdict(set)
    for l in load(ARGS[0])[0]['linkList']:
        if lit(l): tmp[l[2]].add(flen(l[7]))
    for name, lens in tmp.items():
        top = max(lens); anchor[name][top] = 14
        for x in lens:
            ks = {k for k in range(21) for f in FEATURE if P[14] - P[k] == top - x - f}
            if len(ks) == 1: anchor[name][x] = ks.pop()
def count(l):
    if len(l) > 8 and l[8] is not None: return l[8], 'read'
    if not lit(l): return 'none', 'no light text'
    fl = flen(l[7]); got = set()
    for xl, nx in anchor.get(l[2], {}).items():
        for n in range(21):
            for f in FEATURE:
                if P[n] - P[nx] == fl - xl - f: got.add(n)
    return (got.pop(), 'worked out') if len(got) == 1 else (None, 'not found' if not got else 'two answers')
NAMES = '--names' in sys.argv
for a in ARGS[1:]:
    title, p = a.split('=', 1); s, rows = load(p); L = s.get('linkList') or []; sm = s['samples']
    i4 = [i for i, x in enumerate(sm) if x.get('a') == '4a' and not x.get('esc')]
    if not i4: print(f'== {title}: never in area 4a'); continue
    t_in = sm[i4[0]]['t']; t_out = sm[i4[-1] + 1]['t'] if i4[-1] + 1 < len(sm) else rows[-1][0]
    marks = {m['label'][3:]: m['t'] for m in s.get('marks') or [] if str(m['label']).startswith('tr:')}
    w0 = marks.get('start', t_in - 20000); w1 = marks.get('out_aisle', t_out + 8000)
    print(f'== {title}')
    print('   | Seconds after the area turned to 4a | Programs built in the frame | Point lights they are written for (count of programs) | How known | Count of the same materials at their build before |')
    print('   |---|---|---|---|---|')
    for r in rows:
        if not (w0 <= r[0] <= w1 + 1): continue
        got = [l for l in L if r[0] - r[1] <= l[0] < r[0]]
        if len(got) < 8: continue
        c = collections.Counter(); how = collections.Counter(); before = collections.Counter()
        for l in got:
            n, h = count(l); c[n] += 1; how[h] += 1
            prev = [q for q in L if q[2] == l[2] and q[0] < l[0]] if lit(l) else []
            if prev: before[count(prev[-1])[0]] += 1
            if NAMES and lit(l): print(f"        {l[2][:64]:64s} {count(prev[-1])[0] if prev else 'first build'} -> {n}")
        f = lambda cc: ', '.join(f"{'not found' if k is None else k}: {v}" for k, v in sorted(cc.items(), key=lambda kv: str(kv[0])))
        print(f"   | {(r[0] - t_in) / 1000:+.1f} | {len(got)} | {f(c)} | {', '.join(f'{k} {v}' for k, v in how.items())} | {f(before) or 'none'} |")
