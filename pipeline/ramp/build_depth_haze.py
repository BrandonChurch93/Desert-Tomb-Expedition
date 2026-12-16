#!/usr/bin/env python3
"""Deterministic pure-Python builder for Entry Ramp depth haze, brazier smoke wisps,
and wall torch soot plumes (`ramp.depth-haze`).

Outputs:
  - public/assets/ramp/ramp_depth_haze.glb  (mesh: ramp_depth_haze_merged, 56 verts, 28 tris, 1 draw call)
  - public/assets/ramp/ramp_depth_haze.webp (256x128 RGBA lossless 2-panel atlas:
      left  u=0.01..0.49 = far-corridor atmospheric depth haze
      right u=0.51..0.99 = rising brazier smoke wisp & wall torch soot plume)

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
OUT_GLB = OUT_DIR / "ramp_depth_haze.glb"
OUT_WEBP = OUT_DIR / "ramp_depth_haze.webp"

# Exact Area 3 Entry Ramp fire points from src/world/ramp/spec.ts
RAMP_BRAZIER_FIRE_POINT = (1.85, 0.434, -5.396)
RAMP_WALL_TORCHES = (
    {"index": 0, "side": "left", "firePoint": (-2.15, 0.819, -15.219)},
    {"index": 1, "side": "right", "firePoint": (2.15, 0.198, -20.18)},
    {"index": 2, "side": "left", "firePoint": (-2.15, -0.422, -25.142)},
)


def srgb_channel_to_linear(c: float) -> float:
    """Exact Three.js SRGBToLinear conversion matching Color.setHex()."""
    if c < 0.04045:
        return c * 0.0773993808
    return math.pow(c * 0.9478672986 + 0.0521327014, 2.4)


def hex_to_linear_rgb(hex_val: int) -> tuple[float, float, float]:
    r = ((hex_val >> 16) & 0xFF) / 255.0
    g = ((hex_val >> 8) & 0xFF) / 255.0
    b = (hex_val & 0xFF) / 255.0
    return (
        srgb_channel_to_linear(r),
        srgb_channel_to_linear(g),
        srgb_channel_to_linear(b),
    )


def js_round(val: float) -> int:
    """Match JavaScript Math.round() (round half toward +infinity)."""
    return int(math.floor(val + 0.5))


def clamp_u8(val: int) -> int:
    return 0 if val < 0 else (255 if val > 255 else val)


def build_atlas_webp(out_path: Path) -> None:
    half_w = 128
    width = half_w * 2
    height = 128
    # Stored in standard right-side-up image orientation (row 0 = top v=1, row height-1 = bottom v=0)
    # so glTF TEXCOORD_0 (v=0 top, v=1 bottom) with flipY=false samples identically to DataTexture.
    img = np.zeros((height, width, 4), dtype=np.uint8)

    for y in range(height):
        v = y / (height - 1)  # 0 = bottom (floor), 1 = top (ceiling)
        img_row = (height - 1) - y
        for x in range(half_w):
            u = x / (half_w - 1)
            dx = (u - 0.5) * 2.0  # -1..1

            # Left panel: far-corridor atmospheric depth haze
            horiz = max(0.0, 1.0 - math.pow(abs(dx), 4.0) * 0.08)
            floor_mist = math.pow(max(0.0, 1.0 - v * 0.96), 1.24)
            upper_dark = math.pow(max(0.0, (v - 0.42) / 0.58), 1.25)
            jamb_shadow = math.pow(max(0.0, (abs(dx) - 0.68) / 0.32), 1.55) * 0.38
            lintel_shadow = math.pow(max(0.0, (v - 0.76) / 0.24), 1.45) * 0.38
            sill_band = math.exp(-math.pow((v - 0.09) / 0.048, 2.0)) * (1.0 - abs(dx) * 0.22) * 0.24
            dust_cloud = (
                (0.58 + 0.42 * math.sin(u * 9.4 + v * 5.8 + 0.6) * math.cos(u * 5.2 - v * 8.2))
                * math.exp(-math.pow((v - 0.42) / 0.36, 2.0))
                * (1.0 - abs(dx) * 0.24)
            )
            strata_dust = (
                (0.52 + 0.48 * math.sin(v * 26.0 + math.sin(u * 6.5) * 0.9))
                * math.exp(-math.pow((v - 0.28) / 0.22, 2.0))
                * (1.0 - abs(dx) * 0.28)
                * 0.16
            )
            sill_warm_glow = (
                math.exp(-math.pow((v - 0.06) / 0.095, 2.0))
                * (0.75 + 0.25 * math.cos(dx * math.pi * 0.85))
                * 0.22
            )
            col_l = math.exp(-math.pow((u - 0.28) / 0.052, 2.0))
            col_r = math.exp(-math.pow((u - 0.72) / 0.052, 2.0))
            col_rim = (
                (math.exp(-math.pow((u - 0.335) / 0.022, 2.0)) + math.exp(-math.pow((u - 0.665) / 0.022, 2.0)))
                * math.exp(-math.pow((v - 0.38) / 0.32, 2.0))
                * 0.14
            )
            inner_hall_l = math.exp(-math.pow((u - 0.14) / 0.095, 2.0)) * 0.48
            inner_hall_r = math.exp(-math.pow((u - 0.86) / 0.095, 2.0)) * 0.48
            col_shadow = (col_l + col_r + inner_hall_l + inner_hall_r) * (1.0 - floor_mist * 0.56) * 0.38
            aisle_recess = (
                math.exp(-math.pow(dx / 0.36, 2.0))
                * math.exp(-math.pow((v - 0.54) / 0.30, 2.0))
                * 0.20
            )
            diag = math.exp(-math.pow((u * 0.82 - v * 0.72 - 0.06) / 0.32, 2.0)) * (1.0 - upper_dark * 0.62)
            veil_tone = max(
                0.0,
                min(
                    1.0,
                    floor_mist * 0.64
                    + dust_cloud * 0.24
                    + strata_dust
                    + sill_warm_glow
                    + col_rim
                    + diag * 0.22
                    - col_shadow * 0.34
                    - jamb_shadow * 0.36
                    - lintel_shadow * 0.38
                    - sill_band
                    - aisle_recess * 1.15,
                ),
            )
            upper_haze = max(0.0, min(1.0, (v - 0.36) / 0.42)) * (1.0 - abs(dx) * 0.35)
            r = 18.0 + 108.0 * veil_tone + 8.0 * upper_haze + 22.0 * sill_warm_glow
            g = 13.0 + 84.0 * veil_tone + 6.0 * upper_haze + 14.0 * sill_warm_glow
            b = 10.0 + 58.0 * veil_tone + 5.0 * upper_haze + 5.0 * sill_warm_glow
            mid_window = math.exp(-math.pow((v - 0.46) / 0.30, 2.0)) * (1.0 - abs(dx) * 0.48)
            alpha = horiz * max(
                0.54,
                min(
                    0.97,
                    0.74
                    + 0.18 * floor_mist
                    + 0.10 * dust_cloud
                    + 0.22 * upper_dark
                    + 0.16 * (jamb_shadow + lintel_shadow)
                    + 0.12 * col_shadow
                    - 0.06 * mid_window,
                ),
            )
            img[img_row, x, 0] = clamp_u8(js_round(r))
            img[img_row, x, 1] = clamp_u8(js_round(g))
            img[img_row, x, 2] = clamp_u8(js_round(b))
            img[img_row, x, 3] = clamp_u8(js_round(alpha * 255.0))

            # Right panel: rising brazier smoke wisp & wall torch soot plume
            edge_u = math.sin(u * math.pi)
            edge_v = math.pow(math.sin(v * math.pi), 0.75) * (1.0 - 0.32 * v)
            c1 = 0.52 - 0.12 * v + 0.10 * math.sin(v * math.pi * 2.3 + 0.4)
            c2 = 0.46 - 0.06 * v - 0.12 * math.sin(v * math.pi * 1.9 + 1.6)
            w1 = 0.10 + 0.11 * v
            w2 = 0.075 + 0.095 * v
            strand1 = math.exp(-math.pow((u - c1) / w1, 2.0))
            strand2 = math.exp(-math.pow((u - c2) / w2, 2.0)) * 0.68
            billow = 0.76 + 0.24 * math.sin(v * math.pi * 5.2 + u * 5.0)
            wisp_alpha = max(0.0, min(1.0, (strand1 + strand2) * billow * edge_u * edge_v))
            warm_low = max(0.0, 1.0 - v * 1.4)
            sr = 108.0 + 52.0 * warm_low
            sg = 94.0 + 34.0 * warm_low
            sb = 82.0 + 12.0 * warm_low
            img[img_row, x + half_w, 0] = clamp_u8(js_round(sr))
            img[img_row, x + half_w, 1] = clamp_u8(js_round(sg))
            img[img_row, x + half_w, 2] = clamp_u8(js_round(sb))
            img[img_row, x + half_w, 3] = clamp_u8(js_round(wisp_alpha * 255.0))

    pil_img = Image.fromarray(img, mode="RGBA")
    pil_img.save(out_path, format="WEBP", lossless=True, method=6)


def build_depth_haze_glb(out_path: Path) -> tuple[int, int]:
    positions: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    colors: list[tuple[float, float, float, float]] = []
    indices: list[int] = []

    def add_plane(
        w: float,
        h: float,
        u0: float,
        u1: float,
        yaw: float,
        tx: float,
        ty: float,
        tz: float,
        rgba_top: tuple[float, float, float, float],
        rgba_bot: tuple[float, float, float, float],
    ) -> None:
        hw = w * 0.5
        hh = h * 0.5
        cy = math.cos(yaw)
        sy = math.sin(yaw)
        nx, ny, nz = sy, 0.0, cy
        base = len(positions)
        # Exact Three.js PlaneGeometry(w, h) vertex order:
        # 0: (-hw, +hh, 0), 1: (+hw, +hh, 0), 2: (-hw, -hh, 0), 3: (+hw, -hh, 0)
        # glTF TEXCOORD_0: v=0.0 at top (+hh), v=1.0 at bottom (-hh)
        local_verts = (
            (-hw, hh, u0, 0.0, rgba_top),
            (hw, hh, u1, 0.0, rgba_top),
            (-hw, -hh, u0, 1.0, rgba_bot),
            (hw, -hh, u1, 1.0, rgba_bot),
        )
        for lx, ly, u_val, v_val, rgba in local_verts:
            wx = lx * cy + tx
            wy = ly + ty
            wz = -lx * sy + tz
            positions.append((wx, wy, wz))
            normals.append((nx, ny, nz))
            uvs.append((u_val, v_val))
            colors.append(rgba)
        indices.extend((base + 0, base + 2, base + 1, base + 2, base + 3, base + 1))

    # 1. Three progressive atmospheric depth-haze planes (back-to-front, left atlas panel u=0.01..0.49)
    depth_layers = (
        (-28.65, 0.86, 0.50, 0x3E342C, 0xA48D74),
        (-28.08, 0.78, 0.68, 0x524336, 0xC49C72),
        (-20.4, 0.34, 0.44, 0xD8B588, 0xDCB98C),
    )
    for z, op_top, op_bot, tint_top, tint_bot in depth_layers:
        center_y = 0.125 * z + 2.26
        rt, gt, bt = hex_to_linear_rgb(tint_top)
        rb, gb, bb = hex_to_linear_rgb(tint_bot)
        add_plane(
            4.66,
            4.88,
            0.01,
            0.49,
            0.0,
            0.0,
            center_y,
            z,
            (rt, gt, bt, op_top),
            (rb, gb, bb, op_bot),
        )

    # 2. Two softly crossed rising smoke wisps above the foreground brazier flame (right atlas panel u=0.51..0.99)
    fx, fy, fz = RAMP_BRAZIER_FIRE_POINT
    brazier_wisps = (
        (0.78, 1.56, -0.06, 1.02, 0.02, -0.22, 0.30, 0x7C6A58),
        (0.66, 1.38, 0.04, 1.10, -0.05, 0.28, 0.22, 0x6C5C4C),
    )
    for w, h, dx, dy, dz, yaw, alpha, tint in brazier_wisps:
        r, g, b = hex_to_linear_rgb(tint)
        rgba = (r, g, b, alpha)
        add_plane(w, h, 0.51, 0.99, yaw, fx + dx, fy + dy, fz + dz, rgba, rgba)

    # 3. Soft soot streaks & heat staining on the wall directly above each of the three wall torches
    for torch in RAMP_WALL_TORCHES:
        _, ty, tz = torch["firePoint"]
        is_left = torch["side"] == "left"
        yaw = math.pi * 0.5 if is_left else -math.pi * 0.5
        wall_sign = -1.0 if is_left else 1.0
        idx = torch["index"]
        flip_outer = idx == 1
        flip_inner = idx != 1
        z_nudge = 0.03 if idx == 0 else (-0.04 if idx == 1 else 0.02)

        soot_layers = (
            (1.42, 1.72, 2.241, 0.64, z_nudge, 0.58, 0x3A1E0C, flip_outer),
            (0.88, 1.58, 2.237, 0.60, -z_nudge * 0.6, 0.70, 0x16100B, flip_inner),
            (0.56, 0.96, 2.233, 0.34, z_nudge * 0.4, 0.64, 0x120C08, flip_outer),
        )
        for w, h, x_abs, dy, dz, alpha, tint, flip_u in soot_layers:
            u0, u1 = (0.99, 0.51) if flip_u else (0.51, 0.99)
            r, g, b = hex_to_linear_rgb(tint)
            rgba = (r, g, b, alpha)
            add_plane(w, h, u0, u1, yaw, wall_sign * x_abs, ty + dy, tz + dz, rgba, rgba)

    pos_arr = np.array(positions, dtype=np.float32)
    norm_arr = np.array(normals, dtype=np.float32)
    uv_arr = np.array(uvs, dtype=np.float32)
    col_arr = np.array(colors, dtype=np.float32)
    idx_arr = np.array(indices, dtype=np.uint16)

    pos_bytes = pos_arr.tobytes()
    norm_bytes = norm_arr.tobytes()
    uv_bytes = uv_arr.tobytes()
    col_bytes = col_arr.tobytes()
    idx_bytes = idx_arr.tobytes()
    if len(idx_bytes) % 4 != 0:
        idx_bytes += b"\x00" * (4 - (len(idx_bytes) % 4))

    bin_blob = bytearray()
    views: list[dict] = []

    def append_view(data: bytes, target: int) -> int:
        offset = len(bin_blob)
        bin_blob.extend(data)
        while len(bin_blob) % 4 != 0:
            bin_blob.append(0)
        view_idx = len(views)
        views.append(
            {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(data),
                "target": target,
            }
        )
        return view_idx

    bv_pos = append_view(pos_bytes, 34962)
    bv_norm = append_view(norm_bytes, 34962)
    bv_uv = append_view(uv_bytes, 34962)
    bv_col = append_view(col_bytes, 34962)
    bv_idx = append_view(idx_bytes, 34963)

    v_count = len(positions)
    i_count = len(indices)

    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "pipeline/ramp/build_depth_haze.py",
        },
        "scene": 0,
        "scenes": [{"name": "ramp_depth_haze", "nodes": [0]}],
        "nodes": [{"name": "ramp_depth_haze_merged", "mesh": 0}],
        "meshes": [
            {
                "name": "ramp_depth_haze_merged",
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
            {
                "bufferView": bv_norm,
                "componentType": 5126,
                "count": v_count,
                "type": "VEC3",
            },
            {
                "bufferView": bv_uv,
                "componentType": 5126,
                "count": v_count,
                "type": "VEC2",
            },
            {
                "bufferView": bv_col,
                "componentType": 5126,
                "count": v_count,
                "type": "VEC4",
            },
            {
                "bufferView": bv_idx,
                "componentType": 5123,
                "count": i_count,
                "type": "SCALAR",
            },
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
    build_atlas_webp(OUT_WEBP)
    v_count, tri_count = build_depth_haze_glb(OUT_GLB)
    print(
        f"wrote {OUT_GLB.relative_to(ROOT)} ({OUT_GLB.stat().st_size} B, {v_count} verts, {tri_count} tris) sha256={sha256_file(OUT_GLB)}"
    )
    print(
        f"wrote {OUT_WEBP.relative_to(ROOT)} ({OUT_WEBP.stat().st_size} B, 256x128 RGBA lossless WebP) sha256={sha256_file(OUT_WEBP)}"
    )


if __name__ == "__main__":
    main()
