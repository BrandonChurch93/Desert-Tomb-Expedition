#!/usr/bin/env python3
"""Deterministic pure-Python builder for Entry Ramp entrance daylight portal plane
and doorway light-spill halo (`ramp.entrance-daylight`).

Outputs:
  - public/assets/ramp/ramp_entrance_daylight.glb       (2 nodes: ramp_entrance_daylight_plane [4v/2t], ramp_entrance_daylight_halo [12v/6t])
  - public/assets/ramp/ramp_entrance_daylight.webp      (256x256 RGBA lossless WebP, right-side-up for flipY=true)
  - public/assets/ramp/ramp_entrance_daylight_halo.webp (64x64 RGBA lossless WebP, right-side-up for flipY=true)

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
OUT_GLB = OUT_DIR / "ramp_entrance_daylight.glb"
OUT_PORTAL_WEBP = OUT_DIR / "ramp_entrance_daylight.webp"
OUT_HALO_WEBP = OUT_DIR / "ramp_entrance_daylight_halo.webp"


def js_round(val: float) -> int:
    """Match JavaScript Math.round() (round half toward +infinity)."""
    return int(math.floor(val + 0.5))


def clamp_u8(val: int) -> int:
    return 0 if val < 0 else 255 if val > 255 else val


def build_portal_webp(out_path: Path) -> None:
    """Exact 256x256 RGBA sunlit desert entrance portal map (right-side-up for flipY=true)."""
    w = 256
    h = 256
    img = np.zeros((h, w, 4), dtype=np.uint8)

    for y in range(h):
        v = y / (h - 1)  # 0 = bottom (floor), 1 = top (sky)
        img_row = (h - 1) - y
        for x in range(w):
            u = x / (w - 1)
            dx = (u - 0.5) * 2.0

            # 1. Sunlit Egyptian desert sky
            sky_t = max(0.0, min(1.0, (v - 0.34) / 0.60))
            sky_curve = math.pow(sky_t, 0.58)
            sun_glow = math.exp(-((u - 0.6) ** 2 * 4.5 + (v - 0.64) ** 2 * 5.0))
            cirrus_band = (
                max(0.0, math.sin(u * 9.0 + v * 16.0 + math.sin(u * 18.0) * 0.6))
                * math.exp(-((v - 0.72) ** 2) / 0.018)
                * 0.09
            )
            r = 228.0 * (1.0 - sky_curve) + 52.0 * sky_curve + 24.0 * sun_glow + 26.0 * cirrus_band
            g = 176.0 * (1.0 - sky_curve) + 116.0 * sky_curve + 18.0 * sun_glow + 22.0 * cirrus_band
            b = 108.0 * (1.0 - sky_curve) + 204.0 * sky_curve + 8.0 * sun_glow + 16.0 * cirrus_band

            # 2a. Far atmospheric desert ridge
            far_ridge_h = (
                0.44
                + 0.045 * math.sin(u * math.pi * 1.9 + 1.9)
                + 0.022 * math.cos(u * math.pi * 5.2 + 0.4)
            )
            if v < far_ridge_h:
                far_edge = min(1.0, (far_ridge_h - v) / 0.014)
                r = r * (1.0 - far_edge * 0.72) + 194.0 * (far_edge * 0.72)
                g = g * (1.0 - far_edge * 0.72) + 152.0 * (far_edge * 0.72)
                b = b * (1.0 - far_edge * 0.72) + 106.0 * (far_edge * 0.72)

            # 2b. Distant sunlit sandstone mesa ridge
            mesa_h = (
                0.38
                + 0.075 * math.sin(u * math.pi * 2.4 + 0.5)
                + 0.045 * math.sin(u * math.pi * 6.2 + 1.8)
                + 0.02 * math.cos(u * math.pi * 13.0)
            )
            if v < mesa_h:
                edge = min(1.0, (mesa_h - v) / 0.011)
                slope = (
                    0.075 * math.pi * 2.4 * math.cos(u * math.pi * 2.4 + 0.5)
                    + 0.045 * math.pi * 6.2 * math.cos(u * math.pi * 6.2 + 1.8)
                )
                sun_face = max(0.74, min(1.22, 1.0 - slope * 0.20))
                strata = 0.87 + 0.13 * math.sin(v * 115.0 + u * 5.5) + 0.05 * math.cos(v * 230.0)
                crest_rim = math.exp(-max(0.0, mesa_h - v) / 0.015) * 0.16
                mr = min(244.0, (174.0 * strata * sun_face) + 32.0 * crest_rim)
                mg = min(210.0, (112.0 * strata * sun_face) + 22.0 * crest_rim)
                mb = min(162.0, (58.0 * strata * sun_face) + 12.0 * crest_rim)
                r = r * (1.0 - edge) + mr * edge
                g = g * (1.0 - edge) + mg * edge
                b = b * (1.0 - edge) + mb * edge

            # 3. Sunlit golden desert sand courtyard / canyon floor
            sand_h = (
                0.34
                + 0.022 * math.sin(u * math.pi * 2.4 + 0.45)
                + 0.011 * math.cos(u * math.pi * 5.2 - 0.8)
            )
            if v < sand_h:
                edge = min(1.0, (sand_h - v) / 0.024)
                sand_t = v / sand_h
                dune_ridge_v = (
                    0.235
                    + 0.036 * math.sin(u * math.pi * 2.2 - 0.65)
                    + 0.014 * math.cos(u * math.pi * 4.8 + 0.5)
                )
                ridge_delta = v - dune_ridge_v
                dune_slope = math.cos(u * math.pi * 2.2 - 0.65)
                slip_shadow = (
                    (1.0 - abs(ridge_delta) / 0.095) * max(0.0, 0.35 - dune_slope * 0.45) * 0.32
                    if -0.095 < ridge_delta < 0.0
                    else 0.0
                )
                ridge_rim = math.exp(-((ridge_delta / 0.014) ** 2)) * 0.14
                persp_y = math.pow(sand_t, 0.72) * 38.0
                dune_wave = (
                    0.56 * math.sin(persp_y + math.sin(u * 9.5 + sand_t * 4.0) * 1.2)
                    + 0.29 * math.cos(persp_y * 1.85 - u * 14.0 + 0.8)
                    + 0.15 * math.sin(persp_y * 3.1 + u * 23.0)
                )
                ripple = 0.94 + 0.085 * dune_wave * (1.0 - 0.32 * sand_t)
                side_swell = 1.0 + 0.065 * math.sin(u * math.pi * 2.0 - 0.4) * (1.0 - sand_t * 0.55)
                thresh_shade = 0.68 + 0.32 * min(1.0, v / 0.13)
                dune_light = (1.0 - slip_shadow + ridge_rim) * ripple * side_swell * thresh_shade
                sr = min(248.0, (164.0 + 50.0 * sand_t) * dune_light)
                sg = min(220.0, (118.0 + 43.0 * sand_t) * dune_light)
                sb = min(170.0, (68.0 + 34.0 * sand_t) * dune_light)
                r = r * (1.0 - edge) + sr * edge
                g = g * (1.0 - edge) + sg * edge
                b = b * (1.0 - edge) + sb * edge

            # 4. Midground sunlit sandstone canyon cliffs framing left & right edges
            ledge_step_l = 0.012 * math.sin(v * 46.0 + 0.9)
            ledge_step_r = 0.011 * math.sin(v * 42.0 + 2.4)
            cliff_left = 0.21 + 0.048 * math.sin(v * 11.0 + 0.4) + 0.022 * math.cos(v * 23.0) + ledge_step_l - 0.08 * v
            cliff_right = 0.8 + 0.044 * math.sin(v * 10.0 + 2.1) + 0.018 * math.cos(v * 21.0) + ledge_step_r + 0.06 * v
            in_left = max(0.0, min(1.0, (cliff_left - u) / 0.016))
            in_right = max(0.0, min(1.0, (u - cliff_right) / 0.016))
            cliff_mask = max(in_left, in_right)
            if cliff_mask > 0.0:
                strata_main = 0.82 + 0.18 * math.sin(v * 58.0 + u * 8.0 + 0.5 * math.sin(v * 19.0))
                strata_fine = 0.92 + 0.08 * math.cos(v * 134.0 - u * 14.0)
                fissure = 0.90 + 0.10 * math.sin(u * 95.0 + math.sin(v * 27.0) * 1.4)
                edge_dist = max(0.0, u - cliff_right) if in_right > 0.0 else max(0.0, cliff_left - u)
                edge_rim = math.exp(-edge_dist / 0.026) * (0.28 if in_right > 0.0 else 0.18)
                sun_rim = (1.15 if in_right > 0.0 else 0.90) + edge_rim
                rock_shade = strata_main * strata_fine * fissure * sun_rim
                base_dust = max(0.0, min(1.0, (0.34 - v) / 0.22)) * 0.42
                cr = 132.0 * rock_shade * (1.0 - base_dust) + 196.0 * base_dust
                cg = 88.0 * rock_shade * (1.0 - base_dust) + 152.0 * base_dust
                cb = 48.0 * rock_shade * (1.0 - base_dust) + 96.0 * base_dust
                r = r * (1.0 - cliff_mask) + cr * cliff_mask
                g = g * (1.0 - cliff_mask) + cg * cliff_mask
                b = b * (1.0 - cliff_mask) + cb * cliff_mask

            # 5. Gentle warm atmospheric daylight haze near center-top
            haze = 0.045 * math.exp(-((dx * 0.9) ** 2 + ((v - 0.56) * 1.5) ** 2))
            r = r * (1.0 - haze) + 236.0 * haze
            g = g * (1.0 - haze) + 206.0 * haze
            b = b * (1.0 - haze) + 150.0 * haze

            # 6. Weathered sandstone doorway jamb/lintel chips + soft architectural frame roll-off
            chip_wave_l = 0.082 + 0.011 * math.sin(v * 33.0 + 0.8) + 0.007 * math.cos(v * 71.0)
            chip_wave_r = 0.082 + 0.012 * math.sin(v * 29.0 + 2.3) + 0.007 * math.cos(v * 63.0)
            chip_wave_t = 0.122 + 0.010 * math.sin(u * 27.0 + 1.1) + 0.006 * math.cos(u * 59.0)
            jamb_l = max(0.0, min(1.0, (chip_wave_l - u) / 0.010))
            jamb_r = max(0.0, min(1.0, (u - (1.0 - chip_wave_r)) / 0.010))
            lintel_t = max(0.0, min(1.0, (v - (1.0 - chip_wave_t)) / 0.012))
            chip_mask = max(jamb_l, jamb_r, lintel_t)
            if chip_mask > 0.0:
                chip_shade = 0.82 + 0.18 * math.sin((u + v) * 92.0)
                lintel_edge_dist = max(0.0, v - (1.0 - chip_wave_t))
                lintel_bevel = lintel_t * max(0.0, 1.0 - lintel_edge_dist / 0.072) * (1.0 - 0.35 * dx * dx)
                stone_r = 60.0 * chip_shade + 96.0 * lintel_bevel
                stone_g = 42.0 * chip_shade + 70.0 * lintel_bevel
                stone_b = 24.0 * chip_shade + 38.0 * lintel_bevel
                blend = chip_mask * (0.88 - 0.14 * lintel_bevel)
                r = r * (1.0 - blend) + stone_r * blend
                g = g * (1.0 - blend) + stone_g * blend
                b = b * (1.0 - blend) + stone_b * blend

            frame_vignette = (
                1.0
                - 0.22 * math.pow(max(0.0, (v - 0.72) / 0.28), 1.6)
                - 0.16 * math.pow(max(0.0, (abs(dx) - 0.68) / 0.32), 1.6)
                - 0.14 * math.pow(max(0.0, (0.14 - v) / 0.14), 1.5)
            )
            r *= frame_vignette
            g *= frame_vignette
            b *= frame_vignette

            img[img_row, x, 0] = clamp_u8(js_round(r))
            img[img_row, x, 1] = clamp_u8(js_round(g))
            img[img_row, x, 2] = clamp_u8(js_round(b))
            img[img_row, x, 3] = 255

    Image.fromarray(img, mode="RGBA").save(out_path, format="WEBP", lossless=True, method=6)


def build_halo_webp(out_path: Path) -> None:
    """Exact 64x64 RGBA radial atmospheric daylight bloom texture (right-side-up for flipY=true)."""
    size = 64
    img = np.zeros((size, size, 4), dtype=np.uint8)
    for y in range(size):
        ny = (y / 63.0) * 2.0 - 1.0
        img_row = (size - 1) - y
        for x in range(size):
            nx = (x / 63.0) * 2.0 - 1.0
            d = math.sqrt(nx * nx * 0.92 + ny * ny * 0.92)
            falloff = max(0.0, 1.0 - d)
            a = clamp_u8(js_round(255.0 * falloff * falloff * falloff))
            img[img_row, x, 0] = 248
            img[img_row, x, 1] = 216
            img[img_row, x, 2] = 158
            img[img_row, x, 3] = a
    Image.fromarray(img, mode="RGBA").save(out_path, format="WEBP", lossless=True, method=6)


def make_plane_facing_neg_z(w: float, h: float, cx: float, cy: float, cz: float):
    """Exact match for THREE.PlaneGeometry(w, h) rotated by PI around Y and translated to (cx, cy, cz)."""
    hw = w * 0.5
    hh = h * 0.5
    # PlaneGeometry local verts: (-hw, +hh, 0) uv(0,1); (+hw, +hh, 0) uv(1,1); (-hw, -hh, 0) uv(0,0); (+hw, -hh, 0) uv(1,0)
    # After rotateY(PI): x -> -x, z -> -z, normal (0, 0, -1)
    pos = [
        (cx + hw, cy + hh, cz),  # 0: u=0, v=1
        (cx - hw, cy + hh, cz),  # 1: u=1, v=1
        (cx + hw, cy - hh, cz),  # 2: u=0, v=0
        (cx - hw, cy - hh, cz),  # 3: u=1, v=0
    ]
    norm = [(0.0, 0.0, -1.0)] * 4
    uv = [(0.0, 1.0), (1.0, 1.0), (0.0, 0.0), (1.0, 0.0)]
    idx = [0, 2, 1, 2, 3, 1]
    return pos, norm, uv, idx


def build_entrance_daylight_glb(out_path: Path) -> tuple[int, int]:
    # Node 0: ramp_entrance_daylight_plane (4.56 x 4.26 at (0, 2.08, -0.14), facing -Z)
    p_pos, p_norm, p_uv, p_idx = make_plane_facing_neg_z(4.56, 4.26, 0.0, 2.08, -0.14)

    # Node 1: ramp_entrance_daylight_halo (3 merged planes at z=-0.36, -0.95, -1.75)
    h_pos: list[tuple[float, float, float]] = []
    h_norm: list[tuple[float, float, float]] = []
    h_uv: list[tuple[float, float]] = []
    h_idx: list[int] = []
    for z_pos, scale in ((-0.36, 1.0), (-0.95, 1.08), (-1.75, 1.16)):
        base = len(h_pos)
        pos, norm, uv, idx = make_plane_facing_neg_z(5.6 * scale, 5.1 * scale, 0.0, 2.02 + 0.125 * z_pos, z_pos)
        h_pos.extend(pos)
        h_norm.extend(norm)
        h_uv.extend(uv)
        h_idx.extend(i + base for i in idx)

    bin_blob = bytearray()
    views: list[dict] = []
    accessors: list[dict] = []

    def add_mesh_accessors(pos_l, norm_l, uv_l, idx_l):
        pos_arr = np.array(pos_l, dtype=np.float32)
        norm_arr = np.array(norm_l, dtype=np.float32)
        uv_arr = np.array(uv_l, dtype=np.float32)
        idx_arr = np.array(idx_l, dtype=np.uint16)

        def append_view(data: bytes, target: int) -> int:
            offset = len(bin_blob)
            bin_blob.extend(data)
            while len(bin_blob) % 4 != 0:
                bin_blob.append(0)
            v_i = len(views)
            views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(data), "target": target})
            return v_i

        bv_pos = append_view(pos_arr.tobytes(), 34962)
        bv_norm = append_view(norm_arr.tobytes(), 34962)
        bv_uv = append_view(uv_arr.tobytes(), 34962)
        bv_idx = append_view(idx_arr.tobytes(), 34963)

        a0 = len(accessors)
        accessors.extend(
            [
                {
                    "bufferView": bv_pos,
                    "componentType": 5126,
                    "count": len(pos_l),
                    "type": "VEC3",
                    "min": [float(x) for x in pos_arr.min(axis=0)],
                    "max": [float(x) for x in pos_arr.max(axis=0)],
                },
                {"bufferView": bv_norm, "componentType": 5126, "count": len(norm_l), "type": "VEC3"},
                {"bufferView": bv_uv, "componentType": 5126, "count": len(uv_l), "type": "VEC2"},
                {"bufferView": bv_idx, "componentType": 5123, "count": len(idx_l), "type": "SCALAR"},
            ]
        )
        return a0, a0 + 1, a0 + 2, a0 + 3

    pp, pn, pu, pi = add_mesh_accessors(p_pos, p_norm, p_uv, p_idx)
    hp, hn, hu, hi = add_mesh_accessors(h_pos, h_norm, h_uv, h_idx)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/ramp/build_entrance_daylight.py"},
        "scene": 0,
        "scenes": [{"name": "ramp_entrance_daylight", "nodes": [0, 1]}],
        "nodes": [
            {"name": "ramp_entrance_daylight_plane", "mesh": 0},
            {"name": "ramp_entrance_daylight_halo", "mesh": 1},
        ],
        "meshes": [
            {
                "name": "ramp_entrance_daylight_plane",
                "primitives": [{"attributes": {"POSITION": pp, "NORMAL": pn, "TEXCOORD_0": pu}, "indices": pi, "mode": 4}],
            },
            {
                "name": "ramp_entrance_daylight_halo",
                "primitives": [{"attributes": {"POSITION": hp, "NORMAL": hn, "TEXCOORD_0": hu}, "indices": hi, "mode": 4}],
            },
        ],
        "accessors": accessors,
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
    return len(p_pos) + len(h_pos), (len(p_idx) + len(h_idx)) // 3


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_portal_webp(OUT_PORTAL_WEBP)
    build_halo_webp(OUT_HALO_WEBP)
    v_count, tri_count = build_entrance_daylight_glb(OUT_GLB)
    print(
        f"wrote {OUT_GLB.relative_to(ROOT)} ({OUT_GLB.stat().st_size} B, {v_count} verts, {tri_count} tris) sha256={sha256_file(OUT_GLB)}"
    )
    print(
        f"wrote {OUT_PORTAL_WEBP.relative_to(ROOT)} ({OUT_PORTAL_WEBP.stat().st_size} B, 256x256 RGBA lossless WebP) sha256={sha256_file(OUT_PORTAL_WEBP)}"
    )
    print(
        f"wrote {OUT_HALO_WEBP.relative_to(ROOT)} ({OUT_HALO_WEBP.stat().st_size} B, 64x64 RGBA lossless WebP) sha256={sha256_file(OUT_HALO_WEBP)}"
    )


if __name__ == "__main__":
    main()
