#!/usr/bin/env python3
"""
Deterministic generator for the foreground collapse rubble slabs/chips
(`collapse_flagstones.glb` + `maps/collapse_flagstones_albedo.webp`) and the
overhead collapse ceiling-vault remnant (`collapse_ceiling_depth.glb` +
`maps/collapse_ceiling_depth_albedo.webp`) belonging to
`escape.falling-ceiling-pieces`.

Replaces the last two code-built geometry + CanvasTexture meshes in
`src/world/escape/galleryCollapseFx.ts` (`escape_foreground_flagstones` and
`escape_ceiling_collapse_depth`) so 100% of `escape.falling-ceiling-pieces` is
backed by tracked `.glb` models and surface maps.

Usage:
  python3 pipeline/blender/escape/build_collapse_flagstones_and_ceiling.py
"""

from __future__ import annotations

import json
import math
import os
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = ROOT / "public" / "assets" / "escape"
MAPS_DIR = OUT_DIR / "maps"
OUT_DIR.mkdir(parents=True, exist_ok=True)
MAPS_DIR.mkdir(parents=True, exist_ok=True)

# Color scale factor so vertex colors up to 1.16 pack cleanly into UBYTE [0..255]
# (Three.js material.color multiplies by 1.16 to restore exact linear values).
FLAGSTONE_COLOR_SCALE = 1.16


def imul32(a: int, b: int) -> int:
    return ((a * b) & 0xFFFFFFFF) if ((a * b) & 0x80000000) == 0 else (((a * b) & 0xFFFFFFFF) - 0x100000000)


def make_mulberry32(seed: int):
    s = seed & 0xFFFFFFFF

    def rand() -> float:
        nonlocal s
        s = (s + 0x6D2B79F5) & 0xFFFFFFFF
        t = imul32(s ^ (s >> 15), 1 | s) & 0xFFFFFFFF
        t = (t + (imul32(t ^ (t >> 7), 61 | t) & 0xFFFFFFFF)) & 0xFFFFFFFF
        t = (t ^ (t >> 14)) & 0xFFFFFFFF
        return t / 4294967296.0

    return rand


def euler_yxz_matrix(rx: float, ry: float, rz: float) -> np.ndarray:
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    ry_m = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float64)
    rx_m = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], dtype=np.float64)
    rz_m = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], dtype=np.float64)
    return ry_m @ rx_m @ rz_m


def build_box_face(u_axis, v_axis, w_axis, u_dir, v_dir, w_val, u_seg, v_seg):
    verts = []
    uvs = []
    tris = []
    for iy in range(v_seg + 1):
        v_frac = iy / v_seg
        v_coord = (v_frac - 0.5) * v_dir
        for ix in range(u_seg + 1):
            u_frac = ix / u_seg
            u_coord = (u_frac - 0.5) * u_dir
            p = [0.0, 0.0, 0.0]
            p[u_axis] = u_coord
            p[v_axis] = v_coord
            p[w_axis] = w_val
            verts.append(p)
            uvs.append([u_frac, 1.0 - v_frac])
    row = u_seg + 1
    for iy in range(v_seg):
        for ix in range(u_seg):
            a = ix + row * iy
            b = ix + row * (iy + 1)
            c = (ix + 1) + row * (iy + 1)
            d = (ix + 1) + row * iy
            tris.append((a, b, d))
            tris.append((b, c, d))
    return np.array(verts, dtype=np.float64), np.array(uvs, dtype=np.float64), tris


