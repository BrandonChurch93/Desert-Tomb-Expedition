# Job 494xa, order 495aq task 3 (measure only): the join test of a film recorded in pieces. ONE call = one T4 (4 cores,
# 8 GB) that records one or more pieces with Gallery Hall's recorder tools/record-walk.mjs (candidate/record-walk-494zx),
# as that tool is, each into its own folder of lossless frames (--frames-dir), one after the other on fresh pages, and
# then (if asked) compares rows of frames of two pieces pixel by pixel on the same machine (compare-frames.mjs).
#   pplx gpu run -- modal run --detach tools/measure-494xa/job_join.py --label <l> --tree <tree> \
#        --pieces "B:16581:60,C:16521:120" --compares "B:0:C:60:60" --keep "B:0+1+59,C:60+61+119" [--limit-s 3300]
#   pieces:   name:first tick:frames        compares: piece a:first frame:piece b:first frame:count
#   keep:     the frames of a piece that come back as PNG (every frame's sha256 comes back in any case)
#   "none" stands for an empty list of compares or of kept frames.
# These are test clips: no mp4 is made and no film take is kept. Every call has a time limit. Private: no web endpoint,
# no tunnel, no public link. The image is the image of job_record.py (job 495ai), unchanged.
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

import modal

if modal.is_local():
    os.environ["DTE_IMAGE_FFMPEG"] = "1"
sys.path.insert(0, str(Path(__file__).resolve().parent))
from modal_common import gpu_diagnostics, image, lay_tree, sh, volume  # noqa: E402

app = modal.App("job-dte-gpu-join-494xa")
image = image.add_local_python_source("modal_common")

DROP = "--use-angle=swiftshader --enable-unsafe-swiftshader"
ADD = "--use-angle=gl-egl --enable-gpu"
COMMON = "--size 1920x1080 --fps 60 --tier film"


