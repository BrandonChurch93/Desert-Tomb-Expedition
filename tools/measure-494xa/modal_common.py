# Job 494xa (measure only): the cloud GPU image for the Desert Tomb Expedition measuring runs.
# Private: no web endpoint, no tunnel, no public link. Results go to a private Modal Volume.
import json
import os
import subprocess
from pathlib import Path

import modal

_HERE = Path(__file__).resolve()
ROOT = _HERE.parents[2] if len(_HERE.parents) > 2 else Path("/app")
HOME_CACHE = Path.home() / ".cache" / "ms-playwright"
VOLUME_NAME = "dte-494xa-results"
WORK = ROOT / "out" / "work" / "494xa"

if modal.is_local():
    image = (
        modal.Image.debian_slim(python_version="3.11")
        .apt_install("curl", "ca-certificates", "gnupg", "libegl1", "libgles2", "libgl1", "libglvnd0", "libvulkan1", "vulkan-tools", "procps")
        .run_commands(
            "curl -fsSL https://deb.nodesource.com/setup_20.x | bash -",
            "apt-get install -y nodejs",
            "npx -y playwright-core@1.65.0 install-deps chromium",
        )
        .env({"NVIDIA_DRIVER_CAPABILITIES": "all", "DTE_OUT": "/tmp/out"})
        # Two archives, one upload each (about 1,900 separate file uploads were refused: "token rate limit exceeded").
        # chromium-1255.tgz: the same Chromium binary as on the measuring machine (revision 1255), so both drawings use one browser.
        # app-static.tar: dist/ as built at the measured commit, playwright-core, iwer, config, world, src/core, tools/lib.
        .add_local_file(str(WORK / "chromium-1255.tgz"), "/tmp/chromium-1255.tgz", copy=True)
        .add_local_file(str(WORK / "app-static.tar"), "/tmp/app-static.tar", copy=True)
        .run_commands(
            "mkdir -p /root/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64 /app",
            "tar -C /root/.cache/ms-playwright -xzf /tmp/chromium-1255.tgz && rm /tmp/chromium-1255.tgz",
            "ln -s /root/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome /root/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell",
            "tar -C /app -xf /tmp/app-static.tar && rm /tmp/app-static.tar",
        )
        # The 23 approved key pictures that tools/lib/config.mjs checks by sha256 before any tool starts (read only by that check).
    .add_local_file(str(WORK / "app-refs.tar"), "/tmp/app-refs.tar", copy=True)
    .run_commands("tar -C /app -xf /tmp/app-refs.tar && rm /tmp/app-refs.tar")
    )
    # Job 494zz (ruling 538xy) only: the recorder tools/record-walk.mjs pipes its frames to ffmpeg with libx264. The
    # Debian ffmpeg package is added as one more layer ONLY when the job is sent with DTE_IMAGE_FFMPEG=1 in the
    # sender's environment (job_record.py), so the image of every other run, the gate walks among them, stays as it was.
    if os.environ.get("DTE_IMAGE_FFMPEG") == "1":
        image = image.apt_install("ffmpeg")
    image = (
        image
    # The repository's own drive scripts (tools/*.mjs at the measured commit), one small archive, unpacked at start.
    # DTE_APP_TOOLS in the SENDER's environment names another carry for this one call (so a film join can be sent while a walk's swap is open); unset = as before.
    .add_local_file(os.environ.get("DTE_APP_TOOLS") or str(WORK / "app-tools.tar"), "/mnt/app-tools.tar")
    # The measuring scripts of this job only: few files, mounted at start, so a change needs no new image.
        .add_local_dir(str(ROOT / "tools" / "measure-494xa"), "/app/tools/measure-494xa", ignore=["**/__pycache__/**", "*.py"])
        # Candidate builds to measure AFTER against the 121st: only the files of dist/ that differ from the 121st's dist/
        # (a few code files each), one small archive per candidate, laid over dist/ at the start of a run that asks for it.
        .add_local_dir(str(WORK / "overlays"), "/mnt/overlays")
    )
else:  # inside the container the image is already built; nothing local to read
    image = modal.Image.debian_slim(python_version="3.11")

volume = modal.Volume.from_name(VOLUME_NAME, create_if_missing=True)


def sh(cmd: str, timeout: int = 60) -> str:
    try:
        r = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=timeout)
        return (r.stdout + r.stderr).strip()[-4000:]
    except Exception as e:  # noqa: BLE001
        return f"ERROR {e}"


