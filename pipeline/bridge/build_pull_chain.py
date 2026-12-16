#!/usr/bin/env python3
"""Deterministic builder for the Area 5 Blade Bridge articulated pull chain
(`bridge.bridge-pull-chain`).

Generates:
  - public/assets/bridge_keyroom/bridge_pull_chain.glb
  - public/assets/bridge_keyroom/bridge_pull_chain_albedo.webp
  - public/assets/bridge_keyroom/bridge_pull_chain_roughness.webp
  - public/assets/bridge_keyroom/bridge_pull_chain_bump.webp

Matches the exact local coordinates and dimensions of `bridge_pull_chain` inside
`bridge_pull_chain_group` (src/world/bridge/geometry.ts:906-948):
  - 13 interlocked forged oval iron links (pitch 0.125 m, stretchY 1.48,
    alternating 0 / 90 deg yaw) with hammered flats and forge-weld collars
  - 1 heavy forged iron pull ring at y = -0.230 m (R = 0.11 m, r = 0.024 m)
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "bridge_keyroom"

CHAIN_HEIGHT = 3.0
STEP = CHAIN_HEIGHT / 24.0  # 0.125 m
LINK_COUNT = 13
PULL_STRETCH_Y = 1.48


def _hash_u32(a: int, b: int, c: int = 0) -> int:
    x = (a * 374761393 + b * 668265263 + c * 2147483647) & 0xFFFFFFFF
    x = ((x ^ (x >> 13)) * 1274126177) & 0xFFFFFFFF
    return (x ^ (x >> 16)) & 0xFFFFFFFF


def _build_forged_torus(
    major_r: float,
    minor_r: float,
    radial_segs: int,
    tubular_segs: int,
    center_y: float,
    yaw: float,
    scale_y: float,
    seed_id: int,
    weld_bulge: float = 0.16,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build one hand-forged iron torus link/ring with welded seam collar and hammer facets."""
    cos_y = math.cos(yaw)
    sin_y = math.sin(yaw)

    verts: list[tuple[float, float, float]] = []
    norms: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []

    for j in range(tubular_segs + 1):
        u_frac = j / tubular_segs
        u = u_frac * math.tau
        cu = math.cos(u)
        su = math.sin(u)

        # Forged weld collar bulge near u = 0 (one side of the link)
        d_weld = math.atan2(math.sin(u), math.cos(u))
        collar = weld_bulge * math.exp(-((d_weld / 0.24) ** 2))

        # Slight hand-forged oval/hammer irregularity deterministic per link
        h_u = (_hash_u32(seed_id, j % tubular_segs, 11) / 0xFFFFFFFF) * 2.0 - 1.0
        hammer_u = 1.0 + 0.045 * h_u + collar

        for i in range(radial_segs + 1):
            v_frac = i / radial_segs
            v = v_frac * math.tau
            cv = math.cos(v)
            sv = math.sin(v)

            # Subtle hammered flatening along tube cross-section
            h_v = (_hash_u32(seed_id, j % tubular_segs, i % radial_segs) / 0xFFFFFFFF) * 2.0 - 1.0
            r_local = minor_r * hammer_u * (1.0 + 0.035 * h_v - 0.04 * abs(math.cos(2.0 * v)))

            # Torus in XY plane (matching Three.js TorusGeometry), then scaleY and rotateY(yaw)
            px = (major_r + r_local * cv) * cu
            py = ((major_r + r_local * cv) * su) * scale_y
            pz = r_local * sv

            rx = px * cos_y + pz * sin_y
            ry = py + center_y
            rz = -px * sin_y + pz * cos_y

            # Approximate smooth normal (transformed by inverse transpose of scaleY and yaw)
            nx = cv * cu
            ny = (cv * su) / scale_y
            nz = sv
            nlen = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            nx /= nlen
            ny /= nlen
            nz /= nlen
            rnx = nx * cos_y + nz * sin_y
            rny = ny
            rnz = -nx * sin_y + nz * cos_y

            verts.append((rx, ry, rz))
            norms.append((rnx, rny, rnz))
            uvs.append((u_frac * 2.0, v_frac))

    stride = radial_segs + 1
    indices: list[int] = []
    for j in range(tubular_segs):
        for i in range(radial_segs):
            a = j * stride + i
            b = (j + 1) * stride + i
            c = (j + 1) * stride + (i + 1)
            d = j * stride + (i + 1)
            indices.extend((a, b, d, b, c, d))

    return (
        np.asarray(verts, dtype=np.float32),
        np.asarray(norms, dtype=np.float32),
        np.asarray(uvs, dtype=np.float32),
        np.asarray(indices, dtype=np.uint16),
    )


