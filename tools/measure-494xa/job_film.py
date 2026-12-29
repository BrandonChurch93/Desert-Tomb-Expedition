# Job 494xa, Lead order file 95 (Dec 28, 9:36 PM): launches Gallery Hall's film runner tools/film-run.mjs on the cloud
# GPU through Gallery Hall's own wrapper film-preview-939.sh, byte for byte (carried beside the overlays), with the
# repository's own tools/ of the measured commit (the tools carry) and the checkout's dist/ laid and hashed first.
# Gallery Hall owns the runner, the join check and the report; this file only sends its commands and brings back what
# they printed. A PREVIEW, not a film take. No sound is made or bought. Private: no web endpoint, no tunnel, no public
# link; frames and pieces stay on the private volume.
#   draw (one T4, 4 cores, 8 GB): one wrapper call for each piece, one after the other, each as the wrapper is:
#       sh film-preview-939.sh draw <take> <N>            (the volume is committed after every piece)
#   join (no GPU, 8 cores, 16 GB): sh film-preview-939.sh join <take>
#   pplx gpu run -- modal run --detach tools/measure-494xa/job_film.py --mode draw --label <l> --tree <tree> --pieces "1 2 3 4" [--limit-s 3300] [--back "3:60"]
#   pplx gpu run -- modal run --detach tools/measure-494xa/job_film.py --mode drawmany --label <prefix> --tree <tree> --pieces "1 2;4;5 6" [--limit-s 3300]   (one T4 a group, one app)
#   pplx gpu run -- modal run --detach tools/measure-494xa/job_film.py --mode join --label <l> --tree <tree> [--limit-s 3300]
# Every call has a time limit; a piece is not started when less than --piece-floor-s of it is left.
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

app = modal.App("job-dte-gpu-film-494xa")
image = image.add_local_python_source("modal_common")

DROP = "--use-angle=swiftshader --enable-unsafe-swiftshader"
ADD = "--use-angle=gl-egl --enable-gpu"
WRAPPER = "/mnt/overlays/film-preview-939.sh"
WRAPPER_SHA = "77b672e0f0b891f8e916ae449cec915d150116d7a6b33b422f99a38b0a2f77b3"
TAKE = "/results/film-preview-939"


def _prepare(out: dict, tree: str) -> bool:
    """The repository's own tools (the carry), pngjs, the checkout's dist laid and hashed, the stamp. False = not run."""
    d = gpu_diagnostics()
    out["machine"] = {"gpu": d["nvidia_smi"], "cpu": d["cpu"], "tools_unpacked": d.get("tools_unpacked")}
    out["pngjs"] = sh("tar -C /app -xf /mnt/overlays/zx-node-pngjs.tar && node -e \"console.log(require('/app/node_modules/pngjs/package.json').version)\"")
    out["wrapper_sha256"] = hashlib.sha256(Path(WRAPPER).read_bytes()).hexdigest()
    if out["wrapper_sha256"] != WRAPPER_SHA:
        out["exit"] = "NOT RUN: the wrapper is not the file Gallery Hall mailed"
        return False
    base = Path("/app/.base-121")
    if not base.exists():
        base.mkdir()
        for f in ("index.html", "build-record.json"):
            (base / f).write_bytes((Path("/app/dist") / f).read_bytes())
    for f in ("index.html", "build-record.json"):
        (Path("/app/dist") / f).write_bytes((base / f).read_bytes())
    try:
        out["tree"] = lay_tree("/app", "/mnt/overlays", tree)
    except Exception as ex:  # noqa: BLE001
        out["tree"] = {"name": tree, "error": str(ex)}
        out["exit"] = "NOT RUN: the checkout's dist could not be laid"
        return False
    if out["tree"].get("different") or out["tree"].get("missing"):
        out["exit"] = "NOT RUN: dist differs from the checkout's"
        return False
    out["tool_files"] = {p: hashlib.sha256((Path("/app") / p).read_bytes()).hexdigest() for p in ["tools/film-run.mjs", "tools/record-walk.mjs", "tools/film-frame-scan.mjs", "tools/film-shot-map.json", "tools/film-kings-schedule.json", "cut/cut-list.json", "config/showcase.json", "tools/lib/browser.mjs"] if (Path("/app") / p).is_file()}
    out["page_code"] = re.findall(r"assets/index-[\w-]+\.js", (Path("/app/dist") / "index.html").read_text())
    out["stamp"] = subprocess.run(
        ["node", "-e", "import('./tools/lib/record.mjs').then(m=>{const fs=require('fs');const p='dist/build-record.json';const j=JSON.parse(fs.readFileSync(p,'utf8'));const was=j.codeHash;j.codeHash=m.codeHash();fs.writeFileSync(p,JSON.stringify(j,null,2));console.log(JSON.stringify({builtCodeHash:was,containerStamp:j.codeHash}))})"],
        cwd="/app", capture_output=True, text=True, timeout=120).stdout.strip()[-400:]
    out["ffmpeg"] = {"version": sh("ffmpeg -hide_banner -version 2>&1 | head -1"), "h264_encoders": sh("ffmpeg -hide_banner -encoders 2>/dev/null | grep -i 264")}
    return True


