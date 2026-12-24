#!/usr/bin/env python3
# Job 494xa, order 495bh (ruling 538zn): the frames around the first sight of one area on the way in, read from the
# result file of a walk's job (the probe's frame rows: page ms at frame end, gap ms, state, work ms, programs, ms
# inside shader build calls; the probe's samples: page ms, area, state, tick). Reads only.
# Usage: first_sight.py <area id> <result.json> [more.json ...]
# The window runs from the last sample in the area before (on the way in) to 10 s after the first sample in the area
# itself. The samples are taken now and then, not every frame, so the window is a bracket, not an exact moment.
import base64
import gzip
import json
import sys

area = sys.argv[1]
for src in sys.argv[2:]:
    j = json.load(open(src))
    s = j["summary"]
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(j["frames_gz_b64"])).decode().splitlines() if x.strip()]
    start = next((m["t"] for m in (s.get("marks") or []) if m.get("label") == "session_start"), None)
    samples = [x for x in s["samples"] if x.get("tick") is not None and not x.get("esc")]
    first = next((x for x in samples if str(x.get("a")) == area), None)
    if first is None:
        print(f"{j['label']} | area {area} never sampled on the way in")
        continue
    before = [x for x in samples if x["t"] < first["t"]]
    b = before[-1] if before else None
    lo = b["t"] if b else first["t"] - 10000
    hi = first["t"] + 10000
    win = [r for r in rows if lo < r[0] <= hi and (start is None or r[0] > start)]
    longest = max(win, key=lambda r: r[1]) if win else None
    print(f"{j['label']} | area {area} first sampled at {first['t']} ms (tick {first['tick']}, state {first.get('s')}) | "
          f"sample before it at {b['t'] if b else None} ms (tick {b['tick'] if b else None}, area {b.get('a') if b else None}, state {b.get('s') if b else None})")
    print(f"  window {lo / 1000:.3f} s to {hi / 1000:.3f} s | frames {len(win)} | over 250 ms {sum(1 for r in win if r[1] > 250)} | over 500 ms {sum(1 for r in win if r[1] > 500)} | "
          f"over 1 s {sum(1 for r in win if r[1] > 1000)} | programs {sum(r[4] for r in win)} | ms in shader calls {sum(r[5] for r in win):.0f}")
    if longest:
        print(f"  longest frame {longest[1]:.1f} ms ending at {longest[0] / 1000:.3f} s | work {longest[3]} ms | programs {longest[4]} | shader ms {longest[5]:.0f}")
    for r in sorted(win, key=lambda r: -r[1])[:6]:
        if r[1] > 250:
            print(f"    {r[1]:.1f} ms ending at {r[0] / 1000:.3f} s ({(r[0] - first['t']) / 1000:+.2f} s from the first sample in the area) | programs {r[4]} | shader ms {r[5]:.0f}")
