#!/usr/bin/env python3
# Job 494xa / 494ye: the Treasury crossing of one or more runs. For each run it lists every frame of at least
# <least ms> between the walk towards the Treasury door and the way back to the aisle of the Hall of Pillars:
# where it fell, how long it was, how many shading programs were built in it and how many of those were second
# builds (a program of a name that had been built before in the run).
# Where: runs of make-torch-drive.mjs with DTE_DRIVE_TREASURY=1 set marks tr:<point>; the place of a frame is then
# the leg between two marks. Older runs have no marks; their place is the area of the game state and the seconds
# before or after the walker's area turned to 4a (the Treasury door).
# Usage: crossing_table.py <least ms> [--names] [--legs] "<title>=<run.json or local run folder>" ...      (measure only; reads result files)
import json, sys, gzip, base64, os
LEGS = [('start', 'aisle', 'Hall of Pillars, aisle to the Treasury turn'), ('aisle', 'gap', 'Hall of Pillars doorway (aisle to the gap in the trough)'),
        ('gap', 'door', 'Treasury approach (trough gap to the door)'), ('door', 'chest', 'First Treasury entry (door to the chests)'),
        ('chest', 'looked', 'First Treasury entry (looking round)'), ('looked', 'pried', 'Jewel pickup (to the chest, lid pried)'),
        ('pried', 'jewel', 'Jewel pickup (jewel taken)'), ('jewel', 'wall', 'Inside, after the pickup'), ('looked', 'wall', 'Inside, to the carved wall'),
        ('wall', 'held', 'Inside, standing (hold)'), ('held', 'out_door', 'Back out (to the door)'), ('wall', 'out_door', 'Back out (to the door)'),
        ('out_door', 'out_aisle', 'Back out (door to the aisle)')]
def load(p):
    if os.path.isdir(p):  # a run on this machine: the folder that run-with-probe.mjs writes
        s = json.load(open(os.path.join(p, 'summary.json')))
        rows = [json.loads(l) for l in open(os.path.join(p, 'frames.ndjson')) if l.strip().endswith(']')]
        return {'label': s.get('label'), 'page_code': 'see the run notes (local run)'}, s, rows
    d = json.load(open(p)); s = d['summary']
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
    return d, s, rows
least = float(sys.argv[1])
for a in [v for v in sys.argv[2:] if not v.startswith('--')]:
    title, p = a.split('=', 1)
    d, s, rows = load(p)
    sm = s['samples']; links = s.get('linkList') or []
    marks = {m['label'][3:]: m['t'] for m in s.get('marks') or [] if str(m['label']).startswith('tr:')}
    i4 = [i for i, x in enumerate(sm) if x.get('a') == '4a' and not x.get('esc')]
    if not i4: print(f'== {title}: the run never entered area 4a'); continue
    t_in = sm[i4[0]]['t']; t_out = sm[i4[-1] + 1]['t'] if i4[-1] + 1 < len(sm) else rows[-1][0]
    w0 = marks.get('start', t_in - 20000); w1 = marks.get('out_aisle', t_out + 8000)
    def leg(t):
        if not marks: return None
        for a0, a1, name in LEGS:
            if a0 in marks and a1 in marks and marks[a0] < t <= marks[a1] + 1: return name
        return 'outside the marks'
    def built(t, dt):
        got = [l for l in links if t - dt <= l[0] < t]
        return len(got), sum(1 for l in got if l[3] == 0), got
    inwin = [r for r in rows if w0 <= r[0] <= w1 + 1]
    big = [r for r in inwin if r[1] >= least]
    over1 = [r for r in inwin if r[1] >= 1000]
    print(f"== {title} | {d['label']} | page {d.get('page_code')} | {'marks ' + ' '.join(marks) if marks else 'no marks (older drive)'} | program list {'yes, ' + str(len(links)) + ' in the run' if links else 'NOT RECORDED in this run'}")
    print(f"   crossing window {(w1 - w0) / 1000:.1f} s, {len(inwin)} frames; frames over 1 s: {len(over1)} ({' + '.join(f'{r[1] / 1000:.2f}' for r in over1) or 'none'} s); longest frame {max(r[1] for r in inwin) / 1000:.2f} s; programs built in the window: {sum(built(r[0], r[1])[0] for r in inwin) if links else 'not recorded'}")
    if marks and links and '--legs' in sys.argv:
        # Per leg of the marked path: its length, its longest frame, the programs built in it and the most in one frame.
        print('   | Leg | Seconds | Frames | Frames over 1 s | Longest frame, s | Programs built in the leg | Of them second builds | Most programs in one frame | Seconds inside shader build calls (leg ; longest frame) | Point lights the programs are written for |')
        print('   |---|---|---|---|---|---|---|---|---|---|')
        order = [k for k in ['start', 'aisle', 'gap', 'door', 'chest', 'looked', 'pried', 'jewel', 'wall', 'held', 'out_door', 'out_aisle'] if k in marks]
        names = {(a0, a1): nm for a0, a1, nm in LEGS}
        for a0, a1 in zip(order, order[1:]):
            fr = [r for r in rows if marks[a0] < r[0] <= marks[a1] + 1]
            got = [l for l in links if marks[a0] <= l[0] < marks[a1]]
            per = [built(r[0], r[1])[0] for r in fr]
            pl = sorted(set(l[8] for l in got if len(l) > 8 and l[8] is not None))
            # row[5] of a frame = ms spent inside the WebGL shader build calls (compile, link, first status read) in it
            sh = sum(r[5] for r in fr if len(r) > 5) / 1000; top = max(fr, key=lambda r: r[1]) if fr else None
            shtop = (top[5] / 1000) if top and len(top) > 5 else 0
            print(f"   | {names.get((a0, a1), a0 + ' to ' + a1)} | {(marks[a1] - marks[a0]) / 1000:.1f} | {len(fr)} | {sum(1 for r in fr if r[1] >= 1000)} | {max([r[1] for r in fr] or [0]) / 1000:.2f} | {len(got)} | {sum(1 for l in got if l[3] == 0)} | {max(per or [0])} | {sh:.2f} ; {shtop:.2f} | {', '.join(str(x) for x in pl) if pl else 'not recorded'} |")
    print('   | Place | Seconds after the area turned to 4a | Frame, s | Area, state | Programs built in the frame | Of them second builds |')
    print('   |---|---|---|---|---|---|')
    for r in big:
        x = sm[r[2]] if r[2] < len(sm) else {}
        n, sec, got = built(r[0], r[1]) if links else (None, None, [])
        place = leg(r[0]) or {'4': 'Hall of Pillars side', '4a': 'Treasury', '5': 'Blade Bridge side (not the crossing)'}.get(x.get('a'), 'area ' + str(x.get('a')))
        if len(sys.argv) > 2 and '--names' in sys.argv and n and r[1] >= 1000:
            from collections import Counter
            c = Counter((l[2], 'second' if l[3] == 0 else 'first', ('+' + ','.join(l[5]) + ' -' + ','.join(l[6]))[:90]) for l in got)
            for (nm, k, df), cnt in c.most_common(): print(f"        {cnt:3d} x {k:6s} {nm[:70]:70s} {df}")
        print(f"   | {place} | {(r[0] - t_in) / 1000:+.1f} | {r[1] / 1000:.2f} | {x.get('a')}, `{x.get('s')}` | {n if links else 'not recorded'} | {sec if links else 'not recorded'} |")