def _env() -> dict:
    e = dict(os.environ)
    e["DTE_CHROMIUM_DROP_ARGS"] = DROP
    e["DTE_CHROMIUM_ARGS"] = ADD
    return e


def _tail(p: Path, n: int = 12, width: int = 400) -> list:
    try:
        return [x[:width] for x in p.read_text(errors="replace").strip().splitlines()[-n:]]
    except Exception as ex:  # noqa: BLE001
        return [f"UNREADABLE {ex}"]


@app.function(image=image, gpu="T4", cpu=4, memory=8192, timeout=3600, volumes={"/results": volume}, allow_pickle=False)
def draw(label: str, tree: str, pieces: str, limit_s: int, back: str, piece_floor_s: int) -> str:
    t_start = time.time()
    out = {"label": label, "mode": "draw", "tree_name": tree, "pieces_asked": pieces, "limit_s": limit_s, "take": TAKE, "volume": "dte-494xa-results"}
    if not _prepare(out, tree):
        return json.dumps(out)
    e = _env()
    out["env_set"] = {"DTE_CHROMIUM_DROP_ARGS": DROP, "DTE_CHROMIUM_ARGS": ADD}
    try:
        os.remove("/tmp/gpu-util.csv")
    except OSError:
        pass
    smi = subprocess.Popen(["nvidia-smi", "--query-gpu=timestamp,utilization.gpu,utilization.memory,memory.used", "--format=csv,noheader,nounits", "-lms", "1000", "-f", "/tmp/gpu-util.csv"])
    out["pieces"] = []
    for n in [int(x) for x in pieces.split() if x]:
        nn = f"{n:02d}"
        row = {"piece": n}
        left = limit_s - (time.time() - t_start)
        if left < piece_floor_s:
            row["exit"] = f"NOT STARTED: {int(left)} s of the job's limit were left (floor {piece_floor_s} s)"
            out["pieces"].append(row)
            continue
        cmd = ["sh", WRAPPER, "draw", TAKE, str(n)]
        row["command"] = " ".join(cmd)
        t0 = time.time()
        try:
            r = subprocess.run(cmd, cwd="/app", capture_output=True, text=True, timeout=left, env=e)
            row["exit"] = r.returncode
            row["wrapper_says"] = (r.stdout + r.stderr).strip()[-1500:]
        except subprocess.TimeoutExpired as ex:
            row["exit"] = "TIME LIMIT"
            so = ex.stdout.decode("utf8", "replace") if isinstance(ex.stdout, bytes) else (ex.stdout or "")
            row["wrapper_says"] = so[-1500:]
            subprocess.run("pkill -9 -f chrome; pkill -9 node", shell=True)
        row["wall_s"] = round(time.time() - t0, 1)
        st = Path(TAKE) / "status" / f"{nn}.txt"
        row["status"] = st.read_text().strip() if st.is_file() else None
        dirs = sorted((Path(TAKE) / "pieces").glob(f"{nn}-*")) if (Path(TAKE) / "pieces").is_dir() else []
        if dirs:
            row["folder"] = dirs[0].name
            files = sorted(dirs[0].glob("frame-*.png"))
            row["frames_on_volume"] = len(files)
            row["frames_bytes"] = sum(f.stat().st_size for f in files)
            rec = dirs[0] / "record.json"
            if rec.is_file():
                j = json.loads(rec.read_text())
                each = j.get("secondsOfEachFrame") or []
                row["record"] = {k: j.get(k) for k in ("framesAsked", "framesWritten", "fromTick", "firstFrameTick", "lastFrameTick", "tier", "size", "fps", "wallSeconds", "secondsPerFrame", "renderer", "launchFlags", "codeHash", "commit", "seed", "startState", "endState", "kings", "kingsStart")}
                row["record"]["pageErrors"] = len(j.get("pageErrors") or [])
                row["record"]["pageErrorsFirst"] = [str(x)[:300] for x in (j.get("pageErrors") or [])[:3]]
                row["record"]["framesOver2s"] = [(i, x) for i, x in enumerate(each) if x > 2][:20]
                row["record"]["keys"] = sorted(j.keys())
            for want in [x for x in back.split(",") if x]:
                p, k = want.split(":")
                f = dirs[0] / f"frame-{int(k):06d}.png"
                if int(p) == n and f.is_file() and f.stat().st_size < 16 * 1024 * 1024:
                    out.setdefault("frames_b64", {})[f"{dirs[0].name}--{f.name}"] = base64.b64encode(f.read_bytes()).decode()
        row["logs"] = {p.name: _tail(p) for p in sorted((Path(TAKE) / "logs").glob(f"{nn}-try*.log"))}
        t1 = time.time()
        volume.commit()
        row["commit_s"] = round(time.time() - t1, 1)
        out["pieces"].append(row)
        if row["exit"] == "TIME LIMIT":
            break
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
    out["disk"] = sh("df -h /results /tmp | tail -2")
    out["job_wall_s"] = round(time.time() - t_start, 1)
    os.makedirs(f"/results/{label}", exist_ok=True)
    Path(f"/results/{label}/result.json").write_text(json.dumps({k: v for k, v in out.items() if not k.endswith("_b64")}))
    volume.commit()
    return json.dumps(out)


