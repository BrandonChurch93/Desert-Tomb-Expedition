#!/usr/bin/env python3
"""
Offline generator for Entry Ramp Row 2: ramp.dart-holes (14 carved recessed wall dart-hole bezels).
Replaces the runtime DataTexture + BufferGeometry in src/world/ramp/loader.ts.
Outputs:
  public/assets/ramp/dart_holes.glb
  public/assets/ramp/dart_holes_albedo.png  (128x128 RGBA, offline script-synthesised)
  public/assets/ramp/dart_holes_normal.png  (128x128 RGB,  offline script-synthesised)
  public/assets/ramp/dart_holes_orm.png     (128x128 RGB,  offline script-synthesised)
"""
import math
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _glb_util import write_glb_multi

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../public/assets/ramp"))


def build_maps(size: int = 128):
    half = (size - 1) * 0.5
    albedo = np.zeros((size, size, 4), dtype=np.uint8)
    height = np.zeros((size, size), dtype=np.float32)
    ao = np.ones((size, size), dtype=np.float32)
    rough = np.full((size, size), 0.88, dtype=np.float32)

    for py in range(size):
        # PNG row 0 is top (v=1 in WebGL flipY=true), so ny = +1 at py=0, -1 at py=size-1
        ny = (half - py) / half
        for px in range(size):
            nx = (px - half) / half
            a = math.atan2(ny, nx)
            chip = 1.0 + 0.045 * math.sin(3.0 * a + 0.7) + 0.03 * math.cos(5.0 * a - 1.1)
            r = math.hypot(nx, ny) / chip

            R = G = B = A = 0.0
            if r < 0.46:
                cheek = max(0.0, -nx * 0.76 - ny * 0.28) * max(0.0, (r - 0.22) / 0.24)
                R = 0.012 + 0.125 * cheek
                G = 0.009 + 0.088 * cheek
                B = 0.006 + 0.048 * cheek
                A = 1.0
                height[py, px] = 0.05
                ao[py, px] = 0.15
                rough[py, px] = 0.96
            elif r < 0.68:
                t = (r - 0.46) / 0.22
                lit_cheek = 0.5 + 0.5 * (-nx * 0.78 - ny * 0.48)
                base = 0.07 + 0.52 * (t ** 0.85) * (0.22 + 0.78 * lit_cheek)
                R = base * 1.05
                G = base * 0.79
                B = base * 0.46
                A = 1.0
                height[py, px] = 0.10 + 0.75 * t
                ao[py, px] = 0.45 + 0.45 * t
                rough[py, px] = 0.88
            elif r < 0.82:
                t = (r - 0.68) / 0.14
                rim_hi = max(0.0, -nx * 0.58 - ny * 0.52) * (1.0 - t)
                shadow = 0.28 + 0.28 * rim_hi
                R = shadow * 1.04
                G = shadow * 0.78
                B = shadow * 0.46
                A = 1.0 - 0.52 * t * t
                height[py, px] = 0.88 - 0.10 * t
                ao[py, px] = 0.88
                rough[py, px] = 0.86
            elif r < 0.98:
                t = (r - 0.82) / 0.16
                smooth = (1.0 - t) * (1.0 - t)
                R, G, B, A = 0.30, 0.22, 0.13, 0.36 * smooth
                height[py, px] = 0.78
                ao[py, px] = 0.95
                rough[py, px] = 0.90

            albedo[py, px, 0] = round(min(1.0, max(0.0, R)) * 255)
            albedo[py, px, 1] = round(min(1.0, max(0.0, G)) * 255)
            albedo[py, px, 2] = round(min(1.0, max(0.0, B)) * 255)
            albedo[py, px, 3] = round(min(1.0, max(0.0, A)) * 255)

    gx = np.gradient(height, axis=1) * 4.0
    gy = np.gradient(height, axis=0) * 4.0
    nz = np.ones_like(gx)
    nlen = np.sqrt(gx * gx + gy * gy + nz * nz)
    nrm = np.stack([(-gx / nlen) * 0.5 + 0.5, (gy / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1)
    nrm_u8 = np.clip(nrm * 255.0 + 0.5, 0, 255).astype(np.uint8)

    orm = np.stack([ao, rough, np.zeros_like(ao)], axis=-1)
    orm_u8 = np.clip(orm * 255.0 + 0.5, 0, 255).astype(np.uint8)

    Image.fromarray(albedo, "RGBA").save(os.path.join(OUT_DIR, "dart_holes_albedo.png"), optimize=True)
    Image.fromarray(nrm_u8, "RGB").save(os.path.join(OUT_DIR, "dart_holes_normal.png"), optimize=True)
    Image.fromarray(orm_u8, "RGB").save(os.path.join(OUT_DIR, "dart_holes_orm.png"), optimize=True)


def build_mesh():
    count = 7
    z0, y0 = -6.312, 0.608
    dz, dy = -0.6, -0.075
    half = 0.098

    pos, nrm, uvs, cols, idx = [], [], [], [], []
    vbase = 0
    for side in (-1, 1):
        xpos = side * 2.240
        nx = -float(side)
        for i in range(count):
            cz = z0 + i * dz
            cy = y0 + i * dy
            sun_boost = math.exp(-((cz + 7.2) ** 2) / 14.0) * (0.34 if side > 0 else 0.18)
            braz_boost = math.exp(-((cz + 5.6) ** 2) / (6.0 if side > 0 else 9.0)) * (0.32 if side > 0 else 0.10)
            depth_dim = 0.92 - 0.24 * (i / max(1, count - 1))
            rc = min(1.0, (0.76 + sun_boost + braz_boost * 1.15) * depth_dim)
            gc = min(1.0, (0.70 + sun_boost * 0.92 + braz_boost * 0.78) * depth_dim)
            bc = min(1.0, (0.62 + sun_boost * 0.78 + braz_boost * 0.40) * depth_dim)
            corners = [
                (cy - half, cz - half, 0.0, 0.0),
                (cy - half, cz + half, 1.0, 0.0),
                (cy + half, cz + half, 1.0, 1.0),
                (cy + half, cz - half, 0.0, 1.0),
            ]
            for py, pz, u, v in corners:
                pos.append([xpos, py, pz])
                nrm.append([nx, 0.0, 0.0])
                uvs.append([u, v])
                cols.append([rc, gc, bc])
            if side < 0:
                idx.extend([vbase, vbase + 2, vbase + 1, vbase, vbase + 3, vbase + 2])
            else:
                idx.extend([vbase, vbase + 1, vbase + 2, vbase, vbase + 2, vbase + 3])
            vbase += 4

    write_glb_multi(os.path.join(OUT_DIR, "dart_holes.glb"), [{
        "name": "ramp_dart_bezels_mesh",
        "pos": np.array(pos, dtype=np.float32),
        "nrm": np.array(nrm, dtype=np.float32),
        "uv": np.array(uvs, dtype=np.float32),
        "col": np.array(cols, dtype=np.float32),
        "idx": np.array(idx, dtype=np.uint32),
    }])


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    build_mesh()
    build_maps(128)
    total = 0
    for fn in ("dart_holes.glb", "dart_holes_albedo.png", "dart_holes_normal.png", "dart_holes_orm.png"):
        sz = os.path.getsize(os.path.join(OUT_DIR, fn))
        total += sz
        print(f"  {fn}: {sz:,} B")
    print(f"TOTAL dart_holes: {total:,} B ({total/1e6:.3f} MB dec / {total/1048576:.3f} MiB)")


if __name__ == "__main__":
    main()