def build_fractured_slab(slab_index: int):
    # Matches Three.js BoxGeometry(1, 1, 1, 4, 2, 4) face winding
    faces = [
        build_box_face(2, 1, 0, -1, -1, 0.5, 4, 2),   # +x
        build_box_face(2, 1, 0, 1, -1, -0.5, 4, 2),   # -x
        build_box_face(0, 2, 1, 1, 1, 0.5, 4, 4),     # +y
        build_box_face(0, 2, 1, 1, -1, -0.5, 4, 4),   # -y
        build_box_face(0, 1, 2, 1, -1, 0.5, 4, 2),    # +z
        build_box_face(0, 1, 2, -1, -1, -0.5, 4, 2),  # -z
    ]
    all_v, all_uv, all_t = [], [], []
    offset = 0
    for v, uv, t in faces:
        all_v.append(v)
        all_uv.append(uv)
        all_t.extend([(a + offset, b + offset, c + offset) for a, b, c in t])
        offset += len(v)
    verts = np.vstack(all_v)
    uvs = np.vstack(all_uv)

    break_angles = [0.65, -0.78, 2.35, -2.15, 0.92]
    break_ang = break_angles[slab_index % len(break_angles)]
    b_cos, b_sin = math.cos(break_ang), math.sin(break_ang)
    break_ang2 = break_ang + 2.45
    b_cos2, b_sin2 = math.cos(break_ang2), math.sin(break_ang2)
    phase = slab_index * 2.17 + 0.8
    rot = (slab_index % 4) * (math.pi * 0.5)
    c_rot, s_rot = math.cos(rot), math.sin(rot)

    for i in range(len(verts)):
        x, y, z = float(verts[i, 0]), float(verts[i, 1]), float(verts[i, 2])
        proj1 = x * b_cos + z * b_sin
        if proj1 > 0.34:
            pull = (proj1 - 0.34) * 0.62
            x -= b_cos * pull
            z -= b_sin * pull
        proj2 = x * b_cos2 + z * b_sin2
        if proj2 > 0.42:
            pull2 = (proj2 - 0.42) * 0.48
            x -= b_cos2 * pull2
            z -= b_sin2 * pull2

        edge_factor = max(abs(x), abs(z)) * 2.0
        chip_x = (math.sin(z * 7.3 + y * 5.1 + phase) * 0.048 + math.cos(z * 14.1 - phase * 1.7) * 0.022) * edge_factor
        chip_z = (math.cos(x * 6.9 + y * 4.7 + phase * 1.3) * 0.048 + math.sin(x * 13.7 + phase) * 0.022) * edge_factor
        top_relief = (math.sin(x * 5.8 + z * 4.3 + phase) * 0.14 + math.cos(x * 11.4 - z * 9.2 + phase) * 0.065) * (1.0 if y > 0 else 0.35)
        rim_bevel = (-0.14 * (edge_factor - 0.82) / 0.18) if (y > 0 and edge_factor > 0.82) else 0.0
        verts[i] = [x + chip_x, y + top_relief + rim_bevel, z + chip_z]

        cu, cv = float(uvs[i, 0]) - 0.5, float(uvs[i, 1]) - 0.5
        ru = cu * c_rot - cv * s_rot + 0.5
        rv = cu * s_rot + cv * c_rot + 0.5
        uvs[i] = [(ru + slab_index * 0.19) % 1.0, (rv + slab_index * 0.27) % 1.0]

    normals = compute_vertex_normals(verts, all_t)
    return verts, normals, uvs, all_t


def build_dodecahedron(radius: float):
    t = (1.0 + math.sqrt(5.0)) / 2.0
    r = 1.0 / t
    raw = [
        (-1, -1, -1), (-1, -1, 1), (-1, 1, -1), (-1, 1, 1),
        (1, -1, -1), (1, -1, 1), (1, 1, -1), (1, 1, 1),
        (0, -r, -t), (0, -r, t), (0, r, -t), (0, r, t),
        (-r, -t, 0), (-r, t, 0), (r, -t, 0), (r, t, 0),
        (-t, 0, -r), (t, 0, -r), (-t, 0, r), (t, 0, r),
    ]
    verts = np.array(raw, dtype=np.float64)
    verts = verts / np.linalg.norm(verts, axis=1, keepdims=True) * radius
    tris = [
        (3, 11, 7), (3, 7, 15), (3, 15, 13),
        (7, 19, 17), (7, 17, 6), (7, 6, 15),
        (17, 4, 8), (17, 8, 10), (17, 10, 6),
        (8, 0, 16), (8, 16, 2), (8, 2, 10),
        (0, 12, 1), (0, 1, 18), (0, 18, 16),
        (6, 10, 2), (6, 2, 13), (6, 13, 15),
        (2, 16, 18), (2, 18, 3), (2, 3, 13),
        (18, 1, 9), (18, 9, 11), (18, 11, 3),
        (4, 14, 12), (4, 12, 0), (4, 0, 8),
        (11, 9, 5), (11, 5, 19), (11, 19, 7),
        (19, 5, 14), (19, 14, 4), (19, 4, 17),
        (1, 12, 14), (1, 14, 5), (1, 5, 9),
    ]
    normals = compute_vertex_normals(verts, tris)
    uvs = np.column_stack([
        (np.arctan2(verts[:, 2], verts[:, 0]) / (2.0 * math.pi)) + 0.5,
        (verts[:, 1] / (2.0 * radius)) + 0.5,
    ])
    return verts, normals, uvs, tris