@app.function(image=image, cpu=8, memory=16384, timeout=3600, volumes={"/results": volume}, allow_pickle=False)
def join(label: str, tree: str, limit_s: int, return_mb: int, keep_row: bool) -> str:
    t_start = time.time()
    out = {"label": label, "mode": "join", "tree_name": tree, "limit_s": limit_s, "take": TAKE, "volume": "dte-494xa-results"}
    if not _prepare(out, tree):
        return json.dumps(out)
    take = Path(TAKE)
    out["status_before"] = {p.stem: p.read_text().strip() for p in sorted((take / "status").glob("*.txt"))} if (take / "status").is_dir() else {}
    cmd = ["sh", WRAPPER, "join", TAKE]
    out["command"] = " ".join(cmd)
    t0 = time.time()
    try:
        r = subprocess.run(cmd, cwd="/app", capture_output=True, text=True, timeout=limit_s, env=_env())
        out["exit"] = r.returncode
        out["wrapper_says"] = (r.stdout + r.stderr).strip()[-6000:]
    except subprocess.TimeoutExpired as ex:
        out["exit"] = "TIME LIMIT"
        so = ex.stdout.decode("utf8", "replace") if isinstance(ex.stdout, bytes) else (ex.stdout or "")
        out["wrapper_says"] = so[-6000:]
        subprocess.run("pkill -9 ffmpeg; pkill -9 node", shell=True)
    out["wall_s"] = round(time.time() - t0, 1)
    out["join_log"] = _tail(take / "logs" / "join.log", 30, 800)
    # The row is the pieces' own frames numbered on (linked, or copied where the volume has no links): a second copy of
    # every frame. It is not kept on the volume unless asked; the manifest holds every frame's sha256 and the pieces stay.
    for row in (take / "row", take / "row-test"):
        if row.is_dir():
            out.setdefault("row", {})[row.name] = {"files": sum(1 for _ in row.iterdir()), "kept": keep_row}
            if not keep_row:
                subprocess.run(["rm", "-rf", str(row)])
    od = take / "out"
    # Lead order file 98 (Dec 28, ~10:10 PM): what is brought down is ONE 1920x1080 60 fps H.264 copy of at most about
    # 150 MB and ONE 1280x720 60 fps copy under 50 MB. A file of the join that is already within its size is taken as
    # it is; one that is bigger is encoded again here (two passes to a set size) into out/delivery/. The join's own
    # files stay on the volume untouched.
    out["delivery"] = {}
    if od.is_dir() and out["exit"] == 0:
        t1 = time.time()
        volume.commit()  # the join is safe on the volume before anything else is tried
        out["commit_join_s"] = round(time.time() - t1, 1)
        dd = od / "delivery"
        dd.mkdir(exist_ok=True)
        clips = sorted(od.glob("*.mp4"))
        full = next((f for f in clips if "1920x1080" in f.name), None)
        for f in clips:
            big = "1920x1080" in f.name
            cap = (150 if big else 50) * 1000 * 1000
            size = f.stat().st_size
            row = {"from": f.name, "bytes": size, "cap_bytes": cap}
            q = f
            if size <= cap:
                row["taken"] = "as the join made it"
            else:
                src = f if big or full is None else full  # the small copy is made from the full clip, not from a copy of a copy
                dur = float(sh(f"ffprobe -v error -show_entries format=duration -of csv=p=0 '{src}'", 120) or 0)
                kbps = int(0.92 * cap * 8 / dur / 1000) if dur > 0 else 0
                q = dd / (f.stem + " delivery.mp4")
                vf = [] if big else ["-vf", "scale=1280:720:flags=lanczos"]
                base = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src)] + vf + ["-c:v", "libx264", "-preset", "medium", "-b:v", f"{kbps}k", "-passlogfile", "/tmp/pass-" + ("a" if big else "b"), "-pix_fmt", "yuv420p"]
                row.update({"made_from": src.name, "kbps": kbps, "taken": "encoded again to the size (two passes)"})
                t1 = time.time()
                try:
                    codes = []
                    for tail in (["-an", "-pass", "1", "-f", "mp4", "/dev/null"], ["-c:a", "copy", "-pass", "2", "-movflags", "+faststart", str(q)]):
                        left = 3420 - (time.time() - t_start)
                        if left < 60 or kbps <= 0:
                            raise RuntimeError("no time left in this job for the encode" if kbps > 0 else "no duration read")
                        r2 = subprocess.run(base + tail, capture_output=True, text=True, timeout=left)
                        codes.append(r2.returncode)
                        row["encode_err"] = r2.stderr[-400:]
                        if r2.returncode != 0:
                            break
                    row["encode_exit"] = codes
                except Exception as ex:  # a time limit or a missing figure: said, and the join's own file stays the answer
                    row["encode_exit"] = f"NOT MADE: {type(ex).__name__} {str(ex)[:200]}"
                    subprocess.run("pkill -9 ffmpeg", shell=True)
                    if q.is_file():
                        q.unlink()
                row["encode_s"] = round(time.time() - t1, 1)
            if q.is_file():
                h = hashlib.sha256()
                with open(q, "rb") as fh:
                    for blk in iter(lambda: fh.read(1 << 20), b""):
                        h.update(blk)
                row.update({"name": q.name, "path": str(q), "delivery_bytes": q.stat().st_size, "sha256": h.hexdigest(),
                            "ffprobe": sh(f"ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames,pix_fmt -of csv=p=0 '{q}'", 600),
                            "streams": sh(f"ffprobe -v error -show_entries stream=codec_type -of csv=p=0 '{q}'", 120)})
            out["delivery"]["1920x1080" if big else "1280x720"] = row
    files = {}
    back = {}
    total = 0
    listed = sorted((q for q in list(od.iterdir()) + list((od / "delivery").glob("*.mp4")) if q.is_file()), key=lambda q: (q.suffix == ".mp4", q.stat().st_size)) if od.is_dir() else []
    for f in listed + [p for p in (take / "manifest-test.json", take / "manifest.json") if p.is_file()]:
        if not f.is_file():
            continue
        size = f.stat().st_size
        h = hashlib.sha256()
        with open(f, "rb") as fh:
            for b in iter(lambda: fh.read(1 << 20), b""):
                h.update(b)
        files[f.name] = {"bytes": size, "sha256": h.hexdigest(), "path": str(f)}
        if f.suffix == ".mp4":
            files[f.name]["ffprobe"] = sh(f"ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt,duration -of json '{f}'", 300)
            files[f.name]["streams"] = sh(f"ffprobe -v error -show_entries stream=codec_type -of csv=p=0 '{f}'", 120)
        if f.name.startswith("manifest") or f.suffix == ".mp4":
            continue  # the manifest (every frame's sha256) stays on the volume; the clips are brought down in parts (mode get)
        if total + size <= return_mb * 1024 * 1024:
            back[f.name] = base64.b64encode(f.read_bytes()).decode()
            total += size
        else:
            files[f.name]["not_returned"] = "over the size set for the returned text; on the volume (read_part brings it in parts)"
    out["out_files"] = files
    out["out_b64"] = back
    out["take_top"] = sh(f"ls -la {TAKE} | head -40")
    out["job_wall_s"] = round(time.time() - t_start, 1)
    os.makedirs(f"/results/{label}", exist_ok=True)
    Path(f"/results/{label}/result.json").write_text(json.dumps({k: v for k, v in out.items() if not k.endswith("_b64")}))
    t1 = time.time()
    volume.commit()
    out["commit_s"] = round(time.time() - t1, 1)
    return json.dumps(out)


