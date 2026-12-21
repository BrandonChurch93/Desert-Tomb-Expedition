#!/usr/bin/env python3
"""Deterministic builder for Area 6 Key Room ceiling slab monolith dress (`keyroom.slab-monolith-dress`).

Outputs:
  - public/assets/keyroom/slab_monolith_dress.glb (mesh: keyroom_slab_monolith_dress)
  - public/assets/keyroom/slab_monolith_albedo.webp (512x512 chiseled sandstone albedo)
  - public/assets/keyroom/slab_monolith_normal.webp (512x512 tangent-space normal map)
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "keyroom"


def fract(x: float) -> float:
    return x - math.floor(x)


def build_box_mesh(
    w: float,
    h: float,
    d: float,
    sx: int,
    sy: int,
    sz: int,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    positions: List[Tuple[float, float, float]] = []
    uvs: List[Tuple[float, float]] = []
    indices: List[int] = []

    def add_plane(
        u_idx: int,
        v_idx: int,
        w_idx: int,
        udir: float,
        vdir: float,
        width: float,
        height: float,
        depth: float,
        grid_x: int,
        grid_y: int,
    ) -> None:
        base = len(positions)
        seg_w = width / grid_x
        seg_h = height / grid_y
        hw = width * 0.5
        hh = height * 0.5
        hd = depth * 0.5
        gx1 = grid_x + 1
        for iy in range(grid_y + 1):
            y = iy * seg_h - hh
            for ix in range(grid_x + 1):
                x = ix * seg_w - hw
                vec = [0.0, 0.0, 0.0]
                vec[u_idx] = x * udir
                vec[v_idx] = y * vdir
                vec[w_idx] = hd
                positions.append((vec[0], vec[1], vec[2]))
                uvs.append((ix / grid_x, 1.0 - (iy / grid_y)))
        for iy in range(grid_y):
            for ix in range(grid_x):
                a = base + ix + gx1 * iy
                b = base + ix + gx1 * (iy + 1)
                c = base + (ix + 1) + gx1 * (iy + 1)
                d_i = base + (ix + 1) + gx1 * iy
                indices.extend([a, b, d_i, b, c, d_i])

    add_plane(2, 1, 0, -1.0, -1.0, d, h, w, sz, sy)
    add_plane(2, 1, 0, 1.0, -1.0, d, h, -w, sz, sy)
    add_plane(0, 2, 1, 1.0, 1.0, w, d, h, sx, sz)
    add_plane(0, 2, 1, 1.0, -1.0, w, d, -h, sx, sz)
    add_plane(0, 1, 2, 1.0, -1.0, w, h, d, sx, sy)
    add_plane(0, 1, 2, -1.0, -1.0, w, h, -d, sx, sy)

    return (
        np.asarray(positions, dtype=np.float32),
        np.asarray(uvs, dtype=np.float32),
        np.asarray(indices, dtype=np.uint32),
    )


def compute_vertex_normals(pos: np.ndarray, indices: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(pos, dtype=np.float64)
    tris = indices.reshape(-1, 3)
    v0 = pos[tris[:, 0]].astype(np.float64)
    v1 = pos[tris[:, 1]].astype(np.float64)
    v2 = pos[tris[:, 2]].astype(np.float64)
    fn = np.cross(v1 - v0, v2 - v0)
    for k in range(3):
        np.add.at(normals, tris[:, k], fn)
    lens = np.linalg.norm(normals, axis=1, keepdims=True)
    lens = np.where(lens > 1e-12, lens, 1.0)
    return (normals / lens).astype(np.float32)


def build_chiseled_block(
    w: float,
    h: float,
    d: float,
    sx: int,
    sy: int,
    sz: int,
    tag_seed: float,
    amp: float,
    ty: float,
    tz: float,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    hw, hh, hd = w * 0.5, h * 0.5, d * 0.5
    pos, uv, idx = build_box_mesh(w, h, d, sx, sy, sz)
    for i in range(len(pos)):
        x, y, z = float(pos[i, 0]), float(pos[i, 1]), float(pos[i, 2])
        qx, qy, qz = round(x * 100.0), round(y * 100.0), round(z * 100.0)
        n1 = fract(math.sin(qx * 12.9898 + qy * 78.233 + qz * 37.719 + tag_seed) * 43758.5453) * 2.0 - 1.0
        n2 = fract(math.sin(qx * 39.346 + qy * 11.135 + qz * 83.155 + tag_seed * 1.7) * 24634.6345) * 2.0 - 1.0
        n3 = fract(math.sin(qx * 73.156 + qy * 52.235 + qz * 19.832 + tag_seed * 2.3) * 18423.3127) * 2.0 - 1.0

        ax = abs(x) / hw
        ay = abs(y) / hh
        az = abs(z) / hd
        corner_edge = max(0.0, (ax + az - 1.52) * 0.24)
        top_bot_edge = max(0.0, (ay + max(ax, az) - 1.62) * 0.18)
        chip_jagged = 0.72 + 0.56 * abs(n2)
        edge_factor = (corner_edge + top_bot_edge) * chip_jagged
        if edge_factor > 0.0:
            x *= 1.0 - min(0.11, edge_factor * 0.34)
            z *= 1.0 - min(0.11, edge_factor * 0.34)
            y *= 1.0 - min(0.06, edge_factor * 0.18)
        x += n1 * amp * (1.0 if ax > 0.2 else 0.45)
        z += n3 * amp * (1.0 if az > 0.2 else 0.45)
        y += n2 * amp * 0.72
        pos[i, 0] = max(-hw, min(hw, x))
        pos[i, 1] = max(-hh, min(hh, y)) + ty
        pos[i, 2] = max(-hd, min(hd, z)) + tz
    return pos, uv, idx


def build_slab_monolith() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    monolith_w = 2.18
    monolith_h = 0.64
    monolith_d = 1.44
    monolith_z = -1.14
    field_w, field_d = 1.94, 1.24
    cols, rows = 9, 6

    spike_pts: List[Tuple[float, float]] = []
    for r in range(rows):
        vz = r / (rows - 1) - 0.5
        for c in range(cols):
            vx = c / (cols - 1) - 0.5
            spike_pts.append((vx * field_w, monolith_z + vz * field_d))

    p1, u1, i1 = build_chiseled_block(monolith_w, monolith_h, monolith_d, 16, 5, 11, 41.9, 0.026, monolith_h * 0.5, monolith_z)
    p2, u2, i2 = build_chiseled_block(monolith_w - 0.16, 0.44, monolith_d - 0.16, 6, 3, 4, 73.1, 0.018, monolith_h + 0.21, monolith_z)

    pos = np.concatenate([p1, p2], axis=0)
    uv = np.concatenate([u1, u2], axis=0)
    idx = np.concatenate([i1, i2 + len(p1)], axis=0)
    norm = compute_vertex_normals(pos, idx)

    front_face_z = monolith_z + monolith_d * 0.5
    col = np.zeros((len(pos), 3), dtype=np.float32)
    for i in range(len(pos)):
        mx, my, mz = float(pos[i, 0]), float(pos[i, 1]), float(pos[i, 2])
        under_factor = max(0.0, 1.0 - max(0.0, my) / 0.11)
        under_dark = under_factor * 0.30
        socket_dark = 0.0
        if my < 0.09:
            min_d2 = 999.0
            for sx, sz in spike_pts:
                d2 = (mx - sx) ** 2 + (mz - sz) ** 2
                if d2 < min_d2:
                    min_d2 = d2
            socket_weight = max(0.0, 1.0 - max(0.0, my) / 0.092)
            socket_dark = socket_weight * math.exp(-min_d2 / (0.088 * 0.088)) * 0.86

        ridge_field = 0.5 + 0.5 * math.sin(mx * 11.4 + math.sin(mz * 8.6) * 0.85) * math.cos(mz * 9.8 - mx * 3.4)
        between_collars = max(0.0, 1.0 - socket_dark * 1.9)
        right_torch_bounce = max(0.0, min(1.0, (mx + 0.45) / 1.55))
        far_torch_bounce = math.exp(-((mx + 0.22) / 0.85) ** 2) * max(0.0, min(1.0, (-mz - 0.65) / 1.15))
        under_warm_bounce = under_factor * between_collars * (0.28 + 0.72 * ridge_field) * (0.16 + 0.25 * right_torch_bounce + 0.18 * far_torch_bounce)

        chisel_patch = max(0.0, math.sin(mx * 5.2 - mz * 4.7) * math.cos(mz * 6.1 + mx * 3.8))
        chisel_wave = math.sin(mx * 26.0 + mz * 17.5 + math.sin(mz * 9.4 - mx * 7.2) * 1.35)
        chisel_scar = under_factor * between_collars * (0.35 + 0.65 * chisel_patch) * chisel_wave * 0.11

        dust_field = 0.5 + 0.5 * math.sin(mx * 7.4 - mz * 6.8 + math.sin(mz * 11.2 + mx * 4.5) * 0.9) * math.cos(mz * 8.6 + mx * 5.4)
        soffit_dust = under_factor * between_collars * (dust_field ** 2.2) * 0.22

        warp_a = math.sin(mx * 13.1 - mz * 9.7 + my * 7.3) * 0.65
        crack_a = abs(math.sin(mx * 5.8 + mz * 4.3 + warp_a))
        crack_b = abs(math.sin(mx * 9.4 - mz * 7.1 + my * 6.2 + math.sin(mz * 15.3) * 0.5))
        crack_dark = ((1.0 - crack_a / 0.09) * 0.36 if crack_a < 0.09 else 0.0) + ((1.0 - crack_b / 0.07) * 0.24 if crack_b < 0.07 else 0.0)

        strata = math.sin(my * 34.0 + mx * 3.1 + mz * 2.7) * 0.065
        d_joint = min(abs(mx + 0.64), abs(mx - 0.06), abs(mx - 0.68))
        joint_dark = max(0.0, 1.0 - d_joint / 0.075) * 0.30
        seam_dark = max(0.0, 1.0 - abs(my - monolith_h) / 0.085) * 0.44
        upper_dark = max(0.0, (my - monolith_h) / 0.40) * 0.36
        left_side_dark = max(0.0, (-mx - 0.68) / 0.44) * 0.36

        right_edge_t = max(0.0, min(1.0, (mx - 0.48) / 0.64))
        right_edge_smooth = right_edge_t * right_edge_t * (3.0 - 2.0 * right_edge_t)
        front_corner_bias = 0.48 + 0.52 * max(0.0, min(1.0, (mz - (monolith_z - 0.15)) / 0.85))
        bevel_band = 1.0 if my < monolith_h * 0.85 else 0.42
        right_torch_rim = right_edge_smooth * front_corner_bias * bevel_band * 0.58

        front_lip_catch = (
            max(0.0, min(1.0, (mz - (front_face_z - 0.28)) / 0.28))
            * math.exp(-((my - 0.075) / 0.13) ** 2)
            * (0.45 + 0.55 * right_edge_smooth)
            * 0.32
        )
        rear_soffit_depth = under_factor * max(0.0, min(1.0, ((front_face_z - 0.20) - mz) / 1.25)) * 0.24
        front_mask = max(0.0, min(1.0, (mz - (front_face_z - 0.24)) / 0.24))
        left_lip_mask = max(0.0, 1.0 - abs(mx + 0.82) / 0.34) * front_mask
        dust_streak = left_lip_mask * (0.5 + 0.5 * math.sin(mx * 42.0 + mz * 9.0)) * 0.18
        seepage_dark = (
            left_lip_mask
            * ((0.5 + 0.5 * math.sin(mx * 24.0 + math.sin(my * 5.2) * 0.7)) ** 2.4)
            * (0.35 + 0.65 * max(0.0, min(1.0, my / monolith_h)))
            * 0.34
        )
        grit = (fract(math.sin(mx * 23.7 + my * 29.3 + mz * 19.1) * 43758.5453) - 0.5) * 0.16

        shade = max(
            0.08,
            min(
                1.58,
                (1.0 - under_dark - rear_soffit_depth - socket_dark - crack_dark - joint_dark - seam_dark - upper_dark - left_side_dark - seepage_dark)
                + right_torch_rim
                + front_lip_catch
                + under_warm_bounce
                + chisel_scar
                + soffit_dust
                + dust_streak
                + strata
                + grit,
            ),
        )
        col[i, 0] = max(0.0, shade * (0.98 + right_torch_rim * 0.20 + under_warm_bounce * 0.32 + soffit_dust * 0.14 + dust_streak * 0.12 + front_lip_catch * 0.18 - socket_dark * 0.14))
        col[i, 1] = max(0.0, shade * (0.96 + right_torch_rim * 0.17 + under_warm_bounce * 0.18 + soffit_dust * 0.16 + dust_streak * 0.14 + front_lip_catch * 0.19 - socket_dark * 0.18))
        col[i, 2] = max(0.0, shade * (0.94 + right_torch_rim * 0.06 - under_warm_bounce * 0.08 + soffit_dust * 0.22 + dust_streak * 0.20 + front_lip_catch * 0.26 - socket_dark * 0.20))

    return pos, norm, uv, col, idx


def write_glb(out_path: Path, pos: np.ndarray, norm: np.ndarray, uv: np.ndarray, col: np.ndarray, idx: np.ndarray) -> None:
    buf = bytearray()
    buffer_views = []
    accessors = []

    def add_arr(arr: np.ndarray, target: int, comp: int, acc_type: str, minmax: bool = False) -> int:
        while len(buf) % 4 != 0:
            buf.append(0)
        offset = len(buf)
        raw = np.ascontiguousarray(arr).tobytes()
        buf.extend(raw)
        bv = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(raw), "target": target})
        acc = {"bufferView": bv, "componentType": comp, "count": int(arr.shape[0]), "type": acc_type}
        if minmax:
            acc["min"] = [float(x) for x in arr.min(axis=0)]
            acc["max"] = [float(x) for x in arr.max(axis=0)]
        ai = len(accessors)
        accessors.append(acc)
        return ai

    a_pos = add_arr(pos.astype(np.float32), 34962, 5126, "VEC3", minmax=True)
    a_norm = add_arr(norm.astype(np.float32), 34962, 5126, "VEC3")
    a_uv = add_arr(uv.astype(np.float32), 34962, 5126, "VEC2")
    a_col = add_arr(col.astype(np.float32), 34962, 5126, "VEC3")
    a_idx = add_arr(idx.astype(np.uint16), 34963, 5123, "SCALAR")

    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "keyroom-slab-monolith-builder"},
        "scene": 0,
        "scenes": [{"name": "keyroom_slab_monolith_scene", "nodes": [0]}],
        "nodes": [{"name": "keyroom_slab_monolith_dress", "mesh": 0}],
        "meshes": [
            {
                "name": "keyroom_slab_monolith_dress",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": a_pos,
                            "NORMAL": a_norm,
                            "TEXCOORD_0": a_uv,
                            "COLOR_0": a_col,
                        },
                        "indices": a_idx,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(buf)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(header + json_chunk + bin_chunk)


def build_monolith_maps(size: int = 512) -> Tuple[Image.Image, Image.Image]:
    y_grid, x_grid = np.mgrid[0:size, 0:size].astype(np.float64)
    u = x_grid / size
    v = y_grid / size
    tau = 2.0 * math.pi
    strata = (
        0.42 * np.sin(v * tau * 5.0 + 0.45 * np.sin(u * tau * 2.0))
        + 0.24 * np.sin(v * tau * 13.0 - 0.30 * np.cos(u * tau * 3.0))
        + 0.14 * np.sin(v * tau * 23.0 + 0.25 * np.sin(u * tau * 6.0))
    )
    chisel = 0.28 * np.sin((u * 14.0 + v * 5.0) * tau) + 0.20 * np.cos((u * 9.0 - v * 11.0) * tau + 0.8)
    rng = np.random.default_rng(52803)
    gc = np.repeat(np.repeat(rng.standard_normal((size // 4, size // 4)), 4, axis=0), 4, axis=1)
    gm = np.repeat(np.repeat(rng.standard_normal((size // 2, size // 2)), 2, axis=0), 2, axis=1)
    pits_raw = rng.random((size // 4, size // 4))
    pits = np.repeat(np.repeat(np.where(pits_raw < 0.05, -(0.05 - pits_raw) / 0.05, 0.0), 4, axis=0), 4, axis=1)

    height = 0.54 + 0.14 * strata + 0.09 * chisel + 0.07 * gc + 0.03 * gm + 0.18 * pits
    height = (height + np.roll(height, 1, 0) + np.roll(height, -1, 0) + np.roll(height, 1, 1) + np.roll(height, -1, 1)) / 5.0
    height = np.clip(height, 0.0, 1.0)

    r = np.clip(174.0 + (height - 0.54) * 72.0 + strata * 5.0, 0, 255)
    g = np.clip(160.0 + (height - 0.54) * 66.0 + strata * 4.0, 0, 255)
    b = np.clip(136.0 + (height - 0.54) * 54.0 - strata * 3.0, 0, 255)
    albedo = Image.fromarray(np.stack([r, g, b], axis=-1).astype(np.uint8), mode="RGB")

    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 3.0
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 3.0
    nx, ny, nz = -dx, -dy, np.ones_like(height)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz)
    normal = Image.fromarray(
        np.stack(
            [
                np.clip((nx / nlen * 0.5 + 0.5) * 255.0, 0, 255),
                np.clip((ny / nlen * 0.5 + 0.5) * 255.0, 0, 255),
                np.clip((nz / nlen * 0.5 + 0.5) * 255.0, 0, 255),
            ],
            axis=-1,
        ).astype(np.uint8),
        mode="RGB",
    )
    return albedo, normal


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pos, norm, uv, col, idx = build_slab_monolith()
    glb_path = OUT_DIR / "slab_monolith_dress.glb"
    write_glb(glb_path, pos, norm, uv, col, idx)
    albedo, normal = build_monolith_maps(512)
    albedo_path = OUT_DIR / "slab_monolith_albedo.webp"
    normal_path = OUT_DIR / "slab_monolith_normal.webp"
    albedo.save(albedo_path, format="WEBP", quality=84, method=6)
    normal.save(normal_path, format="WEBP", quality=82, method=6)
    total = sum(p.stat().st_size for p in (glb_path, albedo_path, normal_path))
    for p in (glb_path, albedo_path, normal_path):
        print(f"WROTE {p.relative_to(ROOT)} ({p.stat().st_size} B)")
    print(f"TOTAL={total} B verts={len(pos)} tris={len(idx) // 3}")


if __name__ == "__main__":
    main()
