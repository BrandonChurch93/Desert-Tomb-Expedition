#!/usr/bin/env python3
# Job 494xa: frames whose gap is long while the page's own frame work is short (the time is spent outside the frame
# callback). Usage: quiet_frames.py <least gap ms> <most work ms> "<name>=<run.json>" ...   Prints one line per run.
import base64, gzip, json, sys
least, most = float(sys.argv[1]), float(sys.argv[2])
NAMES = {'1': 'Dig Camp', '2': 'Tomb Front', '3': 'Entry Ramp', '4': 'Hall of Pillars', '4a': 'Treasury', '5': 'Blade Bridge', '6': 'Key Room', '7': 'Gallery of Kings', '8': 'Burial Chamber'}
for arg in sys.argv[3:]:
    name, path = arg.split('=', 1)
    j = json.load(open(path)); s = j['summary']['samples']
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(j['frames_gz_b64'])).decode().splitlines() if x]
    t0 = next((m['t'] for m in j['summary']['marks'] if m['label'] == 'session_start'), 0)
    hits = []
    for r in rows:
        if r[0] > t0 + 15000 and r[1] >= least and len(r) > 3 and r[3] is not None and r[3] <= most and r[2] is not None and r[2] < len(s):
            sm = s[r[2]]
            if sm.get('p'):
                hits.append(f"{r[1] / 1000:.2f} s (work {r[3]:.0f} ms) at {r[0] / 1000:.0f} s, {NAMES.get(str(sm.get('a')), sm.get('a'))}, {sm.get('s')}{', run out' if sm.get('esc') else ''}")
    print(f"{name} | wall {j['wall_s']} s | {'; '.join(hits) if hits else 'none'}")
