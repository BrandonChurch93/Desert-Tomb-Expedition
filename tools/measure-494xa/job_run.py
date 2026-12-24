# Job 494xa: one measuring run on one T4 (4 cores, 8 GB). Every call has a time limit.
#   pplx gpu run -- modal run --detach tools/measure-494xa/job_run.py --label <l> --tool <tool.mjs> --args "<a b>" --env "K=V,K=V" --limit-s 3300
# The result comes back as the function's returned text (result files on the volume cannot be read back here).
import base64
import gzip
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import modal

sys.path.insert(0, str(Path(__file__).resolve().parent))
from modal_common import gpu_diagnostics, image, volume  # noqa: E402

app = modal.App("job-dte-gpu-run-494xa")
image = image.add_local_python_source("modal_common")


@app.function(image=image, gpu="T4", cpu=4, memory=8192, timeout=3600, volumes={"/results": volume}, allow_pickle=False)
def run(label: str, tool: str, args: str, env: str, limit_s: int) -> str:
    return _run(label, tool, args, env, min(limit_s, 3480))


# The same machine type with a longer hard limit, for the software-drawing baseline (SwiftShader on the same 4 cores;
# the T4 is attached but not drawn with), so both drawings are measured on one machine type.
@app.function(image=image, gpu="T4", cpu=4, memory=8192, timeout=4 * 3600, volumes={"/results": volume}, allow_pickle=False)
def run_long(label: str, tool: str, args: str, env: str, limit_s: int) -> str:
    return _run(label, tool, args, env, min(limit_s, 4 * 3600 - 120))


