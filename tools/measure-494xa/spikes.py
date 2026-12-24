#!/usr/bin/env python3
# Job 494xa: on slow (software) drawing most frames can be longer than one second, so "frames over 1 s" stops
# meaning "freeze". This counts, per area and phase, the frames over 1 s and, of those, the ones that stand out:
# at least 3 times the median of the 40 frames around them (20 before, 20 after). Reads a GPU job result file or a
# local out/work/494xa/<label>/ folder (summary.json + frames.ndjson). Usage: spikes.py <file-or-folder> [...]
import json, sys, gzip, base64, os, statistics
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery', '8': 'Burial Chamber', '9': 'Burial (escape start)'}
for p in sys.argv[1:]:
    if os.path.isdir(p):
        s = json.load(open(os.path.join(p, 'summary.json')))
        rows = [json.loads(l) for l in open(os.path.join(p, 'frames.ndjson')) if l.strip().endswith(']')]
    else:
        d = json.load(open(p)); s = d['summary']
        rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip()]
    samples = s['samples']
    pres = any(x.get('p') for x in samples)
    keep = [(t, dt, samples[si] if si < len(samples) else {}) for t, dt, si, *_ in rows]
    keep = [(t, dt, x) for t, dt, x in keep if x.get('a') is not None and bool(x.get('p')) == pres]
    out = {}
    for i, (t, dt, x) in enumerate(keep):
        esc = bool(x.get('esc')) or str(x.get('s')).startswith('escape_')
        k = (('escape ' if esc else 'walk ') + NAMES.get(x['a'], x['a']))
        o = out.setdefault(k, {'n': 0, 'over1s': 0, 'spikes': 0, 'longestSpikeMs': 0, 'spikeList': []})
        o['n'] += 1
        if dt >= 1000:
            o['over1s'] += 1
            around = [v[1] for v in keep[max(0, i - 20):i] + keep[i + 1:i + 21]]
            base = statistics.median(around) if around else 0
            if dt >= 3 * base:
                o['spikes'] += 1; o['longestSpikeMs'] = max(o['longestSpikeMs'], round(dt)); o['spikeList'].append(round(dt / 1000, 1))
    print(f"== {s['label']} | {'headset session' if pres else 'desktop page'} | {s['draw']} | frames {len(keep)}")
    tot = [0, 0, 0, 0]
    for k, o in out.items():
        l = o['spikeList']
        a = sum(1 for v in l if v <= 3); b = len(l) - a
        tot[0] += o['over1s']; tot[1] += o['spikes']; tot[2] += a; tot[3] += b
        print(f"   {k:32s} frames {o['n']:5d} | over 1 s {o['over1s']:4d} | standing out {o['spikes']:3d} (1-3 s {a}, over 3 s {b}) longest {o['longestSpikeMs']} ms | {l}")
    print(f"   TOTAL over 1 s {tot[0]} | standing out {tot[1]} (1-3 s {tot[2]}, over 3 s {tot[3]})")
