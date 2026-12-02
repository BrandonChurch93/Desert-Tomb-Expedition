#!/usr/bin/env python3
"""atlas.py - small client for the World Labs Atlas Developer API (throwaway test tooling).

NO KEY HANDLING. This file never reads, sets, prints or sends a key. Credentialed subcommands are meant
to be run as:  pplx credentials run <handle> -- python3 atlas.py <subcommand> ...
The wrapper's HTTPS proxy injects the WLT-Api-Key header for api.atlas.worldlabs.ai only.

Wrapped (talk to the Atlas API):   auth-check, submit, poll, refresh-urls, cancel
Unwrapped (no credential needed):  health, fetch, ledger, submit --dry-run

Exit codes: 0 ok; 2 operation failed or request invalid; 3 no credential on this call (HTTP 401);
4 timeout; 5 other HTTP or transport error; 6 download URL expired or refused; 7 spend guard refused.
"""
import argparse, base64, copy, hashlib, json, os, pathlib, random, sys, time, uuid

import requests

HERE = pathlib.Path(__file__).resolve().parent
DEFAULT_BASE = "https://api.atlas.worldlabs.ai/api/v2"
BASE = os.environ.get("ATLAS_BASE_URL", DEFAULT_BASE).rstrip("/")  # override is for the local mock only
LEDGER = pathlib.Path(os.environ.get("ATLAS_LEDGER", HERE / "ledger.json"))
PRICES = HERE / "prices.json"
SCHEMAS = HERE / "schemas"
GRIDS = {(1280, 720), (720, 1280), (960, 720), (528, 704)}
TASKS = ["images2PosedRGBD", "atlasGenerate", "atlasChisel", "posedImages2Splats", "splats2Mesh"]
MIB10 = 10 * 1024 * 1024
UA = {"User-Agent": "atlas-runner-spike/0.1", "Accept": "application/json"}
ASSET_KEYS = {"assetId", "url", "base64"}


def now_mt():
    os.environ["TZ"] = "America/Boise"; time.tzset()
    return time.strftime("%Y-%m-%d %H:%M:%S %Z")


def jload(p):
    with open(p) as f:
        return json.load(f)


def jsave(p, obj):
    p = pathlib.Path(p); p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(p.suffix + ".tmp")
    tmp.write_text(json.dumps(obj, indent=1)); tmp.replace(p)