def gpu_diagnostics() -> dict:
    """What the GPU machine has for drawing; adds the vendor files for the NVIDIA EGL / Vulkan drivers when only they are missing."""
    d = {}
    if os.path.exists("/mnt/app-tools.tar"):
        d["tools_unpacked"] = sh("tar -C /app -xf /mnt/app-tools.tar && ls /app/tools | wc -l")
    d["nvidia_smi"] = sh("nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader")
    d["cpu"] = sh("nproc; grep -m1 'model name' /proc/cpuinfo; grep MemTotal /proc/meminfo")
    # Order 274 (a call on a DIFFERENT host): what tells one host from another. The GPU's own id is the host's; the
    # load figures are the container's view at the start of the job.
    d["host"] = sh("nvidia-smi --query-gpu=uuid,serial --format=csv,noheader; cat /proc/loadavg; cat /proc/uptime")
    d["libs"] = sh("ls /usr/lib/x86_64-linux-gnu | grep -i -E 'nvidia|libEGL|libGLES|libvulkan' | head -80")
    d["egl_vendor"] = sh("ls -la /usr/share/glvnd/egl_vendor.d /etc/glvnd/egl_vendor.d 2>&1; cat /usr/share/glvnd/egl_vendor.d/*.json 2>/dev/null")
    d["vk_icd"] = sh("ls -la /usr/share/vulkan/icd.d /etc/vulkan/icd.d 2>&1; cat /usr/share/vulkan/icd.d/*.json /etc/vulkan/icd.d/*.json 2>/dev/null")
    has_egl = bool(sh("ls /usr/lib/x86_64-linux-gnu/libEGL_nvidia.so.0 2>/dev/null"))
    has_vendor = "nvidia" in d["egl_vendor"].lower() and "libEGL_nvidia" in d["egl_vendor"]
    if has_egl and not has_vendor:
        os.makedirs("/usr/share/glvnd/egl_vendor.d", exist_ok=True)
        Path("/usr/share/glvnd/egl_vendor.d/10_nvidia.json").write_text(json.dumps({"file_format_version": "1.0.0", "ICD": {"library_path": "libEGL_nvidia.so.0"}}))
        d["egl_vendor_added"] = True
    has_glx = bool(sh("ls /usr/lib/x86_64-linux-gnu/libGLX_nvidia.so.0 2>/dev/null"))
    if has_glx and "nvidia" not in d["vk_icd"].lower():
        os.makedirs("/etc/vulkan/icd.d", exist_ok=True)
        Path("/etc/vulkan/icd.d/nvidia_icd.json").write_text(json.dumps({"file_format_version": "1.0.0", "ICD": {"library_path": "libGLX_nvidia.so.0", "api_version": "1.3"}}))
        d["vk_icd_added"] = True
    d["vulkaninfo"] = sh("vulkaninfo --summary 2>&1 | grep -E 'deviceName|deviceType|driverName|ERROR' | head -12", 40)
    return d


def lay_tree(app: str, mnt: str, name: str) -> dict:
    """Ruling 538xi item 3: make <app>/dist equal, file for file, to the dist/ of a real checkout of the measured commit.

    <mnt>/<name>.tar holds every file of the checkout's dist/ that the image's dist/ (the 121st's build) does not hold
    with the same content, the checkout's own build-record.json among them; <mnt>/<name>.sha256 lists every file of
    the checkout's dist/ with its sha256. Files of an earlier tree that were put aside are put back first; the tar is
    laid; every file that the list does not name is put aside (moved out of dist/, not deleted); then every file is
    hashed and compared with the list. The result says how many are identical and names each one that is not.
    Nothing is stamped here: the check runs before job_run.py sets the code line of the container's build record.
    """
    import hashlib
    import shutil

    out = {"name": name}
    dist = Path(app) / "dist"
    aside = Path(app) / ".put-aside"
    back = 0
    if aside.exists():
        for p in [q for q in aside.rglob("*") if q.is_file()]:
            dest = Path(app) / p.relative_to(aside)
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(p), str(dest))
            back += 1
    out["put_back_first"] = back
    r = subprocess.run(["tar", "-C", app, "-xf", f"{mnt}/{name}.tar"], capture_output=True, text=True, timeout=300)
    out["laid_exit"] = r.returncode
    out["laid_files"] = len(subprocess.run(["tar", "-tf", f"{mnt}/{name}.tar"], capture_output=True, text=True, timeout=60).stdout.split())
    want = {}
    for line in Path(f"{mnt}/{name}.sha256").read_text().splitlines():
        if line.strip():
            h, p = line.split(None, 1)
            want[p.strip()] = h
    moved = []
    for p in [q for q in dist.rglob("*") if q.is_file()]:
        rel = str(p.relative_to(app))
        if rel not in want:
            dest = aside / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(p), str(dest))
            moved.append(rel)
    out["put_aside"] = len(moved)
    same, differ, missing = 0, [], []
    for rel, h in want.items():
        p = Path(app) / rel
        if not p.is_file():
            missing.append(rel)
            continue
        d = hashlib.sha256()
        with open(p, "rb") as fh:
            for b in iter(lambda: fh.read(1 << 20), b""):
                d.update(b)
        if d.hexdigest() == h:
            same += 1
        else:
            differ.append(rel)
    left = sum(1 for q in dist.rglob("*") if q.is_file())
    out.update({"files_in_checkout": len(want), "files_in_dist_now": left, "identical": same, "different": differ[:40], "missing": missing[:40], "only_here": left - same - len(differ)})
    try:
        out["build_record"] = json.loads((dist / "build-record.json").read_text())
    except Exception as e:  # noqa: BLE001
        out["build_record"] = f"UNREADABLE {e}"
    return out
