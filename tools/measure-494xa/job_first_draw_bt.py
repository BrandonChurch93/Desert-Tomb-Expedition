# Job 494xa, order 495bt (measure only): the first-draw compare of film pieces on a T4, before and after Gallery
# Hall's fix of order 495bo. A copy of job_join_bi.py (order 495bi) with three additions: the carried tools tar is
# named by --carry; a piece may name another recorder file and environment words before its arguments
# ("@tool=tools/x.mjs @env=NAME=value"); the judge file is named by --judge-tool. The rest is job_join_bi.py:
# Job 494xa, order 495bi (Ruling 538zh, measure only): the film-tier join proof of Gallery Hall's film runner
# (candidate/film-runner-495aw) on a T4. ONE call = one T4 (4 cores, 8 GB) that records one or more pieces with that
# branch's own recorder tools/record-walk.mjs, as that tool is, each with its own arguments (--camera, --cuts,
# --kings-schedule), each into its own folder of lossless frames (--frames-dir), one after the other on fresh pages,
# and then judges pairs of folders with that branch's own judge (node tools/film-run.mjs --judge A B: Ruling 538ym at
# every tick both folders hold).
#   pplx gpu run -- modal run --detach tools/measure-494xa/job_join_bi.py --label <l> --tree <tree> \
#        --pieces "P1=--camera S08 --from-tick 16581 --ticks 240 --kings-schedule tools/film-kings-schedule.json;P2=..." \
#        --judges "P1:P2" --keep "P1:0+119" [--limit-s 3300]
#   pieces:   name=the recorder's own arguments (beside COMMON and --frames-dir), split by ";"
#   judges:   folder A:folder B, split by ","         keep: the frames of a piece that come back as PNG
# Carried beside the overlays, byte for byte from the branch (aw-tools.tar): tools/record-walk.mjs,
# tools/lib/film-kings.mjs, tools/film-kings-schedule.json, tools/film-run.mjs. tools/lib/ is otherwise the image's.
# These are proof frames: no mp4 is made and no film take is kept. Every call has a time limit. Private: no web
# endpoint, no tunnel, no public link. The image is the image of job_record.py (job 495ai), unchanged.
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

app = modal.App("job-dte-gpu-firstdraw-bt-494xa")
image = image.add_local_python_source("modal_common")

DROP = "--use-angle=swiftshader --enable-unsafe-swiftshader"
ADD = "--use-angle=gl-egl --enable-gpu"
COMMON = "--size 1920x1080 --fps 30 --tier film"
CARRY = "aw-tools.tar"


@app.function(image=image, gpu="T4", cpu=4, memory=8192, timeout=3600, volumes={"/results": volume}, allow_pickle=False)
def join(label: str, tree: str, pieces: str, judges: str, keep: str, limit_s: int, common: str, carry: str) -> str:
    out = {"label": label, "tool": "tools/record-walk.mjs", "pieces_asked": pieces, "judges_asked": judges, "keep_asked": keep, "tree_name": tree, "limit_s": limit_s, "common": common, "carry": carry}
    d = gpu_diagnostics()
    out["machine"] = {"gpu": d["nvidia_smi"], "cpu": d["cpu"]}
    # As in job_record.py, word for word: the recorder itself and the one package its imports need, the image's own
    # index.html and build record put back, then the checkout's dist laid and hashed.
    out["carried"] = sh(f"tar -C /app -xvf /mnt/overlays/{carry} | tr '\\n' ' '")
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
    out["tool_files"] = {p: hashlib.sha256((Path("/app") / p).read_bytes()).hexdigest() for p in ["tools/record-walk.mjs", "tools/_bo_diag_record.mjs", "tools/record-walk-warm-132.mjs", "tools/lib/film-kings.mjs", "tools/film-kings-schedule.json", "tools/film-run.mjs", "tools/measure-494xa/compare-frames.mjs", "tools/lib/browser.mjs", "tools/lib/serve.mjs", "tools/lib/config.mjs", "tools/lib/record.mjs", "tools/lib/session.mjs", "config/showcase.json"] if (Path("/app") / p).is_file()}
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
        work(out, "/app", label, pieces, judges, keep, limit_s, common, e)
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


def work(out: dict, root: str, label: str, pieces: str, judges: str, keep: str, limit_s: int, common: str, env: dict) -> None:
    """Records each piece (fresh page each), hashes every frame, then judges the asked pairs. Fills `out`."""
    rootp = Path(root)
    t_all = time.time()
    keep_of = {}
    for part in [x for x in keep.split(",") if x and x != "none"]:
        n, fr = part.split(":")
        keep_of[n] = [int(v) for v in fr.split("+") if v != ""]
    dirs = {}
    out["pieces"] = {}
    out["frames_b64"] = {}
    for part in [x for x in pieces.split(";") if x.strip()]:
        name, own = part.split("=", 1)
        name = name.strip()
        rel = f"out/work/preview/{label}-{name}"
        fdir = rootp / rel
        subprocess.run(["rm", "-rf", str(fdir)])
        words = [x for x in own.split(" ") if x]
        tool = "tools/record-walk.mjs"
        penv = dict(env)
        extra = {}
        while words and words[0].startswith("@"):
            w = words.pop(0)
            if w.startswith("@tool="):
                tool = w[6:]
            elif w.startswith("@env="):
                k, _, v = w[5:].partition("=")
                penv[k] = v
                extra[k] = v
        cmd = ["node", tool] + [x for x in common.split(" ") if x] + words + ["--frames-dir", rel]
        p = {"command": " ".join(cmd), "tool": tool, "env_added": extra}
        left = limit_s - (time.time() - t_all)
        t0 = time.time()
        if left < 30:
            p["exit"] = "NOT RUN: the job's time limit was reached before this piece"
            out["pieces"][name] = p
            continue
        try:
            r = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=left, env=penv)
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
    out["judges"] = []
    for part in [x for x in judges.split(",") if x and x != "none"]:
        a, b = part.split(":")
        c = {"a": a, "b": b}
        if a not in dirs or b not in dirs or not (dirs[a] / "record.json").is_file() or not (dirs[b] / "record.json").is_file():
            c["error"] = "a piece of this pair was not recorded whole"
            out["judges"].append(c)
            continue
        jf = rootp / f"out/work/preview/{label}-judge-{a}-{b}.json"
        cmd = ["node", "tools/film-run.mjs", "--judge", str(dirs[a]), str(dirs[b]), "--out", str(jf)]
        c["command"] = " ".join(cmd)
        t0 = time.time()
        try:
            r = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=max(60, min(1200, limit_s + 250 - (time.time() - t_all))))
            c["exit"] = r.returncode
            c["stdout"] = r.stdout[-3000:]
            c["stderr"] = r.stderr[-3000:]
            if jf.is_file():
                c["result"] = json.loads(jf.read_text())
        except subprocess.TimeoutExpired:
            c["exit"] = "TIME LIMIT"
        except Exception as ex:  # noqa: BLE001
            c["error"] = str(ex)
        c["wall_s"] = round(time.time() - t0, 1)
        out["judges"].append(c)
    out["wall_s"] = round(time.time() - t_all, 1)


@app.local_entrypoint()
def main(label: str, tree: str, pieces: str, carry: str, judges: str = "none", keep: str = "none", limit_s: int = 3300, common: str = COMMON):
    call = join.spawn(label, tree, pieces, judges, keep, min(limit_s, 3400), common, carry)
    print(f"Function call ID: {call.object_id}", flush=True)
