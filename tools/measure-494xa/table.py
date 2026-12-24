#!/usr/bin/env python3
# Job 494xa: one compact line per area for several result files, side by side. Usage: table.py <file> [<file> ...]
import json, sys
ORDER = ['1', '2', '3', '4', '4a', '5', '6', '7', '8']
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery', '8': 'Burial Chamber'}
for p in sys.argv[1:]:
    d = json.load(open(p))
    s = d['summary'] if isinstance(d.get('summary'), dict) else d
    if 'presenting' not in s:
        print(p, 'NO SUMMARY', d.get('exit'), str(d.get('log'))[-300:]); continue
    P = s['presenting'] if s['presenting']['all']['frames'] else s['notPresenting']
    which = 'headset session' if s['presenting']['all']['frames'] else 'desktop page'
    done = [l for l in str(d.get('log', '')).splitlines() if 'SUMMARY' in l or 'RESULT' in l or 'STOP' in l]
    print(f"== {s['label']} | {which} | {s['draw']} | {s['size']['width']}x{s['size']['height']} | link {s['link'].get('mbps', 'not throttled')} | exit {d.get('exit')} | wall {d.get('wall_s', s.get('wallS'))} s | final {s.get('final')}")
    print('   renderer', (s.get('gl') or {}).get('unmaskedRenderer'))
    for l in done[:2]: print('   ', l[:230])
    f = lambda a: f"{a['medianMs']:.1f} / {a['p95Ms']:.1f} / {a['worstMs']:.0f} (n {a['frames']}, >1s {a['over1000']})"
    for k in ORDER:
        if k in P['walkByArea']: print(f"   {NAMES[k]:16s} {f(P['walkByArea'][k])}")
    if P['escapeWhole'].get('frames'): print(f"   {'Escape whole':16s} {f(P['escapeWhole'])}")
    g = P['galleryFreezes']
    print(f"   Gallery >1s: entry {g['firstEntry']['framesOver1s']} longest {max(g['firstEntry']['longestMs'], 0)} | return {g['onReturn']['framesOver1s']} longest {g['onReturn']['longestMs']}")
    ge = P['walkByArea'].get('7'); gr = P['escapeByArea'].get('7')
    if ge: print(f"   Gallery worst frame: entry {ge['worstMs']:.0f}" + (f" | return {gr['worstMs']:.0f}" if gr else ''))
    print(f"   frames 1-3 s: {P['freezes1to3s']} | over 3 s: {P['freezesOver3s']}")
    print('   long:', '; '.join(f"{x['area']}{'e' if x['phase']=='escape' else ''}:{x['ms']/1000:.1f}s@{x['state']}" for x in P['longFrames']))
    m = {x['label']: x for x in s.get('marks', [])}
    if 'mask_in_hand_state' in m:
        r = m.get('mask_pickup_refused_first'); h = m['mask_in_hand_state']; v = m.get('mask_mesh_visible')
        print(f"   mask: first refusal at {r['t'] if r else None} ms | in hand (state) at {h['t']} ms | mesh visible at {v['t'] if v else None} ms | wait from first refusal {((v or h)['t'] - r['t'])/1000 if r else 0:.2f} s")
    elif 'mask_pickup_refused_first' in m: print('   mask: refused first at', m['mask_pickup_refused_first']['t'], 'never in hand')
