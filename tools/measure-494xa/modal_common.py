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
    # The repository's own drive scripts (tools/*.mjs at the measured commit), one small archive, unpacked at start.
    .add_local_file(str(WORK / "app-tools.tar"), "/mnt/app-tools.tar")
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
