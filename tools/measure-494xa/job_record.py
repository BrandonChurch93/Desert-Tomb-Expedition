# Job 494xa, job 494zz (ruling 538xy, measure only): ONE run of Gallery Hall's recorder tools/record-walk.mjs
# (candidate/record-walk-494zx) on one T4 (4 cores, 8 GB), as that tool is, WITHOUT the frame probe of this job, with
# the launch flags handed in through the tool's own environment names. Every call has a time limit.
#   pplx gpu run -- modal run --detach tools/measure-494xa/job_record.py --label <l> --tree <tree> --args "<the tool's arguments>" [--limit-s 3300]
# The clip comes back inside the function's returned text (base64); it is also written to the private volume.
# The image is the image of every other run of this job plus the Debian ffmpeg package (modal_common.py,
# DTE_IMAGE_FFMPEG=1, set here for this sender only). Private: no web endpoint, no tunnel, no public link.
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

app = modal.App("job-dte-gpu-record-494xa")
image = image.add_local_python_source("modal_common")

DROP = "--use-angle=swiftshader --enable-unsafe-swiftshader"
ADD = "--use-angle=gl-egl --enable-gpu"


@app.function(image=image, gpu="T4", cpu=4, memory=8192, timeout=3600, volumes={"/results": volume}, allow_pickle=False)
def record(label: str, tree: str, args: str, limit_s: int, return_mb: int, tool: str = "tools/record-walk.mjs") -> str:
    return _record(label, tree, args, limit_s, return_mb, tool)


