#!/usr/bin/env python3
# Job 494xa (measure only), Lead order file 76: reads a long-task run (DTE_CAUSE=1,DTE_LT=1).
# Usage: lt.py <result json> [least ms outside the frame callback, default 400]
import json, sys, bisect
d = json.load(open(sys.argv[1])); s = d['summary']; sm = s['samples']; lt = s.get('longTasks') or {}
least = float(sys.argv[2]) if len(sys.argv) > 2 else 400
print(d['label'], '| commit', d['tree']['build_record']['commit'][:8], '| env', d['env'], '| wall', d['wall_s'], '| host kB', d['machine']['cpu'].split()[-2], '| browser', s.get('browserVersion'))
print({k: s.get(k) for k in ('traceBytes', 'traceEventsAll', 'traceKept', 'profEvents', 'traceError')})
print({k: v for k, v in lt.items() if k != 'tasks'})
ts = [x['t'] for x in sm]
short = lambda u: str(u).split('?')[0].split('/')[-1][-60:] if u else ''
for t in lt.get('tasks', []):
    i = max(0, bisect.bisect_right(ts, t['startMs'] + t['ms']) - 1); x = sm[i] if sm else {}
    out = t['ms'] - t['frameCbMs']
    print(f"\n=== {t['startMs']/1000:.2f} s | {t['ms']} ms | {t['name']} | inside frame callbacks {t['frameCbMs']} ms | {'HEADSET' if x.get('p') else 'before/outside session'} | area {x.get('a')} {x.get('s')} tick {x.get('tick')} | samples {t['samples']} ({t['sampledMs']} ms)")
    if out < least: print('   (mostly inside the frame callback: not listed)'); continue
    print('   self by file:', [[a, short(b)] for a, b in t['selfByFile'][:8]])
    print('   top self:'); [print('     ', r[0], 'ms', r[1], short(r[2]), f"{r[3]}:{r[4]}") for r in t['selfTop'][:14]]
    print('   top total:'); [print('     ', r[0], 'ms', r[1], short(r[2]), f"{r[3]}:{r[4]}") for r in t['totalTop'][:22]]
    print('   heaviest stacks (leaf first):'); [print('     ', v, ' <- '.join(c[:9])) for v, c in t['stacks'][:5]]
    print('   longest trace events:', [[e[0], e[1], e[2], e[3][-70:]] for e in t['events'][:10]])
    print('   page calls in flight at start:', t['callsInFlight']); print('   started in the 2 s before:', t['callsBefore'][-6:]); print('   started inside:', t['callsInside'][:6]); print('   ended inside (+-50 ms):', t['callsEndedInside'][:6])