def build_pull_chain_geometry() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    all_v: list[np.ndarray] = []
    all_n: list[np.ndarray] = []
    all_uv: list[np.ndarray] = []
    all_idx: list[np.ndarray] = []
    v_offset = 0

    for i in range(LINK_COUNT):
        ly = CHAIN_HEIGHT * 0.5 - (i + 0.5) * STEP
        yaw = 0.0 if (i & 1) == 0 else math.pi * 0.5
        v, n, uv, idx = _build_forged_torus(
            major_r=0.044,
            minor_r=0.017,
            radial_segs=8,
            tubular_segs=14,
            center_y=ly,
            yaw=yaw,
            scale_y=PULL_STRETCH_Y,
            seed_id=100 + i * 17,
            weld_bulge=0.18,
        )
        all_v.append(v)
        all_n.append(n)
        all_uv.append(uv)
        all_idx.append((idx.astype(np.uint32) + v_offset).astype(np.uint16))
        v_offset += len(v)

    # Heavy forged pull ring interlocked with the bottom link
    ring_y = CHAIN_HEIGHT * 0.5 - LINK_COUNT * STEP - 0.105
    v, n, uv, idx = _build_forged_torus(
        major_r=0.110,
        minor_r=0.024,
        radial_segs=12,
        tubular_segs=24,
        center_y=ring_y,
        yaw=0.0,
        scale_y=1.0,
        seed_id=901,
        weld_bulge=0.14,
    )
    all_v.append(v)
    all_n.append(n)
    all_uv.append(uv)
    all_idx.append((idx.astype(np.uint32) + v_offset).astype(np.uint16))
    v_offset += len(v)

    return (
        np.concatenate(all_v, axis=0),
        np.concatenate(all_n, axis=0),
        np.concatenate(all_uv, axis=0),
        np.concatenate(all_idx, axis=0),
    )