def _record(label: str, tree: str, args: str, limit_s: int, return_mb: int, tool: str) -> str:
    out = {"label": label, "tool": tool, "args": args, "tree_name": tree, "limit_s": limit_s}
    walk = tool == "tools/record-walk.mjs"
    d = gpu_diagnostics()
    out["machine"] = {"gpu": d["nvidia_smi"], "cpu": d["cpu"]}
    # The recorder itself (one file, byte for byte from the branch) and the one package its imports need that the
    # image does not hold (pngjs, read by tools/lib/session.mjs), both carried beside the overlays.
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
    out["tool_files"] = {p: hashlib.sha256((Path("/app") / p).read_bytes()).hexdigest() for p in [tool, "tools/measure-494xa/run-flags.mjs", "tools/measure-494xa/launch.mjs", "tools/lib/browser.mjs", "tools/lib/serve.mjs", "tools/lib/config.mjs", "tools/lib/record.mjs", "tools/lib/session.mjs", "config/showcase.json"] if (Path("/app") / p).is_file()}
    out["page_code"] = re.findall(r"assets/index-[\w-]+\.js", (Path("/app/dist") / "index.html").read_text())
    # As in job_run.py: the container has dist/ but not the build inputs, so the stamp in the container's copy of the
    # build record is set to the container's own input hash, after the hash check above. dist/ is otherwise untouched.
    out["stamp"] = subprocess.run(
        ["node", "-e", "import('./tools/lib/record.mjs').then(m=>{const fs=require('fs');const p='dist/build-record.json';const j=JSON.parse(fs.readFileSync(p,'utf8'));const was=j.codeHash;j.codeHash=m.codeHash();fs.writeFileSync(p,JSON.stringify(j,null,2));console.log(JSON.stringify({builtCodeHash:was,containerStamp:j.codeHash}))})"],
        cwd="/app", capture_output=True, text=True, timeout=120).stdout.strip()[-400:]
    out["ffmpeg"] = {"version": sh("ffmpeg -hide_banner -version 2>&1 | head -1"), "h264_encoders": sh("ffmpeg -hide_banner -encoders 2>/dev/null | grep -i 264")}
    has_x264 = "libx264" in out["ffmpeg"]["h264_encoders"]
    a = [x for x in args.split(" ") if x]
    clip = None
    frames_dir = None
    if "--out" in a:
        if has_x264:
            clip = Path("/app") / a[a.index("--out") + 1]
        else:  # the tool's raw-frames mode, in the same run
            i = a.index("--out")
            frames_dir = Path("/app/out/work/preview") / (label + "-frames")
            a[i:i + 2] = ["--frames-dir", str(frames_dir.relative_to("/app"))]
            out["fallback"] = "no libx264 on the machine: --out replaced by --frames-dir"
    asked_frames = False
    if frames_dir is None and "--frames-dir" in a:  # job 495ai: the tool's own lossless frames, asked for by name
        frames_dir = Path("/app") / a[a.index("--frames-dir") + 1]
        asked_frames = True
        subprocess.run(["rm", "-rf", str(frames_dir)])
    e = dict(os.environ)
    e["DTE_CHROMIUM_DROP_ARGS"] = DROP
    e["DTE_CHROMIUM_ARGS"] = ADD
    out["env_set"] = {"DTE_CHROMIUM_DROP_ARGS": DROP, "DTE_CHROMIUM_ARGS": ADD}
    # tools/record-walk.mjs takes its launch flags from the two names above. Any other capture tool of the repository
    # (tools/phase3-capture.mjs) has no such names: it is run as it is through run-flags.mjs, which swaps the flag list
    # of tools/lib/browser.mjs in that one process (the walks' own way) and adds no probe.
    cmd = ["node", tool] + a if walk else ["node", "tools/measure-494xa/run-flags.mjs", tool] + a
    phase3 = Path("/app/out/work/phase3")
    if not walk:
        subprocess.run(["rm", "-rf", str(phase3)])
        e["DTE_DRAW"] = "gl-egl"
    out["command"] = " ".join(cmd)
    for old in ("/tmp/gpu-util.csv",):
        try:
            os.remove(old)
        except OSError:
            pass
    if clip is not None:
        for old in (clip, Path(str(clip) + ".record.json")):
            if old.exists():
                old.unlink()
    smi = subprocess.Popen(["nvidia-smi", "--query-gpu=timestamp,utilization.gpu,utilization.memory,memory.used", "--format=csv,noheader,nounits", "-lms", "500", "-f", "/tmp/gpu-util.csv"])
    t0 = time.time()
    try:
        r = subprocess.run(cmd, cwd="/app", capture_output=True, text=True, timeout=limit_s, env=e)
        out["exit"] = r.returncode
        log = r.stdout + "\n--- stderr ---\n" + r.stderr[-6000:]
    except subprocess.TimeoutExpired as ex:
        out["exit"] = "TIME LIMIT"
        so = ex.stdout.decode("utf8", "replace") if isinstance(ex.stdout, bytes) else (ex.stdout or "")
        log = so + "\n--- time limit reached ---"
        subprocess.run("pkill -9 -f chrome; pkill -9 node; pkill -9 ffmpeg", shell=True)
    out["wall_s"] = round(time.time() - t0, 1)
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
    out["log"] = log[-200000:]
    os.makedirs(f"/results/{label}", exist_ok=True)
    rec = Path(str(clip) + ".record.json") if clip is not None else (frames_dir / "record.json" if frames_dir is not None else None)
    if rec is not None and rec.is_file():
        out["record"] = json.loads(rec.read_text())
    if clip is not None and clip.is_file():
        data = clip.read_bytes()
        out["clip"] = {"name": clip.name, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
                       "ffprobe": sh(f"ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames,pix_fmt,duration -of json '{clip}'", 300),
                       "streams": sh(f"ffprobe -v error -show_entries stream=codec_type -of csv=p=0 '{clip}'", 120)}
        Path(f"/results/{label}/{clip.name}").write_bytes(data)
        if len(data) <= return_mb * 1024 * 1024:
            out["clip_b64"] = base64.b64encode(data).decode()
        else:
            out["clip_not_returned"] = f"{len(data)} bytes is over the {return_mb} MB set for the returned text; the clip is on the volume at /results/{label}/{clip.name}"
    if frames_dir is not None and frames_dir.is_dir():
        files = sorted(frames_dir.glob("frame-*.png"))
        out["raw_frames"] = {"files": len(files), "bytes": sum(f.stat().st_size for f in files)}
        # asked by name (job 495ai): only the last frame comes back; in the fallback: first, middle and last
        pick = ([files[-1]] if asked_frames else [files[i] for i in sorted({0, len(files) // 2, len(files) - 1})]) if files else []
        out["raw_frames_sha256"] = {f.name: hashlib.sha256(f.read_bytes()).hexdigest() for f in pick}
        out["raw_frames_b64"] = {f.name: base64.b64encode(f.read_bytes()).decode() for f in pick if f.stat().st_size < 12 * 1024 * 1024}
        for f in pick:
            Path(f"/results/{label}/{f.name}").write_bytes(f.read_bytes())
    if not walk and phase3.is_dir():
        files = {}
        back = {}
        total = 0
        # clips and the record first, then the stills, as long as the returned text stays under return_mb in all
        for f in sorted(phase3.iterdir(), key=lambda q: (q.suffix == ".png", q.name)):
            if not f.is_file():
                continue
            data = f.read_bytes()
            files[f.name] = {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
            if f.suffix == ".mp4":
                files[f.name]["ffprobe"] = sh(f"ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames,pix_fmt,duration -of json '{f}'", 300)
                files[f.name]["streams"] = sh(f"ffprobe -v error -show_entries stream=codec_type -of csv=p=0 '{f}'", 120)
            Path(f"/results/{label}/{f.name}").write_bytes(data)
            if total + len(data) <= return_mb * 1024 * 1024:
                back[f.name] = base64.b64encode(data).decode()
                total += len(data)
            else:
                files[f.name]["not_returned"] = "over the size set for the returned text; on the volume"
        out["phase3_files"] = files
        out["phase3_b64"] = back
    slim = {k: v for k, v in out.items() if not k.endswith("_b64")}
    Path(f"/results/{label}/result.json").write_text(json.dumps(slim))
    volume.commit()
    return json.dumps(out)


@app.local_entrypoint()
def main(label: str, tree: str, args: str = "", limit_s: int = 3300, return_mb: int = 150, tool: str = "tools/record-walk.mjs"):
    call = record.spawn(label, tree, args, min(limit_s, 3400), return_mb, tool)
    print(f"Function call ID: {call.object_id}", flush=True)
