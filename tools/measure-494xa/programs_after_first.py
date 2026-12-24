#!/usr/bin/env python3
# Job 494xa, order 495az (ruling 538yw): programs built per frame in the headset session after session frame 1,
# read from the result file of a walk's job (the probe's frame rows: page ms at frame end, gap ms, state, work ms,
# programs, ms inside shader build calls). Reads only. Usage: programs_after_first.py <result.json> [more.json ...]
import base64, collections, gzip, json, statistics, sys

for path in sys.argv[1:]:
    d = json.load(open(path)); s = d['summary']
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().splitlines() if l.strip()]
    t0 = [m['t'] for m in s['marks'] if m['label'] == 'session_start'][0]
    ready = next((x['t'] for x in s['samples'] if x.get('s')), None)
    ses = [r for r in rows if r[0] >= t0]
    pre = [r for r in rows if ready is not None and ready < r[0] < t0]
    print(f"== {d.get('label') or s.get('label')} | session start at {t0} ms | session frames {len(ses)} | median {round(statistics.median(r[1] for r in ses), 1)} ms")
    print(f"  ready to session start: {len(pre)} frames | programs {sum(r[4] for r in pre)} | most in one frame {max([r[4] for r in pre] or [0])} | longest frame {max([r[1] for r in pre] or [0])} ms | ms in shader calls {round(sum(r[5] for r in pre))}")
    f1 = ses[0]; print(f"  session frame 1: {f1[1]} ms | programs {f1[4]} | shader ms {f1[5]}")
    f2 = ses[1]; print(f"  session frame 2: {f2[1]} ms | programs {f2[4]} | shader ms {f2[5]}")
    after = ses[1:]; b = [r for r in after if r[4] > 0]
    print(f"  after frame 1: {len(after)} frames | programs {sum(r[4] for r in after)} in {len(b)} frames | most in one frame {max([r[4] for r in b] or [0])} | ms in shader calls {round(sum(r[5] for r in after))} | longest frame with a build {max([r[1] for r in b] or [0])} ms")
    c = collections.Counter(r[4] for r in b)
    print('  frames by programs built in them (programs: frames): ' + ', '.join(f'{k}: {c[k]}' for k in sorted(c)))
    for lo, hi in ((0, 10), (10, 30), (30, 60), (60, 120), (120, 1e9)):
        part = [r for r in after if t0 + lo * 1000 <= r[0] < t0 + hi * 1000]
        if part:
            print(f"  session s {lo} to {'end' if hi > 1e8 else hi}: programs {sum(r[4] for r in part)} | most in one frame {max(r[4] for r in part)} | longest frame {max(r[1] for r in part)} ms | frames over 1 s {sum(1 for r in part if r[1] > 1000)}")
    for r in sorted(b, key=lambda r: -r[4])[:8]:
        print(f"    {r[4]} programs in a frame of {r[1]} ms ending {round((r[0] - t0) / 1000, 2)} s into the session | shader ms {r[5]}")
