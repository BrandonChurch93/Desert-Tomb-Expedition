#!/usr/bin/env python3
"""
Offline generator for Entry Ramp Row 3: ramp.wall-torches-in-holders
(3 charred-cedar wrapped wooden torch shafts + forged copper-iron sconce collar rims/rivets/struts).
Replaces createRampTorchCollarRims() and createRampTorchWoodShafts() in src/world/ramp/loader.ts.
Outputs:
  public/assets/ramp/wall_torches.glb  (2 named nodes: ramp_torch_collar_rims, ramp_torch_wood_shafts)
  public/assets/ramp/wall_torches_albedo.png  (128x128 RGB, offline script-synthesised)
  public/assets/ramp/wall_torches_normal.png  (128x128 RGB, offline script-synthesised)
  public/assets/ramp/wall_torches_orm.png     (128x128 RGB, offline script-synthesised)
"""
import math
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _glb_util import write_glb_multi

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../public/assets/ramp"))

TORCHES = [
    {"side": "left",  "centre": (-2.15,  0.521, -15.182), "fire": (-2.15,  0.819, -15.219)},
    {"side": "right", "centre": ( 2.15, -0.099, -20.143), "fire": ( 2.15,  0.198, -20.180)},
    {"side": "left",  "centre": (-2.15, -0.719, -25.105), "fire": (-2.15, -0.422, -25.142)},
]


def hex_rgb(h: int):
    return (((h >> 16) & 255) / 255.0, ((h >> 8) & 255) / 255.0, (h & 255) / 255.0)


