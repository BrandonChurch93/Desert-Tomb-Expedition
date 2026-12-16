#!/usr/bin/env python3
"""Deterministic builder for Area 8 Burial Chamber rising smoke veil (`burial.chamber-smoke-veil`).

Replaces the code-built PlaneGeometry(6.0, 2.85) + SMOKE_VEIL_FRAG ShaderMaterial in
`src/world/burial/chamber/fire.ts` with a made GLB card and baked RGBA WebP map:
  - public/assets/burial/chamber/burial_smoke_veil.glb  (mesh: burial_chamber_smoke_veil, 6.0 x 2.85 m)
  - public/assets/burial/chamber/burial_smoke_veil.webp (512x256 RGBA rising fire-lit amber/vault smoke veil)
"""

from __future__ import annotations

import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "burial" / "chamber"

WIDTH_M = 6.0
HEIGHT_M = 2.85
MESH_NAME = "burial_chamber_smoke_veil"
TEX_W = 512
TEX_H = 256
STRENGTH = 0.30


def write_plane_glb(out_path: Path, width: float, height: float, mesh_name: str) -> None:
    hw = width * 0.5
    hh = height * 0.5
    # Exact Three.js PlaneGeometry(width, height, 1, 1) corners, normals, winding;
    # glTF UV origin is top-left (flipY=false), matching y=0 (vUv.y=1) -> top (+hh).
    pos = np.array(
        [
            [-hw, hh, 0.0],
            [hw, hh, 0.0],
            [-hw, -hh, 0.0],
            [hw, -hh, 0.0],
        ],
        dtype=np.float32,
    )
    norm = np.array(
        [
            [0.0, 0.0, 1.0],
            [0.0, 0.0, 1.0],
            [0.0, 0.0, 1.0],
            [0.0, 0.0, 1.0],
        ],
        dtype=np.float32,
    )
    uv = np.array(
        [
            [0.0, 0.0],
            [1.0, 0.0],
            [0.0, 1.0],
            [1.0, 1.0],
        ],
        dtype=np.float32,
    )
    idx = np.array([0, 2, 1, 2, 3, 1], dtype=np.uint16)

    buf = bytearray()
    buffer_views = []
    accessors = []

    def append_arr(arr: np.ndarray, target: int, comp_type: int, acc_type: str, minmax: bool = False) -> int:
        while len(buf) % 4 != 0:
            buf.append(0)
        offset = len(buf)
        raw = np.ascontiguousarray(arr).tobytes()
        buf.extend(raw)
        bv = len(buffer_views)
        buffer_views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(raw), "target": target})
        acc = {
            "bufferView": bv,
            "componentType": comp_type,
            "count": int(arr.shape[0]),
            "type": acc_type,
        }
        if minmax:
            acc["min"] = [float(x) for x in arr.min(axis=0)]
            acc["max"] = [float(x) for x in arr.max(axis=0)]
        ai = len(accessors)
        accessors.append(acc)
        return ai

    a_pos = append_arr(pos, 34962, 5126, "VEC3", minmax=True)
    a_norm = append_arr(norm, 34962, 5126, "VEC3")
    a_uv = append_arr(uv, 34962, 5126, "VEC2")
    a_idx = append_arr(idx, 34963, 5123, "SCALAR")

    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "burial-smoke-veil-builder"},
        "scene": 0,
        "scenes": [{"name": "burial_smoke_veil_scene", "nodes": [0]}],
        "nodes": [{"name": mesh_name, "mesh": 0}],
        "meshes": [
            {
                "name": mesh_name,
                "primitives": [
                    {
                        "attributes": {"POSITION": a_pos, "NORMAL": a_norm, "TEXCOORD_0": a_uv},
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


def _fract(x: np.ndarray) -> np.ndarray:
    return x - np.floor(x)


def _v_hash(px: np.ndarray, py: np.ndarray) -> np.ndarray:
    hx = _fract(px * 123.34)
    hy = _fract(py * 456.21)
    d = hx * (hx + 45.32) + hy * (hy + 45.32)
    hx = hx + d
    hy = hy + d
    return _fract(hx * hy)


def _v_noise(px: np.ndarray, py: np.ndarray) -> np.ndarray:
    ix = np.floor(px)
    iy = np.floor(py)
    fx = px - ix
    fy = py - iy
    fx = fx * fx * (3.0 - 2.0 * fx)
    fy = fy * fy * (3.0 - 2.0 * fy)
    a = _v_hash(ix, iy)
    b = _v_hash(ix + 1.0, iy)
    c = _v_hash(ix, iy + 1.0)
    d = _v_hash(ix + 1.0, iy + 1.0)
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy


def build_smoke_veil_image(width: int = TEX_W, height: int = TEX_H) -> Image.Image:
    y_grid, x_grid = np.mgrid[0:height, 0:width].astype(np.float64)
    u = (x_grid + 0.5) / width
    v = 1.0 - (y_grid + 0.5) / height  # 0 = bottom, 1 = top (matching Three.js PlaneGeometry vUv)

    cx = (u - 0.5) * 2.0
    ax = np.abs(cx)
    ex = 1.0 - np.clip((ax - 0.42) * 1.7857, 0.0, 1.0)
    bot_fade = np.clip((v - 0.02) * 4.5455, 0.0, 1.0)

    px = u * 2.6
    py = v * 1.9
    f1 = _v_noise(px * 1.75 + 1.3, py * 1.75 - 0.7)
    # mat2(0.80, -0.60, 0.60, 0.80) in GLSL is column-major: col0=(0.80,-0.60), col1=(0.60,0.80)
    rx = 0.80 * px + 0.60 * py
    ry = -0.60 * px + 0.80 * py
    f2 = _v_noise(rx * 3.85 + f1 * 0.95, ry * 3.85 - f1 * 0.85)
    fbm = f1 * 0.60 + f2 * 0.40

    asym_top = np.clip(0.96 - 0.11 * cx * cx + 0.07 * (f1 - 0.5), 0.78, 0.99)
    top_start = np.clip(0.54 + 0.12 * (fbm - 0.5), 0.44, asym_top - 0.14)
    ey = bot_fade * (1.0 - np.clip((v - top_start) / np.maximum(asym_top - top_start, 0.01), 0.0, 1.0))
    fall = ex * ey

    upper = np.clip((v - 0.20) * 2.2, 0.0, 1.0)
    vault_zone = np.clip((v - 0.64) * 3.3, 0.0, 1.0)
    base_floor = 0.34 + (0.48 - 0.34) * upper
    billow = base_floor + (1.0 - base_floor) * np.clip((fbm - 0.18) * 1.4706, 0.0, 1.0)
    center_mist = (1.0 - np.clip(ax * 1.12, 0.0, 1.0)) * vault_zone
    flank_plume = np.clip((ax - 0.14) * 2.1, 0.0, 1.0) * (1.0 - np.clip((v - 0.40) * 2.6, 0.0, 1.0))

    r = 0.58 + (0.24 - 0.58) * upper
    g = 0.34 + (0.19 - 0.34) * upper
    b = 0.14 + (0.15 - 0.14) * upper
    r = r + (0.21 - r) * vault_zone
    g = g + (0.23 - g) * vault_zone
    b = b + (0.27 - b) * vault_zone

    sun_clear = 1.0 - 0.56 * (1.0 - np.clip(ax * 2.94, 0.0, 1.0)) * (1.0 - np.clip((v - 0.24) * 2.94, 0.0, 1.0))
    density = 0.66 + 0.32 * flank_plume + 0.28 * center_mist
    alpha = fall * billow * STRENGTH * sun_clear * density

    keep = (ex * bot_fade >= 0.008) & (fall >= 0.008) & (alpha >= 0.008)
    alpha = np.where(keep, np.clip(alpha, 0.0, 0.22), 0.0)

    rgba = np.zeros((height, width, 4), dtype=np.uint8)
    rgba[..., 0] = np.clip(np.rint(r * 255.0), 0, 255).astype(np.uint8)
    rgba[..., 1] = np.clip(np.rint(g * 255.0), 0, 255).astype(np.uint8)
    rgba[..., 2] = np.clip(np.rint(b * 255.0), 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(np.rint(alpha * 255.0), 0, 255).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    glb_path = OUT_DIR / "burial_smoke_veil.glb"
    webp_path = OUT_DIR / "burial_smoke_veil.webp"

    write_plane_glb(glb_path, WIDTH_M, HEIGHT_M, MESH_NAME)
    img = build_smoke_veil_image(TEX_W, TEX_H)
    img.save(webp_path, format="WEBP", quality=92, method=6)

    print(f"wrote {glb_path.relative_to(ROOT)} ({glb_path.stat().st_size} B)")
    print(f"wrote {webp_path.relative_to(ROOT)} ({webp_path.stat().st_size} B)")


if __name__ == "__main__":
    main()
