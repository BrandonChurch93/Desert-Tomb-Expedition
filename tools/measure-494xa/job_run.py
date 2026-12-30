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
from modal_common import gpu_diagnostics, image, lay_tree, volume  # noqa: E402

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


def _util(path: str) -> list:
    """The driver tool's log of the GPU's busy share as [epoch ms on the job machine's clock, busy %, memory busy %, MiB used]."""
    util = []
    for line in Path(path).read_text().splitlines():
        c = [x.strip() for x in line.split(",")]
        if len(c) < 4:
            continue
        stamp, frac = c[0].split(".")
        util.append([int(time.mktime(time.strptime(stamp, "%Y/%m/%d %H:%M:%S")) * 1000) + int(frac[:3]), int(c[1]), int(c[2]), int(c[3])])
    return util


def _walk_json(since: float = 0) -> dict:
    """The drive's own record of the walk it has just made (steps, set-backs, page errors), as it lies in the container.
    Order 313: a tracked-hands walk writes run-hand.json, so every run-*.json is read; with `since` (epoch seconds) only a
    file written after that moment counts, so an earlier walk's record is never returned as a later walk's."""
    out = {}
    try:
        for f in sorted(Path("/app/out/work/494tc").glob("run-*.json")):
            if f.is_file() and f.stat().st_size < 1500000 and f.stat().st_mtime >= since:
                out[f"work/494tc/{f.name}"] = f.read_text()
    except Exception as ex:  # noqa: BLE001
        out["error"] = str(ex)
    return out


def _again(e: dict, label: str, tool: str, args: str, left: int, smi_path: str) -> dict:
    """The same drive once more on the same machine (Lead Order 228): a new browser profile as every run has, an empty
    folder for the graphics driver's own shader cache, and the GPU's memory logged four times a second if DTE_GPU_UTIL=1."""
    t = {"label": label}
    cache = f"/tmp/glcache-{label}"
    os.makedirs(cache, exist_ok=True)
    e2 = dict(e)
    e2["__GL_SHADER_DISK_CACHE_PATH"] = cache
    smi = None
    if e.get("DTE_GPU_UTIL") == "1":
        try:
            if os.path.exists(smi_path):
                os.remove(smi_path)
            smi = subprocess.Popen(["nvidia-smi", "--query-gpu=timestamp,utilization.gpu,utilization.memory,memory.used", "--format=csv,noheader,nounits", "-lms", "250", "-f", smi_path])
        except Exception as ex:  # noqa: BLE001
            t["gpu_util_error"] = str(ex)
    cmd = ["node", "tools/measure-494xa/run-with-probe.mjs", label, tool] + [a for a in args.split(" ") if a]
    t1 = time.time()
    try:
        r = subprocess.run(cmd, cwd="/app", capture_output=True, text=True, timeout=left, env=e2)
        t["exit"] = r.returncode
        t["log"] = (r.stdout + "\n--- stderr ---\n" + r.stderr[-3000:])[-60000:]
    except subprocess.TimeoutExpired as ex:
        t["exit"] = "TIME LIMIT"
        so = ex.stdout.decode("utf8", "replace") if isinstance(ex.stdout, bytes) else (ex.stdout or "")
        t["log"] = so[-60000:] + "\n--- time limit reached ---"
        subprocess.run("pkill -9 -f chrome; pkill -9 node", shell=True)
    t["wall_s"] = round(time.time() - t1, 1)
    if smi is not None:
        try:
            smi.terminate()
            smi.wait(timeout=10)
        except Exception:  # noqa: BLE001
            smi.kill()
        try:
            t["gpu_util"] = _util(smi_path)
        except Exception as ex:  # noqa: BLE001
            t["gpu_util_error"] = str(ex)
    base = Path("/tmp/out") / label
    try:
        t["summary"] = json.loads((base / "summary.json").read_text())
    except Exception as ex:  # noqa: BLE001
        t["summary"] = f"UNREADABLE {ex}"
    try:
        t["frames_gz_b64"] = base64.b64encode(gzip.compress((base / "frames.ndjson").read_bytes(), 9)).decode()
    except Exception as ex:  # noqa: BLE001
        t["frames_gz_b64"] = ""
        t["frames_error"] = str(ex)
    t["tool_json"] = _walk_json(t1)
    # Order 313: DTE_THIRD_PICS=1 returns this walk's stills too (at most 14 files under 1.5 MB each), as the first walk's are.
    if e.get("DTE_THIRD_PICS") == "1":
        try:
            t["pictures_b64"] = {q.name: base64.b64encode(q.read_bytes()).decode() for q in sorted(base.glob("*.png"))[:14] if q.stat().st_size < 1500000}
        except Exception as ex:  # noqa: BLE001
            t["pictures_error"] = str(ex)
    return t


