# Job 494xa (measure only), Lead order file 99 (Dec 28, 10:22 PM): ONE T4 call, ONE container, the page loaded to the
# Enter VR flag only (no session, no walk), once for each name of --trees in the order given (a name twice = two
# loads of that build), so that two heads are read on the same host. Every call has a time limit.
#   pplx gpu run -- modal run --detach tools/measure-494xa/job_flag.py --label <l> --trees "joinee1,joinee1,pol7c0,pol7c0" --env "K=V,K=V" --limit-s 1800
# Before each load dist/ is put back to the image's own copy, then the tree is laid and checked file for file
# (job_run._run with DTE_TREE). The tools carry in the image is one commit's: say in the report which, and that the
# drive files are the same in both commits. The graphics driver's shader cache folder is measured before each load.
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import modal

sys.path.insert(0, str(Path(__file__).resolve().parent))
from modal_common import gpu_diagnostics, image, volume  # noqa: E402

app = modal.App("job-dte-gpu-flag-494xa")
image = image.add_local_python_source("modal_common", "job_run")


@app.function(image=image, gpu="T4", cpu=4, memory=8192, timeout=3000, volumes={"/results": volume}, allow_pickle=False)
def flags(label: str, trees: str, env: str, limit_s: int, per_load_s: int) -> str:
    from job_run import _run

    t_start = time.time()
    d = gpu_diagnostics()
    out = {"label": label, "trees": trees, "env": env, "limit_s": limit_s, "per_load_s": per_load_s,
           "machine": {"gpu": d["nvidia_smi"], "cpu": d["cpu"]}, "loads": []}
    keep = Path("/app/.dist-image")
    if not keep.exists():
        subprocess.run(["cp", "-a", "/app/dist", str(keep)], check=True, timeout=300)
    for i, tree in enumerate([x for x in trees.split(",") if x]):
        row = {"n": i + 1, "tree": tree}
        left = limit_s - (time.time() - t_start)
        if left < 60:
            row["error"] = f"not started: {int(left)} s left of the limit"
            out["loads"].append(row)
            continue
        subprocess.run("rm -rf /app/dist /app/.put-aside && cp -a /app/.dist-image /app/dist", shell=True, check=True, timeout=300)
        row["driver_cache_before"] = subprocess.run("du -sk /root/.nv /root/.cache/nvidia 2>/dev/null; cat /proc/loadavg", shell=True, capture_output=True, text=True, timeout=20).stdout.strip()[-300:]
        t0 = time.time()
        try:
            r = json.loads(_run(f"{label}-{i + 1}-{tree}", "tools/measure-494xa/flag-only.mjs", "", env + f",DTE_TREE={tree}", int(min(per_load_s, left))))
        except Exception as ex:  # noqa: BLE001
            row["error"] = f"{type(ex).__name__} {str(ex)[:300]}"
            out["loads"].append(row)
            continue
        row["wall_s"] = round(time.time() - t0, 1)
        for k in ("exit", "tree", "page_code", "stamp", "driver_files", "summary"):
            row[k] = r.get(k)
        row["log"] = (r.get("log") or "")[-6000:]
        out["loads"].append(row)
    out["job_wall_s"] = round(time.time() - t_start, 1)
    text = json.dumps(out)
    os.makedirs(f"/results/{label}", exist_ok=True)
    Path(f"/results/{label}/result.json").write_text(text)
    volume.commit()
    return text


@app.local_entrypoint()
def main(label: str, trees: str, env: str = "DTE_DRAW=gl-egl", limit_s: int = 1800, per_load_s: int = 420):
    call = flags.spawn(label, trees, env, min(limit_s, 2800), per_load_s)
    print(f"Function call ID: {call.object_id}", flush=True)
