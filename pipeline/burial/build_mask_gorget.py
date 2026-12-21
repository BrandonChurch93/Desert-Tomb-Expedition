#!/usr/bin/env python3
"""Deterministic builder for the Burial Chamber hero gold mask sculpted neck gorget.

Generates:
  - public/assets/burial/mask/mask_gorget.glb
  - public/assets/burial/mask/mask_gorget_albedo.webp (256x256 sRGB hammered antique gold + chased ribs + crevice AO)
  - public/assets/burial/mask/mask_gorget_orm.webp    (256x256 linear ORM: R=AO, G=Roughness, B=Metalness)

Pure Python (stdlib + Pillow). No bpy.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
MASK_DIR = REPO_ROOT / "public" / "assets" / "burial" / "mask"
OUT_GLB = MASK_DIR / "mask_gorget.glb"
OUT_ALBEDO = MASK_DIR / "mask_gorget_albedo.webp"
OUT_ORM = MASK_DIR / "mask_gorget_orm.webp"

R_TOP = 0.046    # at z = +0.053 (after rotateX(+pi/2))
R_BOT = 0.059    # at z = -0.053 (after rotateX(+pi/2))
HEIGHT = 0.106
SX, SY = 1.14, 0.90


def smoothstep(e0: float, e1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def clamp8(x: float) -> int:
    return max(0, min(255, int(round(x * 255.0))))


def v_norm(v):
    l = math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])
    return (v[0] / l, v[1] / l, v[2] / l) if l > 1e-12 else (0.0, 1.0, 0.0)


def build_gorget_mesh():
    rad_segs = 32
    h_segs = 12

    positions = []
    normals = []
    uvs = []
    indices = []

    # Tapered side wall (matches CylinderGeometry(0.046, 0.059, 0.106) -> rotateX(+pi/2) -> scale(1.14, 0.90, 1.0))
    slope = (R_BOT - R_TOP) / HEIGHT
    for ih in range(h_segs + 1):
        v = ih / h_segs  # 0 (z = -0.053, R_BOT) .. 1 (z = +0.053, R_TOP)
        z = (v - 0.5) * HEIGHT
        r = R_BOT + (R_TOP - R_BOT) * v
        # Subtle physical chased throat rib micro-relief (0.35 mm)
        rib_disp = 0.00035 * math.sin(z * 320.0)
        for ir in range(rad_segs + 1):
            u = ir / rad_segs
            theta = u * 2.0 * math.pi
            st, ct = math.sin(theta), math.cos(theta)
            # In Three.js CylinderGeometry: x = r*sin(t), z_cyl = r*cos(t); after rotateX(+pi/2): (x, -z_cyl, y_cyl)
            x = (r + rib_disp) * st * SX
            y = -(r + rib_disp) * ct * SY
            positions.append((x, y, z))
            # Outward normal accounting for (SX, SY) inverse-transpose scaling + taper slope
            nx = (st / SX)
            ny = (-ct / SY)
            nz = slope
            normals.append(v_norm((nx, ny, nz)))
            uvs.append((u, v))

    stride = rad_segs + 1
    for ih in range(h_segs):
        for ir in range(rad_segs):
            a = ih * stride + ir
            b = a + stride
            c = a + 1
            d = b + 1
            # Outward CCW winding
            indices.extend([a, c, b, c, d, b])

    # End caps (sealed cylinder, matching CylinderGeometry)
    for is_top in (False, True):
        z_cap = 0.5 * HEIGHT if is_top else -0.5 * HEIGHT
        r_cap = R_TOP if is_top else R_BOT
        v_cap = 1.0 if is_top else 0.0
        nz_cap = 1.0 if is_top else -1.0
        center_idx = len(positions)
        positions.append((0.0, 0.0, z_cap))
        normals.append((0.0, 0.0, nz_cap))
        uvs.append((0.5, v_cap))
        ring_start = len(positions)
        for ir in range(rad_segs + 1):
            u = ir / rad_segs
            theta = u * 2.0 * math.pi
            x = r_cap * math.sin(theta) * SX
            y = -r_cap * math.cos(theta) * SY
            positions.append((x, y, z_cap))
            normals.append((0.0, 0.0, nz_cap))
            uvs.append((u, v_cap))
        for ir in range(rad_segs):
            a = ring_start + ir
            b = a + 1
            if is_top:
                indices.extend([center_idx, a, b])
            else:
                indices.extend([center_idx, b, a])

    return positions, normals, uvs, indices


def bake_gorget_maps():
    size = 256
    albedo = Image.new("RGB", (size, size))
    orm = Image.new("RGB", (size, size))
    ap = albedo.load()
    op = orm.load()

    base_r, base_g, base_b = 0x88 / 255.0, 0x64 / 255.0, 0x26 / 255.0
    for py in range(size):
        v = (py + 0.5) / size  # 0 (z=-0.053) .. 1 (z=+0.053)
        z = (v - 0.5) * HEIGHT
        r_rad = R_BOT + (R_TOP - R_BOT) * v
        for px in range(size):
            u = (px + 0.5) / size
            theta = u * 2.0 * math.pi
            gx = r_rad * math.sin(theta) * SX
            gy = -r_rad * math.cos(theta) * SY
            gz = z

            # Exact port of burial.mask.gorgetPatina.v1
            chin_ao = 0.28 + 0.72 * smoothstep(-0.052, -0.008, gz)
            collar_ao = 1.0 - 0.58 * smoothstep(0.020, 0.052, gz)
            side_ao = 0.56 + 0.44 * smoothstep(-0.032, 0.028, gy)
            rib = 0.5 + 0.5 * math.sin(gz * 320.0)
            hammer = 0.5 + 0.5 * (
                math.sin(gx * 240.0 + math.sin(gz * 185.0) * 1.9)
                * math.cos(gz * 265.0 - math.sin(gy * 210.0) * 1.7)
            )
            patina = smoothstep(0.18, 0.85, hammer)
            ao = chin_ao * collar_ao * side_ao
            mix_k = 0.36 + 0.44 * patina + 0.20 * rib

            tr, tg, tb = base_r * 0.54, base_g * 0.48, base_b * 0.36
            br, bg, bb = base_r * 1.04, base_g * 0.96, base_b * 0.78
            cr = (tr + (br - tr) * mix_k) * ao
            cg = (tg + (bg - tg) * mix_k) * ao
            cb = (tb + (bb - tb) * mix_k) * ao

            crevice = 1.0 - smoothstep(-0.052, -0.010, gz) * (1.0 - smoothstep(0.022, 0.052, gz))
            rough = max(0.34, min(0.82, 0.48 + 0.16 * (1.0 - hammer) - 0.08 * rib + 0.20 * crevice))

            ap[px, py] = (clamp8(cr), clamp8(cg), clamp8(cb))
            op[px, py] = (clamp8(max(0.25, ao)), clamp8(rough), clamp8(0.84))

    albedo.save(OUT_ALBEDO, "WEBP", quality=92, method=6)
    orm.save(OUT_ORM, "WEBP", quality=92, method=6)


def write_glb(path: Path, positions, normals, uvs, indices):
    buf = bytearray()
    bvs = []
    accs = []

    def append(raw: bytes, target: int) -> int:
        while len(buf) % 4 != 0:
            buf.append(0)
        off = len(buf)
        buf.extend(raw)
        i = len(bvs)
        bvs.append({"buffer": 0, "byteOffset": off, "byteLength": len(raw), "target": target})
        return i

    p_bv = append(struct.pack(f"<{len(positions)*3}f", *[c for v in positions for c in v]), 34962)
    n_bv = append(struct.pack(f"<{len(normals)*3}f", *[c for v in normals for c in v]), 34962)
    u_bv = append(struct.pack(f"<{len(uvs)*2}f", *[c for v in uvs for c in v]), 34962)
    i_bv = append(struct.pack(f"<{len(indices)}H", *indices), 34963)
    while len(buf) % 4 != 0:
        buf.append(0)

    pmin = [min(v[k] for v in positions) for k in range(3)]
    pmax = [max(v[k] for v in positions) for k in range(3)]
    accs.append({"bufferView": p_bv, "componentType": 5126, "count": len(positions), "type": "VEC3", "min": pmin, "max": pmax})
    accs.append({"bufferView": n_bv, "componentType": 5126, "count": len(normals), "type": "VEC3"})
    accs.append({"bufferView": u_bv, "componentType": 5126, "count": len(uvs), "type": "VEC2"})
    accs.append({"bufferView": i_bv, "componentType": 5123, "count": len(indices), "type": "SCALAR"})

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_mask_gorget.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_mask_gold_neck", "mesh": 0}],
        "meshes": [{
            "name": "burial_mask_gold_neck",
            "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}, "indices": 3}],
        }],
        "accessors": accs,
        "bufferViews": bvs,
        "buffers": [{"byteLength": len(buf)}],
    }
    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4 != 0:
        jbytes += b" "
    total = 12 + 8 + len(jbytes) + 8 + len(buf)
    path.write_bytes(
        struct.pack("<III", 0x46546C67, 2, total)
        + struct.pack("<II", len(jbytes), 0x4E4F534A)
        + jbytes
        + struct.pack("<II", len(buf), 0x004E4942)
        + bytes(buf)
    )


def main():
    pos, nrm, uv, idx = build_gorget_mesh()
    write_glb(OUT_GLB, pos, nrm, uv, idx)
    bake_gorget_maps()
    for p in (OUT_GLB, OUT_ALBEDO, OUT_ORM):
        b = p.read_bytes()
        print(f"{p.relative_to(REPO_ROOT)}: {len(b):,} B  sha256={hashlib.sha256(b).hexdigest()}")
    print(f"gorget: {len(pos)} verts, {len(idx)//3} tris")


if __name__ == "__main__":
    main()
