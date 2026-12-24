#!/usr/bin/env python3
# Job 494xa (ruling 538ww item 3): every frame over 1 s of one cause run (DTE_CAUSE=1), read from the result file only.
# Per frame: when it began and ended, the place (area and state of the game), the tick, the programs built in it,
# the seconds inside shader build calls, what else the frame held, and each material built with the point-light count
# its program is written for and the count of the same material at its build before.
# The tick: the probe keeps the game's tick only at each change of state (the last tick seen in a state), so a frame
# inside a state gets the two ticks it lies between; "exact" only where both are the same.
# Usage: frames_over.py [--materials] "<title>=<gpu result json | local run folder>" ...
import base64, gzip, json, os, sys
from collections import Counter, defaultdict
def load(p):
    if os.path.isdir(p):
        s = json.load(open(os.path.join(p, 'summary.json')))
        return s, [json.loads(l) for l in open(os.path.join(p, 'frames.ndjson')) if l.strip().endswith(']')]
    d = json.load(open(p)); s = d['summary']
    return s, [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
def frames(p):
    s, rows = load(p); sm = s['samples']; L = s.get('linkList') or []; ct = s.get('causeTable') or []
    marks = s.get('marks') or []; t_sess = next((m['t'] for m in marks if m['label'] == 'session_start'), None)
    out = []; k = 0
    for i, r in enumerate(rows):
        if r[1] < 1000: continue
        c = ct[k] if k < len(ct) else {}; k += 1
        cur = sm[r[2]] if r[2] < len(sm) else {}; prev = sm[r[2] - 1] if r[2] > 0 else {}
        got = [l for l in L if r[0] - r[1] <= l[0] < r[0]]
        mats = []
        for l in got:
            before = [x for x in L if x[2] == l[2] and x[0] < l[0]]
            n = l[8] if len(l) > 8 else None; b = (before[-1][8] if len(before[-1]) > 8 else None) if before else 'first build'
            mats.append((l[2], n, b))
        t0 = prev.get('tick') if prev.get('tick') is not None else cur.get('tick'); t1 = cur.get('tick')
        last_mark = [m for m in marks if m['t'] <= r[0] - r[1]]
        out.append(dict(n=k, start=(r[0] - r[1]) / 1000, end=r[0] / 1000, dur=r[1] / 1000, area=cur.get('a'), state=cur.get('s'), state_since=cur.get('t', 0) / 1000,
                        presenting=(t_sess is not None and r[0] > t_sess), tick=(t0, t1), pos_before=(prev.get('x'), prev.get('z')), pos_after=(cur.get('x'), cur.get('z')),
                        programs=len(got), shader=r[5] / 1000, c=c, mats=mats, mark=(last_mark[-1]['label'] if last_mark else None)))
    return out
def pos(v): return 'not known' if v[0] is None else f'{v[0]}, {v[1]}'
def d2(v): return (v[1] - v[0]) if v and v[0] is not None and v[1] is not None else 0
MATS = '--materials' in sys.argv
for a in [v for v in sys.argv[1:] if not v.startswith('--')]:
    title, p = a.split('=', 1); fr = frames(p)
    print(f'== {title}: {len(fr)} frames over 1 s, {sum(f["dur"] for f in fr):.1f} s together')
    print('| No. | Began ; ended, s of page time | Length, s | Area and state | In the headset session | Tick (between) | Walker x, z at the end of the state before ; of this state | Programs built | Seconds inside shader build calls | Rest of the frame, s | Textures ; buffers ; vertex arrays created | Draw calls, frame before ; this | Triangles, frame before ; this | Meshes in the scene, before ; after | Garbage collection ; script compile, ms | Light counts (programs) |')
    print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    for f in fr:
        c = f['c']; gc = sum(v for kk, v in (c.get('gcMs') or {}).items() if kk in ('MinorGC', 'MajorGC')); comp = sum((c.get('compileMs') or {}).values())
        tk = f['tick']; tick = 'not known' if tk[1] is None else (f'{tk[0]} (exact)' if tk[0] == tk[1] else f'{tk[0]} to {tk[1]}')
        lc = Counter(m[1] for m in f['mats']); lcs = ', '.join(f"{n} for {k}" if k else f"{n} none" for k, n in sorted(lc.items(), key=lambda kv: -(kv[0] or 0))) or 'none built'
        dc = c.get('drawCalls') or [None, None]; tr = c.get('triangles') or [None, None]; me = c.get('sceneMeshes') or [None, None]
        print(f"| {f['n']} | {f['start']:.2f} ; {f['end']:.2f} | {f['dur']:.2f} | {f['area']} {f['state']} (since {f['state_since']:.2f}) | {'yes' if f['presenting'] else 'no, before it starts'} | {tick} | {pos(f['pos_before'])} ; {pos(f['pos_after'])} | {f['programs']} | {f['shader']:.2f} | {f['dur'] - f['shader']:.2f} | {d2(c.get('textures'))} ; {d2(c.get('buffers'))} ; {d2(c.get('vertexArrays'))} | {dc[0]} ; {dc[1]} | {tr[0]} ; {tr[1]} | {'not known' if me[0] is None else me[0]} ; {me[1]} | {gc} ; {comp} | {lcs} |")
    if MATS:
        for f in fr:
            print(f"-- frame {f['n']} ({f['area']} {f['state']}, {f['dur']:.2f} s, {f['programs']} programs). Material : lights now <- lights at its build before")
            g = defaultdict(list)
            for name, n, b in f['mats']: g[(n, b)].append(name.replace(' / Mesh', ' / ').replace('Material', ''))
            for (n, b), names in sorted(g.items(), key=lambda kv: (-(kv[0][0] or 0), str(kv[0][1]))):
                print(f"   {n if n else 'none'} <- {b if b else ('none' if b == 0 else b)}: {len(names)}: " + '; '.join(sorted(names)))