def write_glb(
    out_path: Path,
    mesh_name: str,
    positions: np.ndarray,
    normals: np.ndarray,
    uvs: np.ndarray,
    indices: np.ndarray,
) -> None:
    pos_bytes = positions.astype("<f4").tobytes()
    norm_bytes = normals.astype("<f4").tobytes()
    uv_bytes = uvs.astype("<f4").tobytes()
    idx_bytes = indices.astype("<u2").tobytes()

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_p = pad4(pos_bytes)
    norm_p = pad4(norm_bytes)
    uv_p = pad4(uv_bytes)
    idx_p = pad4(idx_bytes)

    off_pos = 0
    off_norm = off_pos + len(pos_p)
    off_uv = off_norm + len(norm_p)
    off_idx = off_uv + len(uv_p)
    bin_blob = pos_p + norm_p + uv_p + idx_p

    p_min = positions.min(axis=0).astype(float).tolist()
    p_max = positions.max(axis=0).astype(float).tolist()

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/bridge/build_pull_chain.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": mesh_name, "mesh": 0}],
        "meshes": [
            {
                "name": mesh_name,
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": off_pos, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_norm, "byteLength": len(norm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_uv, "byteLength": len(uv_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_idx, "byteLength": len(idx_bytes), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": int(len(positions)),
                "type": "VEC3",
                "min": p_min,
                "max": p_max,
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": int(len(normals)),
                "type": "VEC3",
            },
            {
                "bufferView": 2,
                "componentType": 5126,
                "count": int(len(uvs)),
                "type": "VEC2",
            },
            {
                "bufferView": 3,
                "componentType": 5123,
                "count": int(len(indices)),
                "type": "SCALAR",
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

    out_path.write_bytes(header + json_chunk + bin_chunk)


def _tileable_fbm(size: int, seed: int, octaves: int = 4) -> np.ndarray:
    rng = np.random.default_rng(seed)
    acc = np.zeros((size, size), dtype=np.float32)
    amp = 0.5
    norm = 0.0
    for oct_i in range(octaves):
        freq = 4 * (2**oct_i)
        grid = rng.random((freq, freq), dtype=np.float32)
        ys = (np.arange(size, dtype=np.float32) / size) * freq
        xs = (np.arange(size, dtype=np.float32) / size) * freq
        y0 = np.floor(ys).astype(np.int32) % freq
        x0 = np.floor(xs).astype(np.int32) % freq
        y1 = (y0 + 1) % freq
        x1 = (x0 + 1) % freq
        fy = ys - np.floor(ys)
        fx = xs - np.floor(xs)
        fy = fy * fy * (3.0 - 2.0 * fy)
        fx = fx * fx * (3.0 - 2.0 * fx)
        v00 = grid[np.ix_(y0, x0)]
        v10 = grid[np.ix_(y0, x1)]
        v01 = grid[np.ix_(y1, x0)]
        v11 = grid[np.ix_(y1, x1)]
        top = v00 * (1.0 - fx[None, :]) + v10 * fx[None, :]
        bot = v01 * (1.0 - fx[None, :]) + v11 * fx[None, :]
        acc += amp * (top * (1.0 - fy[:, None]) + bot * fy[:, None])
        norm += amp
        amp *= 0.5
    return acc / max(norm, 1e-6)


def bake_forged_iron_maps(out_dir: Path, size: int = 256) -> None:
    hammer = _tileable_fbm(size, seed=5361, octaves=4)
    scale_grain = _tileable_fbm(size, seed=5362, octaves=5)
    oxide = _tileable_fbm(size, seed=5363, octaves=4)

    # Hammered wrought-iron albedo: dark charcoal-umber base with warm oxide pits and burnished crests
    crest = np.clip((hammer - 0.42) * 2.2, 0.0, 1.0)
    ox_mask = np.clip((oxide - 0.56) * 2.8, 0.0, 1.0)

    r = 0.24 + 0.14 * crest + 0.07 * ox_mask + 0.04 * (scale_grain - 0.5)
    g = 0.21 + 0.12 * crest + 0.03 * ox_mask + 0.03 * (scale_grain - 0.5)
    b = 0.18 + 0.10 * crest - 0.01 * ox_mask + 0.03 * (scale_grain - 0.5)

    albedo = np.stack([np.clip(r, 0.05, 0.85), np.clip(g, 0.05, 0.85), np.clip(b, 0.05, 0.85)], axis=-1)
    Image.fromarray((albedo * 255.0).round().astype(np.uint8), mode="RGB").save(
        out_dir / "bridge_pull_chain_albedo.webp", format="WEBP", quality=86, method=6
    )

    # Roughness: smoother on burnished hammer crests (~0.28), rougher in forged scale/oxide pits (~0.68)
    rough = np.clip(0.46 - 0.18 * crest + 0.22 * ox_mask + 0.10 * (scale_grain - 0.5), 0.22, 0.78)
    Image.fromarray((rough * 255.0).round().astype(np.uint8), mode="L").save(
        out_dir / "bridge_pull_chain_roughness.webp", format="WEBP", quality=86, method=6
    )

    # Bump height: hammer dimples + fine forge scale
    bump = np.clip(0.55 * hammer + 0.45 * scale_grain, 0.0, 1.0)
    Image.fromarray((bump * 255.0).round().astype(np.uint8), mode="L").save(
        out_dir / "bridge_pull_chain_bump.webp", format="WEBP", quality=86, method=6
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    positions, normals, uvs, indices = build_pull_chain_geometry()
    glb_path = OUT_DIR / "bridge_pull_chain.glb"
    write_glb(glb_path, "bridge_pull_chain", positions, normals, uvs, indices)
    bake_forged_iron_maps(OUT_DIR, size=256)

    for name in (
        "bridge_pull_chain.glb",
        "bridge_pull_chain_albedo.webp",
        "bridge_pull_chain_roughness.webp",
        "bridge_pull_chain_bump.webp",
    ):
        p = OUT_DIR / name
        print(f"  {name}: {p.stat().st_size:,} B")
    print(f"  verts={len(positions)} tris={len(indices) // 3}")


if __name__ == "__main__":
    main()
