#!/usr/bin/env python3
# Job 494xa (measure only), Lead order files 66/67 of Dec 28: the split by WebGL call of every frame of 250 ms or more
# of a naming walk sent with DTE_CAUSE=1,DTE_SPLIT=calls (probe.mjs keeps it in summary.calls.slow).
# Usage: slow_calls.py <result.json> [least frame ms, default 250]
# Per long frame: page time, frame ms, script ms, state, programs linked, ms inside all timed WebGL calls, then the
# calls that took the most time [name, ms, count] and every single call of 20 ms or more with the program it
# concerned (link number and three.js SHADER_NAME from the cause run's link list).
import json, sys
d = json.load(open(sys.argv[1])); s = d['summary']; sm = s['samples']; least = float(sys.argv[2]) if len(sys.argv) > 2 else 250
names = {l[1]: l[2] for l in s.get('linkList') or []}
slow = (s.get('calls') or {}).get('slow')
if slow is None: sys.exit('no summary.calls.slow in this result (not a DTE_SPLIT=calls run of the Dec 28 probe)')
print(f"{d['label']} | commit {d['tree']['build_record']['commit'][:8]} | long frames kept: {len(slow)}")
for t, ms, cur, work, links, glms, top, longs in slow:
    if ms < least: continue
    x = sm[cur] if 0 <= cur < len(sm) else {}
    print(f"\n{t/1000:8.1f} s | frame {ms} ms | script {work} ms | {'headset' if x.get('p') else 'page'} | area {x.get('a')} {x.get('s')} tick {x.get('tick')} | programs linked {links} | inside WebGL calls {glms} ms ({100*glms/max(ms,1):.0f}%)")
    print('   most time: ' + '; '.join(f"{n} {m} ms x{c}" for n, m, c in top[:6] if m >= 1))
    for n, m, inuse, arg, extra in longs:
        who = arg or inuse
        print(f"   single call {n} {m} ms | program #{who} {names.get(who, '')}{' (passed)' if arg else ' (in use)' if inuse else ''} | {extra}")
