#!/usr/bin/env python3
# Job 494xa, job 5: the share of a steady frame's script time spent inside browser drawing calls, by call, per area.
# Reads summary.calls of a DTE_SPLIT=calls run: by[area][call] = [ms inside the call, count], frames[area] = steady frames.
# frames[area] = [steady frames, script ms summed, frame gap ms summed]. Timing every call costs time itself, so the
# script figure of such a run is higher than in a plain split run.
# "p7" = presenting, area 7 on the walk in; "p7e" = on the run out. Usage: calls_table.py <result.json> [top n]
import json, sys
d = json.load(open(sys.argv[1])); top = int(sys.argv[2]) if len(sys.argv) > 2 else 6
s = d['summary']; c = s['calls']
print(f"== {d['label']} | {s['size']['width']}x{s['size']['height']} | emulator's own clear {'on' if s.get('emulatorFrameClear', True) else 'off'} | wall {d['wall_s']} s | exit {d['exit']}")
for k, by in c['by'].items():
    fr = c['frames'].get(k)
    n = fr if isinstance(fr, (int, float)) else (fr[0] if fr else 0)
    if not n or not k.startswith('p'): continue
    tot = sum(v[0] for v in by.values()); cnt = sum(v[1] for v in by.values())
    best = sorted(by.items(), key=lambda kv: -kv[1][0])[:top]
    wk = fr[1] / n if isinstance(fr, list) else 0; gp = fr[2] / n if isinstance(fr, list) else 0
    print(f"  {k:4} | steady frames {n:5} | mean gap {gp:5.1f} ms | mean script {wk:5.1f} ms | in drawing calls {tot / n:5.2f} ms a frame | calls a frame {cnt / n:6.0f} | " + ', '.join(f"{a} {v[0] / n:.2f} ms ({v[1] / n:.0f})" for a, v in best))
