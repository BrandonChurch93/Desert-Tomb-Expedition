# Job 494xa, order 495bt: reads the returned texts of the job_first_draw_bt.py calls and prints the rows of the report.
#   python3 tools/measure-494xa/first_draw_bt_report.py <returned.json> [<returned.json> ...]
# Per call: the pieces (exit, frames, seconds a frame, the recorder's own lines about the run-up and the first frame),
# per judged pair the judge's rows at every shared tick (differing pixels, largest difference of 255, same bytes),
# and for a piece F (60 frames from tick 16,581) and a page C (frames 120 to 179, the same ticks) the seconds a frame.
import json
import re
import statistics
import sys


def stats(v):
    if not v:
        return "none"
    s = sorted(v)
    return f"n {len(v)} mean {statistics.mean(v):.3f} median {statistics.median(v):.3f} min {s[0]:.3f} max {s[-1]:.3f} sum {sum(v):.1f}"


for src in sys.argv[1:]:
    j = json.load(open(src))
    print(f"=== {j.get('label')} | tree {j.get('tree_name')} | carry {j.get('carry')} | limit {j.get('limit_s')} s | exit {j.get('exit')} | work wall {j.get('wall_s')} s | machine {j.get('machine', {}).get('gpu')} | GPU {j.get('gpu_util')}")
    t = j.get("tree", {})
    print(f"tree: files {t.get('files_in_checkout')} identical {t.get('identical')} different {t.get('different')} missing {t.get('missing')} error {t.get('error')} | build record commit {(t.get('build_record') or {}).get('commit')} code {(t.get('build_record') or {}).get('codeHash')}")
    for name, p in (j.get("pieces") or {}).items():
        rec = p.get("record") or {}
        each = rec.get("secondsOfEachFrame") or []
        log = p.get("log", "")
        runup = re.findall(r"(?:BO|BT) run-up to tick \d+: [^\n]*", log)
        warm = re.findall(r"(?:BT warm draw[^\n]*|piece start at tick[^\n]*)", log)
        f1 = re.findall(r"frame 1 of \d+, tick \d+, ([\d.]+) s; ([\d.]+) s so far", log)
        before_first = round(float(f1[0][1]) - float(f1[0][0]), 1) if f1 else None
        print(f"piece {name}: tool {p.get('tool')} env {p.get('env_added')} | exit {p.get('exit')} | wall {p.get('wall_s')} s | frames {p.get('frames_written')} of {rec.get('framesAsked')} | ticks {rec.get('firstFrameTick')} to {rec.get('lastFrameTick')} | renderer {rec.get('renderer')} | code {str(rec.get('codeHash'))[:12]} | page errors {len(rec.get('pageErrors') or [])}")
        print(f"   s a frame: {stats(each)} | first frame {each[0] if each else None} | without the first: {stats(each[1:])}")
        print(f"   tool start to the start of frame 1: {before_first} s | run-up line {runup} | {[w[:160] for w in warm]}")
        if name == "F" and len(each) >= 60:
            print(f"   COST 60 frames from tick 16,581 (piece): {stats(each[:60])} | frames 2 to 60: {stats(each[1:60])}")
        if name == "C" and len(each) >= 180:
            print(f"   COST 60 frames from tick 16,581 inside the page (frames 120 to 179): {stats(each[120:180])}")
            print(f"   page frames 0 to 119: {stats(each[:120])} | frames 180 to 246: {stats(each[180:])}")
    for c in j.get("judges") or []:
        r = c.get("result") or {}
        rows = r.get("rows") or []
        print(f"pair {c['a']}:{c['b']} judge exit {c.get('exit')} error {c.get('error')} | shared ticks {r.get('sharedTicks')} same bytes {r.get('sameBytes')} | " + " ; ".join(f"tick {x['tick']}: {x['differing']} px, largest {x['maxDifference']}, {'same bytes' if x['sameBytes'] else 'not same bytes'}" for x in rows))