def _run(label: str, tool: str, args: str, env: str, limit_s: int) -> str:
    out = {"label": label, "tool": tool, "args": args, "env": env, "limit_s": limit_s}
    d = gpu_diagnostics()
    out["machine"] = {"gpu": d["nvidia_smi"], "cpu": d["cpu"]}
    e = dict(os.environ)
    e["DTE_OUT"] = "/tmp/out"
    for kv in [x for x in env.split(",") if x]:
        k, v = kv.split("=", 1)
        e[k] = v
    # The wall-torch headset drive is generated in the container from the repository's own drive (see make-torch-drive.mjs).
    if tool.endswith("walltorches.generated.mjs"):
        out["generated"] = subprocess.run(["node", "tools/measure-494xa/make-torch-drive.mjs"], cwd="/app", capture_output=True, text=True, timeout=60).stdout.strip()[-200:]
    # Scorpion's Gallery harness (tools/measure-gallery-freezes-494wh.mjs of agent/measure-494wh @ b8b23a1), byte for
    # byte, is not in the 121st's tools/: it is carried beside the overlays and copied into tools/ when asked for.
    if tool.endswith("measure-gallery-freezes-494wh.mjs"):
        os.makedirs("/app/out/work", exist_ok=True)
        Path("/app/tools/measure-gallery-freezes-494wh.mjs").write_bytes(Path("/mnt/overlays/measure-gallery-freezes-494wh.mjs").read_bytes())
        for old in Path("/app/out/work").glob("results_494wh*.json"):
            old.unlink()
    # DTE_CARRY=<file>:<path under /app>[;...]: a tool another helper mailed, or a branch's own version of a tool, is
    # carried beside the overlays (byte for byte) and copied to where its own imports expect it. Nothing under dist/.
    for item in [x for x in e.get("DTE_CARRY", "").split(";") if x]:
        name, dest = item.split(":", 1)
        target = (Path("/app") / dest).resolve()
        if not str(target).startswith("/app/") or str(target).startswith("/app/dist"):
            raise ValueError(f"DTE_CARRY outside /app or into dist: {dest}")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes((Path("/mnt/overlays") / name).read_bytes())
        out.setdefault("carried", []).append(f"{name} -> {dest}")
    # Which build is measured. DTE_OVERLAY=<name> lays the candidate's changed dist/ files (/mnt/overlays/<name>.tar)
    # over the 121st's dist/; without it the 121st's own page is put back first, because a warm machine may have run
    # a candidate before. The code file the page loads is reported, so each result names the build it measured.
    base = Path("/app/.base-121")
    if not base.exists():
        base.mkdir()
        for f in ("index.html", "build-record.json"):
            (base / f).write_bytes((Path("/app/dist") / f).read_bytes())
    for f in ("index.html", "build-record.json"):
        (Path("/app/dist") / f).write_bytes((base / f).read_bytes())
    overlay = e.get("DTE_OVERLAY", "")
    if overlay:
        out["overlay"] = overlay + ": " + subprocess.run(["tar", "-C", "/app", "-xvf", f"/mnt/overlays/{overlay}.tar"], capture_output=True, text=True, timeout=60).stdout.replace("\n", " ").strip()[-600:]
    import re
    out["page_code"] = re.findall(r"assets/index-[\w-]+\.js", (Path("/app/dist") / "index.html").read_text())
    # The image carries dist/ as built at the measured commit but not the 360 MB of build inputs (public/), so the
    # repository's freshness gate (tools/lib/serve.mjs) would try to rebuild and fail. Set the stamp in the container's
    # copy of dist/build-record.json to the container's own input hash; dist/ itself stays byte for byte the local build.
    out["stamp"] = subprocess.run(
        ["node", "-e", "import('./tools/lib/record.mjs').then(m=>{const fs=require('fs');const p='dist/build-record.json';const j=JSON.parse(fs.readFileSync(p,'utf8'));const was=j.codeHash;j.codeHash=m.codeHash();fs.writeFileSync(p,JSON.stringify(j,null,2));console.log(JSON.stringify({builtCodeHash:was,containerStamp:j.codeHash}))})"],
        cwd="/app", capture_output=True, text=True, timeout=120).stdout.strip()[-400:]
    cmd = ["node", "tools/measure-494xa/run-with-probe.mjs", label, tool] + [a for a in args.split(" ") if a]
    # DTE_GPU_UTIL=1: the GPU's own busy share is logged four times a second by the driver's tool (nvidia-smi) while
    # the run goes, as a second measure of the GPU's part of a frame that does not pass through the browser.
    smi = None
    if e.get("DTE_GPU_UTIL") == "1":
        try:
            os.remove("/tmp/gpu-util.csv")
        except OSError:
            pass
        smi = subprocess.Popen(["nvidia-smi", "--query-gpu=timestamp,utilization.gpu,utilization.memory,memory.used", "--format=csv,noheader,nounits", "-lms", "250", "-f", "/tmp/gpu-util.csv"])
    t0 = time.time()
    try:
        r = subprocess.run(cmd, cwd="/app", capture_output=True, text=True, timeout=limit_s, env=e)
        out["exit"] = r.returncode
        log = r.stdout + "\n--- stderr ---\n" + r.stderr[-3000:]
    except subprocess.TimeoutExpired as ex:
        out["exit"] = "TIME LIMIT"
        so = ex.stdout.decode("utf8", "replace") if isinstance(ex.stdout, bytes) else (ex.stdout or "")
        log = so + "\n--- time limit reached ---"
        subprocess.run("pkill -9 -f chrome; pkill -9 node", shell=True)
    out["wall_s"] = round(time.time() - t0, 1)
    if smi is not None:
        smi.terminate()
        try:
            smi.wait(timeout=10)
        except Exception:  # noqa: BLE001
            smi.kill()
        util = []
        try:
            for line in Path("/tmp/gpu-util.csv").read_text().splitlines():
                c = [x.strip() for x in line.split(",")]
                if len(c) < 4:
                    continue
                stamp, frac = c[0].split(".")
                # epoch milliseconds, read on the job machine's own clock (the same clock the page's time origin is on)
                util.append([int(time.mktime(time.strptime(stamp, "%Y/%m/%d %H:%M:%S")) * 1000) + int(frac[:3]), int(c[1]), int(c[2]), int(c[3])])
        except Exception as ex:  # noqa: BLE001
            out["gpu_util_error"] = str(ex)
        out["gpu_util"] = util
    out["log"] = log[-200000:]
    base = Path("/tmp/out") / label
    try:
        out["summary"] = json.loads((base / "summary.json").read_text())
    except Exception as ex:  # noqa: BLE001
        out["summary"] = f"UNREADABLE {ex}"
    try:
        out["frames_gz_b64"] = base64.b64encode(gzip.compress((base / "frames.ndjson").read_bytes(), 9)).decode()
    except Exception as ex:  # noqa: BLE001
        out["frames_gz_b64"] = ""
        out["frames_error"] = str(ex)
    extra = {}
    for pth in sorted(Path("/app/out").rglob("*.json"), key=lambda q: -q.stat().st_mtime)[:20] if Path("/app/out").exists() else []:
        try:
            if pth.stat().st_size < 1500000:
                extra[str(pth.relative_to("/app/out"))] = pth.read_text()
        except Exception:  # noqa: BLE001
            pass
    out["tool_json"] = extra
    pics = {}
    for pth in sorted(base.glob("*.png"))[:6]:
        if pth.stat().st_size < 1500000:
            pics[pth.name] = base64.b64encode(pth.read_bytes()).decode()
    out["pictures_b64"] = pics
    text = json.dumps(out)
    os.makedirs(f"/results/{label}", exist_ok=True)
    Path(f"/results/{label}/result.json").write_text(text)
    volume.commit()
    return text


@app.local_entrypoint()
def main(label: str, tool: str, args: str = "", env: str = "DTE_DRAW=gl-egl", limit_s: int = 3300):
    call = (run_long if limit_s > 3480 else run).spawn(label, tool, args, env, limit_s)
    print(f"Function call ID: {call.object_id}", flush=True)