@app.function(image=image, gpu="T4", cpu=4, memory=8192, timeout=3600, volumes={"/results": volume}, allow_pickle=False)
def join(label: str, tree: str, pieces: str, compares: str, keep: str, limit_s: int, common: str) -> str:
    out = {"label": label, "tool": "tools/record-walk.mjs", "pieces_asked": pieces, "compares_asked": compares, "keep_asked": keep, "tree_name": tree, "limit_s": limit_s, "common": common}
    d = gpu_diagnostics()
    out["machine"] = {"gpu": d["nvidia_smi"], "cpu": d["cpu"]}
    # As in job_record.py, word for word: the recorder itself and the one package its imports need, the image's own
    # index.html and build record put back, then the checkout's dist laid and hashed.
    Path("/app/tools/record-walk.mjs").write_bytes(Path("/mnt/overlays/zx-record-walk.mjs").read_bytes())
    out["pngjs"] = sh("tar -C /app -xf /mnt/overlays/zx-node-pngjs.tar && node -e \"console.log(require('/app/node_modules/pngjs/package.json').version)\"")
    base = Path("/app/.base-121")
    if not base.exists():
        base.mkdir()
        for f in ("index.html", "build-record.json"):
            (base / f).write_bytes((Path("/app/dist") / f).read_bytes())
    for f in ("index.html", "build-record.json"):
        (Path("/app/dist") / f).write_bytes((base / f).read_bytes())
    try:
        out["tree"] = lay_tree("/app", "/mnt/overlays", tree)
    except Exception as ex:  # noqa: BLE001  -- no recording of a build that is not the checkout's: stop here and say so
        out["tree"] = {"name": tree, "error": str(ex)}
        out["exit"] = "NOT RUN: the checkout's dist could not be laid"
        return json.dumps(out)
    if out["tree"].get("different") or out["tree"].get("missing"):
        out["exit"] = "NOT RUN: dist differs from the checkout's"
        return json.dumps(out)
    out["tool_files"] = {p: hashlib.sha256((Path("/app") / p).read_bytes()).hexdigest() for p in ["tools/record-walk.mjs", "tools/measure-494xa/compare-frames.mjs", "tools/lib/browser.mjs", "tools/lib/serve.mjs", "tools/lib/config.mjs", "tools/lib/record.mjs", "tools/lib/session.mjs", "config/showcase.json"] if (Path("/app") / p).is_file()}
    out["page_code"] = re.findall(r"assets/index-[\w-]+\.js", (Path("/app/dist") / "index.html").read_text())
    # As in job_run.py and job_record.py: the stamp in the container's copy of the build record is set to the
    # container's own input hash, after the hash check above. dist/ is otherwise untouched.
    out["stamp"] = subprocess.run(
        ["node", "-e", "import('./tools/lib/record.mjs').then(m=>{const fs=require('fs');const p='dist/build-record.json';const j=JSON.parse(fs.readFileSync(p,'utf8'));const was=j.codeHash;j.codeHash=m.codeHash();fs.writeFileSync(p,JSON.stringify(j,null,2));console.log(JSON.stringify({builtCodeHash:was,containerStamp:j.codeHash}))})"],
        cwd="/app", capture_output=True, text=True, timeout=120).stdout.strip()[-400:]
    e = dict(os.environ)
    e["DTE_CHROMIUM_DROP_ARGS"] = DROP
    e["DTE_CHROMIUM_ARGS"] = ADD
    out["env_set"] = {"DTE_CHROMIUM_DROP_ARGS": DROP, "DTE_CHROMIUM_ARGS": ADD}
    try:
        os.remove("/tmp/gpu-util.csv")
    except OSError:
        pass
    smi = subprocess.Popen(["nvidia-smi", "--query-gpu=timestamp,utilization.gpu,utilization.memory,memory.used", "--format=csv,noheader,nounits", "-lms", "500", "-f", "/tmp/gpu-util.csv"])
    try:
        work(out, "/app", label, pieces, compares, keep, limit_s, common, e)
    finally:
        smi.terminate()
        try:
            smi.wait(timeout=10)
        except Exception:  # noqa: BLE001
            smi.kill()
    try:
        rows = [[x.strip() for x in line.split(",")] for line in Path("/tmp/gpu-util.csv").read_text().splitlines()]
        rows = [c for c in rows if len(c) >= 4]
        busy = sorted(int(c[1]) for c in rows)
        out["gpu_util"] = {"reads": len(rows), "busy_median": busy[len(busy) // 2] if busy else None, "busy_max": busy[-1] if busy else None, "memory_max_mib": max((int(c[3]) for c in rows), default=None)}
    except Exception as ex:  # noqa: BLE001
        out["gpu_util"] = {"error": str(ex)}
    try:
        os.makedirs(f"/results/{label}", exist_ok=True)
        slim = {k: v for k, v in out.items() if not k.endswith("_b64")}
        Path(f"/results/{label}/result.json").write_text(json.dumps(slim))
        volume.commit()
    except Exception as ex:  # noqa: BLE001
        out["volume_error"] = str(ex)
    return json.dumps(out)


def work(out: dict, root: str, label: str, pieces: str, compares: str, keep: str, limit_s: int, common: str, env: dict, compare_tool: str = "tools/measure-494xa/compare-frames.mjs") -> None:
    """Records each piece (fresh page each), hashes every frame, then runs the asked comparisons. Fills `out`."""
    rootp = Path(root)
    t_all = time.time()
    keep_of = {}
    for part in [x for x in keep.split(",") if x and x != "none"]:
        n, fr = part.split(":")
        keep_of[n] = [int(v) for v in fr.split("+") if v != ""]
    dirs = {}
    out["pieces"] = {}
    out["frames_b64"] = {}
    for part in [x for x in pieces.split(",") if x]:
        name, first, count = part.split(":")
        rel = f"out/work/preview/{label}-{name}"
        fdir = rootp / rel
        subprocess.run(["rm", "-rf", str(fdir)])
        cmd = ["node", "tools/record-walk.mjs", "--ticks", count, "--from-tick", first] + [x for x in common.split(" ") if x] + ["--frames-dir", rel]
        p = {"command": " ".join(cmd), "first_tick": int(first), "frames_asked": int(count)}
        left = limit_s - (time.time() - t_all)
        t0 = time.time()
        if left < 30:
            p["exit"] = "NOT RUN: the job's time limit was reached before this piece"
            out["pieces"][name] = p
            continue
        try:
            r = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=left, env=env)
            p["exit"] = r.returncode
            log = r.stdout + "\n--- stderr ---\n" + r.stderr[-6000:]
        except subprocess.TimeoutExpired as ex:
            p["exit"] = "TIME LIMIT"
            so = ex.stdout.decode("utf8", "replace") if isinstance(ex.stdout, bytes) else (ex.stdout or "")
            log = so + "\n--- time limit reached ---"
            subprocess.run("pkill -9 -f chrome; pkill -9 -f record-walk", shell=True)
        p["wall_s"] = round(time.time() - t0, 1)
        p["log"] = log[-60000:]
        rec = fdir / "record.json"
        if rec.is_file():
            try:
                p["record"] = json.loads(rec.read_text())
            except Exception as ex:  # noqa: BLE001
                p["record_error"] = str(ex)
        files = sorted(fdir.glob("frame-*.png")) if fdir.is_dir() else []
        p["frames_written"] = len(files)
        p["frames_bytes"] = sum(f.stat().st_size for f in files)
        p["sha256"] = {f.name: hashlib.sha256(f.read_bytes()).hexdigest() for f in files}
        for k in keep_of.get(name, []):
            f = fdir / f"frame-{k:06d}.png"
            if f.is_file() and f.stat().st_size < 12 * 1024 * 1024:
                out["frames_b64"][f"{name}/{f.name}"] = base64.b64encode(f.read_bytes()).decode()
        dirs[name] = fdir
        out["pieces"][name] = p
    out["compares"] = []
    out["difference_b64"] = {}
    for part in [x for x in compares.split(",") if x and x != "none"]:
        a, a0, b, b0, n = part.split(":")
        c = {"a": a, "a_first": int(a0), "b": b, "b_first": int(b0), "count": int(n)}
        if a not in dirs or b not in dirs:
            c["error"] = "a piece of this comparison was not recorded"
            out["compares"].append(c)
            continue
        ddir = rootp / f"out/work/preview/{label}-diff-{a}-{b}"
        subprocess.run(["rm", "-rf", str(ddir)])
        cmd = ["node", compare_tool, str(dirs[a]), a0, str(dirs[b]), b0, n, str(ddir), "4"]
        c["command"] = " ".join(cmd)
        t0 = time.time()
        try:
            r = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=max(60, min(900, limit_s + 200 - (time.time() - t_all))))
            c["exit"] = r.returncode
            c["stderr"] = r.stderr[-3000:]
            rows = []
            for line in r.stdout.splitlines():
                try:
                    rows.append(json.loads(line))
                except Exception:  # noqa: BLE001
                    pass
            c["summary"] = next((x for x in rows if x.get("summary")), None)
            c["rows"] = [x for x in rows if not x.get("summary")]
        except subprocess.TimeoutExpired:
            c["exit"] = "TIME LIMIT"
        c["wall_s"] = round(time.time() - t0, 1)
        if ddir.is_dir():
            for f in sorted(ddir.glob("*.png")):
                if f.stat().st_size < 12 * 1024 * 1024:
                    out["difference_b64"][f"{a}-{b}/{f.name}"] = base64.b64encode(f.read_bytes()).decode()
        out["compares"].append(c)
    out["wall_s"] = round(time.time() - t_all, 1)


@app.local_entrypoint()
def main(label: str, tree: str, pieces: str, compares: str = "none", keep: str = "none", limit_s: int = 3300, common: str = COMMON):
    call = join.spawn(label, tree, pieces, compares, keep, min(limit_s, 3400), common)
    print(f"Function call ID: {call.object_id}", flush=True)