def lerp3(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def make_torus(R: float, r: float, radial: int, tubular: int, cx: float, cy: float, cz: float):
    pos, nrm, uvs, idx = [], [], [], []
    for j in range(radial + 1):
        v = j / radial
        phi = v * 2.0 * math.pi
        cp, sp = math.cos(phi), math.sin(phi)
        for i in range(tubular + 1):
            u = i / tubular
            th = u * 2.0 * math.pi
            ct, st = math.cos(th), math.sin(th)
            # Horizontal torus in XZ plane (rotated X by pi/2 from XY torus)
            x = (R + r * cp) * ct + cx
            y = r * sp + cy
            z = (R + r * cp) * st + cz
            nx, ny, nz = cp * ct, sp, cp * st
            pos.append([x, y, z])
            nrm.append([nx, ny, nz])
            uvs.append([u, v])
    stride = tubular + 1
    for j in range(radial):
        for i in range(tubular):
            a = j * stride + i
            b = a + 1
            c = a + stride
            d = c + 1
            idx.extend([a, b, d, a, d, c])
    return np.array(pos, np.float32), np.array(nrm, np.float32), np.array(uvs, np.float32), np.array(idx, np.uint32)


def make_box(sx: float, sy: float, sz: float, cx: float, cy: float, cz: float, rot_z: float = 0.0):
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    faces = [
        (( 1, 0, 0), [( hx,-hy,-hz),( hx, hy,-hz),( hx, hy, hz),( hx,-hy, hz)]),
        ((-1, 0, 0), [(-hx,-hy, hz),(-hx, hy, hz),(-hx, hy,-hz),(-hx,-hy,-hz)]),
        (( 0, 1, 0), [(-hx, hy,-hz),(-hx, hy, hz),( hx, hy, hz),( hx, hy,-hz)]),
        (( 0,-1, 0), [(-hx,-hy, hz),(-hx,-hy,-hz),( hx,-hy,-hz),( hx,-hy, hz)]),
        (( 0, 0, 1), [(-hx,-hy, hz),( hx,-hy, hz),( hx, hy, hz),(-hx, hy, hz)]),
        (( 0, 0,-1), [( hx,-hy,-hz),(-hx,-hy,-hz),(-hx, hy,-hz),( hx, hy,-hz)]),
    ]
    c, s = math.cos(rot_z), math.sin(rot_z)
    pos, nrm, uvs, idx = [], [], [], []
    vb = 0
    for fn, corners in faces:
        fnx = fn[0] * c - fn[1] * s
        fny = fn[0] * s + fn[1] * c
        fnz = fn[2]
        for (x, y, z), (u, v) in zip(corners, [(0,0),(1,0),(1,1),(0,1)]):
            rx = x * c - y * s + cx
            ry = x * s + y * c + cy
            pos.append([rx, ry, z + cz])
            nrm.append([fnx, fny, fnz])
            uvs.append([u, v])
        idx.extend([vb, vb + 1, vb + 2, vb, vb + 2, vb + 3])
        vb += 4
    return np.array(pos, np.float32), np.array(nrm, np.float32), np.array(uvs, np.float32), np.array(idx, np.uint32)


def make_sphere(rad: float, wseg: int, hseg: int, cx: float, cy: float, cz: float):
    pos, nrm, uvs, idx = [], [], [], []
    for j in range(hseg + 1):
        v = j / hseg
        phi = v * math.pi
        sp, cp = math.sin(phi), math.cos(phi)
        for i in range(wseg + 1):
            u = i / wseg
            th = u * 2.0 * math.pi
            nx, ny, nz = sp * math.cos(th), cp, sp * math.sin(th)
            pos.append([cx + rad * nx, cy + rad * ny, cz + rad * nz])
            nrm.append([nx, ny, nz])
            uvs.append([u, v])
    stride = wseg + 1
    for j in range(hseg):
        for i in range(wseg):
            a = j * stride + i
            b = a + 1
            c = a + stride
            d = c + 1
            idx.extend([a, c, b, b, c, d])
    return np.array(pos, np.float32), np.array(nrm, np.float32), np.array(uvs, np.float32), np.array(idx, np.uint32)


def color_copper(nrm: np.ndarray, hi: int, mid: int, lo: int, inward: float) -> np.ndarray:
    c_hi, c_mid, c_lo = hex_rgb(hi), hex_rgb(mid), hex_rgb(lo)
    cols = np.zeros((nrm.shape[0], 3), dtype=np.float32)
    for i in range(nrm.shape[0]):
        nx, ny = float(nrm[i, 0]), float(nrm[i, 1])
        up = max(0.0, min(1.0, ny * 0.72 + 0.36))
        inw = max(0.0, nx * inward) * 0.25
        t = max(0.0, min(1.0, up + inw))
        cols[i] = lerp3(c_mid, c_hi, (t - 0.5) * 2.0) if t >= 0.5 else lerp3(c_lo, c_mid, t * 2.0)
    return cols


def build_collar_rims_mesh():
    all_p, all_n, all_u, all_c, all_i = [], [], [], [], []
    voff = 0

    def add(geo, hi, mid, lo, inward):
        nonlocal voff
        p, n, u, idx = geo
        c = color_copper(n, hi, mid, lo, inward)
        all_p.append(p); all_n.append(n); all_u.append(u); all_c.append(c); all_i.append(idx + voff)
        voff += p.shape[0]

    for t in TORCHES:
        fx, fy, fz = t["fire"]
        inward = 1.0 if t["side"] == "left" else -1.0
        wall_x = -2.25 if t["side"] == "left" else 2.25
        add(make_torus(0.1355, 0.0064, 6, 20, fx, fy - 0.4195, fz), 0xe89e56, 0xa8612e, 0x2c1a0e, inward)
        add(make_torus(0.1372, 0.0036, 5, 20, fx, fy - 0.4525, fz), 0x9e5e2e, 0x623718, 0x201209, inward)
        add(make_torus(0.1355, 0.0052, 5, 20, fx, fy - 0.4855, fz), 0x9a592b, 0x5c3316, 0x1e1108, inward)
        add(make_box(0.018, 0.0065, 0.122, wall_x + inward * 0.009, fy - 0.1995, fz), 0xd88e4a, 0x8f5226, 0x2a180d, inward)
        for sgn in (-1.0, 1.0):
            add(make_box(0.0062, 0.454, 0.0054, wall_x + inward * 0.0175, fy - 0.430, fz + sgn * 0.0605), 0x9e5e2e, 0x5e3416, 0x1e1108, inward)
        add(make_box(0.018, 0.0055, 0.122, wall_x + inward * 0.009, fy - 0.6605, fz), 0x864d24, 0x4e2b13, 0x1b0f07, inward)
        for dy in (-0.26, -0.60):
            add(make_sphere(0.0115, 6, 5, wall_x + inward * 0.021, fy + dy, fz), 0xda904c, 0x8a4e24, 0x26160b, inward)
        sdx, sdy = inward * 0.104, 0.124
        slen = math.hypot(sdx, sdy)
        add(make_box(0.0085, slen, 0.014, wall_x + inward * 0.022 + sdx * 0.5, fy - 0.608 + sdy * 0.5, fz, -inward * math.atan2(abs(sdx), sdy)), 0x8f5226, 0x552f14, 0x1d1007, inward)

    return {
        "name": "ramp_torch_collar_rims",
        "pos": np.concatenate(all_p, axis=0),
        "nrm": np.concatenate(all_n, axis=0),
        "uv":  np.concatenate(all_u, axis=0),
        "col": np.concatenate(all_c, axis=0),
        "idx": np.concatenate(all_i, axis=0),
    }


def build_wood_shafts_mesh():
    all_p, all_n, all_u, all_c, all_i = [], [], [], [], []
    voff = 0
    segs = 12
    for t in TORCHES:
        cx, _, cz = t["centre"]
        fy = t["fire"][1]
        inward = 1.0 if t["side"] == "left" else -1.0
        pts = [
            (0.004, fy - 0.675), (0.022, fy - 0.635), (0.026, fy - 0.610),
            (0.024, fy - 0.595), (0.032, fy - 0.490), (0.038, fy - 0.415),
            (0.044, fy - 0.275), (0.049, fy - 0.235), (0.060, fy - 0.190),
        ]
        npts = len(pts)
        y_min, y_span = fy - 0.675, 0.485
        pos, nrm, uvs, cols, idx = [], [], [], [], []
        for j, (r, y) in enumerate(pts):
            v = j / (npts - 1)
            r0, y0 = pts[max(0, j - 1)]
            r1, y1 = pts[min(npts - 1, j + 1)]
            dr, dy = r1 - r0, y1 - y0
            ln = math.hypot(dr, dy) or 1.0
            nr, ny = dy / ln, -dr / ln
            for i in range(segs + 1):
                u = i / segs
                th = u * 2.0 * math.pi
                ct, st = math.cos(th), math.sin(th)
                nx, nz = nr * ct, nr * st
                pos.append([cx + r * ct, y, cz + r * st])
                nrm.append([nx, ny, nz])
                uvs.append([u, v])
                h_norm = max(0.0, min(1.0, (y - y_min) / y_span))
                fire_warm = 0.46 + 0.68 * (h_norm ** 1.35)
                face_fill = 0.62 + 0.38 * max(0.0, nx * inward * 0.75 + ny * 0.45 + 0.25)
                collar_occ = 1.0 - 0.32 * math.exp(-(((y - (fy - 0.452)) / 0.045) ** 2))
                m = fire_warm * face_fill * collar_occ
                cols.append([min(1.0, m * 1.10), min(1.0, m * 0.90), min(1.0, m * 0.66)])
        stride = segs + 1
        for j in range(npts - 1):
            for i in range(segs):
                a = j * stride + i + voff
                b = a + 1
                c = a + stride
                d = c + 1
                idx.extend([a, b, d, a, d, c])
        all_p.append(np.array(pos, np.float32))
        all_n.append(np.array(nrm, np.float32))
        all_u.append(np.array(uvs, np.float32))
        all_c.append(np.array(cols, np.float32))
        all_i.append(np.array(idx, np.uint32))
        voff += len(pos)

    return {
        "name": "ramp_torch_wood_shafts",
        "pos": np.concatenate(all_p, axis=0),
        "nrm": np.concatenate(all_n, axis=0),
        "uv":  np.concatenate(all_u, axis=0),
        "col": np.concatenate(all_c, axis=0),
        "idx": np.concatenate(all_i, axis=0),
    }


def build_maps(w: int = 128, h: int = 128):
    albedo = np.zeros((h, w, 3), dtype=np.uint8)
    height = np.zeros((h, w), dtype=np.float32)
    rough = np.full((h, w), 0.78, dtype=np.float32)
    metal = np.zeros((h, w), dtype=np.float32)

    for py in range(h):
        # PNG row 0 is top (v=1 in WebGL flipY=true)
        v = 1.0 - py / (h - 1)
        for px in range(w):
            u = px / (w - 1)
            fiber = (
                0.52
                + 0.24 * math.sin(u * math.pi * 16.0 + math.sin(v * math.pi * 4.0) * 1.1)
                + 0.14 * math.cos(u * math.pi * 34.0 + v * 5.0)
                + 0.10 * math.sin(u * math.pi * 62.0 - v * 9.0)
            )
            char_t = max(0.0, min(1.0, (v - 0.76) / 0.24))
            r = (108.0 + 38.0 * fiber) * (1.0 - 0.48 * char_t)
            g = (68.0 + 26.0 * fiber) * (1.0 - 0.56 * char_t)
            b = (36.0 + 15.0 * fiber) * (1.0 - 0.64 * char_t)
            ht = 0.5 + 0.18 * fiber
            rg = 0.82
            mt = 0.0

            if 0.26 <= v <= 0.70:
                band_phase = (v * 14.0 + u * 2.0) % 1.0
                seam = math.exp(-(((band_phase - 0.08) / 0.055) ** 2)) + math.exp(-(((band_phase - 0.94) / 0.055) ** 2))
                weave = 0.92 + 0.08 * math.sin(u * math.pi * 28.0) * math.cos(v * math.pi * 44.0)
                wf = min(1.0, (v - 0.26) / 0.04, (0.70 - v) / 0.04)
                wr = (82.0 * weave) * (1.0 - 0.55 * seam)
                wg = (58.0 * weave) * (1.0 - 0.58 * seam)
                wb = (35.0 * weave) * (1.0 - 0.60 * seam)
                r = r * (1.0 - wf) + wr * wf
                g = g * (1.0 - wf) + wg * wf
                b = b * (1.0 - wf) + wb * wf
                ht = ht * (1.0 - wf) + (0.65 - 0.35 * seam) * wf
                rg = 0.88

            if v >= 0.88:
                cf = min(1.0, (v - 0.88) / 0.06)
                sheen = 0.88 + 0.12 * math.sin(u * math.pi * 12.0)
                r = r * (1.0 - cf) + 128.0 * sheen * cf
                g = g * (1.0 - cf) + 84.0 * sheen * cf
                b = b * (1.0 - cf) + 40.0 * sheen * cf
                rg = 0.38
                mt = 0.85 * cf

            albedo[py, px, 0] = max(0, min(255, round(r)))
            albedo[py, px, 1] = max(0, min(255, round(g)))
            albedo[py, px, 2] = max(0, min(255, round(b)))
            height[py, px] = ht
            rough[py, px] = rg
            metal[py, px] = mt

    gx = np.gradient(height, axis=1) * 3.0
    gy = np.gradient(height, axis=0) * 3.0
    nz = np.ones_like(gx)
    nlen = np.sqrt(gx * gx + gy * gy + nz * nz)
    nrm = np.stack([(-gx / nlen) * 0.5 + 0.5, (gy / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1)
    nrm_u8 = np.clip(nrm * 255.0 + 0.5, 0, 255).astype(np.uint8)

    ao = np.full((h, w), 0.90, dtype=np.float32)
    orm_u8 = np.clip(np.stack([ao, rough, metal], axis=-1) * 255.0 + 0.5, 0, 255).astype(np.uint8)

    Image.fromarray(albedo, "RGB").save(os.path.join(OUT_DIR, "wall_torches_albedo.png"), optimize=True)
    Image.fromarray(nrm_u8, "RGB").save(os.path.join(OUT_DIR, "wall_torches_normal.png"), optimize=True)
    Image.fromarray(orm_u8, "RGB").save(os.path.join(OUT_DIR, "wall_torches_orm.png"), optimize=True)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    m1 = build_collar_rims_mesh()
    m2 = build_wood_shafts_mesh()
    write_glb_multi(os.path.join(OUT_DIR, "wall_torches.glb"), [m1, m2])
    build_maps(128, 128)
    total = 0
    for fn in ("wall_torches.glb", "wall_torches_albedo.png", "wall_torches_normal.png", "wall_torches_orm.png"):
        sz = os.path.getsize(os.path.join(OUT_DIR, fn))
        total += sz
        print(f"  {fn}: {sz:,} B")
    print(f"TOTAL wall_torches: {total:,} B ({total/1e6:.3f} MB dec / {total/1048576:.3f} MiB)")


if __name__ == "__main__":
    main()
