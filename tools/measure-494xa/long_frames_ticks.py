# Job 494xa (orders 25 and 26): for one or more walk results (the returned text of job_run.py), every frame of the
# headset session that is longer than 1 s, with the game tick of the last probe sample before the frame's end and of
# the next sample after it (the probe samples the game state now and then, not every frame, so the tick is a bracket).
#   python3 tools/measure-494xa/long_frames_ticks.py <returned.json> [<returned.json> ...]
import base64
import gzip
import json
import sys

for src in sys.argv[1:]:
    j = json.load(open(src))
    s = j["summary"]
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(j["frames_gz_b64"])).decode().splitlines() if x.strip()]
    start = next((m["t"] for m in (s.get("marks") or []) if m.get("label") == "session_start"), None)
    samples = [x for x in s["samples"] if x.get("tick") is not None]
    print(f"{j['label']} | samples with a tick {len(samples)} | session start at {start} ms after page open")
    for r in rows:
        end, dur = r[0], r[1]
        if dur <= 1000:
            continue
        before = [x for x in samples if x["t"] <= end + 0.5]
        after = [x for x in samples if x["t"] > end + 0.5]
        b = before[-1] if before else None
        a = after[0] if after else None
        in_session = start is not None and end > start
        print(f"  {dur:.0f} ms ending at {end / 1000:.3f} s | {'in the session' if in_session else 'before the session'} | programs {r[4]} | shader ms {r[5]:.0f} | last sample before the end: "
              + (f"tick {b['tick']} at {b['t']} ms, area {b.get('a')}, state {b.get('s')}, z {b.get('z')}" if b else "none")
              + " | next sample: " + (f"tick {a['tick']} at {a['t']} ms, area {a.get('a')}" if a else "none"))