def _run(label: str, tool: str, args: str, env: str, limit_s: int) -> str:
    out = {"label": label, "tool": tool, "args": args, "env": env, "limit_s": limit_s}
    d = gpu_diagnostics()
    out["machine"] = {"gpu": d["nvidia_smi"], "cpu": d["cpu"], "host": d.get("host", "")}
    # Order 274: the machine line is put on the private volume at once, so the host can be read while the walks go.
    try:
        os.makedirs(f"/results/{label}", exist_ok=True)
        Path(f"/results/{label}/machine.json").write_text(json.dumps(out["machine"]))
        volume.commit()
    except Exception as ex:  # noqa: BLE001
        out["early_machine_error"] = str(ex)
    e = dict(os.environ)
    e["DTE_OUT"] = "/tmp/out"
    for kv in [x for x in env.split(",") if x]:
        k, v = kv.split("=", 1)
        e[k] = v
    # The wall-torch headset drive is generated in the container from the repository's own drive (see make-torch-drive.mjs).
    if tool.endswith("walltorches.generated.mjs"):
        out["generated"] = subprocess.run(["node", "tools/measure-494xa/make-torch-drive.mjs"], cwd="/app", capture_output=True, text=True, timeout=60).stdout.strip()[-200:]
        # Lead Order 284: DTE_PLACES_284=1 rewrites that generated drive, for this run only, so the wearer lights the Hall of
        # Pillars oil at the far end of the right trough and does the Burial unlock, lid and mask from the centre front of
        # the dais (make-places-284.mjs). A marker that is not found stops the job before the walk.
        if e.get("DTE_PLACES_284") == "1":
            g = subprocess.run(["node", "tools/measure-494xa/make-places-284.mjs"], cwd="/app", capture_output=True, text=True, timeout=60)
            out["generated_284"] = (g.stdout.strip() + " " + g.stderr.strip())[-300:]
            if g.returncode != 0:
                raise RuntimeError("make-places-284.mjs failed: " + out["generated_284"])
        # Lead Order 285: the same two places for a tracked-hands walk, with one still at each (make-places-285.mjs).
        if e.get("DTE_PLACES_285") == "1":
            g = subprocess.run(["node", "tools/measure-494xa/make-places-285.mjs"], cwd="/app", capture_output=True, text=True, timeout=60)
            out["generated_285"] = (g.stdout.strip() + " " + g.stderr.strip())[-300:]
            if g.returncode != 0:
                raise RuntimeError("make-places-285.mjs failed: " + out["generated_285"])
        # Lead Order 287: make-places-285 again with a still for each of the three Burial lines (make-places-287.mjs).
        if e.get("DTE_PLACES_287") == "1":
            g = subprocess.run(["node", "tools/measure-494xa/make-places-287.mjs"], cwd="/app", capture_output=True, text=True, timeout=60)
            out["generated_287"] = (g.stdout.strip() + " " + g.stderr.strip())[-300:]
            if g.returncode != 0:
                raise RuntimeError("make-places-287.mjs failed: " + out["generated_287"])
        # Lead Order 296: the four spots of the first-visit desktop pass (make-places-296.mjs); DTE_PLACES_296 is the mode:
        # main (whole walk), bar (side test: pry bar left in the Key Room gears) or nokey (side test: tomb key never taken).
        if e.get("DTE_PLACES_296"):
            g = subprocess.run(["node", "tools/measure-494xa/make-places-296.mjs", e["DTE_PLACES_296"]], cwd="/app", capture_output=True, text=True, timeout=60)
            out["generated_296"] = (g.stdout.strip() + " " + g.stderr.strip())[-300:]
            if g.returncode != 0:
                raise RuntimeError("make-places-296.mjs failed: " + out["generated_296"])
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
        import hashlib
        out.setdefault("carried", []).append(f"{name} -> {dest} sha256 {hashlib.sha256(target.read_bytes()).hexdigest()}")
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
    # DTE_TREE=<name> (ruling 538xi item 3): dist/ is made equal, file for file, to the dist/ of a real checkout of the
    # measured commit (modal_common.lay_tree: the files the image lacks are laid, every other file is put aside, and
    # all files are then hashed against the checkout's own list). The result of that check is returned as "tree".
    # DTE_THIRD_TREE (Order 228): the image's own dist/ is copied aside before any tree is laid, so that a second
    # commit's tree can later be laid on exactly what the first was laid on.
    if e.get("DTE_THIRD_TREE") or e.get("DTE_MORE_TREES"):
        import shutil as _sh
        if not Path("/tmp/dist-image").exists():
            _sh.copytree("/app/dist", "/tmp/dist-image")
    tree = e.get("DTE_TREE", "")
    if tree:
        try:
            out["tree"] = lay_tree("/app", "/mnt/overlays", tree)
        except Exception as ex:  # noqa: BLE001
            # If the exact laying fails, the same pack is laid as a plain overlay (the files of the checkout over the
            # 121st's tree, old chunks left in place), so that the run still measures the right build; the result says so.
            out["tree"] = {"name": tree, "error": str(ex), "fallback": "laid as a plain overlay: " + subprocess.run(["tar", "-C", "/app", "-xvf", f"/mnt/overlays/{tree}.tar"], capture_output=True, text=True, timeout=120).stdout.replace("\n", " ").strip()[-300:]}
    # The sha256 of the drive and of the files it imports, as they lie in the container when the run starts (for the Judge).
    try:
        import hashlib as _hl
        out["driver_files"] = {p: _hl.sha256((Path("/app") / p).read_bytes()).hexdigest() for p in [tool, "tools/lib/emulator.mjs", "tools/lib/browser.mjs", "tools/lib/serve.mjs", "tools/lib/config.mjs", "tools/measure-494xa/run-with-probe.mjs", "tools/measure-494xa/probe.mjs"] if (Path("/app") / p).is_file()}
    except Exception as ex:
        out["driver_files"] = {"error": str(ex)}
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
        r = subprocess.run(cmd, cwd="/app", capture_output=True, text=True, timeout=min(limit_s, int(e.get("DTE_WALK_CAP") or limit_s)), env=e)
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
    for pth in sorted(base.glob("*.png"))[:14]:  # was 6: the stills of order file 101 sort after the end and report pictures
        if pth.stat().st_size < 1500000:
            pics[pth.name] = base64.b64encode(pth.read_bytes()).decode()
    out["pictures_b64"] = pics
    # Order 245 ("mail me as soon as the first walk is in"): the first run's result (no pictures) is put on the private
    # volume and committed at once, so it can be read while the later runs still go. A failure here changes nothing.
    def _early(name, obj):
        try:
            os.makedirs(f"/results/{label}", exist_ok=True)
            Path(f"/results/{label}/{name}.json").write_text(json.dumps(obj))
            volume.commit()
        except Exception as ex:  # noqa: BLE001
            out[f"early_{name}_error"] = str(ex)
    _early("first", {k: v for k, v in out.items() if k != "pictures_b64"})
    # DTE_THEN=<tool.mjs> (ruling 538xg items 5 and 6): a second measuring tool on the same machine, after the first
    # has ended and its results are read, inside the same time limit. Whatever happens to it, the first tool's results
    # above are returned as they are. The second tool gets the scene hook (DTE_SCENE_HOOK=1); the first never does.
    then = e.get("DTE_THEN", "")
    if then:
        t = {"tool": then, "label": label + "-then"}
        try:
            left = int(limit_s - (time.time() - t0))
            if left < 120:
                t["error"] = f"not started: {left} s left of the limit"
            else:
                e2 = dict(e)
                # DTE_THEN_KEEP=1: the second tool is the same drive with the same switches (no scene hook), for a second
                # state of the same build; DTE_THEN_QUERY=<k=v> is added to the page's address for it (run-with-probe.mjs,
                # DTE_PAGE_QUERY). It gets a new browser profile as every run does, and an empty folder for the graphics
                # driver's own shader cache, so that it does not start with what the first tool left there.
                if e.get("DTE_THEN_KEEP") == "1":
                    if e.get("DTE_THEN_QUERY"):
                        e2["DTE_PAGE_QUERY"] = e["DTE_THEN_QUERY"]
                    # Order 277 (c): DTE_THEN_NO_FRAME_CLEAR=1 turns the emulator's own frame clear off for the SECOND walk only.
                    if e.get("DTE_THEN_NO_FRAME_CLEAR") == "1":
                        e2["DTE_NO_FRAME_CLEAR"] = "1"
                    os.makedirs("/tmp/glcache-then", exist_ok=True)
                    e2["__GL_SHADER_DISK_CACHE_PATH"] = "/tmp/glcache-then"
                    t["driver_cache_before"] = subprocess.run("ls -d /root/.nv /root/.cache/nvidia /root/.nv/GLCache 2>&1 | head -5; du -sk /root/.nv /root/.cache/nvidia 2>/dev/null", shell=True, capture_output=True, text=True, timeout=20).stdout.strip()[-400:]
                else:
                    e2["DTE_SCENE_HOOK"] = "1"
                    e2["DTE_SWEEP_LABEL"] = label + "-then"
                    for k in ("DTE_DRIVE_HOLDS", "DTE_DRIVE_TREASURY", "DTE_DRIVE_JEWEL", "DTE_DRIVE_TREASURY_HOLD", "DTE_DRIVE_END_AFTER_TREASURY", "DTE_CAUSE"):
                        e2.pop(k, None)
                smi2 = None
                if e.get("DTE_GPU_UTIL") == "1":
                    try:
                        if os.path.exists("/tmp/gpu-util-then.csv"):
                            os.remove("/tmp/gpu-util-then.csv")
                        smi2 = subprocess.Popen(["nvidia-smi", "--query-gpu=timestamp,utilization.gpu,utilization.memory,memory.used", "--format=csv,noheader,nounits", "-lms", "250", "-f", "/tmp/gpu-util-then.csv"])
                    except Exception as ex:  # noqa: BLE001
                        t["gpu_util_error"] = str(ex)
                cmd2 = ["node", "tools/measure-494xa/run-with-probe.mjs", label + "-then", then] + [a for a in e.get("DTE_THEN_ARGS", "controller").split(" ") if a]
                t1 = time.time()
                try:
                    r2 = subprocess.run(cmd2, cwd="/app", capture_output=True, text=True, timeout=left, env=e2)
                    t["exit"] = r2.returncode
                    t["log"] = (r2.stdout + "\n--- stderr ---\n" + r2.stderr[-3000:])[-60000:]
                except subprocess.TimeoutExpired as ex:
                    t["exit"] = "TIME LIMIT"
                    so = ex.stdout.decode("utf8", "replace") if isinstance(ex.stdout, bytes) else (ex.stdout or "")
                    t["log"] = so[-60000:] + "\n--- time limit reached ---"
                    subprocess.run("pkill -9 -f chrome; pkill -9 node", shell=True)
                t["wall_s"] = round(time.time() - t1, 1)
                if smi2 is not None:
                    try:
                        smi2.terminate()
                        smi2.wait(timeout=10)
                    except Exception:  # noqa: BLE001
                        smi2.kill()
                    try:
                        t["gpu_util"] = _util("/tmp/gpu-util-then.csv")
                    except Exception as ex:  # noqa: BLE001
                        t["gpu_util_error"] = str(ex)
                base2 = Path("/tmp/out") / (label + "-then")
                try:
                    t["summary"] = json.loads((base2 / "summary.json").read_text())
                except Exception as ex:  # noqa: BLE001
                    t["summary"] = f"UNREADABLE {ex}"
                try:
                    t["sweep"] = json.loads((Path("/app/out/work") / f"494xa-sweep-{label}-then.json").read_text())
                except Exception as ex:  # noqa: BLE001
                    t["sweep"] = f"UNREADABLE {ex}"
                if e.get("DTE_THEN_KEEP") == "1":
                    t["driver_cache_after"] = subprocess.run("du -sk /tmp/glcache-then /root/.nv /root/.cache/nvidia 2>/dev/null", shell=True, capture_output=True, text=True, timeout=20).stdout.strip()[-400:]
                try:
                    t["frames_gz_b64"] = base64.b64encode(gzip.compress((base2 / "frames.ndjson").read_bytes(), 9)).decode()
                except Exception as ex:  # noqa: BLE001
                    t["frames_gz_b64"] = ""
                t["tool_json"] = _walk_json()
                # Order 277: DTE_THEN_PICS=1 returns the second walk's stills too (at most 6 files under 1.5 MB each).
                if e.get("DTE_THEN_PICS") == "1":
                    try:
                        t["pictures_b64"] = {q.name: base64.b64encode(q.read_bytes()).decode() for q in sorted(base2.glob("still-*.png"))[:6] if q.stat().st_size < 1500000}
                    except Exception as ex:  # noqa: BLE001
                        t["pictures_error"] = str(ex)
        except Exception as ex:  # noqa: BLE001
            t["error"] = str(ex)
        out["then"] = t
        _early("then", {k: v for k, v in t.items() if k != "pictures_b64"})
    # DTE_THIRD_TREE=<name> (Lead Order 228: "one run of the older fa3d0b2a on that same host tells us host from code"):
    # after the first tool and its DTE_THEN repeat, the SAME drive with the SAME switches runs once more on the SAME
    # machine with another commit's dist/ laid (on the image's own dist/, as the first tree was). Inside the same limit.
    third = e.get("DTE_THIRD_TREE", "")
    if third:
        t3 = {"tree_name": third}
        try:
            import shutil as _sh
            left = int(limit_s - (time.time() - t0))
            # DTE_THIRD_IF_SLOW=<seconds>: the third run is made only if BOTH walks before it took at least that long by
            # the drive's own SUMMARY line (a walk whose line cannot be read counts as slow, so the older tree is tried).
            walls = []
            for lg in (log, (out.get("then") or {}).get("log", "")):
                m = re.findall(r"SUMMARY \|.*?wallS=([0-9.]+)", lg or "")
                walls.append(float(m[-1]) if m else None)
            t3["walls_before"] = walls
            slow = float(e.get("DTE_THIRD_IF_SLOW", "0") or 0)
            if slow and any(w is not None and w < slow for w in walls):
                t3["skipped"] = f"not both walks took {slow} s or more: {walls}"
            elif left < 420:
                t3["error"] = f"not started: {left} s left of the limit"
            else:
                _sh.rmtree("/app/dist")
                _sh.copytree("/tmp/dist-image", "/app/dist")
                _sh.rmtree("/app/.put-aside", ignore_errors=True)
                t3["tree"] = lay_tree("/app", "/mnt/overlays", third)
                t3["page_code"] = re.findall(r"assets/index-[\w-]+\.js", (Path("/app/dist") / "index.html").read_text())
                t3["stamp"] = subprocess.run(
                    ["node", "-e", "import('./tools/lib/record.mjs').then(m=>{const fs=require('fs');const p='dist/build-record.json';const j=JSON.parse(fs.readFileSync(p,'utf8'));const was=j.codeHash;j.codeHash=m.codeHash();fs.writeFileSync(p,JSON.stringify(j,null,2));console.log(JSON.stringify({builtCodeHash:was,containerStamp:j.codeHash}))})"],
                    cwd="/app", capture_output=True, text=True, timeout=120).stdout.strip()[-400:]
                t3.update(_again(e, label + "-third", tool, args, left - 60, "/tmp/gpu-util-third.csv"))
        except Exception as ex:  # noqa: BLE001
            t3["error"] = str(ex)
        out["third"] = t3
    # DTE_MORE_TREES=<name>;<name>;... (Lead Order 314: four short walks in ONE call, one machine): after the first walk the
    # SAME drive with the SAME switches runs once for each named tree, in the order given, each tree laid on the image's own
    # dist/ as the first was. DTE_WALK_CAP=<seconds> caps each walk, so one stuck walk cannot use up the whole limit.
    more = [x for x in e.get("DTE_MORE_TREES", "").split(";") if x]
    if more:
        import shutil as _sh
        out["more"] = []
        cap = int(e.get("DTE_WALK_CAP") or limit_s)
        for i, name in enumerate(more, start=2):
            m = {"tree_name": name, "walk_no": i}
            try:
                left = int(limit_s - (time.time() - t0))
                if left < 150:
                    m["error"] = f"not started: {left} s left of the limit"
                else:
                    _sh.rmtree("/app/dist")
                    _sh.copytree("/tmp/dist-image", "/app/dist")
                    _sh.rmtree("/app/.put-aside", ignore_errors=True)
                    m["tree"] = lay_tree("/app", "/mnt/overlays", name)
                    m["page_code"] = re.findall(r"assets/index-[\w-]+\.js", (Path("/app/dist") / "index.html").read_text())
                    m["stamp"] = subprocess.run(
                        ["node", "-e", "import('./tools/lib/record.mjs').then(m=>{const fs=require('fs');const p='dist/build-record.json';const j=JSON.parse(fs.readFileSync(p,'utf8'));const was=j.codeHash;j.codeHash=m.codeHash();fs.writeFileSync(p,JSON.stringify(j,null,2));console.log(JSON.stringify({builtCodeHash:was,containerStamp:j.codeHash}))})"],
                        cwd="/app", capture_output=True, text=True, timeout=120).stdout.strip()[-400:]
                    m.update(_again(e, f"{label}-w{i}", tool, args, max(60, min(left - 30, cap)), f"/tmp/gpu-util-w{i}.csv"))
            except Exception as ex:  # noqa: BLE001
                m["error"] = str(ex)
            out["more"].append(m)
    text = json.dumps(out)
    os.makedirs(f"/results/{label}", exist_ok=True)
    Path(f"/results/{label}/result.json").write_text(text)
    volume.commit()
    return text


@app.local_entrypoint()
def main(label: str, tool: str, args: str = "", env: str = "DTE_DRAW=gl-egl", limit_s: int = 3300):
    call = (run_long if limit_s > 3480 else run).spawn(label, tool, args, env, limit_s)
    print(f"Function call ID: {call.object_id}", flush=True)
