#!/usr/bin/env python3
"""Deterministic builder for Area 6 Key Room exit doorway haze (`keyroom.exit-haze`).

Outputs:
  - public/assets/keyroom/exit_haze.glb (mesh: keyroom_exit_haze, 1.65 x 2.25 m card)
  - public/assets/keyroom/exit_haze.webp (256x256 RGBA volumetric dusty haze & diagonal torchlight shafts)
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "keyroom"


def smoothstep01(t: np.ndarray) -> np.ndarray:
    c = np.clip(t, 0.0, 1.0)
    return c * c * (3.0 - 2.0 * c)


def write_plane_glb(out_path: Path, width: float, height: float, mesh_name: str) -> None:
    hw = width * 0.5
    hh = height * 0.5
    # Exact Three.js PlaneGeometry(width, height, 1, 1) vertex order, normals, UVs, and winding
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
        "asset": {"version": "2.0", "generator": "keyroom-exit-haze-builder"},
        "scene": 0,
        "scenes": [{"name": "keyroom_exit_haze_scene", "nodes": [0]}],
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


def build_exit_haze_image(size: int = 256) -> Image.Image:
    y_grid, x_grid = np.mgrid[0:size, 0:size].astype(np.float64)
    u = x_grid / size
    v = 1.0 - (y_grid / size)  # 0 = bottom, 1 = top (matching textures.ts)

    env_y = np.power(smoothstep01((v - 0.04) / 0.22) * smoothstep01((0.95 - v) / 0.24), 1.35)
    env_x = np.power(smoothstep01((u - 0.05) / 0.24) * smoothstep01((0.95 - u) / 0.22), 1.35)
    floor_mist_v = np.exp(-np.power((v - 0.24) / 0.26, 2.0))
    floor_mist_u = np.exp(-np.power((u - 0.50) / 0.38, 2.0))

    dx = u - 1.18
    dy = v - 0.88
    dist = np.hypot(dx, dy)
    angle = np.arctan2(dy, dx)
    radial_falloff = np.exp(-dist * 0.68) * (0.36 + 0.64 * smoothstep01(u / 0.85))
    ray_upper = np.exp(-np.power((angle + 2.66) / 0.095, 2.0))
    ray_mid = np.exp(-np.power((angle + 2.40) / 0.105, 2.0))
    ray_lower = np.exp(-np.power((angle + 2.13) / 0.115, 2.0))
    soft_halo = np.exp(-np.power((angle + 2.40) / 0.38, 2.0))
    soft_rays = (ray_upper * 0.76 + ray_mid * 0.88 + ray_lower * 0.70 + soft_halo * 0.24) * radial_falloff

    # Smooth deterministic multi-octave dust cloud
    tau = 2.0 * math.pi
    cloud_coarse = 0.5 + 0.26 * np.sin(u * tau * 2.0 + 0.4 * np.cos(v * tau * 2.0)) + 0.18 * np.cos(v * tau * 3.0 - 0.3 * np.sin(u * tau * 3.0))
    cloud_fine = 0.5 + 0.22 * np.sin((u * 5.0 + v * 4.0) * tau + 0.7) + 0.16 * np.cos((u * 7.0 - v * 6.0) * tau + 1.4)
    dust_cloud = np.clip(0.58 * cloud_coarse + 0.42 * cloud_fine, 0.0, 1.0)

    ray_contrib = 0.90 * soft_rays * (0.58 + 0.54 * dust_cloud)
    mist_contrib = 0.64 * floor_mist_v * floor_mist_u * (0.32 + 0.88 * dust_cloud)
    mist = np.maximum(0.0, env_x * env_y * (ray_contrib + mist_contrib))

    ray_share = ray_contrib / np.maximum(1e-4, ray_contrib + mist_contrib)
    r = np.clip(206.0 + ray_share * 32.0 + dust_cloud * 10.0, 0.0, 255.0)
    g = np.clip(200.0 + ray_share * 16.0 + dust_cloud * 9.0, 0.0, 255.0)
    b = np.clip(192.0 - ray_share * 24.0 + dust_cloud * 8.0, 0.0, 255.0)
    a = np.clip(np.minimum(0.92, mist) * 255.0, 0.0, 255.0)

    rgba = np.stack([r, g, b, a], axis=-1).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    glb_path = OUT_DIR / "exit_haze.glb"
    webp_path = OUT_DIR / "exit_haze.webp"
    write_plane_glb(glb_path, 1.65, 2.25, "keyroom_exit_haze")
    img = build_exit_haze_image(256)
    img.save(webp_path, format="WEBP", quality=88, method=6)
    for p in (glb_path, webp_path):
        print(f"WROTE {p.relative_to(ROOT)} ({p.stat().st_size} B)")


if __name__ == "__main__":
    main()
