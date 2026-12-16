#!/usr/bin/env python3
"""Deterministic builder for the Burial Chamber mummy linen bolster pillow and beaded chest necklaces.

Generates:
  - public/assets/burial/mummy/mummy_pillow_necklaces.glb
      * burial_mummy_crumpled_pillow (high-res organic crumpled antique linen bolster, UV-mapped to mummy_albedo.png)
      * burial_mummy_necklaces (2 draped catenary cords + 70 lapis/turquoise/antique-gold beads raycast flush onto mummy.glb)
  - public/assets/burial/mummy/mummy_beads_albedo.webp (128x128 4-quadrant sRGB atlas)
  - public/assets/burial/mummy/mummy_beads_orm.webp    (128x128 4-quadrant linear ORM atlas)

Pure Python (stdlib + Pillow). No bpy.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
MUMMY_DIR = REPO_ROOT / "public" / "assets" / "burial" / "mummy"
MUMMY_GLB = MUMMY_DIR / "mummy.glb"
OUT_GLB = MUMMY_DIR / "mummy_pillow_necklaces.glb"
OUT_ALBEDO = MUMMY_DIR / "mummy_beads_albedo.webp"
OUT_ORM = MUMMY_DIR / "mummy_beads_orm.webp"


# ---------------------------------------------------------------------------
# 1. Exact downward raycast onto mummy.glb + pillow triangles
# ---------------------------------------------------------------------------

def load_mummy_triangles(glb_path: Path) -> list[tuple[tuple[float, float, float], tuple[float, float, float], tuple[float, float, float]]]:
    data = glb_path.read_bytes()
    jlen = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20 : 20 + jlen])
    bin_off = 20 + jlen + 8  # skip BIN chunk header (len + 'BIN\0')

    def read_accessor(idx: int):
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bin_off + bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        count = acc["count"]
        ct = acc["componentType"]
        tp = acc["type"]
        ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[tp]
        fmt = {5126: "f", 5123: "H", 5125: "I"}[ct]
        vals = struct.unpack_from(f"<{count * ncomp}{fmt}", data, off)
        if ncomp == 1:
            return list(vals)
        return [vals[i * ncomp : (i + 1) * ncomp] for i in range(count)]

    prim = gltf["meshes"][0]["primitives"][0]
    verts = read_accessor(prim["attributes"]["POSITION"])
    indices = read_accessor(prim["indices"])
    tris = []
    for i in range(0, len(indices), 3):
        a, b, c = verts[indices[i]], verts[indices[i + 1]], verts[indices[i + 2]]
        # Keep only triangles in the chest/pillow x,z neighborhood for instant raycasts
        min_z = min(a[2], b[2], c[2])
        max_z = max(a[2], b[2], c[2])
        if max_z >= -1.05 and min_z <= -0.35:
            tris.append((a, b, c))
    return tris


def raycast_down_y(
    x: float,
    z: float,
    tris: list[tuple[tuple[float, float, float], tuple[float, float, float], tuple[float, float, float]]],
) -> float | None:
    best_y: float | None = None
    for (ax, ay, az), (bx, by, bz), (cx, cy, cz) in tris:
        if x < min(ax, bx, cx) or x > max(ax, bx, cx):
            continue
        if z < min(az, bz, cz) or z > max(az, bz, cz):
            continue
        # 2D barycentric in XZ plane
        v0x, v0z = cx - ax, cz - az
        v1x, v1z = bx - ax, bz - az
        v2x, v2z = x - ax, z - az
        denom = v0x * v1z - v1x * v0z
        if abs(denom) < 1e-12:
            continue
        inv = 1.0 / denom
        u = (v2x * v1z - v1x * v2z) * inv
        v = (v0x * v2z - v2x * v0z) * inv
        if u >= -1e-6 and v >= -1e-6 and (u + v) <= 1.0 + 1e-6:
            y = ay + u * (cy - ay) + v * (by - ay)
            if best_y is None or y > best_y:
                best_y = y
    return best_y


# ---------------------------------------------------------------------------
# 2. Vector & normal helpers
# ---------------------------------------------------------------------------

def v_sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])

def v_add(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])

def v_scale(a, s):
    return (a[0] * s, a[1] * s, a[2] * s)

def v_cross(a, b):
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )

def v_dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

def v_norm(a):
    l = math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
    if l < 1e-12:
        return (0.0, 1.0, 0.0)
    return (a[0] / l, a[1] / l, a[2] / l)

def compute_vertex_normals(positions: list[tuple[float, float, float]], indices: list[int]) -> list[tuple[float, float, float]]:
    nx = [0.0] * len(positions)
    ny = [0.0] * len(positions)
    nz = [0.0] * len(positions)
    for i in range(0, len(indices), 3):
        ia, ib, ic = indices[i], indices[i + 1], indices[i + 2]
        e1 = v_sub(positions[ib], positions[ia])
        e2 = v_sub(positions[ic], positions[ia])
        fn = v_cross(e1, e2)
        for idx in (ia, ib, ic):
            nx[idx] += fn[0]
            ny[idx] += fn[1]
            nz[idx] += fn[2]
    return [v_norm((nx[i], ny[i], nz[i])) for i in range(len(positions))]


# ---------------------------------------------------------------------------
# 3. Mesh 1: Organic crumpled antique linen bolster pillow (56x44 grid)
# ---------------------------------------------------------------------------

def build_pillow_mesh():
    w, h = 0.74, 0.54
    seg_x, seg_z = 56, 44
    ox, oy, oz = 0.0, 0.354, -0.940

    positions: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    for iz in range(seg_z + 1):
        vz = iz / seg_z  # 0..1
        # PlaneGeometry rotated -pi/2 around X maps local +Y -> -Z, so row 0 is -h/2..+h/2
        pz = (vz - 0.5) * h
        for ix in range(seg_x + 1):
            ux = ix / seg_x  # 0..1
            px = (ux - 0.5) * w
            nx_ = px / 0.37
            nz_ = pz / 0.27
            angle = math.atan2(nz_, nx_)
            ruffle = 1.0 + 0.060 * math.sin(angle * 5.0 + 0.8) + 0.038 * math.cos(angle * 8.0 - 0.5)
            rad = math.hypot(nx_, nz_) / ruffle
            pull = 1.0 - 0.20 * min(1.0, (rad - 0.74) / 0.55) if rad > 0.74 else 1.0
            rx = px * pull
            rz = pz * pull

            dome = max(0.0, 1.0 - rad * rad * 0.80)
            edge_drop = -0.115 * (min(1.2, (rad - 0.70) / 0.48) ** 1.65) if rad > 0.70 else 0.0
            head_cradle = math.exp(-(rx * rx) / 0.028 - (rz * rz) / 0.024) * 0.038
            radial_fold = math.sin(angle * 7.0 + rad * 6.5) * 0.0085 * min(1.0, rad * 1.6)
            crumple = (
                math.sin(rx * 44.0 + math.cos(rz * 29.0) * 1.9) * 0.0068
                + math.cos(rz * 39.0 - rx * 23.0) * 0.0055
                + math.sin((rx + rz) * 68.0) * 0.0028
                + math.cos((rx * 1.3 - rz * 0.9) * 92.0) * 0.0014
            )
            py = 0.012 + dome * 0.052 + edge_drop - head_cradle + (radial_fold + crumple) * (0.35 + 0.65 * dome)
            positions.append((ox + rx, oy + py, oz + rz))

            # Map UVs onto fine-weave sub-patch of mummy_albedo.png (Three.js GLTFLoader uses flipY=false,
            # while mummy_albedo.png is loaded with default TextureLoader flipY=true so v_gl = 1 - v_three)
            u_three = 0.24 + ux * 0.26
            v_three = 0.28 + (1.0 - vz) * 0.24
            uvs.append((u_three, 1.0 - v_three))

    indices: list[int] = []
    stride = seg_x + 1
    for iz in range(seg_z):
        for ix in range(seg_x):
            a = iz * stride + ix
            b = a + 1
            c = a + stride
            d = c + 1
            # CCW winding facing +Y
            indices.extend([a, c, b, b, c, d])

    normals = compute_vertex_normals(positions, indices)
    tris = [(positions[indices[i]], positions[indices[i + 1]], positions[indices[i + 2]]) for i in range(0, len(indices), 3)]
    return positions, normals, uvs, indices, tris


# ---------------------------------------------------------------------------
# 4. Catmull-Rom spline + Mesh 2: Merged cords & lapis/turquoise/gold beads
# ---------------------------------------------------------------------------

def catmull_rom_point(pts: list[tuple[float, float, float]], u: float) -> tuple[float, float, float]:
    n = len(pts) - 1
    t_total = max(0.0, min(1.0, u)) * n
    i = min(n - 1, int(math.floor(t_total)))
    t = t_total - i
    p0 = pts[max(0, i - 1)]
    p1 = pts[i]
    p2 = pts[min(n, i + 1)]
    p3 = pts[min(n, i + 2)]
    t2 = t * t
    t3 = t2 * t
    out = []
    for k in range(3):
        val = 0.5 * (
            (2.0 * p1[k])
            + (-p0[k] + p2[k]) * t
            + (2.0 * p0[k] - 5.0 * p1[k] + 4.0 * p2[k] - p3[k]) * t2
            + (-p0[k] + 3.0 * p1[k] - 3.0 * p2[k] + p3[k]) * t3
        )
        out.append(val)
    return (out[0], out[1], out[2])

def catmull_rom_tangent(pts: list[tuple[float, float, float]], u: float) -> tuple[float, float, float]:
    eps = 1e-4
    a = catmull_rom_point(pts, max(0.0, u - eps))
    b = catmull_rom_point(pts, min(1.0, u + eps))
    return v_norm(v_sub(b, a))

def quat_from_unit_vectors(v_from, v_to):
    # Quaternion (x, y, z, w) rotating unit vector v_from to v_to
    r = v_dot(v_from, v_to) + 1.0
    if r < 1e-6:
        if abs(v_from[0]) > abs(v_from[2]):
            q = (-v_from[1], v_from[0], 0.0, 0.0)
        else:
            q = (0.0, -v_from[2], v_from[1], 0.0)
    else:
        c = v_cross(v_from, v_to)
        q = (c[0], c[1], c[2], r)
    l = math.sqrt(sum(c * c for c in q))
    return tuple(c / l for c in q)

def quat_rotate(q, v):
    qx, qy, qz, qw = q
    vx, vy, vz = v
    ix = qw * vx + qy * vz - qz * vy
    iy = qw * vy + qz * vx - qx * vz
    iz = qw * vz + qx * vy - qy * vx
    iw = -qx * vx - qy * vy - qz * vz
    return (
        ix * qw + iw * -qx + iy * -qz - iz * -qy,
        iy * qw + iw * -qy + iz * -qx - ix * -qz,
        iz * qw + iw * -qz + ix * -qy - iy * -qx,
    )


def build_necklaces_mesh(ray_tris):
    def fallback_chest_y(x: float, zl: float) -> float:
        base = 0.435 if zl < -0.76 else (0.550 if zl < -0.52 else 0.495)
        return base - 1.48 * x * x

    def sample_y(x: float, zl: float) -> float:
        hit = raycast_down_y(x, zl, ray_tris)
        return hit if hit is not None else fallback_chest_y(x, zl)

    positions: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    indices: list[int] = []

    # Quadrant UV boxes (with 2px inset on 128px atlas so bilinear filtering never bleeds across quadrants):
    # Q0 cord:      u in [0.02, 0.48], v in [0.02, 0.48]
    # Q1 lapis:     u in [0.52, 0.98], v in [0.02, 0.48]
    # Q2 turquoise: u in [0.02, 0.48], v in [0.52, 0.98]
    # Q3 gold:      u in [0.52, 0.98], v in [0.52, 0.98]
    QUADS = {
        "cord": (0.02, 0.48, 0.02, 0.48),
        "lapis": (0.52, 0.98, 0.02, 0.48),
        "turq": (0.02, 0.48, 0.52, 0.98),
        "gold": (0.52, 0.98, 0.52, 0.98),
    }

    strands = [
        {"zBase": -0.66, "sag": 0.11, "xSpan": 0.165, "count": 33},
        {"zBase": -0.58, "sag": 0.14, "xSpan": 0.175, "count": 37},
    ]

    for si, st in enumerate(strands):
        ctrl = []
        for k in range(17):
            s = (k / 16.0) * 2.0 - 1.0
            x = s * st["xSpan"]
            zl = st["zBase"] + st["sag"] * (1.0 - s * s)
            y = sample_y(x, zl) + 0.0046
            ctrl.append((x, y, zl))

        # 1. Tube cord (40 tubular segs x 6 radial segs)
        tub_segs, rad_segs, rad = 40, 6, 0.0018
        u0, u1, v0, v1 = QUADS["cord"]
        base_v = len(positions)
        up_ref = (0.0, 1.0, 0.0)
        for ti in range(tub_segs + 1):
            u_t = ti / tub_segs
            pt = catmull_rom_point(ctrl, u_t)
            tan = catmull_rom_tangent(ctrl, u_t)
            side = v_norm(v_cross(tan, up_ref))
            binorm = v_norm(v_cross(side, tan))
            for ri in range(rad_segs + 1):
                ang = (ri / rad_segs) * 2.0 * math.pi
                ca, sa = math.cos(ang), math.sin(ang)
                nrm = v_norm(v_add(v_scale(side, ca), v_scale(binorm, sa)))
                positions.append(v_add(pt, v_scale(nrm, rad)))
                normals.append(nrm)
                uvs.append((u0 + (u1 - u0) * u_t, v0 + (v1 - v0) * (ri / rad_segs)))
        rstride = rad_segs + 1
        for ti in range(tub_segs):
            for ri in range(rad_segs):
                a = base_v + ti * rstride + ri
                b = a + rstride
                c = a + 1
                d = b + 1
                indices.extend([a, b, c, c, b, d])

        # 2. Ellipsoid beads along the strand (8x6 sphere scaled (1.45, 0.92, 0.92) * 0.0042)
        b_u_segs, b_v_segs = 8, 6
        for i in range(st["count"]):
            u_b = i / (st["count"] - 1)
            pt = catmull_rom_point(ctrl, u_b)
            tan = catmull_rom_tangent(ctrl, u_b)
            q = quat_from_unit_vectors((1.0, 0.0, 0.0), tan)
            is_gold = (i % 3 == 1)
            sx = 0.0042 * 1.45 * (0.65 if is_gold else 1.0)
            sy = 0.0042 * 0.92 * (0.92 if is_gold else 1.0)
            sz = 0.0042 * 0.92
            kind = "gold" if is_gold else ("lapis" if (si == 0 or i % 3 != 0) else "turq")
            u0, u1, v0, v1 = QUADS[kind]

            # Map bead's local X (-1..+1 along cord) to quadrant U (so cord-hole darkening is at U edges!)
            # and local Y (-1..+1 bottom-to-top) to quadrant V (so underside grounding is at V bottom!)
            b_base = len(positions)
            for iv in range(b_v_segs + 1):
                phi = (iv / b_v_segs) * math.pi  # 0 (+Y top) .. pi (-Y bottom)
                sp, cp = math.sin(phi), math.cos(phi)
                for iu in range(b_u_segs + 1):
                    theta = (iu / b_u_segs) * 2.0 * math.pi
                    lx = sp * math.cos(theta)
                    ly = cp
                    lz = sp * math.sin(theta)
                    local_p = (lx * sx, ly * sy, lz * sz)
                    local_n = v_norm((lx / sx, ly / sy, lz / sz))
                    wp = v_add(pt, quat_rotate(q, local_p))
                    wn = v_norm(quat_rotate(q, local_n))
                    positions.append(wp)
                    normals.append(wn)
                    # UV encodes |lx| along U (0.5 + 0.5*lx) and ly along V (0.5 - 0.5*ly -> top=v0, bottom=v1)
                    uu = u0 + (u1 - u0) * (0.5 + 0.48 * lx)
                    vv = v0 + (v1 - v0) * (0.5 - 0.48 * ly)
                    uvs.append((uu, vv))
            bstride = b_u_segs + 1
            for iv in range(b_v_segs):
                for iu in range(b_u_segs):
                    a = b_base + iv * bstride + iu
                    b = a + bstride
                    c = a + 1
                    d = b + 1
                    indices.extend([a, c, b, c, d, b])

    return positions, normals, uvs, indices


# ---------------------------------------------------------------------------
# 5. Baked 128x128 4-quadrant WebP PBR atlas (albedo + ORM)
# ---------------------------------------------------------------------------

def clamp8(x: float) -> int:
    return max(0, min(255, int(round(x * 255.0))))

def bake_bead_atlas():
    size = 128
    half = size // 2
    albedo = Image.new("RGB", (size, size))
    orm = Image.new("RGB", (size, size))
    ap = albedo.load()
    op = orm.load()

    for y in range(size):
        for x in range(size):
            qx = 0 if x < half else 1
            qy = 0 if y < half else 1
            # Local normalized coords inside quadrant [0..1]
            lu = (x - qx * half + 0.5) / half
            lv = (y - qy * half + 0.5) / half
            # Remember bead U maps lx in [-1, 1], V maps top(0)->bottom(1) so ly = 1 - 2*lv
            lx = (lu - 0.5) * 2.0
            ly = 1.0 - 2.0 * lv

            if qx == 0 and qy == 0:
                # Q0: Cord (#1b140d), subtle braided twist, R=0.96, M=0.0
                twist = 0.88 + 0.18 * math.sin((lu * 24.0 + lv * 6.0) * math.pi)
                r, g, b = (0x1b / 255.0) * twist, (0x14 / 255.0) * twist, (0x0d / 255.0) * twist
                ao, rough, metal = 0.90, 0.96, 0.0
            elif qx == 1 and qy == 0:
                # Q1: Lapis lazuli (#091335) with mineral mottling, calcite veins, pyrite flecks, cord-hole & underside darkening
                end_dark = max(0.0, min(1.0, (abs(lx) - 0.52) * 2.2))
                under = max(0.0, min(1.0, (0.35 - ly) / 1.15))
                mottle = 0.5 + 0.5 * math.sin(lu * 21.0 + lv * 17.0) * math.cos(lv * 25.0 - lu * 13.0)
                calcite = max(0.0, min(1.0, (0.5 + 0.5 * math.sin(lu * 34.0 - lv * 27.0) - 0.72) / 0.24))
                # Deterministic pseudo-random pyrite flecks
                h = math.sin((int(lu * 28) * 127.1 + int(lv * 28) * 311.7)) * 43758.5453
                fleck = 1.0 if (h - math.floor(h)) > 0.93 else 0.0
                r = (0x09 / 255.0) * (0.62 + 0.44 * mottle)
                g = (0x13 / 255.0) * (0.62 + 0.44 * mottle)
                b = (0x35 / 255.0) * (0.62 + 0.44 * mottle)
                r = r * (1.0 - calcite * 0.28) + 0.22 * (calcite * 0.28)
                g = g * (1.0 - calcite * 0.28) + 0.20 * (calcite * 0.28)
                b = b * (1.0 - calcite * 0.28) + 0.18 * (calcite * 0.28)
                r = r * (1.0 - fleck * 0.55) + 0.44 * (fleck * 0.55)
                g = g * (1.0 - fleck * 0.55) + 0.34 * (fleck * 0.55)
                b = b * (1.0 - fleck * 0.55) + 0.15 * (fleck * 0.55)
                atten = (1.0 - 0.68 * end_dark) * (1.0 - 0.50 * under)
                r, g, b = r * atten, g * atten, b * atten
                ao, rough, metal = 1.0 - 0.45 * under - 0.35 * end_dark, 0.50, 0.05
            elif qx == 0 and qy == 1:
                # Q2: Turquoise (#285152) with gentle mineral mottling + cord-hole/underside grounding
                end_dark = max(0.0, min(1.0, (abs(lx) - 0.55) * 2.1))
                under = max(0.0, min(1.0, (0.35 - ly) / 1.15))
                mottle = 0.85 + 0.24 * math.sin(lu * 19.0 + lv * 15.0) * math.cos(lv * 21.0)
                atten = (1.0 - 0.52 * end_dark) * (1.0 - 0.42 * under)
                r = (0x28 / 255.0) * mottle * atten
                g = (0x51 / 255.0) * mottle * atten
                b = (0x52 / 255.0) * mottle * atten
                ao, rough, metal = 1.0 - 0.40 * under - 0.30 * end_dark, 0.48, 0.05
            else:
                # Q3: Antique gold spacer (#a27220) with recessed cord-hole tarnish & underside grounding
                end_dark = max(0.0, min(1.0, (abs(lx) - 0.52) * 2.2))
                under = max(0.0, min(1.0, (0.35 - ly) / 1.15))
                atten = (1.0 - 0.62 * end_dark) * (1.0 - 0.44 * under)
                r = (0xa2 / 255.0) * atten
                g = (0x72 / 255.0) * atten
                b = (0x20 / 255.0) * atten
                ao, rough, metal = 1.0 - 0.40 * under - 0.35 * end_dark, 0.36, 0.88

            ap[x, y] = (clamp8(r), clamp8(g), clamp8(b))
            op[x, y] = (clamp8(max(0.25, ao)), clamp8(rough), clamp8(metal))

    albedo.save(OUT_ALBEDO, "WEBP", quality=92, method=6)
    orm.save(OUT_ORM, "WEBP", quality=92, method=6)


# ---------------------------------------------------------------------------
# 6. GLB 2.0 writer (multi-mesh, uint16 indices, zero embedded images)
# ---------------------------------------------------------------------------

def write_glb(path: Path, mesh_specs: list[dict]):
    buf = bytearray()
    buffer_views = []
    accessors = []
    meshes = []
    nodes = []

    def append_bytes(raw: bytes, target: int) -> int:
        while len(buf) % 4 != 0:
            buf.append(0)
        off = len(buf)
        buf.extend(raw)
        bv_idx = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": off, "byteLength": len(raw), "target": target})
        return bv_idx

    for m_idx, spec in enumerate(mesh_specs):
        pos = spec["positions"]
        nrm = spec["normals"]
        uv = spec["uvs"]
        idx = spec["indices"]
        assert len(pos) < 65536, f"{spec['name']} exceeds uint16 vertex limit"

        p_raw = struct.pack(f"<{len(pos) * 3}f", *[c for v in pos for c in v])
        n_raw = struct.pack(f"<{len(nrm) * 3}f", *[c for v in nrm for c in v])
        u_raw = struct.pack(f"<{len(uv) * 2}f", *[c for v in uv for c in v])
        i_raw = struct.pack(f"<{len(idx)}H", *idx)

        p_bv = append_bytes(p_raw, 34962)
        n_bv = append_bytes(n_raw, 34962)
        u_bv = append_bytes(u_raw, 34962)
        i_bv = append_bytes(i_raw, 34963)

        pmin = [min(v[k] for v in pos) for k in range(3)]
        pmax = [max(v[k] for v in pos) for k in range(3)]

        p_acc = len(accessors)
        accessors.append({"bufferView": p_bv, "componentType": 5126, "count": len(pos), "type": "VEC3", "min": pmin, "max": pmax})
        n_acc = len(accessors)
        accessors.append({"bufferView": n_bv, "componentType": 5126, "count": len(nrm), "type": "VEC3"})
        u_acc = len(accessors)
        accessors.append({"bufferView": u_bv, "componentType": 5126, "count": len(uv), "type": "VEC2"})
        i_acc = len(accessors)
        accessors.append({"bufferView": i_bv, "componentType": 5123, "count": len(idx), "type": "SCALAR"})

        meshes.append({
            "name": spec["name"],
            "primitives": [{
                "attributes": {"POSITION": p_acc, "NORMAL": n_acc, "TEXCOORD_0": u_acc},
                "indices": i_acc,
            }],
        })
        nodes.append({"name": spec["name"], "mesh": m_idx})

    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_mummy_pillow_necklaces.py"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(buf)}],
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    j_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    b_chunk = struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)
    path.write_bytes(header + j_chunk + b_chunk)


def main():
    mummy_tris = load_mummy_triangles(MUMMY_GLB)
    p_pos, p_nrm, p_uv, p_idx, pillow_tris = build_pillow_mesh()
    n_pos, n_nrm, n_uv, n_idx = build_necklaces_mesh(mummy_tris + pillow_tris)

    write_glb(OUT_GLB, [
        {"name": "burial_mummy_crumpled_pillow", "positions": p_pos, "normals": p_nrm, "uvs": p_uv, "indices": p_idx},
        {"name": "burial_mummy_necklaces", "positions": n_pos, "normals": n_nrm, "uvs": n_uv, "indices": n_idx},
    ])
    bake_bead_atlas()

    for p in (OUT_GLB, OUT_ALBEDO, OUT_ORM):
        b = p.read_bytes()
        sha = hashlib.sha256(b).hexdigest()
        print(f"{p.relative_to(REPO_ROOT)}: {len(b):,} B  sha256={sha}")
    print(f"pillow: {len(p_pos)} verts, {len(p_idx)//3} tris")
    print(f"necklaces: {len(n_pos)} verts, {len(n_idx)//3} tris")


if __name__ == "__main__":
    main()
