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
# Gallery Hall's mail of Dec 28, 11:48 PM (Order 197): a second take with its own wrapper; take 939 is never written to.
PROFILES = {
    "939": ("/mnt/overlays/film-preview-939.sh", "77b672e0f0b891f8e916ae449cec915d150116d7a6b33b422f99a38b0a2f77b3", "/results/film-preview-939"),
    "197": ("/mnt/overlays/film-preview-197.sh", "42891f8b93279e109aa0db5bb8bd9858b129dfe1f490e06a58f0628cc0d1eb6c", "/results/film-preview-197"),
    # Gallery Hall's list of Dec 29, 3:06 AM (Order 216): a third take, same wrapper as take 197; take 197 is only read.
    "216": ("/mnt/overlays/film-preview-197.sh", "42891f8b93279e109aa0db5bb8bd9858b129dfe1f490e06a58f0628cc0d1eb6c", "/results/film-preview-216"),
    # Gallery Hall's LIST 249 of Dec 29, 4:42 AM: a fourth take, same wrapper as take 197; takes 197 and 216 are only read.
    "249": ("/mnt/overlays/film-preview-197.sh", "42891f8b93279e109aa0db5bb8bd9858b129dfe1f490e06a58f0628cc0d1eb6c", "/results/film-preview-249"),
    # Gallery Hall LIST 249b (Dec 29, 5:31 AM): piece 6 again with camera T-J moved (film/hide-prompts-197 @ 5d8306e87619); the other 31 from take 249, read only
    "249b": ("/mnt/overlays/film-preview-197.sh", "42891f8b93279e109aa0db5bb8bd9858b129dfe1f490e06a58f0628cc0d1eb6c", "/results/film-preview-249b"),
    # Gallery Hall LIST 288 (Dec 29, 12:08 PM): pieces 6 and 29 again (film/hide-prompts-197 @ 27cc8251e150); the other 30 from take 249b, read only
    "288": ("/mnt/overlays/film-preview-197.sh", "42891f8b93279e109aa0db5bb8bd9858b129dfe1f490e06a58f0628cc0d1eb6c", "/results/film-preview-288"),
    # Gallery Hall LIST 298 (Dec 29, 1:50 PM): piece 6 again, camera T-J end look target moved (film/hide-prompts-197 @ 81cdfbd24c7f); the other 31 from take 288, read only
    "298": ("/mnt/overlays/film-preview-197.sh", "42891f8b93279e109aa0db5bb8bd9858b129dfe1f490e06a58f0628cc0d1eb6c", "/results/film-preview-298"),
}


def _profile(take_id: str) -> None:
    global WRAPPER, WRAPPER_SHA, TAKE
    WRAPPER, WRAPPER_SHA, TAKE = PROFILES[take_id]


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
def draw(label: str, tree: str, pieces: str, limit_s: int, back: str, piece_floor_s: int, take_id: str = "939", clear_first: bool = False) -> str:
    t_start = time.time()
    _profile(take_id)
    out = {"label": label, "mode": "draw", "tree_name": tree, "pieces_asked": pieces, "limit_s": limit_s, "take": TAKE, "volume": "dte-494xa-results"}
    if not _prepare(out, tree):
        return json.dumps(out)
    e = _env()
    out["env_set"] = {"DTE_CHROMIUM_DROP_ARGS": DROP, "DTE_CHROMIUM_ARGS": ADD}
    try:
        os.remove("/tmp/gpu-util.csv")
    except OSError:
        pass
    if clear_first and take_id != "939":
        # Gallery Hall's piece list 1 of 2 (Dec 29, 12:31 AM): the runner leaves a piece alone when its folder already holds
        # a record that passes, so a piece that must be drawn again on another commit is first taken out of pieces/ and
        # status/ of THIS take (never take 939). It is moved aside under <take>/stale/<label>/, not deleted; only where the
        # volume refuses the move is it removed. The join copies pieces/ and status/ only.
        import shutil
        out["cleared"] = []
        for n in [int(x) for x in pieces.split() if x]:
            nn = f"{n:02d}"
            olds = (sorted((Path(TAKE) / "pieces").glob(f"{nn}-*")) if (Path(TAKE) / "pieces").is_dir() else []) + [Path(TAKE) / "status" / f"{nn}.txt"]
            for q in olds:
                if not q.exists():
                    continue
                to = Path(TAKE) / "stale" / label / q.relative_to(TAKE)
                os.makedirs(to.parent, exist_ok=True)
                try:
                    os.rename(q, to)
                    how = f"moved to {to}"
                except OSError as ex:
                    if q.is_dir():
                        shutil.rmtree(q)
                    else:
                        q.unlink()
                    how = f"removed (the move was refused: {str(ex)[:120]})"
                out["cleared"].append([str(q), how])
        if out["cleared"]:
            volume.commit()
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
                row["record"] = {k: j.get(k) for k in ("framesAsked", "framesWritten", "fromTick", "firstFrameTick", "lastFrameTick", "tier", "size", "fps", "wallSeconds", "secondsPerFrame", "renderer", "launchFlags", "codeHash", "commit", "seed", "startState", "endState", "kings", "kingsStart", "floatingWords", "filmFill", "movePart", "eye", "eyes", "onlyTicks")}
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


