# Job 494xa, order 495aq task 3: unpacks the returned text of one job_join.py call into a folder and prints what it holds.
#   python3 tools/measure-494xa/join_unpack.py <returned.json> <out folder>
# Written out: for each piece its log, the tool's record and sha256.txt (every frame); the PNG frames that came back
# (each checked against the sha256 read on the T4); the difference pictures; compares.json; returned-without-files.json.
import base64
import hashlib
import json
import os
import sys

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
j = json.load(open(src))
print(f"label {j.get('label')} | pieces {j.get('pieces_asked')} | compares {j.get('compares_asked')} | common {j.get('common')} | limit {j.get('limit_s')} s | exit {j.get('exit')} | work wall {j.get('wall_s')} s")
print(f"machine {j.get('machine', {}).get('gpu')} | GPU busy share and memory {j.get('gpu_util')}")
t = j.get("tree", {})
print(f"tree {t.get('name')} | files in checkout {t.get('files_in_checkout')} | identical {t.get('identical')} | different {t.get('different')} | missing {t.get('missing')} | only on the T4 {t.get('only_here')} | error {t.get('error')}")
br = t.get("build_record") or {}
print(f"build record as laid: commit {br.get('commit')} | code {br.get('codeHash')}")
print(f"page code file {j.get('page_code')} | stamp {j.get('stamp')} | pngjs {j.get('pngjs')}")
print(f"launch names set {j.get('env_set')}")
for p, h in (j.get("tool_files") or {}).items():
    print(f"  on the T4: {p} sha256 {h}")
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
    print(f"piece {name}: {p.get('command')} | exit {p.get('exit')} | wall {p.get('wall_s')} s | frames written {p.get('frames_written')} of {p.get('frames_asked')} ({p.get('frames_bytes')} bytes) | ticks {rec.get('firstFrameTick')} to {rec.get('lastFrameTick')} | s a frame mean {spf.get('mean')} median {spf.get('median')} max {spf.get('max')} first {spf.get('first')} | page errors {len(rec.get('pageErrors') or [])} | renderer {rec.get('renderer')} | code {rec.get('codeHash')} | start {rec.get('startState')} | end {rec.get('endState')}")
for key, b64 in (j.get("frames_b64") or {}).items():
    name, fn = key.split("/")
    data = base64.b64decode(b64)
    h = hashlib.sha256(data).hexdigest()
    want = j["pieces"][name]["sha256"].get(fn)
    open(os.path.join(out, name, fn), "wb").write(data)
    print(f"frame {key}: {len(data)} bytes, sha256 {h}, {'same as read on the T4' if h == want else 'DIFFERS from the T4 reading ' + str(want)}")
for key, b64 in (j.get("difference_b64") or {}).items():
    pair, fn = key.split("/")
    d = os.path.join(out, "diff-" + pair)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, fn), "wb").write(base64.b64decode(b64))
    print(f"difference picture {key}: {len(base64.b64decode(b64))} bytes")
json.dump(j.get("compares") or [], open(os.path.join(out, "compares.json"), "w"), indent=1)
for c in j.get("compares") or []:
    print(f"compare {c.get('a')} from frame {c.get('a_first')} against {c.get('b')} from frame {c.get('b_first')}, {c.get('count')} pairs: exit {c.get('exit')} | {c.get('wall_s')} s | summary {c.get('summary')} | error {c.get('error')} | stderr {(c.get('stderr') or '')[-300:]}")
slim = {k: v for k, v in j.items() if not k.endswith("_b64")}
for p in (slim.get("pieces") or {}).values():
    p.pop("log", None)
json.dump(slim, open(os.path.join(out, "returned-without-files.json"), "w"), indent=1)