def sha_body(body):
    return hashlib.sha256(json.dumps(body, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def b64_len(s):
    if s.startswith("data:"):
        s = s.split(",", 1)[1]
    s = s.strip()
    return (len(s) * 3) // 4 - s[-2:].count("=")


def is_asset(o):
    return isinstance(o, dict) and o and set(o) <= ASSET_KEYS and any(isinstance(o.get(k), str) for k in ASSET_KEYS)


def walk_assets(o, path=()):
    """Yield (path, assetDict) for every TaskAsset-shaped object."""
    if is_asset(o):
        yield path, o
    elif isinstance(o, dict):
        for k, v in o.items():
            yield from walk_assets(v, path + (k,))
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk_assets(v, path + (i,))


def summarize(o):
    """Copy of a body with long base64 strings replaced by their size."""
    if isinstance(o, dict):
        return {k: (f"<base64, {b64_len(v)} bytes decoded>" if k == "base64" and isinstance(v, str) else summarize(v)) for k, v in o.items()}
    if isinstance(o, list):
        if len(o) > 6 and all(isinstance(x, dict) for x in o):
            return [summarize(x) for x in o[:2]] + [f"... {len(o) - 3} more ..."] + [summarize(o[-1])]
        return [summarize(x) for x in o]
    return o


# ---------------------------------------------------------------- validation
def request_schema(task):
    f = SCHEMAS / f"{task}.openapi.json"
    if not f.exists():
        sys.exit(f"schema file missing: {f}. The saved request formats are not kept in the public repos. "
                 "Fetch them again from the public reference pages with: python3 extract_schemas.py")
    spec = jload(f)
    post = spec["paths"][f"/api/v2/tasks:{task}"]["post"]
    ref = post["requestBody"]["content"]["application/json"]["schema"]["$ref"]
    return spec, ref


def validate(task, body, allow_refine=False):
    """Returns (errors, warnings). Schema check against the saved OpenAPI JSON, then the documented rules
    that the schema does not express."""
    import jsonschema
    errors, warnings = [], []
    if task not in TASKS:
        return [f"unknown task {task!r}; known: {TASKS}"], warnings
    spec, ref = request_schema(task)
    check = copy.deepcopy(body)
    if task == "posedImages2Splats" and "refine" in body:
        if not allow_refine:
            errors.append("body has 'refine', which the published request schema does not list (additionalProperties is false) "
                          "although the guide documents it. Pass --allow-undocumented-refine to send it anyway.")
        elif not isinstance(body["refine"], bool):
            errors.append("'refine' must be true or false")
        else:
            warnings.append("UNDOCUMENTED-IN-SCHEMA field 'refine' allowed by switch; the rest of the body is validated without it. "
                            "If the API answers 422 for it, stop: do not send a refined run in its place without a human decision.")
        check.pop("refine", None)
    root = {"$schema": "https://json-schema.org/draft/2020-12/schema", "$ref": ref, "components": spec["components"]}
    v = jsonschema.Draft202012Validator(root)
    for e in sorted(v.iter_errors(check), key=lambda e: list(e.absolute_path)):
        msg = e.message if len(e.message) < 300 else e.message[:300] + "..."
        errors.append(f"schema: at /{'/'.join(str(p) for p in e.absolute_path)}: {msg}")
    # documented rules beyond the schema
    for path, a in walk_assets(check):
        where = "/" + "/".join(str(p) for p in path)
        if isinstance(a.get("base64"), str):
            n = b64_len(a["base64"])
            if n >= MIB10:
                errors.append(f"{where}: inline base64 is {n} bytes decoded; must be under 10 MiB")
            try:
                s = a["base64"].split(",", 1)[1] if a["base64"].startswith("data:") else a["base64"]
                base64.b64decode(s[:64] + "=" * (-len(s[:64]) % 4))
            except Exception:
                errors.append(f"{where}: base64 does not decode")
        if isinstance(a.get("url"), str) and not a.get("assetId") and not a["url"].startswith("https://"):
            warnings.append(f"{where}: url input is not https")
    cams = []

    def collect(frames, label):
        out = []
        for i, f in enumerate(frames or []):
            c = f.get("camera") if isinstance(f, dict) and "camera" in f else f
            if isinstance(c, dict) and "intrinsics" in c and "extrinsics" in c:
                out.append((f"{label}[{i}]", c))
        return out

    if task == "posedImages2Splats":
        cams = collect(check.get("posedFrames"), "posedFrames")
        grids = {(c["intrinsics"].get("width"), c["intrinsics"].get("height")) for _, c in cams}
        if len(grids) > 1:
            errors.append(f"all frames must declare one grid; found {sorted(grids)}")
        for g in grids:
            if g not in GRIDS:
                errors.append(f"camera grid {g} is not one of {sorted(GRIDS)}")
        if body.get("refine") is False and len(check.get("posedFrames", [])) > 32:
            errors.append("a draft (refine false) takes 2 to 32 frames")
    if task == "atlasGenerate":
        ctx = collect(check.get("contextFrames"), "contextFrames"); tgt = collect(check.get("targetCameras"), "targetCameras")
        cams = ctx + tgt
        tg = {(c["intrinsics"].get("width"), c["intrinsics"].get("height")) for _, c in tgt}
        cg = {(c["intrinsics"].get("width"), c["intrinsics"].get("height")) for _, c in ctx}
        if len(tg) > 1 or any(g not in GRIDS for g in tg):
            errors.append(f"target cameras must share one size out of {sorted(GRIDS)}; found {sorted(tg)}")
        if len(cg) > 1:
            errors.append(f"context cameras must declare one size; found {sorted(cg)}")
        if check.get("returnDepth"):
            centres = {tuple(round(float(x), 6) for x in c["extrinsics"]["position"]) for _, c in cams}
            if len(centres) < 2:
                errors.append("returnDepth needs at least one translated camera (a pure-rotation rig is rejected with 422)")
            tpos = [tuple(round(float(x), 6) for x in c["extrinsics"]["position"]) for _, c in tgt]
            if len(set(tpos)) < len(tpos):
                warnings.append("some target cameras share a position; the guide says to give each camera its own position")
            in_call = len(ctx) <= 11 and len(tgt) <= 32 and (720, 1280) not in tg
            if not in_call:
                warnings.append("more than 11 context frames, more than 32 targets or 720x1280: depth uses the separate step")
                for name, c in tgt:
                    k = c["intrinsics"]
                    if abs(k["cx"] - k["width"] / 2) > 0.05 * k["width"] or abs(k["cy"] - k["height"] / 2) > 0.05 * k["height"]:
                        errors.append(f"{name}: principal point must be within 5% of the centre for the separate depth step")
                if cg and tg and abs(next(iter(cg))[0] / next(iter(cg))[1] - next(iter(tg))[0] / next(iter(tg))[1]) > 1e-3:
                    errors.append("context and target aspect ratios must match for the separate depth step")
    if task == "images2PosedRGBD":
        tr = check.get("targetResolution")
        if tr is not None and tuple(tr) not in GRIDS:
            errors.append(f"targetResolution {tr} is not one of {sorted(GRIDS)}")
    for name, c in cams:
        q = c["extrinsics"].get("quaternion", [0, 0, 0, 1])
        n = sum(float(x) ** 2 for x in q) ** 0.5
        if abs(n - 1) > 1e-3:
            errors.append(f"{name}: quaternion length is {n:.5f}, should be 1")
    return errors, warnings


# ---------------------------------------------------------------- cost
def estimate(task, body):
    """Returns (estimateUsd, worstCaseUsd, lines). Prices come from prices.json; each line carries its label."""
    pr = jload(PRICES)["prices"]
    lines, est = [], 0.0

    def add(key, n=1):
        nonlocal est
        p = pr[key]; est += p["usd"] * n
        lines.append(f"{n} x {key} at ${p['usd']:.3f} = ${p['usd'] * n:.3f}  [{p['label']}; {p['source']}]")

    worst = None
    if task == "images2PosedRGBD":
        add("images2PosedRGBD.perImage", len(body.get("frames", [])))
    elif task in ("atlasGenerate", "atlasChisel"):
        n = len(body.get("targetCameras") or body.get("targetFrames") or [])
        if task == "atlasChisel":
            add("atlasChisel.firstView"); add("atlasChisel.furtherView", max(0, n - 1))
        elif body.get("returnDepth"):
            add("atlasGenerate.firstViewWithDepth"); add("atlasGenerate.furtherViewWithDepth", max(0, n - 1))
        else:
            add("atlasGenerate.firstView"); add("atlasGenerate.furtherView", max(0, n - 1))
        if body.get("enhancePrompt", True):
            add("promptEnhancement.perRequest")
    elif task == "posedImages2Splats":
        if body.get("refine") is False:
            add("posedImages2Splats.draft")
            worst = pr["posedImages2Splats.refined"]["usd"]
            lines.append(f"worst case ${worst:.2f} if the service ignored the draft flag and ran a refined job "
                         "(UNKNOWN until the first call; the cap check uses this worst case)")
        else:
            add("posedImages2Splats.refined")
    elif task == "splats2Mesh":
        add("splats2Mesh.perRun")
    est = round(est, 4)
    return est, (round(worst, 4) if worst is not None else est), lines


COUNTED = {"pending", "accepted", "unknown_outcome", "succeeded", "failed_charge_unknown"}


def ledger_load():
    if LEDGER.exists():
        return jload(LEDGER)
    return {"capUsd": 10.00, "note": "Estimates, not bills. capUsd is the most this tool will let the running estimate reach.", "entries": []}


def ledger_total(led, skip_key=None):
    return round(sum(e.get("worstCaseUsd", e["estimateUsd"]) for e in led["entries"]
                     if e["status"] in COUNTED and e.get("idempotencyKey") != skip_key), 4)


def ledger_update(op_id, status, note=None):
    led = ledger_load()
    for e in led["entries"]:
        if e.get("operationId") == op_id:
            e["status"] = status; e["updatedMt"] = now_mt()
            if status == "succeeded":
                e["worstCaseUsd"] = e["estimateUsd"]
            if note:
                e.setdefault("notes", []).append(note)
    jsave(LEDGER, led)


# ---------------------------------------------------------------- http
def explain_http(r):
    try:
        j = r.json()
    except Exception:
        j = {"raw": r.text[:2000]}
    code = r.status_code
    if code == 401:
        return 3, "no credential on this call (HTTP 401). Run this subcommand through: pplx credentials run <handle> -- python3 atlas.py ...", j
    hints = {402: "out of credits or a spend limit was reached (not charged)", 403: "missing scope, project mismatch, region not set, or the proxy refused the host",
             409: "idempotency key reused with a different body", 422: "the body does not match the endpoint schema (not charged)",
             429: f"rate limited; Retry-After: {r.headers.get('Retry-After')}", 503: f"capacity unavailable; Retry-After: {r.headers.get('Retry-After')}",
             504: "gateway timeout; rerun the same command (same idempotency key), then poll"}
    return 5, f"HTTP {code}: {hints.get(code, 'see body')}", j


def cmd_health(a):
    r = requests.get(f"{BASE}/health", headers=UA, timeout=20)
    print(f"GET {BASE}/health -> HTTP {r.status_code} {r.text[:300]}")
    return 0 if r.ok else 5


def idem_for(req_path, body_sha, given):
    p = pathlib.Path(str(req_path) + ".idem.json")
    if p.exists():
        cur = jload(p)
        if cur.get("requestSha256") == body_sha and (given is None or given == cur["key"]):
            return cur["key"], True
        p.rename(str(p) + f".old-{int(time.time())}")  # body changed: a reused key would get 409
    key = given or f"rt-{time.strftime('%Y%m%dT%H%M%S', time.gmtime())}-{uuid.uuid4().hex[:16]}"
    jsave(p, {"key": key, "requestSha256": body_sha, "createdUtc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())})
    return key, False


def cmd_submit(a):
    body = jload(a.request)
    errors, warnings = validate(a.task, body, a.allow_undocumented_refine)
    est, worst, lines = estimate(a.task, body) if a.task in TASKS else (0, 0, [])
    led = ledger_load()
    sha = sha_body(body)
    print(f"task: {a.task}\nrequest: {a.request} (sha256 {sha[:16]})")
    print("summary: " + json.dumps(summarize(body))[:700])
    print("validation: " + ("PASS" if not errors else "FAIL"))
    for e in errors:
        print("  error: " + e)
    for w in warnings:
        print("  warning: " + w)
    print(f"estimated cost: ${est:.3f}" + (f" (worst case ${worst:.2f})" if worst != est else ""))
    for l in lines:
        print("  " + l)
    if errors:
        print("NOT SENT: the body failed validation."); return 2
    if a.dry_run:
        tot = ledger_total(led)
        print(f"ledger: running estimate ${tot:.3f} of cap ${led['capUsd']:.2f}; after this call ${tot + worst:.3f}")
        if est > 1.0:
            print(f"this call would need: --confirm-cost {est:.2f}")
        print("DRY RUN: nothing sent, no idempotency key written, ledger unchanged."); return 0
    key, reused = idem_for(a.request, sha, a.idempotency_key)
    tot = ledger_total(led, skip_key=key)
    if tot + worst > led["capUsd"] + 1e-9:
        print(f"REFUSED by spend guard: running estimate ${tot:.3f} + this call ${worst:.3f} would pass the cap ${led['capUsd']:.2f} in {LEDGER}"); return 7
    if est > 1.0 and (a.confirm_cost is None or abs(a.confirm_cost - est) > 0.005):
        print(f"REFUSED by spend guard: this call is estimated at ${est:.2f}; rerun with --confirm-cost {est:.2f}"); return 7
    entry = next((e for e in led["entries"] if e.get("idempotencyKey") == key), None)
    if entry is None:
        entry = {"n": len(led["entries"]) + 1, "idempotencyKey": key}; led["entries"].append(entry)
    entry.update({"timeMt": now_mt(), "task": a.task, "requestFile": str(a.request), "requestSha256": sha, "estimateUsd": est,
                  "worstCaseUsd": worst, "status": "pending", "attempts": entry.get("attempts", 0) + 1})
    jsave(LEDGER, led)  # written BEFORE the call
    print(f"idempotency key: {key} ({'reused from ' if reused else 'saved to '}{a.request}.idem.json)")
    if BASE != DEFAULT_BASE:
        print(f"NOTE: base URL overridden to {BASE} (test mock)")
    url = f"{BASE}/tasks:{a.task}"
    try:
        r = requests.post(url, json=body, headers={**UA, "Idempotency-Key": key}, timeout=(15, 120))
    except requests.RequestException as ex:
        entry["status"] = "unknown_outcome"; entry.setdefault("notes", []).append(f"transport error: {type(ex).__name__}"); jsave(LEDGER, led)
        print(f"NO RESPONSE ({type(ex).__name__}: {ex}). The outcome is uncertain. Rerun the SAME command: it reuses the saved key, so it cannot be charged twice.")
        return 5
    entry["httpStatus"] = r.status_code
    if r.status_code in (200, 201):
        op = r.json(); jsave(a.out, op)
        entry.update({"status": "accepted", "operationId": op.get("id"), "operationFile": str(a.out)}); jsave(LEDGER, led)
        state = (op.get("metadata") or {}).get("state")
        print(f"ACCEPTED: operation {op.get('id')} done={op.get('done')} state={state} -> {a.out}")
        if op.get("done"):
            jsave(done_path(a.out), op)
            entry["status"] = "succeeded" if not op.get("error") else "failed_charge_unknown"; jsave(LEDGER, led)
        return 0
    rc, msg, j = explain_http(r)
    if r.status_code in (500, 503, 504):
        entry["status"] = "unknown_outcome"
    else:
        entry["status"] = "rejected_not_charged"; entry["worstCaseUsd"] = 0.0
    entry.setdefault("notes", []).append(msg); jsave(LEDGER, led)
    jsave(str(a.out) + ".error.json", {"httpStatus": r.status_code, "body": j})
    print(f"NOT ACCEPTED: {msg}\nbody: {json.dumps(j)[:1500]}")
    if r.status_code == 422 and "refine" in json.dumps(j):
        print("STOP: the API rejected the 'refine' field, so a draft is not available this way. Do NOT send a refined run in its place "
              "without a human decision ($5.00).")
    return rc


def done_path(op_path):
    p = pathlib.Path(op_path)
    return p.with_name(p.name[:-5] + ".done.json") if p.name.endswith(".json") and not p.name.endswith(".done.json") else p


def cmd_auth_check(a):
    """Free credential check: GET /operations?pageSize=1 (a read; documented in operations.md). Starts no task."""
    try:
        r = requests.get(f"{BASE}/operations", params={"pageSize": 1}, headers=UA, timeout=(15, 30))
    except requests.RequestException as ex:
        print(f"AUTH CHECK FAILED: transport error {type(ex).__name__}: {str(ex)[:300]}"); return 5
    if r.status_code == 200:
        print(f"AUTH CHECK OK: GET {BASE}/operations?pageSize=1 -> HTTP 200. The credential was accepted for a read. Nothing was started; nothing is charged for a list call (STATED: only tasks are priced)."); return 0
    rc, msg, j = explain_http(r)
    print(f"AUTH CHECK FAILED: {msg}\nbody: {json.dumps(j)[:500]}"); return rc


def cmd_poll(a):
    op = jload(a.op); op_id = op["id"]; out = pathlib.Path(a.out) if a.out else done_path(a.op)
    t0 = time.time(); n = 0; delay = a.every
    while True:
        n += 1
        try:
            r = requests.get(f"{BASE}/operations/{op_id}", headers=UA, timeout=(15, 60))
        except requests.RequestException as ex:
            print(f"[{now_mt()}] poll {n}: transport error {type(ex).__name__}; retrying"); r = None
        if r is not None:
            if r.status_code == 200:
                cur = r.json(); delay = a.every
                md = cur.get("metadata") or {}
                print(f"[{now_mt()}] poll {n}: done={cur.get('done')} state={md.get('state')} progress={md.get('progress', md.get('progressPercent'))} elapsed={time.time() - t0:.0f}s")
                if cur.get("done"):
                    jsave(out, cur)
                    if cur.get("error"):
                        free = (md.get("task") or op.get("metadata", {}).get("task")) == "posedImages2Splats"
                        ledger_update(op_id, "failed_free" if free else "failed_charge_unknown", json.dumps(cur["error"])[:300])
                        print(f"OPERATION FAILED: {json.dumps(cur['error'])[:800]}\nsaved {out}"); return 2
                    ledger_update(op_id, "succeeded")
                    print(f"OPERATION SUCCEEDED: saved {out}"); return 0
            elif r.status_code == 404 and time.time() - t0 < a.grace_404:
                print(f"[{now_mt()}] poll {n}: 404, operation not readable yet (allowed for the first {a.grace_404}s)")
            elif r.status_code in (429, 500, 502, 503, 504):
                ra = r.headers.get("Retry-After"); delay = min(120, max(delay * 2, float(ra) if ra and ra.isdigit() else 0))
                print(f"[{now_mt()}] poll {n}: HTTP {r.status_code}; backing off {delay:.0f}s")
            else:
                rc, msg, j = explain_http(r)
                print(f"POLL STOPPED: {msg}\nbody: {json.dumps(j)[:600]}")
                if r.status_code == 404:
                    print(f"persistent 404: keep operation id {op_id} for support; do not submit the same work again")
                return rc
        if time.time() - t0 + delay > a.timeout:
            print(f"TIMEOUT after {time.time() - t0:.0f}s: operation {op_id} still running. Run poll again; do NOT submit again."); return 4
        time.sleep(delay * random.uniform(0.85, 1.15))


def asset_name(path):
    toks = list(path)
    names = {"imageAsset": ("image", ".jpg"), "depthAsset": ("depth", ".exr"), "confidenceAsset": ("confidence", ".png"),
             "maskAsset": ("mask", ".png"), "logDepthAsset": ("logdepth", ".png"), "draftSplat": ("draft", ".spz"),
             "mesh": ("mesh", ".glb"), "colliderBoxes": ("collider_boxes", ".glb")}
    if toks and toks[0] == "frames" and len(toks) >= 3 and isinstance(toks[1], int):
        kind, ext = names.get(toks[-1], ("_".join(str(t) for t in toks[2:]), ".bin"))
        return f"frame_{toks[1]:03d}_{kind}{ext}"
    if toks and toks[0] == "refinedSplats":
        return f"refined_{toks[1]}.spz"
    if toks and toks[-1] in names:
        kind, ext = names[toks[-1]]
        return "_".join([str(t) for t in toks[:-1]] + [kind]) + ext
    return "_".join(str(t) for t in toks) + ".bin"


MAGIC = [(b"\xff\xd8\xff", "jpg"), (b"\x89PNG", "png"), (b"\x76\x2f\x31\x01", "exr"), (b"glTF", "glb"), (b"\x1f\x8b", "spz"), (b"RIFF", "webp")]


def cmd_fetch(a):
    if any(os.environ.get(k) for k in ("HTTPS_PROXY", "https_proxy")):
        print("warning: an HTTPS proxy is set. fetch is meant to run UNWRAPPED; downloads from other hosts may be refused.")
    op = jload(a.op)
    if not op.get("done") or op.get("error") or not op.get("response"):
        print("this operation file is not a completed, successful operation; run poll first"); return 2
    out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
    items, bad = [], 0
    for path, asset in walk_assets(op["response"]):
        name = asset_name(path); rec = {"path": "/".join(str(p) for p in path), "assetId": asset.get("assetId"), "file": name}
        try:
            if isinstance(asset.get("base64"), str):
                s = asset["base64"]; s = s.split(",", 1)[1] if s.startswith("data:") else s
                data = base64.b64decode(s); rec["from"] = "inline base64"
            elif asset.get("url"):
                r = requests.get(asset["url"], timeout=(15, 300))
                if r.status_code in (400, 401, 403, 410):
                    rec.update({"status": f"HTTP {r.status_code}: URL expired or refused"}); bad += 1; items.append(rec)
                    print(f"  {name}: HTTP {r.status_code} (expired or refused)"); continue
                r.raise_for_status(); data = r.content; rec["from"] = "url"; rec["contentType"] = r.headers.get("Content-Type")
            else:
                rec["status"] = "no url or inline bytes (asset id only)"; bad += 1; items.append(rec); continue
        except requests.RequestException as ex:
            rec["status"] = f"download error: {type(ex).__name__}: {str(ex)[:200]}"; bad += 1; items.append(rec)
            print(f"  {name}: {rec['status']}"); continue
        kind = next((k for m, k in MAGIC if data.startswith(m)), None)
        stem, ext = os.path.splitext(name)
        if kind and kind != ext[1:] and not (kind == "spz" and ext == ".spz"):
            name = f"{stem}.{kind}"; rec["file"] = name
        (out / name).write_bytes(data)
        rec.update({"status": "ok", "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(), "sniffedKind": kind})
        items.append(rec); print(f"  {name}: {len(data)} bytes")
    man = {"operationId": op.get("id"), "task": (op.get("metadata") or {}).get("task"), "operationFile": str(a.op),
           "fetchedMt": now_mt(), "ok": len(items) - bad, "failed": bad, "items": items}
    jsave(out / "manifest.json", man)
    print(f"manifest: {out / 'manifest.json'} ({man['ok']} ok, {bad} failed)")
    if bad:
        print(f"Some URLs expired or were refused. Mint fresh ones with a WRAPPED call, then fetch the refreshed file:\n"
              f"  pplx credentials run <handle> -- python3 atlas.py refresh-urls {a.op}\n  python3 atlas.py fetch {refreshed_path(a.op)} --out {a.out}")
        return 6
    return 0


def refreshed_path(op_path):
    p = pathlib.Path(op_path)
    return p.with_name(p.name.replace(".done.json", "").replace(".json", "") + ".refreshed.done.json")


def cmd_refresh(a):
    op = jload(a.op); out = pathlib.Path(a.out) if a.out else refreshed_path(a.op)
    if a.via == "operation":
        r = requests.get(f"{BASE}/operations/{op['id']}", headers=UA, timeout=(15, 60))
        if r.status_code != 200:
            rc, msg, j = explain_http(r); print(f"REFRESH FAILED: {msg}\nbody: {json.dumps(j)[:600]}"); return rc
        jsave(out, r.json()); print(f"re-read operation {op['id']} -> {out} (whether its URLs are fresh is UNKNOWN; if fetch still fails use --via asset)"); return 0
    exp, n = {}, 0
    for path, asset in walk_assets(op.get("response") or {}):
        if not asset.get("assetId"):
            continue
        r = requests.post(f"{BASE}/assets/{asset['assetId']}:createReadUrl", headers=UA, timeout=(15, 60))
        if r.status_code != 200:
            rc, msg, j = explain_http(r); print(f"REFRESH FAILED at {asset['assetId']}: {msg}\nbody: {json.dumps(j)[:600]}"); return rc
        j = r.json(); asset["url"] = j["readUrl"]; exp[asset["assetId"]] = j.get("expiresAt"); n += 1
        time.sleep(0.15)
    op["_refreshedUrlExpiresAt"] = exp
    jsave(out, op)
    print(f"minted {n} read URLs (STATED lifetime 15 minutes) -> {out}\nnow run UNWRAPPED: python3 atlas.py fetch {out} --out <dir>")
    return 0


def cmd_cancel(a):
    op = jload(a.op)
    r = requests.post(f"{BASE}/operations/{op['id']}:cancel", headers=UA, timeout=(15, 60),
                      json={"requestId": f"cancel-{op['id']}", "reason": a.reason})
    if r.status_code // 100 != 2:
        rc, msg, j = explain_http(r); print(f"CANCEL FAILED: {msg}\nbody: {json.dumps(j)[:600]}"); return rc
    print(f"cancel requested for {op['id']} (best effort); keep polling until done. HTTP {r.status_code}"); return 0


def cmd_ledger(a):
    led = ledger_load()
    if a.set_cap is not None:
        led["capUsd"] = a.set_cap; jsave(LEDGER, led)
    print(f"ledger file: {LEDGER}\ncap: ${led['capUsd']:.2f}   running estimate (counted): ${ledger_total(led):.3f}   (estimates, not bills)")
    for e in led["entries"]:
        wc = f" worst ${e['worstCaseUsd']:.2f}" if e.get("worstCaseUsd") not in (None, e["estimateUsd"]) else ""
        print(f"  {e['n']:>2}  {e['timeMt']}  {e['task']:<20} est ${e['estimateUsd']:.3f}{wc}  {e['status']:<22} op={e.get('operationId')}  key={e['idempotencyKey']}  req={e['requestFile']}")
    if not led["entries"]:
        print("  (no calls recorded)")
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("health").set_defaults(fn=cmd_health)
    sub.add_parser("auth-check").set_defaults(fn=cmd_auth_check)
    s = sub.add_parser("submit"); s.add_argument("task"); s.add_argument("--request", required=True); s.add_argument("--out", required=True)
    s.add_argument("--idempotency-key"); s.add_argument("--dry-run", action="store_true"); s.add_argument("--confirm-cost", type=float)
    s.add_argument("--allow-undocumented-refine", action="store_true"); s.set_defaults(fn=cmd_submit)
    s = sub.add_parser("poll"); s.add_argument("op"); s.add_argument("--every", type=float, default=10); s.add_argument("--timeout", type=float, default=2400)
    s.add_argument("--grace-404", type=float, default=60); s.add_argument("--out"); s.set_defaults(fn=cmd_poll)
    s = sub.add_parser("fetch"); s.add_argument("op"); s.add_argument("--out", required=True); s.set_defaults(fn=cmd_fetch)
    s = sub.add_parser("refresh-urls"); s.add_argument("op"); s.add_argument("--out"); s.add_argument("--via", choices=["asset", "operation"], default="asset"); s.set_defaults(fn=cmd_refresh)
    s = sub.add_parser("cancel"); s.add_argument("op"); s.add_argument("--reason", default="Cancelled by operator."); s.set_defaults(fn=cmd_cancel)
    s = sub.add_parser("ledger"); s.add_argument("--set-cap", type=float); s.set_defaults(fn=cmd_ledger)
    a = ap.parse_args()
    sys.exit(a.fn(a))


if __name__ == "__main__":
    main()
