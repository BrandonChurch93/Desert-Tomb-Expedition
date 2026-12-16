#!/usr/bin/env python3
"""Deterministic pure-Python builder for Entry Ramp sand feather ribbons,
brazier contact shadows, trap-stone floor socket shadow, and wall dado sand-contact
strips (`ramp.sand-feather`).

Outputs:
  - public/assets/ramp/ramp_sand_feather.glb  (mesh: ramp_sand_feather, 1 draw call)
  - public/assets/ramp/ramp_sand_feather.webp (256x512 RGBA lossless WebP, right-side-up for flipY=true)

Zero bpy, 100% deterministic (verified two-run byte-identical SHA-256).
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "ramp"
RAMP_GLB = OUT_DIR / "ramp.glb"
OUT_GLB = OUT_DIR / "ramp_sand_feather.glb"
OUT_WEBP = OUT_DIR / "ramp_sand_feather.webp"

# Exact Area 3 Entry Ramp constants from src/world/ramp/spec.ts
RAMP_BRAZIER_CENTRE = (1.85, -0.136, -5.324)
RAMP_TRAP_STONE_CENTRE = (0.45, -0.914, -7.797)
RAMP_TRAP_STONE_SIZE = (1.4, 0.12, 0.9)


def js_round(val: float) -> int:
    """Match JavaScript Math.round() (round half toward +infinity)."""
    return int(math.floor(val + 0.5))


def clamp_u8(val: int) -> int:
    return 0 if val < 0 else 255 if val > 255 else val


def extract_sand_wall_crest(glb_path: Path):
    """Exact port of extractSandWallCrest() from src/world/ramp/loader.ts reading ramp.glb."""
    blob = glb_path.read_bytes()
    json_len = struct.unpack_from("<I", blob, 12)[0]
    gltf = json.loads(blob[20 : 20 + json_len])
    bin_off = 20 + json_len + 8

    bins = 57
    left = [-1.0] * bins
    right = [-1.0] * bins

    for mesh in gltf.get("meshes", []):
        for prim in mesh.get("primitives", []):
            mat_idx = prim.get("material")
            if mat_idx is None:
                continue
            mat_name = gltf["materials"][mat_idx].get("name", "")
            if mat_name != "ramp_sand":
                continue
            pos_acc = gltf["accessors"][prim["attributes"]["POSITION"]]
            bv = gltf["bufferViews"][pos_acc["bufferView"]]
            start = bin_off + bv.get("byteOffset", 0) + pos_acc.get("byteOffset", 0)
            stride = bv.get("byteStride", 12)
            count = pos_acc["count"]
            for i in range(count):
                x, y, z = struct.unpack_from("<fff", blob, start + i * stride)
                if abs(x) <= 2.20:
                    continue
                h = y - 0.125 * z
                bi = max(0, min(bins - 1, js_round(-z * 2.0)))
                arr = left if x < 0 else right
                if h > arr[bi]:
                    arr[bi] = h

    for arr in (left, right):
        last = 0.19
        for i in range(bins):
            if arr[i] < 0:
                arr[i] = last
            else:
                last = arr[i]

    def get_crest(side: int, z: float) -> float:
        arr = left if side < 0 else right
        f = max(0.0, min(float(bins - 1), -z * 2.0))
        i0 = int(math.floor(f))
        i1 = min(bins - 1, i0 + 1)
        t = f - i0
        return arr[i0] * (1.0 - t) + arr[i1] * t

    return get_crest


def build_rounded_rect_loop(hx: float, hz: float, corner_r: float) -> list[dict[str, float]]:
    pts: list[dict[str, float]] = []
    r = min(corner_r, hx * 0.45, hz * 0.45)
    ix = hx - r
    iz = hz - r
    corner_segs = 4
    corners = [
        (ix, iz, -math.pi * 0.5, 0.0, 4),
        (ix, -iz, 0.0, math.pi * 0.5, 6),
        (-ix, -iz, math.pi * 0.5, math.pi, 4),
        (-ix, iz, math.pi, math.pi * 1.5, 6),
    ]
    for c in range(4):
        cx, cz, a0, a1, edge_segs = corners[c]
        ncx, ncz, na0, _, _ = corners[(c + 1) % 4]
        for s in range(corner_segs + 1):
            a = a0 + (a1 - a0) * (s / corner_segs)
            nx = math.cos(a)
            nz = -math.sin(a)
            pts.append({"x": cx + nx * r, "z": cz + nz * r, "nx": nx, "nz": nz, "t": 0.0})
        p_start = pts[-1]
        nxt_nx = math.cos(na0)
        nxt_nz = -math.sin(na0)
        p_end_x = ncx + nxt_nx * r
        p_end_z = ncz + nxt_nz * r
        for e in range(1, edge_segs):
            f = e / edge_segs
            pts.append(
                {
                    "x": p_start["x"] + (p_end_x - p_start["x"]) * f,
                    "z": p_start["z"] + (p_end_z - p_start["z"]) * f,
                    "nx": nxt_nx,
                    "nz": nxt_nz,
                    "t": 0.0,
                }
            )
    n = len(pts)
    for i in range(n):
        pts[i]["t"] = i / n
    return pts


def build_sand_feather_webp(out_path: Path) -> None:
    """Exact 256x512 RGBA scalloped wind-blown desert sand drift map (right-side-up for flipY=true)."""
    w = 256
    h = 512
    img = np.zeros((h, w, 4), dtype=np.uint8)

    for y in range(h):
        v = y / (h - 1)
        img_row = (h - 1) - y  # row 0 = top (v=1), row h-1 = bottom (v=0) -> flipY=true matches DataTexture
        a1 = v * math.pi * 2.0
        wave = (
            0.15 * math.sin(a1 * 2.0 + 0.5)
            + 0.095 * math.sin(a1 * 5.0 + 1.9)
            + 0.055 * math.sin(a1 * 9.0 + 0.7)
            + 0.03 * math.cos(a1 * 15.0 + 2.3)
            + 0.018 * math.sin(a1 * 23.0 + 0.4)
        )
        for x in range(w):
            u = x / (w - 1)
            u_shifted = u + wave

            rise = max(0.0, min(1.0, (u_shifted - 0.04) / 0.64))
            rise_smooth = math.pow(rise * rise * (3.0 - 2.0 * rise), 1.70)
            fall = max(0.0, min(1.0, (0.96 - u) / 0.44))
            fall_smooth = fall * fall * (3.0 - 2.0 * fall)

            ripple_env = max(0.0, min(1.0, (u_shifted - 0.28) / 0.36))
            ripple_fade = ripple_env * ripple_env * (3.0 - 2.0 * ripple_env)

            billow = (
                0.5
                + 0.26 * math.sin(a1 * 3.0 + u * 4.2 + 0.8 * math.cos(a1 * 2.0))
                + 0.16 * math.cos(a1 * 7.0 - u * 5.1 + 1.4)
                + 0.08 * math.sin(a1 * 13.0 + u * 6.5)
            )

            warp_a = (
                5.8 * math.sin(a1 * 2.0 + u * 3.1 + 0.6)
                + 3.4 * math.cos(a1 * 5.0 - u * 3.9 + 1.3)
                + 1.6 * math.sin(a1 * 9.0 + u * 6.4)
            )
            phase_a = a1 * 26.0 + u * 9.5 + warp_a
            phase_b = a1 * 39.0 - u * 5.2 + 4.4 * math.cos(a1 * 3.0 + u * 4.7 + 2.1)
            blend_ab = 0.5 + 0.5 * math.sin(a1 * 3.0 - u * 4.0 + 0.9)
            wave_h = (
                0.5
                + 0.34 * ((1.0 - blend_ab) * math.sin(phase_a) + blend_ab * math.sin(phase_b))
                + 0.09 * math.sin(2.0 * phase_a - 0.6)
            )

            patch_raw = (
                0.42
                + 0.34 * math.sin(a1 * 4.0 + u * 5.8 + 1.1 * math.cos(a1 * 7.0))
                + 0.24 * math.cos(a1 * 6.0 - u * 8.4 + 0.5)
            )
            patch_mask = max(0.0, min(1.0, (patch_raw - 0.28) / 0.55))
            crest = math.pow(max(0.0, (wave_h - 0.5) / 0.5), 1.65) * ripple_fade * patch_mask
            trough = math.pow(max(0.0, (0.5 - wave_h) / 0.5), 1.45) * ripple_fade * patch_mask

            raw_g = math.sin(x * 12.9898 + y * 78.233) * 43758.5453
            grain = raw_g - math.floor(raw_g)
            speck = 0.90 if grain > 0.96 else 1.06 if grain < 0.035 else 1.0
            depth_tone = 1.04 - 0.12 * min(1.0, max(0.0, (u - 0.25) / 0.65))
            billow_shade = (billow - 0.5) * 0.145
            shade = (
                0.945 + billow_shade - 0.135 * trough + 0.078 * crest + (grain - 0.5) * 0.072
            ) * speck * depth_tone

            r = min(255, js_round(176.0 * shade + 15.0 * crest))
            g = min(255, js_round(143.0 * shade + 11.0 * crest))
            b = min(255, js_round(98.0 * shade + 7.0 * crest))
            dust_dither = 1.0 - (1.0 - rise_smooth) * (grain - 0.5) * 0.12
            a = clamp_u8(js_round(rise_smooth * fall_smooth * dust_dither * 0.93 * 255.0))

            img[img_row, x, 0] = clamp_u8(r)
            img[img_row, x, 1] = clamp_u8(g)
            img[img_row, x, 2] = clamp_u8(b)
            img[img_row, x, 3] = a

    Image.fromarray(img, mode="RGBA").save(out_path, format="WEBP", lossless=True, method=6)


def compute_vertex_normals(positions: np.ndarray, indices: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(positions, dtype=np.float64)
    tris = indices.reshape(-1, 3)
    p0 = positions[tris[:, 0]].astype(np.float64)
    p1 = positions[tris[:, 1]].astype(np.float64)
    p2 = positions[tris[:, 2]].astype(np.float64)
    face_n = np.cross(p1 - p0, p2 - p0)
    for k in range(3):
        np.add.at(normals, tris[:, k], face_n)
    lengths = np.linalg.norm(normals, axis=1, keepdims=True)
    lengths = np.where(lengths > 1e-12, lengths, 1.0)
    normals = normals / lengths
    return normals.astype(np.float32)


def build_sand_feather_glb(out_path: Path) -> tuple[int, int]:
    crest_fn = extract_sand_wall_crest(RAMP_GLB)

    all_pos: list[tuple[float, float, float]] = []
    all_uv: list[tuple[float, float]] = []
    all_col: list[tuple[float, float, float]] = []
    all_idx: list[int] = []

    def append_submesh(
        pos: list[tuple[float, float, float]],
        uv: list[tuple[float, float]],
        col: list[tuple[float, float, float]],
        idx: list[int],
    ) -> None:
        base = len(all_pos)
        all_pos.extend(pos)
        all_uv.extend(uv)
        all_col.extend(col)
        all_idx.extend(i + base for i in idx)

    seg_z = 56
    seg_x = 3
    z_start = -0.25
    z_end = -27.75
    x_outer = 2.02

    # 1. Left & right sand-feather ribbons
    for side in (-1, 1):
        pos: list[tuple[float, float, float]] = []
        uv: list[tuple[float, float]] = []
        col: list[tuple[float, float, float]] = []
        idx: list[int] = []
        p1 = 0.35 if side < 0 else 2.25
        p2 = 1.70 if side < 0 else 4.10
        v_offset = 0.0 if side < 0 else 0.37

        for iz in range(seg_z + 1):
            tz = iz / seg_z
            z = z_start + (z_end - z_start) * tz
            floor_y = 0.125 * z
            lobe = (
                0.13 * math.sin(z * 0.42 + p1)
                + 0.08 * math.sin(z * 0.96 + p2)
                + 0.04 * math.cos(z * 1.75 + p1 * 1.4)
            )
            brazier_apron = -0.14 * math.exp(-((z + 3.7) ** 2) / 2.2) if side > 0 else 0.0
            x_inner_z = max(0.76, min(1.22, 0.96 + lobe + brazier_apron))

            sun_boost = math.exp(-((z + 7.8) ** 2) / 16.5)
            entry_boost = math.exp(-((z + 2.2) ** 2) / 10.0) * 0.24
            brazier_glow = (
                math.exp(-((z + 5.3) ** 2) / 3.6) * 0.38
                if side > 0
                else math.exp(-((z + 5.3) ** 2) / 5.5) * 0.08
            )
            torch_l = (
                math.exp(-((z + 15.22) ** 2) / 8.5) * (0.42 if side < 0 else 0.14)
                + math.exp(-((z + 25.14) ** 2) / 8.0) * (0.48 if side < 0 else 0.16)
            )
            torch_r = math.exp(-((z + 20.18) ** 2) / 8.5) * (0.45 if side > 0 else 0.15)
            torch_glow = torch_l + torch_r
            depth_dim = max(0.32, 0.78 - tz * 0.40)
            r_lit = min(1.04, (0.66 + 0.32 * sun_boost + entry_boost + brazier_glow * 1.18) * depth_dim + torch_glow * 0.94)
            g_lit = min(0.92, (0.56 + 0.27 * sun_boost + entry_boost * 0.86 + brazier_glow * 0.74) * depth_dim + torch_glow * 0.63)
            b_lit = min(0.74, (0.43 + 0.21 * sun_boost + entry_boost * 0.68 + brazier_glow * 0.28) * depth_dim + torch_glow * 0.28)

            for ix in range(seg_x + 1):
                tx = ix / seg_x
                x = side * (x_inner_z + (x_outer - x_inner_z) * tx)
                mound = 0.008 + 0.068 * tx * tx * (1.0 + 0.16 * math.sin(z * 0.75 + p2))
                pos.append((x, floor_y + mound, z))
                uv.append((tx, tz * 1.65 + v_offset))
                t_bank = max(0.0, (tx - 0.30) / 0.70)
                col.append(
                    (
                        r_lit * (1.0 - 0.15 * t_bank),
                        g_lit * (1.0 - 0.20 * t_bank),
                        b_lit * (1.0 - 0.26 * t_bank),
                    )
                )

        row_stride = seg_x + 1
        for iz in range(seg_z):
            for ix in range(seg_x):
                a = iz * row_stride + ix
                b = a + 1
                c = (iz + 1) * row_stride + ix
                d = c + 1
                if side < 0:
                    idx.extend([a, c, b, b, c, d])
                else:
                    idx.extend([a, b, c, b, d, c])
        append_submesh(pos, uv, col, idx)

    # 2. Grounded contact shadows under the brazier tripod & 3 scroll feet
    bx, _, bz = RAMP_BRAZIER_CENTRE
    spots = [(bx, bz + 0.03, 0.44, 0.44, 0.58, 0.14)]
    for i in range(3):
        a = (i / 3.0) * math.pi * 2.0 + 0.85
        spots.append((bx + math.cos(a) * 0.30, bz + math.sin(a) * 0.30, 0.135, 0.135, 0.72, 0.06))
    segs = 10
    s_pos: list[tuple[float, float, float]] = []
    s_uv: list[tuple[float, float]] = []
    s_col: list[tuple[float, float, float]] = []
    s_idx: list[int] = []
    v_base = 0

    def sand_lift(x: float, z: float) -> float:
        tx = max(0.0, min(1.0, (x - 0.96) / (x_outer - 0.96)))
        return 0.014 + 0.052 * tx * tx * (1.0 + 0.16 * math.sin(z * 0.75 + 4.10)) + 0.005

    for cx, cz, rx, rz, u_center, dark in spots:
        cy = 0.125 * cz + sand_lift(cx, cz)
        s_pos.append((cx, cy, cz))
        s_uv.append((u_center, 0.5))
        s_col.append((dark, dark * 0.76, dark * 0.48))
        for k in range(segs):
            ang = (k / segs) * math.pi * 2.0
            px = cx + math.cos(ang) * rx
            pz = cz + math.sin(ang) * rz
            py = 0.125 * pz + sand_lift(px, pz)
            s_pos.append((px, py, pz))
            s_uv.append((0.02, 0.5))
            s_col.append((dark, dark * 0.76, dark * 0.48))
        for k in range(segs):
            nxt = (k + 1) % segs
            s_idx.extend([v_base, v_base + 1 + nxt, v_base + 1 + k])
        v_base += 1 + segs
    append_submesh(s_pos, s_uv, s_col, s_idx)

    # 3. Recessed floor gap around the pressure stone (RAMP_TRAP_STONE)
    tcx, _, tcz = RAMP_TRAP_STONE_CENTRE
    hx = RAMP_TRAP_STONE_SIZE[0] * 0.5
    hz = RAMP_TRAP_STONE_SIZE[2] * 0.5
    perimeter = build_rounded_rect_loop(hx, hz, 0.068)
    n_perim = len(perimeter)
    loops = [
        (-0.015, 0.0, 0.48, (0.035, 0.025, 0.018)),
        (0.034, 0.015, 0.45, (0.055, 0.04, 0.028)),
        (0.095, 0.022, 0.02, (0.075, 0.055, 0.038)),
    ]
    g_pos: list[tuple[float, float, float]] = []
    g_uv: list[tuple[float, float]] = []
    g_col: list[tuple[float, float, float]] = []
    g_idx: list[int] = []
    for off, dir_bias, u_val, col_val in loops:
        for pt in perimeter:
            sun_away = max(0.0, -pt["nx"] * 0.65 + pt["nz"] * 0.75)
            expand = off + dir_bias * sun_away
            px = tcx + pt["x"] + pt["nx"] * expand
            pz = tcz + pt["z"] + pt["nz"] * expand
            py = 0.125 * pz + 0.0055
            g_pos.append((px, py, pz))
            g_uv.append((u_val, 0.5))
            g_col.append(col_val)
    for r_i in range(len(loops) - 1):
        a_base = r_i * n_perim
        b_base = (r_i + 1) * n_perim
        for i in range(n_perim):
            nxt = (i + 1) % n_perim
            g_idx.extend([a_base + i, b_base + i, b_base + nxt])
            g_idx.extend([a_base + i, b_base + nxt, a_base + nxt])
    append_submesh(g_pos, g_uv, g_col, g_idx)

    # 4. Sand-drift-to-starred-dado contact shading + sand-shoulder corner AO
    seg_c = 56
    z0 = -0.25
    z1 = -27.75
    for side in (-1, 1):
        w_pos: list[tuple[float, float, float]] = []
        w_uv: list[tuple[float, float]] = []
        w_col: list[tuple[float, float, float]] = []
        w_idx: list[int] = []
        rows = 4
        for iz in range(seg_c + 1):
            tz = iz / seg_c
            z = z0 + (z1 - z0) * tz
            floor_y = 0.125 * z
            h_crest = crest_fn(side, z)
            y_crest = floor_y + h_crest
            sun_boost = math.exp(-((z + 7.8) ** 2) / 18.0)
            entry_boost = math.exp(-((z + 2.2) ** 2) / 10.0) * 0.24
            brazier_glow = (
                math.exp(-((z + 5.3) ** 2) / 3.6) * 0.36
                if side > 0
                else math.exp(-((z + 5.3) ** 2) / 5.5) * 0.08
            )
            torch_l = (
                math.exp(-((z + 15.22) ** 2) / 5.2) * 0.34
                + math.exp(-((z + 25.14) ** 2) / 4.8) * 0.28
                + math.exp(-((z + 20.18) ** 2) / 7.5) * 0.11
            )
            torch_r = (
                math.exp(-((z + 20.18) ** 2) / 5.2) * 0.34
                + math.exp(-((z + 15.22) ** 2) / 7.5) * 0.11
                + math.exp(-((z + 25.14) ** 2) / 7.5) * 0.09
            )
            torch_glow = torch_l if side < 0 else torch_r
            depth_dim = max(0.28, 0.80 - tz * 0.44)
            r_dust = min(1.12, (0.76 + 0.32 * sun_boost + entry_boost + brazier_glow * 1.15) * depth_dim + torch_glow * 0.92)
            g_dust = min(1.00, (0.66 + 0.28 * sun_boost + entry_boost * 0.88 + brazier_glow * 0.74) * depth_dim + torch_glow * 0.62)
            b_dust = min(0.84, (0.50 + 0.22 * sun_boost + entry_boost * 0.68 + brazier_glow * 0.28) * depth_dim + torch_glow * 0.26)
            dust_waver = 0.012 * math.sin(z * 1.7 + (0.5 if side < 0 else 2.6)) + 0.006 * math.cos(z * 3.9)
            x_wall = side * 2.243

            row_spec = [
                (y_crest - 0.035, 0.48, 0.075 * depth_dim, 0.052 * depth_dim, 0.030 * depth_dim),
                (y_crest + 0.012, 0.52, 0.060 * depth_dim, 0.042 * depth_dim, 0.025 * depth_dim),
                (y_crest + 0.056 + dust_waver, 0.34, r_dust, g_dust, b_dust),
                (y_crest + 0.132 + dust_waver * 1.4, 0.02, r_dust * 0.9, g_dust * 0.88, b_dust * 0.85),
            ]
            for py, u_val, cr, cg, cb in row_spec:
                w_pos.append((x_wall, py, z))
                w_uv.append((u_val, tz * 2.2 + (0.0 if side < 0 else 0.43)))
                w_col.append((cr, cg, cb))
        for iz in range(seg_c):
            for r_i in range(rows - 1):
                a = iz * rows + r_i
                b = a + 1
                c = (iz + 1) * rows + r_i
                d = c + 1
                if side < 0:
                    w_idx.extend([a, b, c, b, d, c])
                else:
                    w_idx.extend([a, c, b, b, c, d])
        append_submesh(w_pos, w_uv, w_col, w_idx)

        t_pos: list[tuple[float, float, float]] = []
        t_uv: list[tuple[float, float]] = []
        t_col: list[tuple[float, float, float]] = []
        t_idx: list[int] = []
        for iz in range(seg_c + 1):
            tz = iz / seg_c
            z = z0 + (z1 - z0) * tz
            floor_y = 0.125 * z
            h_crest = crest_fn(side, z)
            depth_dim = max(0.28, 0.80 - tz * 0.44)
            x_in = side * 2.04
            x_out = side * 2.246
            y_in = floor_y + h_crest * 0.56 + 0.012
            y_out = floor_y + h_crest + 0.014
            t_pos.append((x_in, y_in, z))
            t_pos.append((x_out, y_out, z))
            t_uv.append((0.02, tz * 2.0))
            t_uv.append((0.44, tz * 2.0))
            t_col.append((0.14 * depth_dim, 0.095 * depth_dim, 0.055 * depth_dim))
            t_col.append((0.10 * depth_dim, 0.068 * depth_dim, 0.038 * depth_dim))
        for iz in range(seg_c):
            a = iz * 2
            b = a + 1
            c = (iz + 1) * 2
            d = c + 1
            if side < 0:
                t_idx.extend([a, c, b, b, c, d])
            else:
                t_idx.extend([a, b, c, b, d, c])
        append_submesh(t_pos, t_uv, t_col, t_idx)

    pos_arr = np.array(all_pos, dtype=np.float32)
    uv_arr = np.array(all_uv, dtype=np.float32)
    col_arr = np.array(all_col, dtype=np.float32)
    idx_arr = np.array(all_idx, dtype=np.uint16)
    norm_arr = compute_vertex_normals(pos_arr, idx_arr)

    bin_blob = bytearray()
    views: list[dict] = []

    def append_view(data: bytes, target: int) -> int:
        offset = len(bin_blob)
        bin_blob.extend(data)
        while len(bin_blob) % 4 != 0:
            bin_blob.append(0)
        view_idx = len(views)
        views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(data), "target": target})
        return view_idx

    bv_pos = append_view(pos_arr.tobytes(), 34962)
    bv_norm = append_view(norm_arr.tobytes(), 34962)
    bv_uv = append_view(uv_arr.tobytes(), 34962)
    bv_col = append_view(col_arr.tobytes(), 34962)
    bv_idx = append_view(idx_arr.tobytes(), 34963)

    v_count = len(all_pos)
    i_count = len(all_idx)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/ramp/build_sand_feather.py"},
        "scene": 0,
        "scenes": [{"name": "ramp_sand_feather", "nodes": [0]}],
        "nodes": [{"name": "ramp_sand_feather", "mesh": 0}],
        "meshes": [
            {
                "name": "ramp_sand_feather",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TEXCOORD_0": 2,
                            "COLOR_0": 3,
                        },
                        "indices": 4,
                        "mode": 4,
                    }
                ],
            }
        ],
        "accessors": [
            {
                "bufferView": bv_pos,
                "componentType": 5126,
                "count": v_count,
                "type": "VEC3",
                "min": [float(x) for x in pos_arr.min(axis=0)],
                "max": [float(x) for x in pos_arr.max(axis=0)],
            },
            {"bufferView": bv_norm, "componentType": 5126, "count": v_count, "type": "VEC3"},
            {"bufferView": bv_uv, "componentType": 5126, "count": v_count, "type": "VEC2"},
            {"bufferView": bv_col, "componentType": 5126, "count": v_count, "type": "VEC3"},
            {"bufferView": bv_idx, "componentType": 5123, "count": i_count, "type": "SCALAR"},
        ],
        "bufferViews": views,
        "buffers": [{"byteLength": len(bin_blob)}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":"), sort_keys=False).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bytes(bin_blob)
    out_path.write_bytes(header + json_chunk + bin_chunk)
    return v_count, i_count // 3


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_sand_feather_webp(OUT_WEBP)
    v_count, tri_count = build_sand_feather_glb(OUT_GLB)
    print(
        f"wrote {OUT_GLB.relative_to(ROOT)} ({OUT_GLB.stat().st_size} B, {v_count} verts, {tri_count} tris) sha256={sha256_file(OUT_GLB)}"
    )
    print(
        f"wrote {OUT_WEBP.relative_to(ROOT)} ({OUT_WEBP.stat().st_size} B, 256x512 RGBA lossless WebP) sha256={sha256_file(OUT_WEBP)}"
    )


if __name__ == "__main__":
    main()
