#!/usr/bin/env python3
# Job 494xa: is a shading program, once built, ever drawn with? Reads a cause run's summary.progUse
# ([link number, link time, draw calls in all, first draw, last draw, {framebuffer: draws within 1 s of the link},
# {framebuffer: draws later}]; framebuffer 0 = the page's canvas, which is the emulated headset's picture) and
# summary.linkList (names), joins both to the frames by the page's clock, and sorts every program into:
#   NEVER   no draw call ever ran with it
#   ONCE    drawn with only within one second of its build (a warm-up or one capture), never again
#   OFF     drawn with later, but never to the picture (off-screen targets only)
#   PICTURE drawn with to the picture later than one second after its build
# Usage: use_table.py <result.json> [...]
import json, sys, gzip, base64, bisect, collections
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery', '8': 'Burial', '9': 'Escape start'}
def kind(u):
    if u[2] == 0: return 'NEVER'
    if not u[6]: return 'ONCE'
    if not u[6].get('0'): return 'OFF'
    return 'PICTURE'
for p in sys.argv[1:]:
    d = json.load(open(p)); s = d['summary']; sm = s['samples']; ll = s.get('linkList') or []; use = s.get('progUse')
    print(f"== {d['label']} | page {d.get('page_code')} | wall {d['wall_s']} s | exit {d['exit']} | links {len(ll)} | use rows {len(use) if use else use} {s.get('progUseError') or ''}")
    if not use: continue
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
    ends = [r[0] for r in rows]; uby = {u[0]: u for u in use}
    tot = collections.Counter(); grp = collections.defaultdict(collections.Counter); grpms = collections.defaultdict(float)
    frames = collections.defaultdict(list)
    for l in ll:
        u = uby.get(l[1])
        if not u or abs(u[1] - l[0]) > 50: continue          # a link of an earlier page of the same run
        i = min(bisect.bisect_left(ends, l[0]), len(rows) - 1); r = rows[i]; x = sm[r[2]] if r[2] < len(sm) else {}
        esc = bool(x.get('esc')) or str(x.get('s')).startswith('escape_')
        k = kind(u); tot[k] += 1; frames[i].append((l, k))
        g = ('out ' if esc else 'in  ') + NAMES.get(x.get('a'), str(x.get('a'))); grp[g][k] += 1
    print('   ALL PROGRAMS BUILT: ' + ', '.join(f"{k} {tot[k]}" for k in ('PICTURE', 'OFF', 'ONCE', 'NEVER')))
    print('   BY WHERE THE WALKER STOOD WHEN IT WAS BUILT:')
    for g, c in grp.items(): print(f"     {g:20} | " + ', '.join(f"{k} {c[k]}" for k in ('PICTURE', 'OFF', 'ONCE', 'NEVER')))
    # frames of 250 ms or more, by what their programs were good for
    cls = collections.defaultdict(lambda: [0, 0.0, 0])
    for i, L in frames.items():
        r = rows[i]
        if r[1] < 250: continue
        ks = set(k for _, k in L)
        c = 'only programs never drawn to the picture afterwards' if 'PICTURE' not in ks else ('only programs drawn to the picture later' if ks == {'PICTURE'} else 'both kinds')
        x = sm[r[2]] if r[2] < len(sm) else {}
        esc = bool(x.get('esc')) or str(x.get('s')).startswith('escape_')
        key = (('out ' if esc else 'in  ') + NAMES.get(x.get('a'), str(x.get('a'))), c)
        cls[key][0] += 1; cls[key][1] += r[1]; cls[key][2] += len(L)
    print('   FRAMES OF 250 ms OR MORE THAT BUILT A PROGRAM:')
    for (g, c), v in cls.items(): print(f"     {g:20} | {c:52} | frames {v[0]:3} | {v[1] / 1000:6.1f} s | links {v[2]:3}")
    # the programs that lost tone mapping against the last of their name
    notm = collections.Counter(); 
    for i, L in frames.items():
        for l, k in L:
            if 'f TONE_MAPPING' in l[6]: notm[k] += 1
    print('   PROGRAMS BUILT WITHOUT TONE MAPPING where the last of the same name had it: ' + ', '.join(f"{k} {notm[k]}" for k in ('PICTURE', 'OFF', 'ONCE', 'NEVER')))
    fbs = collections.Counter()
    for u in use:
        for k, v in u[6].items(): fbs[k] += v
    print('   DRAW CALLS LATER THAN 1 s AFTER THE BUILD, by framebuffer: ' + ', '.join(f"{k}: {v}" for k, v in fbs.most_common(6)))
