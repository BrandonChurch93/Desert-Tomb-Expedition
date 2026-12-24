#!/usr/bin/env python3
# Job 494xa, job 5: joins the GPU's own busy share (nvidia-smi on the job machine, four reads a second, in the result
# as gpu_util = [epoch ms, busy %, memory busy %, memory used MB]) to the areas of the walk by the page's clock
# (summary.pageTimeOrigin + the frame's page time). Per area and phase: frames, mean frame gap of the steady frames,
# mean script time, mean busy share while the walker was there, and their product = GPU busy time per frame.
# Usage: util_table.py <result.json> [...]
import json, sys, gzip, base64, bisect
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber', '9': 'Escape start at the mask'}
for p in sys.argv[1:]:
    d = json.load(open(p)); s = d['summary']; u = d.get('gpu_util') or []
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip().endswith(']')]
    org = s.get('pageTimeOrigin'); sm = s['samples']
    print(f"== {d['label']} | {s['size']['width']}x{s['size']['height']} | emulator's own clear {'on' if s.get('emulatorFrameClear', True) else 'off'} | wall {d['wall_s']} s | exit {d['exit']} | page {d.get('page_code')} | busy reads {len(u)}")
    if not u or not org:
        print('   no busy reads in this result'); continue
    # which area each busy read falls in: the frame that ends next after the read
    ft = [org + r[0] for r in rows]
    acc = {}; order = []
    def key(r):
        x = sm[r[2]] if r[2] < len(sm) else {}
        if x.get('a') is None or not x.get('p'): return None
        esc = bool(x.get('esc')) or str(x.get('s')).startswith('escape_')
        return ('escape ' if esc else 'walk   ') + NAMES.get(x['a'], x['a'])
    for r in rows:
        k = key(r)
        if k is None: continue
        if k not in acc: acc[k] = {'n': 0, 'steady': 0, 'gap': 0.0, 'work': 0.0, 'busy': [], 'long': 0.0}; order.append(k)
        a = acc[k]; a['n'] += 1
        if r[1] < 250 and r[4] == 0: a['steady'] += 1; a['gap'] += r[1]; a['work'] += r[3]
    for t, busy, *_ in u:
        i = bisect.bisect_left(ft, t)
        if i >= len(rows): continue
        r = rows[i]; k = key(r)
        if k is None or r[1] >= 250 or r[4] > 0: continue   # only reads that fall in steady frames
        acc[k]['busy'].append(busy)
    for k in order:
        a = acc[k]
        if not a['steady']: continue
        gap = a['gap'] / a['steady']; b = a['busy']
        if not b: print(f"   {k:34} | steady {a['steady']:5} | mean gap {gap:6.1f} ms | no busy read fell here"); continue
        m = sum(b) / len(b)
        print(f"   {k:34} | steady {a['steady']:5} | mean gap {gap:6.1f} ms | mean script {a['work'] / a['steady']:5.1f} ms | GPU busy {m:5.1f} % (reads {len(b):4}, at 95 % or more: {sum(1 for x in b if x >= 95) * 100 // len(b):3} %) | GPU busy time per frame {gap * m / 100:5.1f} ms")
