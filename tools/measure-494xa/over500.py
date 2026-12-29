#!/usr/bin/env python3
# Job 494xa, Order 274: every presenting frame over 500 ms with what the probe can say about it.
# Usage: over500.py <result.json> [limit ms, default 500]
# Frame row: [end ms, frame ms, sample index, callback ms, programs linked in the frame, ms in shader build calls, programs, textures, buffers, vertex arrays, draw calls, triangles]
import json, gzip, base64, sys, bisect
D = json.load(open(sys.argv[1])); LIM = float(sys.argv[2]) if len(sys.argv) > 2 else 500
def run(name, d):
    s = d.get('summary')
    if not isinstance(s, dict): print(name, 'NO SUMMARY'); return
    sm = s['samples']
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip()]
    ss = next((m['t'] for m in s['marks'] if m['label'] == 'session_start'), None)
    names = {k: v['name'] for k, v in s['presenting']['walkByArea'].items()}
    T = [r[0] for r in rows]
    def idx(t): return max(bisect.bisect_right(T, t) - 1, 0)
    tb = s.get('texBytes') or {}; ser = tb.get('series') or []; ST = [x[0] for x in ser]
    def mib(t):
        i = bisect.bisect_right(ST, t) - 1; return ser[i][2] if i >= 0 else None
    res = [x for x in (s.get('resources') or []) if isinstance(x[0], (int, float))]
    ll = s.get('linkList') or []; lt = (s.get('longTasks') or {}).get('tasks') or []
    gq = s.get('gcq') or {}
    ct = s.get('causeTable') or []
    pres = [r for r in rows if sm[r[2]].get('p')]
    GPX = s.get('getParameter'); GPO = (GPX or {}).get('over20') or []
    G = [g for g in (d.get('gpu_util') or []) if isinstance(g, list)] if isinstance(d.get('gpu_util'), list) else []
    GT = [g[0] for g in G]; po = s.get('pageTimeOrigin'); gmed = sorted(G[q + 1][0] - G[q][0] for q in range(len(G) - 1))[len(G) // 2] if len(G) > 2 else None
    if po is None: G = []
    hit = [r for r in pres if r[1] > LIM]
    print('=' * 8, name, '| tree', d.get('tree'), '| presenting frames', len(pres), '| over', LIM, 'ms:', len(hit))
    for r in hit:
        t1 = r[0]; t0 = t1 - r[1]; x = sm[r[2]]; i = idx(t1); j0 = idx(t0 - 1000); j1 = idx(t1 + 1000)
        prev = rows[max(i - 30, 0):i]; nxt = rows[i + 1:i + 31]
        lkin = [v for v in ll if t0 - 5 <= v[0] <= t1 + 5]; lk1 = [v for v in ll if t0 - 1000 <= v[0] < t0 - 5]
        rs = [v for v in res if t0 - 1000 <= v[0] <= t1 + 1000]
        own = max((l for l in lt if min(l['startMs'] + l['ms'], t1) - max(l['startMs'], t0) > 0), key=lambda l: min(l['startMs'] + l['ms'], t1) - max(l['startMs'], t0), default=None)
        handoff = r[4] == 0 and r[5] < 20 and not lkin and own is not None and (own['selfTop'] or [[0, '']])[0][1] == 'onDeviceFrame' and own['selfTop'][0][0] > 0.8 * own['ms']
        print(f"- {round(r[1])} ms at session s {round((t1 - ss) / 1000, 1)} (page ms {round(t0)}..{round(t1)}) | area {x.get('a')} {names.get(str(x.get('a')), '?')} | {x.get('s')} | tick {x.get('tick')} | hand-off only: {handoff}")
        print(f"    in frame: callback {r[3]} ms | programs linked in frame {r[4]} | ms in shader build calls {r[5]} | draws {r[10]} tris {r[11]} | links in frame {len(lkin)} {[str(v[2])[:40] for v in lkin[:4]]} | links in the second before {len(lk1)}")
        b = rows[j0]; a = rows[j1]; p = rows[max(i - 1, 0)]
        print(f"    alive 1 s before / frame before / this frame / 1 s after: textures {b[7]} / {p[7]} / {r[7]} / {a[7]} | buffers {b[8]} / {p[8]} / {r[8]} / {a[8]} | vertex arrays {b[9]} / {p[9]} / {r[9]} / {a[9]} | programs {b[6]} / {p[6]} / {r[6]} / {a[6]} | texture MiB est. {mib(t0 - 1000)} / {mib(t0)} / {mib(t1)} / {mib(t1 + 1000)}")
        print(f"    30 frames before: programs linked {sum(q[4] for q in prev)} | ms in shader build calls {sum(q[5] for q in prev)} | longest frame {max((q[1] for q in prev), default=0)} | 30 frames after: programs linked {sum(q[4] for q in nxt)} | longest {max((q[1] for q in nxt), default=0)}")
        print(f"    responses finishing within 1 s: {len(rs)}, {round(sum(v[2] for v in rs) / 1048576, 2)} MiB {[(round(v[0] - t0), v[2], v[3][-44:]) for v in sorted(rs, key=lambda v: -v[2])[:4]]}")
        if own:
            gc = sum(a_[0] for a_ in own['selfTop'] if 'garbage' in a_[1])
            print(f"    long task {own['ms']} ms from page ms {own['startMs']} | {own['name']} {own['container']} | samples {own['samples']} | self: {[(a_[0], a_[1], a_[2][-26:]) for a_ in own['selfTop'][:4]]} | GC self ms {gc}")
            print(f"      by file: {[(a_[0], a_[1][-30:]) for a_ in own['selfByFile'][:4]]}")
            print(f"      trace events: {json.dumps(own['events'])[:400]}")
            print(f"      harness calls in flight at start: {json.dumps(own['callsInFlight'])[:260]} | started inside: {json.dumps(own.get('callsInside'))[:200]} | ended inside: {json.dumps(own.get('callsEndedInside'))[:200]}")
        else: print('    long task: none recorded')
        gin = [q for q in GPO if t0 - 5 <= q[0] <= t1 + 5]
        if GPX is not None: print(f"      getParameter calls over 20 ms starting inside this frame [ms from frame start, pname, ms]: {[(round(q[0] - t0, 1), q[1], q[2]) for q in gin]}")
        for k in ('longF', 'longT', 'longA'):
            v = [q for q in (gq.get(k) or []) if isinstance(q, list) and t0 - 1000 <= q[0] <= t1 + 1000]
            if v: print(f"      gcq.{k} within 1 s: {v[:6]}")
        pl = [q for q in (gq.get('pulls') or []) if t0 - 1000 <= q <= t1 + 1000]
        if pl: print(f"      probe pulls (harness read of the frame queue) within 1 s, relative to frame start: {[round(q - t0) for q in pl]}")
        cz = [c for c in ct if abs(c.get('tS', -9) * 1000 - t0) < 1500]
        for c in cz[:2]: print('      cause row:', json.dumps({k: c[k] for k in c if k in ('tS', 'ms', 'workMs', 'programsLinked', 'shaderCallMs', 'programs', 'textures', 'buffers', 'vertexArrays', 'drawCalls', 'gcEvents', 'lastMajorGcBefore', 'lastGcBefore')})[:700])
        if G:
            e0 = po + t0; e1 = po + t1
            k = max(bisect.bisect_right(GT, e0) - 1, 0); span = G[max(k - 2, 0):k + 4]
            gap = max((G[q + 1][0] - G[q][0] for q in range(max(k - 1, 0), min(k + 3, len(G) - 1)) if G[q + 1][0] > e0 and G[q][0] < e1), default=None)
            print(f"      GPU reader (nvidia-smi, own process, one read per {gmed} ms): its gap across this frame {gap} ms | reads [ms from frame start, busy %, GPU memory MiB]: {[(round(q[0] - e0), q[1], q[3]) for q in span]}")
    if GPX is not None:
        byp = {}
        for q in GPO: byp.setdefault(q[1], []).append(q[2])
        print(f"  getParameter (Order 277): calls {GPX.get('calls')} | ms in all {GPX.get('ms')} | longest {GPX.get('maxMs')} | emulator frame clear enabled at the end: {GPX.get('frameClearEnabled')} (switch set by the tool: {GPX.get('noClearSet')}) | calls over 20 ms: {len(GPO)} | by pname [count, sum ms, longest]: { {k: [len(v), round(sum(v), 1), max(v)] for k, v in byp.items()} }")
        for q in sorted(GPO, key=lambda q: -q[2])[:25]:
            x = sm[rows[idx(q[0] + q[2])][2]]
            print(f"    getParameter {q[1]} {q[2]} ms at page ms {q[0]} (session s {round((q[0] - ss) / 1000, 1) if ss else None}) | {names.get(str(x.get('a')), '?')} | {x.get('s')}")
    if G:
        big = sorted(((G[q + 1][0] - G[q][0], G[q][0]) for q in range(len(G) - 1) if ss is not None and G[q][0] > po + ss), reverse=True)[:8]
        def fr(e):  # longest presenting frame overlapping the reader gap that starts at epoch e
            c = [r for r in pres if r[0] + po >= e - 50 and r[0] - r[1] + po <= e + 1100]
            return round(max((r[1] for r in c), default=0))
        print(f"  GPU reader gaps in session, largest 8 [gap ms, session s, longest frame overlapping]: {[(g_, round((e - po - ss) / 1000, 1), fr(e)) for g_, e in big]}")
run('walk 1', D)
if 'then' in D: run('walk 2', D['then'])
if 'third' in D: run('walk 3', D['third'])
