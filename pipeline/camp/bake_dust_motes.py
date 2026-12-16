#!/usr/bin/env python3
"""Bake Dig Camp sunlit dust motes shimmer texture (`camp.sunlit-dust-motes`).

Generates:
  - public/assets/camp/camp_dust_mote.webp (64x64 RGBA, flipY=false orientation)

Deterministic, zero bpy, pure Python + numpy + Pillow.
"""

from __future__ import annotations

import hashlib
import math
import os
from pathlib import Path

import numpy as np
from PIL import Image


REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_PATH = REPO_ROOT / "public" / "assets" / "camp" / "camp_dust_mote.webp"


def main() -> None:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    w, h = 64, 64
    y_idx, x_idx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = x_idx / (w - 1)
    v = y_idx / (h - 1)

    # Soft sunlit golden dust-grain albedo for 3D octahedron motes (warm #f6dca8 core with gentle rim highlight)
    lat = np.sin(v * math.pi)
    glint = 0.5 + 0.5 * np.cos((u - 0.35) * math.pi * 2.0) * lat
    r = 242.0 + 13.0 * glint
    g = 212.0 + 18.0 * glint
    b = 156.0 + 22.0 * glint
    a = 238.0 + 17.0 * lat

    rgba = np.empty((h, w, 4), dtype=np.uint8)
    rgba[..., 0] = np.round(np.clip(r, 0, 255)).astype(np.uint8)
    rgba[..., 1] = np.round(np.clip(g, 0, 255)).astype(np.uint8)
    rgba[..., 2] = np.round(np.clip(b, 0, 255)).astype(np.uint8)
    rgba[..., 3] = np.round(np.clip(a, 0, 255)).astype(np.uint8)

    img = Image.fromarray(rgba, mode="RGBA")
    img.save(OUT_PATH, format="WEBP", quality=92, method=6)
    sz = os.path.getsize(OUT_PATH)
    sha = hashlib.sha256(OUT_PATH.read_bytes()).hexdigest()
    print(f"{OUT_PATH.relative_to(REPO_ROOT)}  bytes={sz}  sha256={sha}")


if __name__ == "__main__":
    main()
