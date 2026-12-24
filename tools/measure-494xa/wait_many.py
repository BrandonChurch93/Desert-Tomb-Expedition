# Job 494xa: reads the returned text of SEVERAL GPU calls started in this task through ONE short-lived app (the
# platform counts every app; one wait per call ran into "reached limit of 100 ephemeral apps").
#   pplx gpu run -- modal run tools/measure-494xa/wait_many.py --pairs "<call id>=<out file>,<call id>=<out file>" [--timeout 5]
import modal

app = modal.App("wait-many-dte-494xa")


@app.local_entrypoint()
def main(pairs: str, timeout: int = 5):
    import os
    for pair in [p for p in pairs.split(",") if p]:
        call_id, out = pair.split("=", 1)
        try:
            text = modal.FunctionCall.from_id(call_id).get(timeout=timeout)
        except TimeoutError:
            print(f"{os.path.basename(out)}: Still running", flush=True)
            continue
        except Exception as e:  # one failed call must not hide the others
            print(f"{os.path.basename(out)}: Error {type(e).__name__}: {str(e)[:300]}", flush=True)
            continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, "w") as f:
            f.write(text)
        print(f"{os.path.basename(out)}: DONE saved {len(text)} chars", flush=True)
