#!/usr/bin/env python3
# Job 494xa (measure only), Lead order files 66-69 of Dec 28: WHICH queued draw the GPU process is slow on, from a
# naming walk sent with DTE_CAUSE=1,DTE_SPLIT=draws (probe.mjs keeps it in summary.draws; see the 'draws' note there).
# Usage: slow_draws.py <result.json> [least ms, default 100]
# Per kept frame callback whose waits (the emulator's own first state read + the probe's asks) reach the least ms:
# page time, state, callback ms, draws, programs linked, then where the wait fell: at the emulator's first read of the
# frame (work queued before this frame, or something else in the GPU process), after a draw (that draw, with the
# program in use and the framebuffer it drew into) or at the end of the frame.
import json, sys
d = json.load(open(sys.argv[1])); s = d['summary']; sm = s['samples']; least = float(sys.argv[2]) if len(sys.argv) > 2 else 100
names = {l[1]: l[2] for l in s.get('linkList') or []}
dr = s.get('draws')
if not dr: sys.exit('no summary.draws in this result (not a DTE_SPLIT=draws run)')
T = dr['tot']
print(f"{d['label']} | commit {d['tree']['build_record']['commit'][:8]} | frame callbacks {T[0]} | asks {T[1]} | ms in asks after draws {T[2]:.0f} | at frame ends {T[3]:.0f} | in the emulator's first reads {T[4]:.0f} | callbacks with every draw asked {T[5]} | kept {len(dr['kept'])}")
def state(t):
    x = {}
    for y in sm:
        if y['t'] <= t + 250: x = y
        else: break
    return x
for t, ms, draws, links, hot, first, summ, end, asks, lst in dr['kept']:
    wait = max(first, 0) + summ + end
    if wait < least and ms < 250: continue
    x = state(t)
    print(f"\n{t/1000:8.2f} s | callback {ms:.0f} ms | {'headset' if x.get('p') else 'page'} | area {x.get('a')} {x.get('s')} tick {x.get('tick')} | draws {draws} | programs linked {links} | {'every draw asked' if hot else 'every 32nd draw asked'}")
    print(f"   emulator's first read {first:.1f} ms | after draws {summ:.1f} ms in {asks} asks | at the frame end {end:.1f} ms")
    for i, m, prog, fb, name in lst:
        if m >= 20 or hot: print(f"   after draw {i} ({name}) {m} ms | program #{prog} {names.get(prog, '')} | framebuffer {fb}")