def _put_back(take: Path, vtake: Path, out: dict) -> None:
    """The join's own files, from the container's own disk to the volume: out/ (with delivery/), the manifest, the join's log.
    The runner's clip <take>/test-*.mp4 is not copied a second time: out/ holds the runner's own copy of it (cp)."""
    import shutil
    n = 0
    if (take / "out").is_dir():
        for f in sorted((take / "out").rglob("*")):
            if f.is_file():
                to = vtake / f.relative_to(take)
                os.makedirs(to.parent, exist_ok=True)
                if not to.is_file() or to.stat().st_size != f.stat().st_size:
                    shutil.copyfile(str(f), str(to))
                n += 1
    for f in (take / "manifest-test.json", take / "manifest.json", take / "logs" / "join.log"):
        if f.is_file():
            to = vtake / f.relative_to(take)
            os.makedirs(to.parent, exist_ok=True)
            shutil.copyfile(str(f), str(to))
            n += 1
    out["put_back_files"] = n


@app.function(image=image, cpu=8, memory=16384, timeout=3600, volumes={"/results": volume}, allow_pickle=False)
def join(label: str, tree: str, limit_s: int, return_mb: int, keep_row: bool, local_disk: bool = False, take_id: str = "939",
         base_take: str = "", base_skip: str = "", join_flags: str = "", same_check: str = "", cap_big_mb: int = 150, cap_small_mb: int = 50) -> str:
    t_start = time.time()
    _profile(take_id)
    out = {"label": label, "mode": "join", "tree_name": tree, "limit_s": limit_s, "take": TAKE, "volume": "dte-494xa-results", "local_disk": local_disk}
    if not _prepare(out, tree):
        return json.dumps(out)
    vtake = Path(TAKE)
    take = vtake
    out["status_before"] = {p.stem: p.read_text().strip() for p in sorted((take / "status").glob("*.txt"))} if (take / "status").is_dir() else {}
    # Order 197: the pieces not drawn again come from another take of the volume (read only), onto the container's own disk.
    skip = {f"{int(x):02d}" for x in base_skip.replace(",", " ").split()}
    btake = Path(base_take) if base_take else None
    out["base"] = {"take": base_take, "skip": sorted(skip), "join_flags": join_flags}
    if btake is not None:
        if not local_disk or os.path.normpath(base_take) == os.path.normpath(TAKE) or not os.path.normpath(base_take).startswith("/results/") or not (btake / "pieces").is_dir():
            out["exit"] = "NOT RUN: a base take is read only with --local-disk, from another take of the volume"
            return json.dumps(out)
        notok = [nn for nn in sorted(skip) if not out["status_before"].get(nn, "").startswith("ok")]
        if notok:
            out["exit"] = f"NOT RUN: the pieces drawn again are not all ok in {TAKE}: {notok}"
            return json.dumps(out)
    if same_check:
        # How many frames of a piece have the same sha256 in the base take and in this take: "1:0-55;4:81-119".
        from concurrent.futures import ThreadPoolExecutor as _TP
        def _h(q):
            try:
                return hashlib.sha256(q.read_bytes()).hexdigest()
            except OSError:
                return None
        out["same_frames"] = {}
        for part in [x for x in same_check.split(";") if x.strip()]:
            n, rng = part.split(":")
            nn = f"{int(n):02d}"
            lo, hi = [int(x) for x in rng.split("-")]
            da = sorted((btake / "pieces").glob(f"{nn}-*")) if btake is not None else []
            db = sorted((vtake / "pieces").glob(f"{nn}-*"))
            row = {"frames": [lo, hi], "asked": hi - lo + 1, "base_folder": da[0].name if da else None, "folder": db[0].name if db else None}
            if da and db:
                names = [f"frame-{k:06d}.png" for k in range(lo, hi + 1)]
                with _TP(max_workers=16) as tp:
                    ha = list(tp.map(_h, [da[0] / x for x in names]))
                    hb = list(tp.map(_h, [db[0] / x for x in names]))
                row["read_base"] = sum(1 for x in ha if x)
                row["read_here"] = sum(1 for x in hb if x)
                row["same"] = sum(1 for x, y in zip(ha, hb) if x and x == y)
                row["different_first"] = [names[i] for i, (x, y) in enumerate(zip(ha, hb)) if not (x and x == y)][:8]
            out["same_frames"][nn] = row
    if local_disk:
        # Dec 28, 11:07 PM: the first join hit its 2,400 s limit while the runner was still numbering the frames into its
        # row ON THE VOLUME (5,645 of 9,840; every frame read and copied over the network volume, one after the other).
        # Here the pieces are first copied to the container's own disk, many at once; Gallery Hall's runner is then run
        # UNCHANGED with that copy as its take (the take is its own argument); out/ is put back on the volume after.
        import shutil
        from concurrent.futures import ThreadPoolExecutor, wait
        lc = {}
        out["local_copy"] = lc
        spot = None
        for cand in ("/var/film-take-939", "/tmp/film-take-939", "/root/film-take-939"):
            par = os.path.dirname(cand)
            fst = sh(f"df --output=fstype {par} | tail -1").strip()
            free = shutil.disk_usage(par).free
            lc.setdefault("spots", []).append([cand, fst, round(free / 1e9, 1)])
            if fst != "tmpfs" and free > 40e9:
                spot = cand
                break
        if not spot:
            out["exit"] = "NOT RUN: no place on the container's own disk with 40 GB free that is not memory"
            return json.dumps(out)
        take = Path(spot)
        jobs = []
        for sub in ("pieces", "status"):
            for f in sorted((vtake / sub).rglob("*")):
                if f.is_file():
                    jobs.append((f, take / f.relative_to(vtake)))
        if btake is not None:
            have = {str(b) for _, b in jobs}
            for sub in ("pieces", "status"):
                for f in sorted((btake / sub).rglob("*")):
                    rel = f.relative_to(btake)
                    nn = rel.parts[1][:2]
                    if f.is_file() and nn not in skip and str(take / rel) not in have:
                        jobs.append((f, take / rel))
            lc["from_base_files"] = sum(1 for a, _ in jobs if str(a).startswith(str(btake) + "/"))  # with the slash: take 249b is not "under" take 249 (LIST 249b counted 9,904 / 0 for 9,542 / 362)
            lc["from_here_files"] = len(jobs) - lc["from_base_files"]
            lc["piece_folders"] = sorted({b.parent.name for _, b in jobs if b.parent.parent.name == "pieces"})
        for d in sorted({str(b.parent) for _, b in jobs}):
            os.makedirs(d, exist_ok=True)
        os.makedirs(take / "logs", exist_ok=True)
        lc["files_asked"] = len(jobs)
        lc["frames_asked"] = sum(1 for a, _ in jobs if a.name.startswith("frame-") and a.suffix == ".png")
        t1 = time.time()
        ex = ThreadPoolExecutor(max_workers=32)
        futs = [ex.submit(shutil.copyfile, str(a), str(b)) for a, b in jobs]
        done, not_done = wait(futs, timeout=1200)
        lc["seconds"] = round(time.time() - t1, 1)
        lc["files_done"] = len(done)
        lc["errors"] = [str(f.exception())[:200] for f in done if f.exception()][:5]
        if not_done or lc["errors"]:
            for f in not_done:
                f.cancel()
            ex.shutdown(wait=False, cancel_futures=True)
            out["exit"] = "NOT RUN: the copy to the container's own disk did not end in 1,200 s" if not_done else "NOT RUN: the copy to the container's own disk failed"
            return json.dumps(out)
        ex.shutdown()
        lc["bytes"] = sum(b.stat().st_size for _, b in jobs)
        lc["same_sizes"] = sum(1 for a, b in jobs if a.stat().st_size == b.stat().st_size)
        if lc["same_sizes"] != len(jobs):
            out["exit"] = "NOT RUN: the copy on the container's own disk is not the size of the pieces on the volume"
            return json.dumps(out)
        limit_s = int(max(60, min(limit_s, 3420 - 600 - (time.time() - t_start))))
        out["wrapper_limit_s"] = limit_s
    cmd = ["sh", WRAPPER, "join", str(take)]
    out["command"] = " ".join(cmd)
    t0 = time.time()
    try:
        env = _env()
        if join_flags:
            env["JOIN_FLAGS"] = join_flags
        r = subprocess.run(cmd, cwd="/app", capture_output=True, text=True, timeout=limit_s, env=env)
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
            names = sorted(q.name for q in row.iterdir())
            out.setdefault("row", {})[row.name] = {"files": len(names), "kept": keep_row or local_disk, "links_of_first": os.stat(row / names[0]).st_nlink if names else None}
            if not keep_row and not local_disk:  # on the container's own disk the row is links and goes with the container
                subprocess.run(["rm", "-rf", str(row)])
    od = take / "out"
    # Lead order file 98 (Dec 28, ~10:10 PM): what is brought down is ONE 1920x1080 60 fps H.264 copy of at most about
    # 150 MB and ONE 1280x720 60 fps copy under 50 MB. A file of the join that is already within its size is taken as
    # it is; one that is bigger is encoded again here (two passes to a set size) into out/delivery/. The join's own
    # files stay on the volume untouched.
    out["delivery"] = {}
    if od.is_dir() and out["exit"] == 0:
        t1 = time.time()
        if local_disk:
            _put_back(take, vtake, out)
        volume.commit()  # the join is safe on the volume before anything else is tried
        out["commit_join_s"] = round(time.time() - t1, 1)
        dd = od / "delivery"
        dd.mkdir(exist_ok=True)
        clips = sorted(od.glob("*.mp4"))
        full = next((f for f in clips if "1920x1080" in f.name), None)
        for f in clips:
            big = "1920x1080" in f.name
            cap = (cap_big_mb if big else cap_small_mb) * 1000 * 1000  # orders file 102 (Dec 28, 11:55 PM): the 720p check copy under 45 MB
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
    if local_disk:
        # what was made is put on the volume (again, now with out/delivery) and everything below is read from the volume
        t1 = time.time()
        _put_back(take, vtake, out)
        volume.commit()
        out["put_back_s"] = round(time.time() - t1, 1)
        if btake is not None and out.get("exit") == 0:
            # Gallery Hall's LAST LIST (Dec 29, 12:38 AM), join step 1: the pieces kept from the base take are also put
            # into THIS take on the volume, unchanged (pieces/NN-* and status/NN.txt), so the take is whole there. They
            # are written from the copy on the container's own disk (same bytes); the base take is only read.
            import shutil as _sh
            from concurrent.futures import ThreadPoolExecutor as _TP2, wait as _wait2
            t2 = time.time()
            kept = [(b, vtake / b.relative_to(take)) for a_, b in jobs if str(a_).startswith(str(btake) + "/")]
            for d in sorted({str(v.parent) for _, v in kept}):
                os.makedirs(d, exist_ok=True)
            ex2 = _TP2(max_workers=32)
            futs2 = [ex2.submit(_sh.copyfile, str(b), str(v)) for b, v in kept if not v.is_file() or v.stat().st_size != b.stat().st_size]
            done2, not_done2 = _wait2(futs2, timeout=900)
            for f in not_done2:
                f.cancel()
            ex2.shutdown(wait=False, cancel_futures=True)
            volume.commit()
            out["kept_into_take"] = {"files": len(kept), "written": len(done2), "not_done": len(not_done2), "errors": [str(f.exception())[:200] for f in done2 if f.exception()][:5],
                                     "same_sizes": sum(1 for b, v in kept if v.is_file() and v.stat().st_size == b.stat().st_size), "seconds": round(time.time() - t2, 1),
                                     "folders": sorted({v.parent.name for _, v in kept if v.parent.parent.name == "pieces"})}
        for row in out["delivery"].values():
            if row.get("path"):
                row["path"] = row["path"].replace(str(take), TAKE, 1)
        take = vtake
        od = take / "out"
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
def main(mode: str, label: str = "", tree: str = "", pieces: str = "", limit_s: int = 3300, back: str = "", piece_floor_s: int = 120, return_mb: int = 60, keep_row: bool = False, path: str = "", out: str = "", part_mb: int = 24, local_disk: bool = False,
         take_id: str = "939", base_take: str = "", base_skip: str = "", join_flags: str = "", same_check: str = "", cap_big_mb: int = 150, cap_small_mb: int = 50, clear_first: bool = False):
    if take_id not in PROFILES:
        print("take-id must be one of " + ", ".join(PROFILES), flush=True)
        return
    if mode == "draw":
        call = draw.spawn(label, tree, pieces, min(limit_s, 3400), back, piece_floor_s, take_id, clear_first)
        print(f"Function call ID: {call.object_id}", flush=True)
    elif mode == "drawmany":  # several draw calls in ONE app, one T4 each: --pieces "1 2;4;5 6" -> labels <label>-p01-02, ...
        for group in [g.strip() for g in pieces.split(";") if g.strip()]:
            ns = [int(x) for x in group.split()]
            name = f"{label}-p{ns[0]:02d}" + (f"-{ns[-1]:02d}" if len(ns) > 1 else "")
            call = draw.spawn(name, tree, group, min(limit_s, 3400), back, piece_floor_s, take_id, clear_first)
            print(f"SPAWNED {name} pieces [{group}] Function call ID: {call.object_id}", flush=True)
    elif mode == "join":
        call = join.spawn(label, tree, min(limit_s, 3400), return_mb, keep_row, local_disk, take_id, base_take, base_skip, join_flags, same_check, cap_big_mb, cap_small_mb)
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
