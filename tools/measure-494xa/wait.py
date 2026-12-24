# Job 494xa: waits on a GPU call started in this task. Saves what it returned to a local file and prints a short line.
#   pplx gpu run -- modal run tools/measure-494xa/wait.py --call-id <id> --out out/work/494xa/gpu/<name>.json [--timeout 600]
import modal

app = modal.App("wait-dte-494xa")


@app.local_entrypoint()
def main(call_id: str, out: str = "", timeout: int = 600):
    try:
        text = modal.FunctionCall.from_id(call_id).get(timeout=timeout)
    except TimeoutError:
        print("Still running", flush=True)
        return
    if out:
        import os
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, "w") as f:
            f.write(text)
        print(f"DONE saved {len(text)} chars to {out}", flush=True)
    else:
        print(text, flush=True)
