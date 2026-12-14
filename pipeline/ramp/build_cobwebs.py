#!/usr/bin/env python3
"""
Offline generator for Entry Ramp Row 4: ramp.cobwebs (4 upper wall-ceiling corner gossamer webs).
Replaces the runtime ShaderMaterial + PlaneGeometry in src/world/ramp/loader.ts.
Outputs:
  public/assets/ramp/cobwebs.glb
  public/assets/ramp/cobwebs_albedo.png  (256x256 RGBA, offline script-synthesised)
  public/assets/ramp/cobwebs_normal.png  (256x256 RGB,  offline script-synthesised)
  public/assets/ramp/cobwebs_orm.png     (256x256 RGB,  offline script-synthesised)
"""
import math
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _glb_util import write_glb_multi

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../public/assets/ramp"))

RAMP_HALF_W = 2.25
RAMP_FLOOR_Y_TOP = -0.35
RAMP_FLOOR_Y_BOT = -3.85
RAMP_Z_START = -0.5
RAMP_Z_END = -28.5


def ramp_floor_y(z: float) -> float:
    t = max(0.0, min(1.0, (RAMP_Z_START - z) / (RAMP_Z_START - RAMP_Z_END)))
    return RAMP_FLOOR_Y_TOP + t * (RAMP_FLOOR_Y_BOT - RAMP_FLOOR_Y_TOP)


def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def build_maps(size: int = 256):
    # PNG row 0 = top (v=1 in WebGL flipY=true), so v goes 1 -> 0
    u = np.linspace(0.0, 1.0, size, dtype=np.float32)[None, :]
    v = np.linspace(1.0, 0.0, size, dtype=np.float32)[:, None]

    cx = np.broadcast_to(u, (size, size))
    cy = np.broadcast_to(1.0 - v, (size, size))
    r = np.sqrt(cx * cx + cy * cy)
    ang = np.arctan2(cy, np.maximum(cx, 0.0001))

    diag = cx + cy
    env = (
        (1.0 - smoothstep(0.42, 0.88, diag))
        * smoothstep(0.01, 0.09, cx)
        * smoothstep(0.01, 0.09, cy)
        * smoothstep(0.03, 0.14, r)
    )
    tatter = smoothstep(
        0.16, 0.76,
        0.52 + 0.28 * np.sin(ang * 5.3 + r * 9.0 + 1.1) + 0.24 * np.cos(ang * 3.1 - r * 14.0 + 2.4),
    )
    spoke_phase = ang * (4.3 / (math.pi * 0.5)) + 0.28 * np.sin(ang * 3.4 + 0.9)
    spoke_dist = np.abs((spoke_phase - np.floor(spoke_phase)) - 0.5)
    spoke = (1.0 - smoothstep(0.0, 0.015 / np.maximum(r, 0.14) + 0.016, spoke_dist)) * (0.45 + 0.55 * tatter)

    sag = 0.095 * np.sin(ang * 2.0) + 0.032 * np.sin(ang * 7.0 + 0.6)
    cat_r = r + sag
    ring_phase = cat_r * 4.3 + 0.22 * np.sin(ang * 3.2)
    ring_dist = np.abs((ring_phase - np.floor(ring_phase)) - 0.5)
    ring = (1.0 - smoothstep(0.0, 0.036, ring_dist)) * smoothstep(0.14, 0.26, r) * tatter

    veil = 0.18 * (1.0 - smoothstep(0.06, 0.62, r)) * (0.65 + 0.35 * tatter)
    alpha = np.clip((veil + spoke * 0.44 + ring * 0.54) * env * 0.17, 0.0, 1.0)
    alpha = np.where(alpha < 0.004, 0.0, alpha)

    # Warm dusty silk albedo (#c8ae84 = 200, 174, 132)
    albedo = np.zeros((size, size, 4), dtype=np.uint8)
    albedo[..., 0] = 200
    albedo[..., 1] = 174
    albedo[..., 2] = 132
    albedo[..., 3] = np.clip(alpha * 255.0 + 0.5, 0, 255).astype(np.uint8)

    # Subtle silk strand normal map + high-roughness non-metal ORM
    gx = np.gradient(alpha, axis=1) * 6.0
    gy = np.gradient(alpha, axis=0) * 6.0
    nz = np.ones_like(gx)
    nlen = np.sqrt(gx * gx + gy * gy + nz * nz)
    nrm = np.stack([(-gx / nlen) * 0.5 + 0.5, (gy / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1)
    nrm_u8 = np.clip(nrm * 255.0 + 0.5, 0, 255).astype(np.uint8)

    orm = np.zeros((size, size, 3), dtype=np.uint8)
    orm[..., 0] = 240  # AO
    orm[..., 1] = 238  # Roughness ~0.93
    orm[..., 2] = 0    # Metalness 0

    Image.fromarray(albedo, "RGBA").save(os.path.join(OUT_DIR, "cobwebs_albedo.png"), optimize=True)
    Image.fromarray(nrm_u8, "RGB").save(os.path.join(OUT_DIR, "cobwebs_normal.png"), optimize=True)
    Image.fromarray(orm, "RGB").save(os.path.join(OUT_DIR, "cobwebs_orm.png"), optimize=True)


def build_mesh():
    placements = [
        (-1, -8.56, 0.88, 0.78),
        (-1, -12.06, 0.76, 0.68),
        (1, -8.56, 0.80, 0.72),
        (1, -15.56, 0.72, 0.64),
    ]
    pos, nrm, uvs, idx = [], [], [], []
    vbase = 0
    for side, z, w, h in placements:
        wx = side * (RAMP_HALF_W - w * 0.48)
        wy = ramp_floor_y(z) + (4.18 - h * 0.48)
        wz = z
        hw, hh = w * 0.5, h * 0.5
        # Plane facing +Z with U flipped for side == +1 so u=0 hugs wall
        u0, u1 = (1.0, 0.0) if side == 1 else (0.0, 1.0)
        corners = [
            (wx - hw, wy - hh, wz, u0, 0.0),
            (wx + hw, wy - hh, wz, u1, 0.0),
            (wx + hw, wy + hh, wz, u1, 1.0),
            (wx - hw, wy + hh, wz, u0, 1.0),
        ]
        for x, y, zp, u, v in corners:
            pos.append([x, y, zp])
            nrm.append([0.0, 0.0, 1.0])
            uvs.append([u, v])
        idx.extend([vbase, vbase + 1, vbase + 2, vbase, vbase + 2, vbase + 3])
        vbase += 4

    write_glb_multi(os.path.join(OUT_DIR, "cobwebs.glb"), [{
        "name": "ramp_corner_cobwebs_merged",
        "pos": np.array(pos, dtype=np.float32),
        "nrm": np.array(nrm, dtype=np.float32),
        "uv": np.array(uvs, dtype=np.float32),
        "idx": np.array(idx, dtype=np.uint32),
    }])


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    build_mesh()
    build_maps(256)
    total = 0
    for fn in ("cobwebs.glb", "cobwebs_albedo.png", "cobwebs_normal.png", "cobwebs_orm.png"):
        sz = os.path.getsize(os.path.join(OUT_DIR, fn))
        total += sz
        print(f"  {fn}: {sz:,} B")
    print(f"TOTAL cobwebs: {total:,} B ({total/1e6:.3f} MB dec / {total/1048576:.3f} MiB)")


if __name__ == "__main__":
    main()
