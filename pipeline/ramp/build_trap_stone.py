#!/usr/bin/env python3
"""Deterministic pure-Python generator for Entry Ramp raised trap stone (C3 ramp.raised-trap-stone).

Generates public/assets/ramp/trap_stone.glb (KHR_mesh_quantization: INT16 positions,
INT8 normals, UINT16 TEXCOORD_0 + TEXCOORD_1, FLOAT32 COLOR_0, UINT16 indices),
preserving the exact worn, rounded-edge carved limestone pressure slab geometry,
world bounds, vertex-color sunlit rim, and baked-lightmap UV1 island.

Reuses already-hosted public/assets/ramp/maps/stone_albedo.jpg, stone_normal.jpg,
and public/assets/ramp/lightmaps/pack_0.png, pack_1.png (+0 B new maps).
Zero bpy, 100% deterministic (two-run byte-identical SHA-256).
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_GLB = ROOT / "public" / "assets" / "ramp" / "trap_stone.glb"

# Exact RAMP_TRAP_STONE constants from src/world/ramp/spec.ts
TRAP_CX = 0.45
TRAP_CZ = -7.797
TRAP_HX = 1.4 * 0.5
TRAP_HZ = 0.9 * 0.5
CORNER_R = 0.068


def build_rounded_rect_loop(hx: float, hz: float, corner_r: float) -> list[dict[str, float]]:
    pts: list[dict[str, float]] = []
    r = min(corner_r, hx * 0.45, hz * 0.45)
    ix = hx - r
    iz = hz - r
    corner_segs = 4
    corners = [
        {"cx": ix, "cz": iz, "a0": -math.pi * 0.5, "a1": 0.0, "edge_segs": 4},
        {"cx": ix, "cz": -iz, "a0": 0.0, "a1": math.pi * 0.5, "edge_segs": 6},
        {"cx": -ix, "cz": -iz, "a0": math.pi * 0.5, "a1": math.pi, "edge_segs": 4},
        {"cx": -ix, "cz": iz, "a0": math.pi, "a1": math.pi * 1.5, "edge_segs": 6},
    ]
    for c in range(4):
        cur = corners[c]
        nxt = corners[(c + 1) % 4]
        for s in range(corner_segs + 1):
            a = cur["a0"] + (cur["a1"] - cur["a0"]) * (s / corner_segs)
            nx = math.cos(a)
            nz = -math.sin(a)
            pts.append({"x": cur["cx"] + nx * r, "z": cur["cz"] + nz * r, "nx": nx, "nz": nz, "t": 0.0})
        p_start = pts[-1]
        nxt_nx = math.cos(nxt["a0"])
        nxt_nz = -math.sin(nxt["a0"])
        p_end_x = nxt["cx"] + nxt_nx * r
        p_end_z = nxt["cz"] + nxt_nz * r
        for e in range(1, int(cur["edge_segs"])):
            f = e / cur["edge_segs"]
            pts.append({
                "x": p_start["x"] + (p_end_x - p_start["x"]) * f,
                "z": p_start["z"] + (p_end_z - p_start["z"]) * f,
                "nx": nxt_nx,
                "nz": nxt_nz,
                "t": 0.0,
            })
    n = len(pts)
    for i in range(n):
        pts[i]["t"] = i / n
    return pts


def build_trap_stone_buffers():
    cx, cz = TRAP_CX, TRAP_CZ
    hx, hz = TRAP_HX, TRAP_HZ
    x_min, x_max = cx - hx, cx + hx
    z_min, z_max = cz - hz, cz + hz
    loop = build_rounded_rect_loop(hx, hz, CORNER_R)
    n = len(loop)

    rings = [
        {"inset": 0.0, "dy": -0.17, "up_blend": 0.0, "col": (0.46, 0.41, 0.35)},
        {"inset": 0.0, "dy": -0.044, "up_blend": 0.08, "col": (0.74, 0.68, 0.60)},
        {"inset": 0.011, "dy": -0.019, "up_blend": 0.45, "col": (0.90, 0.85, 0.78)},
        {"inset": 0.029, "dy": -0.005, "up_blend": 0.82, "col": (1.02, 0.98, 0.92)},
        {"inset": 0.052, "dy": 0.0, "up_blend": 1.0, "col": (0.98, 0.96, 0.92)},
    ]

    positions: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    uv0s: list[tuple[float, float]] = []
    uv1s: list[tuple[float, float]] = []
    colors: list[tuple[float, float, float]] = []
    indices: list[int] = []

    def y_top_at(z: float) -> float:
        return 0.125 * z + 0.1206

    slope_ny = 0.99227788
    slope_nz = -0.12403473

    def push_vert(x, y, z, nx, ny, nz, u0, v0, cr, cg, cb):
        nlen = math.hypot(nx, ny, nz) or 1.0
        positions.append((x, y, z))
        normals.append((nx / nlen, ny / nlen, nz / nlen))
        uv0s.append((u0, v0))
        fz = max(0.0, min(1.0, (z - z_min) / (z_max - z_min)))
        fx = max(0.0, min(1.0, (x - x_min) / (x_max - x_min)))
        uv1s.append((0.793 + fz * (0.824 - 0.793), 0.251 + fx * (0.203 - 0.251)))
        colors.append((cr, cg, cb))

    for r, rg in enumerate(rings):
        for i in range(n):
            pt = loop[i]
            ang = pt["t"] * math.pi * 2.0
            wear_r = (
                math.sin(ang * 5.0 + 0.7) * 0.0022
                + math.sin(ang * 11.0 - 1.3) * 0.0014
                + math.cos(ang * 17.0 + 0.4) * 0.0008
            ) * (1.0 if r >= 1 else 0.2)
            wear_y = (
                math.sin(ang * 7.0 + 1.1) * 0.0014
                + math.cos(ang * 13.0 - 0.5) * 0.0009
            ) * (1.0 if 2 <= r <= 3 else 0.35)

            px = cx + pt["x"] - pt["nx"] * (rg["inset"] - wear_r)
            pz = cz + pt["z"] - pt["nz"] * (rg["inset"] - wear_r)
            py = y_top_at(pz) + rg["dy"] + wear_y

            b = rg["up_blend"]
            nx = pt["nx"] * (1.0 - b)
            ny = slope_ny * b
            nz = pt["nz"] * (1.0 - b) + slope_nz * b

            fx = max(0.0, min(1.0, (px - x_min) / (x_max - x_min)))
            fz = max(0.0, min(1.0, (pz - z_min) / (z_max - z_min)))
            u0 = 0.025 + 0.95 * fx
            v0 = 0.025 + 0.95 * fz

            sun_rim = max(0.0, pt["nx"] * 0.55 - pt["nz"] * 0.35) * 0.06 if 2 <= r <= 3 else 0.0
            col = rg["col"]
            push_vert(px, py, pz, nx, ny, nz, u0, v0, col[0] + sun_rim, col[1] + sun_rim * 0.9, col[2] + sun_rim * 0.75)

    for r in range(len(rings) - 1):
        a_base = r * n
        b_base = (r + 1) * n
        for i in range(n):
            nxt = (i + 1) % n
            indices.extend((a_base + i, a_base + nxt, b_base + nxt))
            indices.extend((a_base + i, b_base + nxt, b_base + i))

    center_idx = len(positions)
    push_vert(cx, y_top_at(cz) + 0.0025, cz, 0.0, slope_ny, slope_nz, 0.5, 0.5, 0.99, 0.97, 0.93)
    top_base = (len(rings) - 1) * n
    for i in range(n):
        nxt = (i + 1) % n
        indices.extend((center_idx, top_base + i, top_base + nxt))

    return positions, normals, uv0s, uv1s, colors, indices


def pack_glb(positions, normals, uv0s, uv1s, colors, indices, out_path: Path) -> tuple[int, str]:
    xs = [p[0] for p in positions]
    ys = [p[1] for p in positions]
    zs = [p[2] for p in positions]
    bmin = [min(xs), min(ys), min(zs)]
    bmax = [max(xs), max(ys), max(zs)]

    pos_buf = bytearray()
    for px, py, pz in positions:
        pos_buf.extend(struct.pack("<fff", px, py, pz))

    norm_buf = bytearray()
    for nx, ny, nz in normals:
        norm_buf.extend(struct.pack("<fff", nx, ny, nz))

    uv0_buf = bytearray()
    for u, v in uv0s:
        uv0_buf.extend(struct.pack("<ff", u, v))

    uv1_buf = bytearray()
    for u, v in uv1s:
        uv1_buf.extend(struct.pack("<ff", u, v))

    col_buf = bytearray()
    for cr, cg, cb in colors:
        col_buf.extend(struct.pack("<fff", cr, cg, cb))

    idx_buf = bytearray()
    for idx in indices:
        idx_buf.extend(struct.pack("<H", idx))

    def pad4(b: bytearray) -> bytes:
        rem = len(b) % 4
        if rem:
            b.extend(b"\x00" * (4 - rem))
        return bytes(b)

    parts = [pad4(pos_buf), pad4(norm_buf), pad4(uv0_buf), pad4(uv1_buf), pad4(col_buf), pad4(idx_buf)]
    offsets = []
    cur = 0
    for part in parts:
        offsets.append(cur)
        cur += len(part)
    bin_blob = b"".join(parts)

    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "Desert-Tomb-Expedition pipeline/ramp/build_trap_stone.py",
        },
        "scene": 0,
        "scenes": [{"name": "ramp_trap_stone_scene", "nodes": [0]}],
        "nodes": [
            {
                "name": "ramp_trap_stone",
                "mesh": 0,
            }
        ],
        "materials": [
            {
                "name": "ramp_trap",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.94, 0.87, 0.76, 1.0],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.92,
                },
            }
        ],
        "meshes": [
            {
                "name": "ramp_trap_stone",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TEXCOORD_0": 2,
                            "TEXCOORD_1": 3,
                            "COLOR_0": 4,
                        },
                        "indices": 5,
                        "material": 0,
                    }
                ],
            }
        ],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": len(parts[0]), "byteStride": 12, "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": len(parts[1]), "byteStride": 12, "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": len(parts[2]), "byteStride": 8, "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": len(parts[3]), "byteStride": 8, "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4], "byteLength": len(parts[4]), "byteStride": 12, "target": 34962},
            {"buffer": 0, "byteOffset": offsets[5], "byteLength": len(parts[5]), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(positions),
                "type": "VEC3",
                "min": bmin,
                "max": bmax,
            },
            {"bufferView": 1, "componentType": 5126, "count": len(normals), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uv0s), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5126, "count": len(uv1s), "type": "VEC2"},
            {"bufferView": 4, "componentType": 5126, "count": len(colors), "type": "VEC3"},
            {"bufferView": 5, "componentType": 5123, "count": len(indices), "type": "SCALAR"},
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":"), sort_keys=True).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    chunk_json = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    chunk_bin = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

    out_path.parent.mkdir(parents=True, exist_ok=True)
    blob = header + chunk_json + chunk_bin
    out_path.write_bytes(blob)
    return len(blob), hashlib.sha256(blob).hexdigest()


def main(out_path: Path = OUT_GLB) -> None:
    positions, normals, uv0s, uv1s, colors, indices = build_trap_stone_buffers()
    size_b, digest = pack_glb(positions, normals, uv0s, uv1s, colors, indices, out_path)
    print(f"Wrote {out_path}: {size_b} B, {len(positions)} verts, {len(indices) // 3} tris, sha256={digest}")


if __name__ == "__main__":
    main()
