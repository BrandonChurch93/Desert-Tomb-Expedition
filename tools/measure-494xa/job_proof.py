# Job 494xa proof frame on one T4. Time limit 15 minutes. Run once:
#   pplx gpu run -- modal run --detach tools/measure-494xa/job_proof.py
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import modal

sys.path.insert(0, str(Path(__file__).resolve().parent))
from modal_common import gpu_diagnostics, image, volume  # noqa: E402

app = modal.App("job-dte-gpu-proof-494xa")
image = image.add_local_python_source("modal_common")


@app.function(image=image, gpu="T4", cpu=4, memory=8192, timeout=900, volumes={"/results": volume}, allow_pickle=False)
def proof(combos: str) -> str:
    out = {"diagnostics": gpu_diagnostics()}
    r = subprocess.run(["node", "tools/measure-494xa/proof.mjs", combos], cwd="/app", capture_output=True, text=True, timeout=780)
    out["stdout"] = r.stdout[-3000:]
    out["stderr"] = r.stderr[-2000:]
    out["exit"] = r.returncode
    os.makedirs("/results/proof", exist_ok=True)
    for name in ("proof.json", "proof-frame.png"):
        src = Path("/tmp/out") / name
        if src.exists():
            shutil.copy(src, f"/results/proof/{name}")
    try:
        out["proof"] = json.loads(Path("/tmp/out/proof.json").read_text())
    except Exception as e:  # noqa: BLE001
        out["proof"] = f"UNREADABLE {e}"
    text = json.dumps(out)
    Path("/results/proof/result.json").write_text(text)
    volume.commit()
    return text


@app.local_entrypoint()
def main(combos: str = "shell:gl-egl,shell:vulkan,shell:egl"):
    call = proof.spawn(combos)
    print(f"Function call ID: {call.object_id}", flush=True)
