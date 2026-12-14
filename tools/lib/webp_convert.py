#!/usr/bin/env python3
"""
Lossless WebP encoder and strict decoded-RGBA pixel-identity verifier.
Used by tools/convert-textures-webp.mjs. Never imports bpy.
"""
import concurrent.futures
import hashlib
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def convert_one(task: dict) -> dict:
    src = Path(task["src"])
    dst = Path(task["dst"])
    allow_larger = bool(task.get("allow_larger", False))

    if not src.is_file():
        return {"src": str(src), "dst": str(dst), "ok": False, "error": "source file missing"}

    png_bytes = src.stat().st_size
    with Image.open(src) as im:
        orig_mode = im.mode
        orig_size = im.size  # (width, height)
        if orig_mode not in ("RGB", "RGBA", "L", "LA", "P"):
            return {
                "src": str(src),
                "dst": str(dst),
                "ok": False,
                "error": f"unsupported non-8-bit mode {orig_mode}",
            }
        has_alpha = orig_mode in ("RGBA", "LA") or (orig_mode == "P" and "transparency" in im.info)
        orig_rgba = np.asarray(im.convert("RGBA"), dtype=np.uint8)
        save_img = im.convert("RGBA" if has_alpha else "RGB")
        dst.parent.mkdir(parents=True, exist_ok=True)
        save_img.save(dst, format="WEBP", lossless=True, exact=True, quality=100, method=6)

    webp_bytes = dst.stat().st_size
    with Image.open(dst) as wim:
        webp_size = wim.size
        webp_rgba = np.asarray(wim.convert("RGBA"), dtype=np.uint8)

    if webp_size != orig_size:
        dst.unlink(missing_ok=True)
        return {
            "src": str(src),
            "dst": str(dst),
            "ok": False,
            "error": f"dimension mismatch: png={orig_size} webp={webp_size}",
        }

    if orig_rgba.shape != webp_rgba.shape:
        dst.unlink(missing_ok=True)
        return {
            "src": str(src),
            "dst": str(dst),
            "ok": False,
            "error": f"array shape mismatch: {orig_rgba.shape} vs {webp_rgba.shape}",
        }

    diff_mask = np.any(orig_rgba != webp_rgba, axis=-1)
    diff_pixels = int(np.count_nonzero(diff_mask))
    if diff_pixels != 0:
        max_diff = int(np.max(np.abs(orig_rgba.astype(np.int16) - webp_rgba.astype(np.int16))))
        dst.unlink(missing_ok=True)
        return {
            "src": str(src),
            "dst": str(dst),
            "ok": False,
            "error": f"decoded RGBA mismatch: diff_pixels={diff_pixels}, max_diff={max_diff}",
        }

    grew = webp_bytes >= png_bytes
    if grew and not allow_larger:
        dst.unlink(missing_ok=True)
        return {
            "src": str(src),
            "dst": str(dst),
            "ok": True,
            "skipped_larger": True,
            "mode": orig_mode,
            "has_alpha": has_alpha,
            "width": orig_size[0],
            "height": orig_size[1],
            "png_bytes": png_bytes,
            "webp_bytes": webp_bytes,
            "diff_pixels": 0,
        }

    sha256 = hashlib.sha256(dst.read_bytes()).hexdigest()
    return {
        "src": str(src),
        "dst": str(dst),
        "ok": True,
        "skipped_larger": False,
        "mode": orig_mode,
        "has_alpha": has_alpha,
        "width": orig_size[0],
        "height": orig_size[1],
        "png_bytes": png_bytes,
        "webp_bytes": webp_bytes,
        "diff_pixels": 0,
        "sha256": sha256,
    }


def main() -> int:
    payload = json.load(sys.stdin)
    tasks = payload["tasks"]
    workers = int(payload.get("workers", max(1, min(8, os.cpu_count() or 4))))
    if workers <= 1 or len(tasks) <= 1:
        results = [convert_one(t) for t in tasks]
    else:
        with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as ex:
            results = list(ex.map(convert_one, tasks))
    json.dump({"results": results}, sys.stdout)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