@app.function(image=image, cpu=1, memory=2048, timeout=600, volumes={"/results": volume}, allow_pickle=False)
def read_part(path: str, offset: int, size: int) -> str:
    """One part of one file of the private volume, as base64 text with its size and sha256 (for files over the returned-text size)."""
    p = Path(path)
    # normpath, not resolve(): the volume is mounted through a link, so resolve() leaves /results and every file was refused
    if not os.path.normpath(path).startswith("/results/") or not p.is_file():
        return json.dumps({"error": f"not a file of the volume: {path}"})
    with open(p, "rb") as fh:
        fh.seek(offset)
        data = fh.read(size)
    return json.dumps({"path": path, "offset": offset, "bytes": len(data), "file_bytes": p.stat().st_size, "sha256": hashlib.sha256(data).hexdigest(), "b64": base64.b64encode(data).decode()})


@app.function(image=image, cpu=1, memory=2048, timeout=600, volumes={"/results": volume}, allow_pickle=False)
def look(path: str) -> str:
    """What the take holds on the volume: the status files, the piece folders with their frame counts, the logs' names."""
    t = Path(path)
    out = {"path": path, "exists": t.is_dir()}
    if t.is_dir():
        out["status"] = {p.stem: p.read_text().strip() for p in sorted((t / "status").glob("*.txt"))} if (t / "status").is_dir() else {}
        out["pieces"] = {d.name: {"frames": sum(1 for _ in d.glob("frame-*.png")), "record": (d / "record.json").is_file()} for d in sorted((t / "pieces").iterdir())} if (t / "pieces").is_dir() else {}
        out["logs"] = sorted(p.name for p in (t / "logs").iterdir()) if (t / "logs").is_dir() else []
        out["top"] = sorted(p.name for p in t.iterdir())
    return json.dumps(out)