def build_tetrahedron(radius: float):
    raw = [(1, 1, 1), (-1, -1, 1), (-1, 1, -1), (1, -1, -1)]
    verts = np.array(raw, dtype=np.float64)
    verts = verts / np.linalg.norm(verts, axis=1, keepdims=True) * radius
    tris = [(2, 1, 0), (0, 3, 2), (1, 3, 0), (2, 3, 1)]
    normals = compute_vertex_normals(verts, tris)
    uvs = np.array([[0.2, 0.2], [0.8, 0.2], [0.5, 0.8], [0.5, 0.5]], dtype=np.float64)
    return verts, normals, uvs, tris


def compute_vertex_normals(verts: np.ndarray, tris: list[tuple[int, int, int]]) -> np.ndarray:
    normals = np.zeros_like(verts)
    for a, b, c in tris:
        e1 = verts[b] - verts[a]
        e2 = verts[c] - verts[a]
        fn = np.cross(e1, e2)
        normals[a] += fn
        normals[b] += fn
        normals[c] += fn
    lens = np.linalg.norm(normals, axis=1, keepdims=True)
    lens[lens < 1e-12] = 1.0
    return normals / lens


def write_glb(path: Path, positions: np.ndarray, normals: np.ndarray | None, uvs: np.ndarray, colors_rgba_u8: np.ndarray, indices: np.ndarray, mesh_name: str, uv_u16: bool = False):
    pos_b = positions.astype("<f4").tobytes()
    if uv_u16:
        uv_b = np.clip(np.round(uvs * 65535.0), 0, 65535).astype("<u2").tobytes()
        uv_acc_base = {"componentType": 5123, "normalized": True, "count": len(uvs), "type": "VEC2"}
    else:
        uv_b = uvs.astype("<f4").tobytes()
        uv_acc_base = {"componentType": 5126, "count": len(uvs), "type": "VEC2"}
    col_b = colors_rgba_u8.astype(np.uint8).tobytes()
    idx_b = indices.astype("<u2").tobytes()

    chunks = []
    views = []
    accessors = []
    attrs = {}
    offset = 0

    def add_view(data: bytes, target: int, acc: dict) -> int:
        nonlocal offset
        pad = (4 - (len(data) % 4)) % 4
        vi = len(views)
        views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(data), "target": target})
        chunks.append(data + b"\x00" * pad)
        offset += len(data) + pad
        ai = len(accessors)
        accessors.append({"bufferView": vi, **acc})
        return ai

    pmin = positions.min(axis=0).astype(float).tolist()
    pmax = positions.max(axis=0).astype(float).tolist()
    attrs["POSITION"] = add_view(pos_b, 34962, {"componentType": 5126, "count": len(positions), "type": "VEC3", "min": pmin, "max": pmax})
    if normals is not None:
        attrs["NORMAL"] = add_view(normals.astype("<f4").tobytes(), 34962, {"componentType": 5126, "count": len(normals), "type": "VEC3"})
    attrs["TEXCOORD_0"] = add_view(uv_b, 34962, uv_acc_base)
    attrs["COLOR_0"] = add_view(col_b, 34962, {"componentType": 5121, "normalized": True, "count": len(colors_rgba_u8), "type": "VEC4"})
    idx_ai = add_view(idx_b, 34963, {"componentType": 5123, "count": len(indices), "type": "SCALAR"})

    bin_blob = b"".join(chunks)

    gltf = {
        "asset": {"version": "2.0", "generator": "Desert-Tomb-Expedition build_collapse_flagstones_and_ceiling.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": mesh_name}],
        "meshes": [
            {
                "name": mesh_name,
                "primitives": [
                    {
                        "attributes": attrs,
                        "indices": idx_ai,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": views,
        "accessors": accessors,
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * json_pad

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    c0 = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    c1 = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    path.write_bytes(header + c0 + c1)
    return path.stat().st_size


def generate_flagstones_glb():
    specs = [
        [-1.44, -2.756, -102.62, 1.08, 0.155, 0.82, 0.11, 0.34, -0.09],
        [-0.06, -2.762, -102.48, 1.18, 0.145, 0.78, -0.09, -0.22, 0.08],
        [1.46, -2.754, -102.52, 1.04, 0.160, 0.80, 0.10, 0.42, -0.11],
        [-0.78, -2.760, -101.48, 0.98, 0.140, 0.76, -0.08, -0.35, 0.09],
        [0.86, -2.758, -101.38, 0.96, 0.145, 0.78, 0.09, 0.28, -0.10],
        [-2.05, -2.705, -102.2, 0.24, 0.18, 0.20, 0.42, 0.85, -0.36],
        [-0.74, -2.710, -102.9, 0.20, 0.15, 0.18, -0.38, 1.25, 0.32],
        [0.68, -2.708, -102.8, 0.22, 0.16, 0.19, 0.35, -0.90, 0.28],
        [2.08, -2.700, -101.9, 0.26, 0.18, 0.22, -0.44, 0.55, -0.34],
        [0.22, -2.712, -101.8, 0.18, 0.14, 0.17, 0.30, -1.35, -0.28],
    ]
    rand = make_mulberry32(0x51A7C3D9)
    for g in range(64):
        if g < 40:
            parent = specs[g % 5]
            ang = rand() * math.pi * 2.0
            rad = 0.50 + rand() * 0.46
            gx = parent[0] + math.cos(ang) * rad * (parent[3] * 0.64)
            gz = parent[2] + math.sin(ang) * rad * (parent[5] * 0.66)
        else:
            gx = -2.95 + rand() * 5.90
            gz = -103.50 + rand() * 3.25
        sx = 0.040 + rand() * 0.115
        sy = 0.025 + rand() * 0.058
        sz = 0.036 + rand() * 0.105
        gy = -2.742 + sy * 0.32
        specs.append([gx, gy, gz, sx, sy, sz, (rand() - 0.5) * 1.2, rand() * math.pi * 2.0, (rand() - 0.5) * 1.2])

    all_pos, all_nrm, all_uv, all_col, all_idx = [], [], [], [], []
    base_idx = 0
    for i, (x, y, z, sx, sy, sz, rx, ry, rz) in enumerate(specs):
        if i < 5:
            lv, ln, luv, ltris = build_fractured_slab(i)
        elif i < 10:
            lv, ln, luv, ltris = build_dodecahedron(0.55)
        else:
            lv, ln, luv, ltris = build_tetrahedron(0.65)

        rot = euler_yxz_matrix(rx, ry, rz)
        scale = np.array([sx, sy, sz], dtype=np.float64)
        m3 = rot * scale[None, :]
        n_mat = np.linalg.inv(m3).T

        wv = (lv @ m3.T) + np.array([x, y, z])
        wn = ln @ n_mat.T
        wn_len = np.linalg.norm(wn, axis=1, keepdims=True)
        wn_len[wn_len < 1e-12] = 1.0
        wn = wn / wn_len

        cols = np.zeros((len(lv), 4), dtype=np.uint8)
        for k in range(len(lv)):
            lx, ly, lz = float(lv[k, 0]), float(lv[k, 1]), float(lv[k, 2])
            vx, vy, vz = float(wv[k, 0]), float(wv[k, 1]), float(wv[k, 2])
            ny = float(wn[k, 1])
            if i < 5:
                height01 = max(0.0, min(1.0, (vy - (-2.80)) / 0.19))
                up_mask = max(0.0, min(1.0, (ny + 0.25) / 1.15))
                rim_edge = max(0.0, min(1.0, (max(abs(lx), abs(lz)) * 2.0 - 0.54) / 0.46))
                top_bevel_mask = (rim_edge * max(0.0, min(1.0, (ny + 0.35) / 1.10))) if ly > -0.04 else 0.0
                outer_face_mask = rim_edge * max(0.0, min(1.0, 1.0 - abs(ny - 0.12) * 1.15))
                sand_grain = 0.80 + 0.20 * math.sin(vx * 18.7 + vz * 16.3 + i * 2.1)
                rim_drift = 0.65 + 0.35 * math.cos(vx * 27.3 - vz * 23.1 + i * 1.7)
                bevel_weight = 0.50 if i == 0 else (0.46 if i == 2 else (0.44 if i == 1 else 0.22))
                outer_rim_dust = outer_face_mask * (0.48 if i <= 2 else 0.26) * rim_drift * (1.0 - height01 * 0.45)
                bevel_dust = top_bevel_mask * bevel_weight * sand_grain + outer_rim_dust
                under_floor = 0.66 if i == 0 else (0.64 if i in (1, 2) else 0.56)
                under_ao = under_floor if ly < -0.15 else (0.70 + 0.34 * up_mask * (0.45 + 0.55 * height01))
                sand_bank = min(0.84, (1.0 - height01) * max(0.0, min(1.0, ny + 0.52)) * 0.64 + bevel_dust)
                cr = min(FLAGSTONE_COLOR_SCALE, under_ao * (1.0 - sand_bank) + 1.12 * sand_bank)
                cg = min(1.10, under_ao * (0.97 - sand_bank * 0.95) + 0.93 * sand_bank)
                cb = min(1.05, under_ao * (0.93 - sand_bank * 0.91) + 0.64 * sand_bank)
            else:
                chip_ao = 0.72 + 0.30 * max(0.0, ny)
                cr, cg, cb = chip_ao, chip_ao * 0.96, chip_ao * 0.90
            cols[k] = [
                int(round(max(0.0, min(1.0, cr / FLAGSTONE_COLOR_SCALE)) * 255)),
                int(round(max(0.0, min(1.0, cg / FLAGSTONE_COLOR_SCALE)) * 255)),
                int(round(max(0.0, min(1.0, cb / FLAGSTONE_COLOR_SCALE)) * 255)),
                255,
            ]

        all_pos.append(wv)
        all_nrm.append(wn)
        all_uv.append(luv)
        all_col.append(cols)
        for a, b, c in ltris:
            all_idx.extend([base_idx + a, base_idx + b, base_idx + c])
        base_idx += len(lv)

    pos = np.vstack(all_pos)
    nrm = np.vstack(all_nrm)
    uv = np.vstack(all_uv)
    col = np.vstack(all_col)
    idx = np.array(all_idx, dtype=np.uint16)
    size = write_glb(OUT_DIR / "collapse_flagstones.glb", pos, None, uv, col, idx, "escape_foreground_flagstones", uv_u16=True)
    print(f"collapse_flagstones.glb: {size} B ({len(pos)} verts, {len(idx)//3} tris)")


def generate_ceiling_depth_glb():
    quads = [
        ([-1.98, 2.94, -104.2], [1.98, 2.94, -104.2], [1.98, 2.94, -76.0], [-1.98, 2.94, -76.0], 0.01, 0.49, 4.0, [0.88, 0.82, 0.78], [0.46, 0.42, 0.40], [0.0, -1.0, 0.0]),
        ([-4.15, 1.98, -104.2], [-1.98, 1.98, -104.2], [-1.98, 1.98, -78.0], [-4.15, 1.98, -78.0], 0.52, 0.98, 3.5, [0.92, 0.72, 0.46], [0.42, 0.32, 0.22], [0.0, -1.0, 0.0]),
        ([1.98, 1.98, -104.2], [4.15, 1.98, -104.2], [4.15, 1.98, -78.0], [1.98, 1.98, -78.0], 0.52, 0.98, 3.5, [0.90, 0.70, 0.44], [0.42, 0.32, 0.22], [0.0, -1.0, 0.0]),
        ([-1.97, 2.00, -104.2], [-1.97, 2.94, -104.2], [-1.97, 2.94, -78.0], [-1.97, 2.00, -78.0], 0.52, 0.98, 3.5, [0.78, 0.60, 0.38], [0.36, 0.28, 0.18], [1.0, 0.0, 0.0]),
        ([1.97, 2.00, -104.2], [1.97, 2.94, -104.2], [1.97, 2.94, -78.0], [1.97, 2.00, -78.0], 0.52, 0.98, 3.5, [0.78, 0.60, 0.38], [0.36, 0.28, 0.18], [-1.0, 0.0, 0.0]),
    ]
    pos, nrm, uv, col, idx = [], [], [], [], []
    vo = 0
    for p0, p1, p2, p3, u0, u1, v1, cn, cf, nm in quads:
        pos.extend([p0, p1, p2, p3])
        nrm.extend([nm, nm, nm, nm])
        uv.extend([[u0, 0.0], [u1, 0.0], [u1, v1], [u0, v1]])
        col.extend([
            [int(round(cn[0] * 255)), int(round(cn[1] * 255)), int(round(cn[2] * 255)), 255],
            [int(round(cn[0] * 255)), int(round(cn[1] * 255)), int(round(cn[2] * 255)), 255],
            [int(round(cf[0] * 255)), int(round(cf[1] * 255)), int(round(cf[2] * 255)), 255],
            [int(round(cf[0] * 255)), int(round(cf[1] * 255)), int(round(cf[2] * 255)), 255],
        ])
        idx.extend([vo, vo + 1, vo + 2, vo, vo + 2, vo + 3])
        vo += 4

    size = write_glb(
        OUT_DIR / "collapse_ceiling_depth.glb",
        np.array(pos, dtype=np.float64),
        np.array(nrm, dtype=np.float64),
        np.array(uv, dtype=np.float64),
        np.array(col, dtype=np.uint8),
        np.array(idx, dtype=np.uint16),
        "escape_ceiling_collapse_depth",
    )
    print(f"collapse_ceiling_depth.glb: {size} B ({len(pos)} verts, {len(idx)//3} tris)")


def alpha_blend_radial(arr: np.ndarray, cx: float, cy: float, radius: float, stops: list[tuple[float, tuple[float, float, float, float]]]):
    h, w, _ = arr.shape
    x0 = max(0, int(math.floor(cx - radius)))
    x1 = min(w, int(math.ceil(cx + radius)) + 1)
    y0 = max(0, int(math.floor(cy - radius)))
    y1 = min(h, int(math.ceil(cy + radius)) + 1)
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d = np.hypot(xx + 0.5 - cx, yy + 0.5 - cy) / max(radius, 1e-6)
    mask = d <= 1.0
    if not np.any(mask):
        return
    d_m = d[mask]
    sr = np.zeros_like(d_m)
    sg = np.zeros_like(d_m)
    sb = np.zeros_like(d_m)
    sa = np.zeros_like(d_m)
    for k in range(len(stops) - 1):
        t0, c0 = stops[k]
        t1, c1 = stops[k + 1]
        seg = (d_m >= t0) & (d_m <= t1) if k == len(stops) - 2 else (d_m >= t0) & (d_m < t1)
        if np.any(seg):
            u = (d_m[seg] - t0) / max(t1 - t0, 1e-6)
            sr[seg] = c0[0] + (c1[0] - c0[0]) * u
            sg[seg] = c0[1] + (c1[1] - c0[1]) * u
            sb[seg] = c0[2] + (c1[2] - c0[2]) * u
            sa[seg] = c0[3] + (c1[3] - c0[3]) * u
    patch = arr[y0:y1, x0:x1]
    dst = patch[mask]
    inv = 1.0 - sa
    dst[:, 0] = sr * sa + dst[:, 0] * inv
    dst[:, 1] = sg * sa + dst[:, 1] * inv
    dst[:, 2] = sb * sa + dst[:, 2] * inv
    dst[:, 3] = np.clip(dst[:, 3] + sa * (255.0 - dst[:, 3]), 0.0, 255.0)
    patch[mask] = dst


def generate_flagstone_albedo():
    size = 256
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float64)
    nx = xx / size
    ny = yy / size
    wave = np.sin(xx * 0.045 + yy * 0.025) * 11.0 + np.cos(xx * 0.022 - yy * 0.058) * 9.0 + np.sin((xx - yy) * 0.085) * 6.5
    hsh = np.sin(xx * 12.9898 + yy * 78.233) * 43758.5453
    noise = (hsh - np.floor(hsh)) - 0.5
    fine = noise * 24.0
    pit = np.where(noise < -0.40, -32.0, np.where(noise > 0.45, 15.0, 0.0))
    grad = (0.5 - nx) * 5.0 + (0.5 - ny) * 5.0
    strata = np.sin(ny * 28.0 + np.sin(nx * 9.5) * 1.4) * 9.5
    delta = wave + fine + pit + grad + strata

    arr = np.zeros((size, size, 4), dtype=np.float64)
    arr[:, :, 0] = np.clip(158.0 + delta * 1.05, 0, 255)
    arr[:, :, 1] = np.clip(136.0 + delta * 0.96, 0, 255)
    arr[:, :, 2] = np.clip(104.0 + delta * 0.82, 0, 255)
    arr[:, :, 3] = 255.0

    img = Image.fromarray(np.round(arr).astype(np.uint8), "RGBA")
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    def draw_seam(pts, width, alpha):
        draw.line(pts, fill=(54, 38, 24, int(round(alpha * 0.56 * 255))), width=max(1, int(round(width * 2.6))))
        draw.line([(px + 1.6, py + 1.6) for px, py in pts], fill=(242, 218, 174, int(round(alpha * 0.68 * 255))), width=max(1, int(round(width * 1.15))))
        draw.line([(px - 1.2, py - 1.2) for px, py in pts], fill=(226, 200, 156, int(round(alpha * 0.34 * 255))), width=max(1, int(round(width * 2.1))))
        draw.line(pts, fill=(38, 26, 15, int(round(min(0.82, alpha * 1.35) * 255))), width=max(1, int(round(width * 1.2))))

    draw_seam([(18, 42), (74, 88), (136, 118), (198, 168), (240, 212)], 1.7, 0.62)
    draw_seam([(136, 118), (112, 168), (88, 224)], 1.4, 0.54)
    draw_seam([(192, 26), (166, 68), (148, 98)], 1.25, 0.48)
    draw_seam([(74, 88), (52, 134), (30, 178)], 1.2, 0.46)
    draw_seam([(198, 168), (218, 138), (238, 118)], 1.1, 0.44)
    img = Image.alpha_composite(img, overlay)

    arr = np.array(img, dtype=np.float64)
    rand = make_mulberry32(0x9B3E1741)
    for _ in range(16):
        cx, cy = rand() * size, rand() * size
        rad = 20.0 + rand() * 38.0
        a0 = 0.24 + rand() * 0.22
        a1 = 0.10 + rand() * 0.10
        alpha_blend_radial(arr, cx, cy, rad, [(0.0, (198, 182, 152, a0)), (0.6, (176, 160, 132, a1)), (1.0, (164, 148, 122, 0.0))])

    img = Image.fromarray(np.clip(np.round(arr), 0, 255).astype(np.uint8), "RGBA")
    specks = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(specks)
    for _ in range(180):
        gx, gy = rand() * size, rand() * size
        gr = 0.8 + rand() * 2.0
        dark = rand() < 0.54
        al = int(round((0.22 + rand() * 0.24) * 255))
        fill = (82, 70, 56, al) if dark else (222, 208, 182, al)
        sd.rectangle([gx, gy, gx + gr, gy + gr], fill=fill)
    img = Image.alpha_composite(img, specks).convert("RGB")
    out = MAPS_DIR / "collapse_flagstones_albedo.webp"
    img.save(out, "WEBP", quality=70, method=6)
    print(f"collapse_flagstones_albedo.webp: {out.stat().st_size} B (256x256 RGB)")


def generate_ceiling_depth_albedo():
    size = 256
    half = size // 2
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float64)
    mottle = np.sin(xx * 0.055 + yy * 0.032) * 7.0 + np.cos(xx * 0.028 - yy * 0.064) * 6.0
    hsh = np.sin(xx * 12.9898 + yy * 78.233) * 43758.5453
    grit = ((hsh - np.floor(hsh)) - 0.5) * 14.0

    arr = np.zeros((size, size, 4), dtype=np.float64)
    # Left half: starry indigo ceiling vault
    nx = xx[:, :half] / half
    edge_u = np.abs(nx - 0.5) * 2.0
    torch_wash = np.power(edge_u, 1.65)
    arr[:, :half, 0] = np.clip(34.0 + torch_wash * 64.0 + mottle[:, :half] + grit[:, :half], 0, 255)
    arr[:, :half, 1] = np.clip(46.0 + torch_wash * 36.0 + mottle[:, :half] * 0.88 + grit[:, :half] * 0.85, 0, 255)
    arr[:, :half, 2] = np.clip(84.0 - torch_wash * 24.0 + mottle[:, :half] * 0.80 + grit[:, :half] * 0.75, 0, 255)
    arr[:, :half, 3] = 224.0

    # Right half: carved warm sandstone beam underside
    bx = (xx[:, half:] - half) / half
    molding = np.where((np.abs(bx - 0.14) < 0.04) | (np.abs(bx - 0.86) < 0.04), -22.0, 0.0)
    seam = np.where((yy[:, half:] % 64) < 2, -18.0, 0.0)
    arr[:, half:, 0] = np.clip(104.0 + mottle[:, half:] * 1.1 + grit[:, half:] + molding + seam, 0, 255)
    arr[:, half:, 1] = np.clip(74.0 + mottle[:, half:] * 0.9 + grit[:, half:] * 0.85 + molding * 0.85 + seam * 0.8, 0, 255)
    arr[:, half:, 2] = np.clip(46.0 + mottle[:, half:] * 0.7 + grit[:, half:] * 0.7 + molding * 0.7 + seam * 0.7, 0, 255)
    arr[:, half:, 3] = 216.0

    # Stars on left half
    left = arr[:, :half].copy()
    star_overlay = Image.new("RGBA", (half, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(star_overlay)
    for row in range(8):
        cy = 16.0 + row * 32.0
        x_off = (row % 2) * 14.0
        for col in range(5):
            cx = 12.0 + col * 26.0 + x_off
            if cx > half - 6:
                continue
            if math.hypot(cx - 42, cy - 86) < 22 or math.hypot(cx - 88, cy - 182) < 20:
                continue
            alpha = min(0.76, 0.48 + ((row * 7 + col * 11) % 5) * 0.06)
            outer_r = 4.6
            inner_r = outer_r * 0.42
            alpha_blend_radial(left, cx, cy, outer_r * 1.8, [(0.0, (255, 212, 126, alpha * 0.36)), (1.0, (255, 190, 90, 0.0))])
            pts = []
            for k in range(10):
                r = outer_r if k % 2 == 0 else inner_r
                a = -math.pi / 2.0 + (k * math.pi) / 5.0
                pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
            sd.polygon(pts, fill=(238, 194, 102, int(round(alpha * 255))))

    # Breaches on left half
    for cx, cy, rx, ry in [(42.0, 86.0, 19.0, 23.0), (88.0, 182.0, 17.0, 21.0)]:
        max_r = max(rx, ry)
        alpha_blend_radial(left, cx, cy, max_r * 1.65, [
            (0.0, (255, 224, 152, 0.52)),
            (0.45 / 1.65, (255, 224, 152, 0.52)),
            (0.55, (232, 168, 86, 0.24)),
            (1.0, (232, 168, 86, 0.0)),
        ])

    left_img = Image.alpha_composite(
        Image.fromarray(np.clip(np.round(left), 0, 255).astype(np.uint8), "RGBA"),
        star_overlay,
    )

    breach_overlay = Image.new("RGBA", (half, size), (0, 0, 0, 0))
    bd = ImageDraw.Draw(breach_overlay)
    for cx, cy, rx, ry in [(42.0, 86.0, 19.0, 23.0), (88.0, 182.0, 17.0, 21.0)]:
        def jagged(scale: float):
            pts = []
            for i in range(13):
                a = (i / 13.0) * math.pi * 2.0
                jag = 0.78 + ((i * 37 + int(round(cx))) % 7) * 0.068
                pts.append((cx + math.cos(a) * rx * scale * jag, cy + math.sin(a) * ry * scale * jag))
            return pts

        bd.polygon(jagged(1.12), fill=(22, 15, 10, int(round(0.88 * 255))))
        bd.polygon(jagged(0.96), fill=(228, 192, 138, int(round(0.96 * 255))))
        bd.polygon(jagged(0.82), fill=(255, 232, 168, int(round(0.96 * 255))))
        bd.polygon(jagged(0.48), fill=(255, 252, 236, 255))

    cracks = [
        [(42, 86), (24, 58), (8, 42)],
        [(42, 86), (64, 108), (86, 122)],
        [(42, 86), (56, 54), (74, 34)],
        [(88, 182), (108, 156), (122, 140)],
        [(88, 182), (68, 214), (54, 240)],
        [(88, 182), (60, 168), (38, 152)],
    ]
    for seg in cracks:
        bd.line(seg, fill=(18, 12, 8, int(round(0.78 * 255))), width=2)
    left_img = Image.alpha_composite(left_img, breach_overlay)

    right_img = Image.fromarray(np.clip(np.round(arr[:, half:]), 0, 255).astype(np.uint8), "RGBA")
    r_ov = Image.new("RGBA", (half, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(r_ov)
    rd.line([(18, 42), (56, 78), (104, 96)], fill=(34, 22, 12, 128), width=2)
    rd.line([(84, 148), (48, 186), (22, 228)], fill=(34, 22, 12, 128), width=2)
    right_img = Image.alpha_composite(right_img, r_ov)

    full = Image.new("RGBA", (size, size))
    full.paste(left_img, (0, 0))
    full.paste(right_img, (half, 0))
    out = MAPS_DIR / "collapse_ceiling_depth_albedo.webp"
    full.save(out, "WEBP", quality=74, method=6)
    print(f"collapse_ceiling_depth_albedo.webp: {out.stat().st_size} B (256x256 RGBA)")


if __name__ == "__main__":
    generate_flagstones_glb()
    generate_ceiling_depth_glb()
    generate_flagstone_albedo()
    generate_ceiling_depth_albedo()
