#!/usr/bin/env python3
# Job 494xa, Lead order file 78: from a traced walk (DTE_CAUSE=1,DTE_LT=1), every page long task of 50 ms or more while
# the headset session presents, split by kind (run-with-probe.mjs / probe.mjs longTaskProfiles opt.all):
#   emulator kind = half or more of its sampled time in the emulator's own script (onDeviceFrame)
#   GL-call kind  = half or more inside a WebGL call (the browser's side: shader build and the like)
#   no script     = half or more in no script at all (the browser's own work: '(program)')
#   app kind      = the rest (game code, three.js, garbage collection)
# Prints the largest outside the emulator kind, how many are over 100 ms, and the three worst with their functions.
# Usage: lt78.py <result.json> [how many worst, default 3]
import json, sys
d = json.load(open(sys.argv[1])); s = d['summary']; lt = s.get('longTasks') or {}; n = int(sys.argv[2]) if len(sys.argv) > 2 else 3
al = lt.get('all') or []; det = {round(t['startMs']): t for t in lt.get('tasks', [])}
kind = lambda t: 'emulator' if t['emuMs'] >= 0.5 * t['ms'] else ('GL call' if t['glMs'] >= 0.5 * t['ms'] else ('no script' if t['otherMs'] >= 0.5 * t['ms'] else 'app'))
print('ready wait:', json.dumps(s.get('readyWait'))[:500])
print('session span on the page clock (ms):', lt.get('presentingSpanMs'), '| long tasks of 50 ms or more, all:', len(al), '| while presenting:', sum(1 for t in al if t['presenting']), '| before the session:', sum(1 for t in al if not t['presenting'] and lt.get('presentingSpanMs') and t['startMs'] < lt['presentingSpanMs'][0]))
pre = [t for t in al if lt.get('presentingSpanMs') and t['startMs'] < lt['presentingSpanMs'][0]]
print('before the session: sum', round(sum(t['ms'] for t in pre)), 'ms | largest', max([t['ms'] for t in pre], default=None))
P = [t for t in al if t['presenting']]
for k in ('emulator', 'GL call', 'no script', 'app'):
    q = [t for t in P if kind(t) == k]
    print(f"  {k:9s}: {len(q):5d} tasks | over 100 ms {sum(1 for t in q if t['ms'] > 100):4d} | over 400 ms {sum(1 for t in q if t['ms'] >= 400):3d} | over 1 s {sum(1 for t in q if t['ms'] > 1000):2d} | largest {max([t['ms'] for t in q], default=None)} | sum {round(sum(t['ms'] for t in q))} ms")
out = sorted([t for t in P if kind(t) != 'emulator'], key=lambda t: -t['ms'])
print('OUTSIDE THE EMULATOR KIND while presenting: largest', out[0]['ms'] if out else None, 'ms | over 100 ms:', sum(1 for t in out if t['ms'] > 100), '| outside the frame callback (callback under half) over 100 ms:', sum(1 for t in out if t['ms'] > 100 and t['frameCbMs'] < 0.5 * t['ms']))
for t in out[:n]:
    print(f"- {t['ms']} ms at {t['startMs'] / 1000:.2f} s | {kind(t)} kind | area {t['area']} {t['state']} tick {t['tick']} | in frame callback {t['frameCbMs']} | app {t['appMs']} gl {t['glMs']} gc {t['gcMs']} emulator {t['emuMs']} other {t['otherMs']}")
    print('    top self:', t['top'])
    x = det.get(round(t['startMs']))
    if x:
        print('    total :', [(q[0], q[1], str(q[2]).split('/')[-1], q[3], q[4]) for q in x['totalTop'][:14]])
        print('    byFile:', [(q[0], str(q[1]).split('/')[-1]) for q in x['selfByFile'][:6]])
        print('    calls in flight at start:', x.get('callsInFlight'), '| last before:', (x.get('callsBefore') or [None])[-1])
