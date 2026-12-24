#!/usr/bin/env python3
# Job 494xa, job 495ao (orders 25, ruling 538yd): the time before the headset session of one whole-game walk, read
# from the result file of its job (the probe's frame rows: page ms at frame end, gap ms, state, work ms, programs,
# ms inside shader build calls). Reads only. Usage: loading_view.py <result.json> [more.json ...]
# "Ready" is the first read of the game state by the drive; "session start" is the probe's session_start mark.
import base64, collections, gzip, json, sys

for path in sys.argv[1:]:
    d = json.load(open(path)); s = d['summary']
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip()]
    t0 = [m['t'] for m in s['marks'] if m['label'] == 'session_start'][0]
    ready = next((x['t'] for x in s['samples'] if x.get('s')), None)
    print(f"== {d.get('label') or s.get('label')} | page open to the first game state read {ready} ms | to session start {t0} ms")
    for name, lo, hi in (('page open to ready', 0, ready), ('ready to session start', ready, t0)):
        part = [r for r in rows if lo < r[0] < hi] if name != 'page open to ready' else [r for r in rows if r[0] <= hi]  # a frame ending at the ready read itself counts before ready, once
        if not part:
            print(f"  {name}: no frame row"); continue
        gaps = [r[1] for r in part]
        first = part[0][0] - part[0][1]
        c = collections.Counter(int(r[0] // 1000) for r in part)
        secs = range(int(lo // 1000), int(hi // 1000) + 1)
        print(f"  {name}: {len(part)} frame rows | first row begins at {round(first, 1)} ms | longest gap {max(gaps)} ms | gaps over 500 ms {sum(1 for g in gaps if g > 500)} | over 1 s {sum(1 for g in gaps if g > 1000)} | "
              f"whole seconds with no frame end {sum(1 for i in secs if c.get(i, 0) == 0)} of {len(secs)} | programs {sum(r[4] for r in part)} | ms in shader build calls {round(sum(r[5] for r in part))}")
        for r in sorted(part, key=lambda r: -r[1])[:6]:
            if r[1] > 250:
                print(f"    gap {r[1]} ms ending at {r[0]} ms | work {r[3]} ms | programs {r[4]} | shader ms {r[5]}")
    last = [r for r in rows if r[0] < t0][-1]
    print(f"  from the end of the last frame before the session to session start: {round(t0 - last[0], 1)} ms")
