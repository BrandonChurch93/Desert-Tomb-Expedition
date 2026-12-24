# Job 494xa, job 494zz: unpacks the returned text of one job_record.py run into a folder and prints what it holds.
#   python3 tools/measure-494xa/record_unpack.py <returned.json> <out folder>
# Written out: full.log, the tool's record, the clip(s) and stills that came back (each checked against the sha256
# read on the T4), and returned-without-files.json (everything else the run returned).
import base64
import hashlib
import json
import os
import subprocess
import sys

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
j = json.load(open(src))


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries",
                        "stream=codec_name,width,height,r_frame_rate,nb_read_frames,pix_fmt,duration", "-of", "csv=p=0", path], capture_output=True, text=True)
    s = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", path], capture_output=True, text=True)
    return f"{r.stdout.strip()} | streams {s.stdout.split()}"


print(f"label {j.get('label')} | tool {j.get('tool')} {j.get('args')} | limit {j.get('limit_s')} s | exit {j.get('exit')} | command wall {j.get('wall_s')} s")
print(f"machine {j['machine']['gpu']} | GPU busy share and memory {j.get('gpu_util')}")
t = j.get("tree", {})
print(f"tree {t.get('name')} | files in checkout {t.get('files_in_checkout')} | identical {t.get('identical')} | different {t.get('different')} | missing {t.get('missing')} | only on the T4 {t.get('only_here')} | error {t.get('error')}")
br = t.get("build_record") or {}
print(f"build record as laid: commit {br.get('commit')} | code {br.get('codeHash')} | clean {br.get('workingTreeClean')}")
print(f"page code file {j.get('page_code')} | stamp {j.get('stamp')}")
print(f"ffmpeg {j.get('ffmpeg', {}).get('version')} | libx264 {'libx264' in j.get('ffmpeg', {}).get('h264_encoders', '')} | fallback {j.get('fallback')}")
print(f"launch names set {j.get('env_set')} | command {j.get('command')}")
for p, h in (j.get("tool_files") or {}).items():
    print(f"  on the T4: {p} sha256 {h}")
open(os.path.join(out, "full.log"), "w").write(j.get("log", ""))
rec = j.get("record")
if rec:
    c = j.get("clip") or {}
    if c.get("name"):
        json.dump(rec, open(os.path.join(out, c["name"] + ".record.json"), "w"), indent=2)
    each = rec.get("secondsOfEachFrame") or []
    print(f"RECORD frames asked {rec.get('framesAsked')} | written {rec.get('framesWritten')} | ticks {rec.get('firstFrameTick')} to {rec.get('lastFrameTick')} | tier {rec.get('tier')} | size {rec.get('size')} | fps {rec.get('fps')} | wall {rec.get('wallSeconds')} s | page errors {len(rec.get('pageErrors') or [])}")
    print(f"seconds a frame {rec.get('secondsPerFrame')} | frames over 2 s {[(i + 1, x) for i, x in enumerate(each) if x > 2]}")
    print(f"renderer {rec.get('renderer')} | start {rec.get('startState')} | end {rec.get('endState')}")
    print(f"launch flags {' '.join(rec.get('launchFlags') or [])}")
if "clip_b64" in j:
    b = base64.b64decode(j["clip_b64"])
    p = os.path.join(out, j["clip"]["name"])
    open(p, "wb").write(b)
    h = hashlib.sha256(b).hexdigest()
    print(f"CLIP {j['clip']['name']} | {len(b):,} B | sha256 {h} | same as on the T4 {h == j['clip']['sha256']} | same as in the record {h == ((rec or {}).get('clip') or {}).get('sha256')} | {probe(p)}")
elif j.get("clip"):
    print(f"CLIP not returned: {j.get('clip_not_returned')} | {j['clip']}")
if j.get("raw_frames"):
    print(f"RAW FRAMES on the T4: {j['raw_frames']}")
    if rec and not j.get("clip"):
        json.dump(rec, open(os.path.join(out, "record.json"), "w"), indent=2)
for name, b64 in (j.get("raw_frames_b64") or {}).items():
    b = base64.b64decode(b64)
    open(os.path.join(out, name), "wb").write(b)
    h = hashlib.sha256(b).hexdigest()
    print(f"FRAME {name} | {len(b):,} B | sha256 {h} | same as on the T4 {h == (j.get('raw_frames_sha256') or {}).get(name)}")
for name, meta in (j.get("phase3_files") or {}).items():
    line = f"FILE {name} | {meta['bytes']:,} B | sha256 {meta['sha256']}"
    if name in (j.get("phase3_b64") or {}):
        b = base64.b64decode(j["phase3_b64"][name])
        p = os.path.join(out, name)
        open(p, "wb").write(b)
        line += f" | back, same as on the T4 {hashlib.sha256(b).hexdigest() == meta['sha256']}"
        if name.endswith(".mp4"):
            line += f" | {probe(p)}"
    else:
        line += " | NOT returned"
    print(line)
json.dump({k: v for k, v in j.items() if not k.endswith("_b64")}, open(os.path.join(out, "returned-without-files.json"), "w"))
print("log tail: " + " || ".join(j.get("log", "").strip().splitlines()[-6:])[:1500])