@app.local_entrypoint()
def main(mode: str, label: str = "", tree: str = "", pieces: str = "", limit_s: int = 3300, back: str = "", piece_floor_s: int = 120, return_mb: int = 60, keep_row: bool = False, path: str = "", out: str = "", part_mb: int = 24):
    if mode == "draw":
        call = draw.spawn(label, tree, pieces, min(limit_s, 3400), back, piece_floor_s)
        print(f"Function call ID: {call.object_id}", flush=True)
    elif mode == "drawmany":  # several draw calls in ONE app, one T4 each: --pieces "1 2;4;5 6" -> labels <label>-p01-02, ...
        for group in [g.strip() for g in pieces.split(";") if g.strip()]:
            ns = [int(x) for x in group.split()]
            name = f"{label}-p{ns[0]:02d}" + (f"-{ns[-1]:02d}" if len(ns) > 1 else "")
            call = draw.spawn(name, tree, group, min(limit_s, 3400), back, piece_floor_s)
            print(f"SPAWNED {name} pieces [{group}] Function call ID: {call.object_id}", flush=True)
    elif mode == "join":
        call = join.spawn(label, tree, min(limit_s, 3400), return_mb, keep_row)
        print(f"Function call ID: {call.object_id}", flush=True)
    elif mode == "look":
        print(look.remote(path or TAKE), flush=True)
    elif mode == "get":  # brings files of the volume back in parts, checks each part: --path "<volume path>=<local file>;<volume path>=<local file>"
        for pair in [x for x in path.split(";") if x]:
            src, dst = pair.split("=", 1)
            got = 0
            whole = hashlib.sha256()
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            bad = None
            with open(dst, "wb") as fh:
                while True:
                    j = json.loads(read_part.remote(src, got, part_mb * 1024 * 1024))
                    if j.get("error"):
                        bad = j["error"]
                        break
                    data = base64.b64decode(j["b64"])
                    if hashlib.sha256(data).hexdigest() != j["sha256"] or len(data) != j["bytes"]:
                        bad = f"PART AT {got} DOES NOT MATCH; stopped"
                        break
                    fh.write(data)
                    whole.update(data)
                    got += len(data)
                    if got >= j["file_bytes"] or not data:
                        break
            if bad:
                os.remove(dst)
                print(f"NOT GOT {src}: {bad}", flush=True)
            else:
                print(f"GOT {got} bytes of {j['file_bytes']} sha256 {whole.hexdigest()} -> {dst}", flush=True)
    else:
        print("mode must be draw, join, look or get", flush=True)
