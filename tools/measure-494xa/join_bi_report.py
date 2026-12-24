# Job 494xa, order 495bi: unpacks the returned text of one job_join_bi.py call into a folder and prints what it holds.
#   python3 tools/measure-494xa/join_bi_report.py <returned.json> <out folder>
# Written out: for each piece its log, the tool's record and sha256.txt (every frame); the PNG frames that came back
# (each checked against the sha256 read on the T4); for each judged pair the judge's own JSON; returned-without-files.json.
# For each pair it prints the judge's figures (frames the same to the byte, the most pixels that differ in one frame,
# the largest difference of 255, frames that pass Ruling 538ym) and, as a second count that does not use the judge,
# the frames whose PNG sha256 (read on the T4 by the job) is the same at the same tick.
import base64
import hashlib
import json
import os
import sys

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
j = json.load(open(src))
print(f"label {j.get('label')} | common {j.get('common')} | limit {j.get('limit_s')} s | exit {j.get('exit')} | work wall {j.get('wall_s')} s")
print(f"machine {j.get('machine', {}).get('gpu')} | GPU busy share and memory {j.get('gpu_util')}")
t = j.get("tree", {})
print(f"tree {t.get('name')} | files in checkout {t.get('files_in_checkout')} | identical {t.get('identical')} | different {t.get('different')} | missing {t.get('missing')} | error {t.get('error')}")
br = t.get("build_record") or {}
print(f"build record as laid: commit {br.get('commit')} | code {br.get('codeHash')}")
print(f"page code file {j.get('page_code')} | stamp {j.get('stamp')} | pngjs {j.get('pngjs')} | carried {j.get('carried')}")
print(f"launch names set {j.get('env_set')}")
for p, h in (j.get("tool_files") or {}).items():
    print(f"  on the T4: {p} sha256 {h}")
ticks_of = {}
for name, p in (j.get("pieces") or {}).items():
    d = os.path.join(out, name)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "full.log"), "w").write(p.get("log", ""))
    rec = p.get("record") or {}
    if rec:
        json.dump(rec, open(os.path.join(d, "record.json"), "w"), indent=2)
    with open(os.path.join(d, "sha256.txt"), "w") as f:
        for n, h in sorted((p.get("sha256") or {}).items()):
            f.write(f"{h}  {n}\n")
    spf = rec.get("secondsPerFrame") or {}
    ps = (rec.get("pieceStart") or {}).get("starts")
    print(f"piece {name}: {p.get('command')}")
    print(f"   exit {p.get('exit')} | wall {p.get('wall_s')} s | frames written {p.get('frames_written')} of {rec.get('framesAsked')} ({p.get('frames_bytes')} bytes) | ticks {rec.get('firstFrameTick')} to {rec.get('lastFrameTick')} | tier {rec.get('tier')} {rec.get('size')} at {rec.get('fps')} a second | s a frame mean {spf.get('mean')} median {spf.get('median')} max {spf.get('max')} first {spf.get('first')} | tool wall {rec.get('wallSeconds')} s | page errors {len(rec.get('pageErrors') or [])} | renderer {rec.get('renderer')}")
    print(f"   eyes {[(e.get('name'), e.get('firstTick'), e.get('lastTick'), e.get('frames')) for e in rec.get('eyes') or []]} | piece start {json.dumps(ps)} | launch flags left out {rec.get('droppedLaunchFlags')} added {rec.get('outsideLaunchFlags')}")
    if rec.get("framesWritten"):
        ticks_of[name] = {rec["fromTick"] + round(k * rec["tickHz"] / rec["fps"]): (p.get("sha256") or {}).get(f"frame-{k:06d}.png") for k in range(rec["framesWritten"])}
for key, b64 in (j.get("frames_b64") or {}).items():
    name, fn = key.split("/")
    data = base64.b64decode(b64)
    h = hashlib.sha256(data).hexdigest()
    want = j["pieces"][name]["sha256"].get(fn)
    open(os.path.join(out, name, fn), "wb").write(data)
    print(f"frame back: {name}/{fn} {len(data)} bytes sha256 {h} | as read on the T4: {'same' if h == want else 'DIFFERENT ' + str(want)}")
for c in j.get("judges") or []:
    r = c.get("result") or {}
    rows = r.get("rows") or []
    json.dump(r, open(os.path.join(out, f"judge-{c['a']}-{c['b']}.json"), "w"), indent=1)
    a, b = ticks_of.get(c["a"], {}), ticks_of.get(c["b"], {})
    shared = sorted(set(a) & set(b))
    mine = sum(1 for k in shared if a[k] and a[k] == b[k])
    most = max(rows, key=lambda x: x["differing"]) if rows else None
    largest = max(rows, key=lambda x: x["maxDifference"]) if rows else None
    notsame = [x for x in rows if not x["sameBytes"]]
    print(f"pair {c['a']} against {c['b']}: judge exit {c.get('exit')} | error {c.get('error')} | wall {c.get('wall_s')} s | {c.get('stdout', '').strip()[-400:]}")
    print(f"   shared ticks {r.get('sharedTicks')} (first {rows[0]['tick'] if rows else None}, last {rows[-1]['tick'] if rows else None}) | same to the byte {r.get('sameBytes')} (second count by sha256 at the same tick: {mine} of {len(shared)}) | pass 538ym {r.get('passing')} | most pixels differing in one frame {most and (most['differing'], 'tick', most['tick'])} | largest difference {largest and (largest['maxDifference'], 'tick', largest['tick'])} | allowed pixels {rows[0]['allowedPixels'] if rows else None} | rule {r.get('rule')}")
    print(f"   frames not the same: {[(x['tick'], x['differing'], x['maxDifference']) for x in notsame][:70]}{' ...' if len(notsame) > 70 else ''}")
slim = {k: v for k, v in j.items() if not k.endswith("_b64")}
json.dump(slim, open(os.path.join(out, "returned-without-files.json"), "w"))
