#!/usr/bin/env python3
# Job 494xa (measure only), Lead order file 74: reads a traced walk (DTE_CAUSE=1,DTE_SPLIT=calls,DTE_HEAP=1).
# Per frame of 1 s or more in the headset session: place, tick, GC events inside (trace), heap before/after (page),
# long-task entry, my own probe reads (pulls) inside the frame, and the WebGL call it spent its time in.
import json, sys
d = json.load(open(sys.argv[1])); s = d['summary']; sm = s['samples']; q = s.get('gcq') or {}
least = float(sys.argv[2]) if len(sys.argv) > 2 else 1000
print(d['label'], '| commit', d['tree']['build_record']['commit'][:8], '| env', d['env'], '| wall', d['wall_s'], '| host kB', d['machine']['cpu'].split()[-2], '| flags has precise:', '--enable-precise-memory-info' in s.get('flags', []))
print('trace events', s.get('traceEvents'), 'error', s.get('traceError'), '| longF', len(q.get('longF', [])), 'longT', len(q.get('longT', [])), 'pulls', len(q.get('pulls', [])))
ct = {round(l['tS'] * 1000): l for l in s.get('causeTable', [])}
slow = {c[0]: c for c in (s.get('calls') or {}).get('slow', [])}
mb = lambda v: None if v is None else round(v / 1048576, 1)
for t, ms, cur, work, links, h0, h1 in q.get('longF', []):
    x = sm[cur] if 0 <= cur < len(sm) else {}
    if ms < least: continue
    print(f"\n{t/1000:.1f} s | frame {ms} ms | script {work} ms | {'HEADSET' if x.get('p') else 'page (before session)'} | area {x.get('a')} {x.get('s')} tick {x.get('tick')} | links {links} | heap MB before {mb(h0)} after {mb(h1)}")
    l = min(ct.values(), key=lambda l: abs(l['tS'] * 1000 - t)) if ct else None
    if l and abs(l['tS'] * 1000 - t) < 5:
        print('   trace GC inside:', [[n, m, mb(a), mb(b)] for n, m, a, b in l.get('gcEvents', [])], '| gcMs', {k: v for k, v in (l.get('gcMs') or {}).items() if k in ('MajorGC', 'MinorGC')}, '| compileMs', l.get('compileMs'), '| other', l.get('otherTraceMs'))
        print('   last MajorGC before:', l.get('lastMajorGcBefore'), '| last GC before:', l.get('lastGcBefore'), '| run GC count', l.get('gcCount'))
    lt = [e for e in q.get('longT', []) if e[0] < t and e[0] + e[1] > t - ms]
    print('   long-task entries overlapping:', lt)
    print('   my probe reads inside the frame:', [p for p in q.get('pulls', []) if t - ms <= p <= t], '| nearest read before (s):', max([round((p - (t - ms)) / 1000, 2) for p in q.get('pulls', []) if p < t - ms] or [None]))
    c = min(slow.values(), key=lambda c: abs(c[0] - t)) if slow else None
    if c and abs(c[0] - t) < 5:
        print('   inside WebGL calls', c[5], 'ms; most time:', '; '.join(f"{n} {m} ms x{k}" for n, m, k in c[6][:4] if m >= 1)); print('   single calls >=20 ms:', [[n, m, e] for n, m, iu, a, e in c[7]][:6])
