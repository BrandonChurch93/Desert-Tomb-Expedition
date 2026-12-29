# Job 494xa: cancels named GPU calls started in this task (and ends their containers, so the T4s are given back).
#   pplx gpu run -- modal run tools/measure-494xa/cancel_calls.py --ids "<call id>,<call id>"
import modal

app = modal.App("cancel-dte-494xa")


@app.local_entrypoint()
def main(ids: str):
    for call_id in [x for x in ids.split(",") if x]:
        try:
            modal.FunctionCall.from_id(call_id).cancel(terminate_containers=True)
            print(f"{call_id}: CANCELLED", flush=True)
        except Exception as e:  # noqa: BLE001
            print(f"{call_id}: Error {type(e).__name__}: {str(e)[:300]}", flush=True)
