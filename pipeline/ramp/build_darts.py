#!/usr/bin/env python3
"""
Offline generator for Entry Ramp Row 6: ramp.darts
(14 bronze-tipped cedar trap darts recessed inside the 14 wall dart-hole bores).
Outputs:
  public/assets/ramp/darts.glb
  public/assets/ramp/darts_albedo.png  (128x128 RGB, offline script-synthesised)
  public/assets/ramp/darts_normal.png  (128x128 RGB, offline script-synthesised)
  public/assets/ramp/darts_orm.png     (128x128 RGB, offline script-synthesised)
"""
import math
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _glb_util import write_glb_multi

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../public/assets/ramp"))


def make_dart(cx: float, cy: float, cz: float, side: int, segs: int = 8):
    """Single dart oriented inward along -side * X, recessed inside the wall bore."""
    inw = -float(side)
    # Profile along local axial coordinate s (0 = recessed tail inside wall, 0.24 = bronze tip flush with bore lip)
    profile = [
        (0.00, 0.008),
        (0.14, 0.008),
        (0.15, 0.011),  # bronze collar
        (0.19, 0.009),
        (0.24, 0.0005), # tip point
    ]
    npts = len(profile)
    pos, nrm, uvs, idx = [], [], [], []
    for j, (s, rad) in enumerate(profile):
        v = s / 0.24
        for i in range(segs + 1):
            u = i / segs
            a = u * 2.0 * math.pi
            cy_l, cz_l = math.sin(a) * rad, math.cos(a) * rad
            # Seated deeply inside bore: x = side * 2.245 - inw * (0.24 - s)
            x = cx + inw * (s - 0.245)
            pos.append([x, cy + cy_l, cz + cz_l])
            nrm.append([0.15 * inw, math.sin(a) * 0.98, math.cos(a) * 0.98])
            uvs.append([u, v])
    stride = segs + 1
    for j in range(npts - 1):
        for i in range(segs):
            a = j * stride + i
            b = a + 1
            c = a + stride
            d = c + 1
            idx.extend([a, b, d, a, d, c] if side < 0 else [a, d, b, a, c, d])
    return np.array(pos, np.float32), np.array(nrm, np.float32), np.array(uvs, np.float32), np.array(idx, np.uint32)


def build_maps(size: int = 128):
    u = np.linspace(0.0, 1.0, size, dtype=np.float32)[None, :]
    v = np.linspace(1.0, 0.0, size, dtype=np.float32)[:, None]
    grain = 0.5 + 0.5 * np.sin(u * 30.0 + v * 6.0)
    tip_mask = np.broadcast_to((v > 0.62).astype(np.float32), (size, size))

    # Cedar shaft + dark tarnished bronze arrowhead
    r = (0.34 + 0.08 * grain) * (1.0 - tip_mask) + (0.48 + 0.08 * grain) * tip_mask
    g = (0.22 + 0.05 * grain) * (1.0 - tip_mask) + (0.36 + 0.06 * grain) * tip_mask
    b = (0.12 + 0.03 * grain) * (1.0 - tip_mask) + (0.18 + 0.04 * grain) * tip_mask
    albedo = np.clip(np.stack([r, g, b], axis=-1) * 255.0 + 0.5, 0, 255).astype(np.uint8)

    gx = np.gradient(grain, axis=1) * 2.0
    gy = np.gradient(grain, axis=0) * 2.0
    nz = np.ones_like(gx)
    nlen = np.sqrt(gx * gx + gy * gy + nz * nz)
    nrm = np.clip(np.stack([(-gx / nlen) * 0.5 + 0.5, (gy / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1) * 255.0 + 0.5, 0, 255).astype(np.uint8)

    ao = np.full((size, size), 0.85, dtype=np.float32)
    rough = 0.78 * (1.0 - tip_mask) + 0.36 * tip_mask
    metal = 0.0 * (1.0 - tip_mask) + 0.85 * tip_mask
    orm = np.clip(np.stack([ao, rough, metal], axis=-1) * 255.0 + 0.5, 0, 255).astype(np.uint8)

    Image.fromarray(albedo, "RGB").save(os.path.join(OUT_DIR, "darts_albedo.png"), optimize=True)
    Image.fromarray(nrm, "RGB").save(os.path.join(OUT_DIR, "darts_normal.png"), optimize=True)
    Image.fromarray(orm, "RGB").save(os.path.join(OUT_DIR, "darts_orm.png"), optimize=True)


def build_mesh():
    all_p, all_n, all_u, all_i = [], [], [], []
    voff = 0
    z0, y0, dz, dy = -6.312, 0.608, -0.6, -0.075
    for side in (-1, 1):
        xpos = side * 2.240
        for i in range(7):
            p, n, u, idx = make_dart(xpos, y0 + i * dy, z0 + i * dz, side)
            all_p.append(p); all_n.append(n); all_u.append(u); all_i.append(idx + voff)
            voff += p.shape[0]
    write_glb_multi(os.path.join(OUT_DIR, "darts.glb"), [{
        "name": "ramp_darts_baked",
        "pos": np.concatenate(all_p, axis=0),
        "nrm": np.concatenate(all_n, axis=0),
        "uv":  np.concatenate(all_u, axis=0),
        "idx": np.concatenate(all_i, axis=0),
    }])


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    build_mesh()
    build_maps(128)
    total = 0
    for fn in ("darts.glb", "darts_albedo.png", "darts_normal.png", "darts_orm.png"):
        sz = os.path.getsize(os.path.join(OUT_DIR, fn))
        total += sz
        print(f"  {fn}: {sz:,} B")
    print(f"TOTAL darts: {total:,} B ({total/1e6:.3f} MB dec / {total/1048576:.3f} MiB)")


if __name__ == "__main__":
    main()
