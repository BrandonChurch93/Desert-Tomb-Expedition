#!/usr/bin/env python3
"""Build wall-torch charcoal soot plumes & bracket shadow mesh + RGBA WebP for Area 6 (`keyroom.torch-soot-plumes`).

Generates:
  - public/assets/keyroom/torch_soot_plumes.glb (node/mesh: keyroom_torch_soot_plumes)
  - public/assets/keyroom/torch_soot_plume.webp (256x256 RGBA feathered rising charcoal soot plume)

Deterministic, zero bpy, pure Python + numpy + Pillow.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path

import numpy as np
from PIL import Image


REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "keyroom"

BOUNDS_MIN = (-2.6, -3.5, -70.0)
BOUNDS_MAX = (1.4, -0.5, -66.0)

TORCHES = [
    {
        "bracketPos": (-1.49, -1.86, -69.88),
        "flamePos": (-1.49, -1.52, -69.82),
        "wallNormal": (0.0, 0.0, 1.0),
    },
    {
        "bracketPos": (1.28, -1.68, -67.4),
        "flamePos": (1.20, -1.34, -67.4),
        "wallNormal": (-1.0, 0.0, 0.0),
    },
]


def make_quad(w: float, h: float, tx: float, ty: float, tz: float, rot_y: float, rot_z: float) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build a single UV-mapped wall-facing quad matching THREE.PlaneGeometry(w, h) + Euler(0, rot_y, rot_z)."""
    hw, hh = w * 0.5, h * 0.5
    local_pos = np.array(
        [
            [-hw, hh, 0.0],
            [hw, hh, 0.0],
            [-hw, -hh, 0.0],
            [hw, -hh, 0.0],
        ],
        dtype=np.float32,
    )
    uv = np.array(
        [
            [0.0, 1.0],
            [1.0, 1.0],
            [0.0, 0.0],
            [1.0, 0.0],
        ],
        dtype=np.float32,
    )
    idx = np.array([0, 2, 1, 2, 3, 1], dtype=np.uint32)

    # Three.js default Euler XYZ with rx=0: R = Ry(rot_y) * Rz(rot_z)
    cz, sz = math.cos(rot_z), math.sin(rot_z)
    cy, sy = math.cos(rot_y), math.sin(rot_y)
    rz_mat = np.array([[cz, -sz, 0.0], [sz, cz, 0.0], [0.0, 0.0, 1.0]], dtype=np.float32)
    ry_mat = np.array([[cy, 0.0, sy], [0.0, 1.0, 0.0], [-sy, 0.0, cy]], dtype=np.float32)
    rot = ry_mat @ rz_mat

    wpos = (local_pos @ rot.T) + np.array([tx, ty, tz], dtype=np.float32)
    n_dir = rot @ np.array([0.0, 0.0, 1.0], dtype=np.float32)
    norms = np.tile(n_dir[None, :], (4, 1)).astype(np.float32)
    return wpos, norms, uv, idx


def tiled_value_noise(size: int, period: int, rng: np.random.Generator) -> np.ndarray:
    grid = rng.uniform(0.0, 1.0, (period, period)).astype(np.float32)
    y_idx, x_idx = np.mgrid[0:size, 0:size].astype(np.float32)
    fx = (x_idx / size) * period
    fy = (y_idx / size) * period
    x0 = np.floor(fx).astype(np.int32) % period
    y0 = np.floor(fy).astype(np.int32) % period
    x1 = (x0 + 1) % period
    y1 = (y0 + 1) % period
    tx = fx - np.floor(fx)
    ty = fy - np.floor(fy)
    sx = tx * tx * (3.0 - 2.0 * tx)
    sy = ty * ty * (3.0 - 2.0 * ty)
    n00 = grid[y0, x0]
    n10 = grid[y0, x1]
    n01 = grid[y1, x0]
    n11 = grid[y1, x1]
    nx0 = n00 + (n10 - n00) * sx
    nx1 = n01 + (n11 - n01) * sx
    return nx0 + (nx1 - nx0) * sy


def build_soot_texture(out_dir: Path) -> Path:
    """Generate deterministic 256x256 RGBA feathered rising charcoal soot plume matching S07."""
    size = 256
    rng = np.random.default_rng(5286)

    y_idx, x_idx = np.mgrid[0:size, 0:size].astype(np.float32)
    # v = 0 at bottom (near flame), v = 1 at top (rising smoke fan)
    v = 1.0 - y_idx / (size - 1)
    u = x_idx / (size - 1) - 0.5

    wisp_low = tiled_value_noise(size, 5, rng)
    wisp_mid = tiled_value_noise(size, 11, rng)
    wisp_noise = wisp_low * 0.65 + wisp_mid * 0.35
    fine_grain = tiled_value_noise(size, 18, rng)

    drift = (wisp_noise - 0.5) * 0.14 * v
    half_w = 0.13 + np.power(np.clip(v, 0.0, 1.0), 0.72) * 0.28
    dx = np.abs(u - drift) / half_w
    horiz = np.where(dx >= 1.0, 0.0, np.power(np.clip(1.0 - dx * dx, 0.0, 1.0), 2.2))

    v_rise = np.clip((v - 0.03) / 0.24, 0.0, 1.0)
    v_fade = np.clip(1.0 - np.maximum(0.0, v - 0.22) / 0.76, 0.0, 1.0)
    vert = np.power(v_rise, 1.3) * np.power(v_fade, 1.45)

    margin = 20.0
    edge_mask = np.clip(
        np.minimum(
            np.minimum(x_idx / margin, (size - 1 - x_idx) / margin),
            np.minimum(y_idx / margin, (size - 1 - y_idx) / margin),
        ),
        0.0,
        1.0,
    )

    density = horiz * vert * (0.72 + wisp_noise * 0.36) * (0.86 + fine_grain * 0.20) * edge_mask
    alpha = np.clip(density * 0.78, 0.0, 0.66)

    ash = 0.85 + fine_grain * 0.30
    r = np.clip((24.0 * ash) / 255.0, 0.0, 1.0)
    g = np.clip((19.0 * ash) / 255.0, 0.0, 1.0)
    b = np.clip((15.0 * ash) / 255.0, 0.0, 1.0)

    rgba = np.stack([r, g, b, alpha], axis=-1)
    img = Image.fromarray((rgba * 255.0).astype(np.uint8), mode="RGBA")
    out_path = out_dir / "torch_soot_plume.webp"
    img.save(out_path, format="WEBP", quality=86, method=6)
    return out_path


def write_glb(out_path: Path, pos: np.ndarray, norms: np.ndarray, uv: np.ndarray, idx: np.ndarray) -> None:
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_b = pad4(pos.astype("<f4").tobytes())
    norm_b = pad4(norms.astype("<f4").tobytes())
    uv_b = pad4(uv.astype("<f4").tobytes())
    idx_u16 = idx.astype("<u2")
    idx_b = pad4(idx_u16.tobytes())

    chunks = [pos_b, norm_b, uv_b, idx_b]
    offsets = []
    cur = 0
    for c in chunks:
        offsets.append(cur)
        cur += len(c)
    bin_blob = b"".join(chunks)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/keyroom/build_torch_soot_plumes.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "keyroom_torch_soot_plumes"}],
        "materials": [
            {
                "name": "keyroom_torch_soot_plume",
                "alphaMode": "BLEND",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 0.92],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 1.0,
                },
            }
        ],
        "meshes": [
            {
                "name": "keyroom_torch_soot_plumes",
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "material": 0,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": len(pos_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": len(norm_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": len(uv_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": len(idx_b), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": int(pos.shape[0]),
                "type": "VEC3",
                "min": pos.min(axis=0).astype(float).tolist(),
                "max": pos.max(axis=0).astype(float).tolist(),
            },
            {"bufferView": 1, "componentType": 5126, "count": int(norms.shape[0]), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": int(uv.shape[0]), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5123, "count": int(idx_u16.shape[0]), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    if len(json_bytes) % 4:
        json_bytes += b" " * (4 - (len(json_bytes) % 4))

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    out_path.write_bytes(header + json_chunk + bin_chunk)


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    quads = []
    for t in TORCHES:
        nx, _, nz = t["wallNormal"]
        fx, fy, fz = t["flamePos"]
        bx, by, bz = t["bracketPos"]
        wall_x = (BOUNDS_MAX[0] - 0.008 if nx < 0 else BOUNDS_MIN[0] + 0.008) if nx != 0 else fx
        wall_z = (BOUNDS_MIN[2] + 0.008 if nz > 0 else BOUNDS_MAX[2] - 0.008) if nz != 0 else fz
        rot_y = math.atan2(nx, nz)
        quads.append(make_quad(0.92, 1.32, wall_x, fy + 0.44, wall_z, rot_y, 0.0))

        b_wall_x = (BOUNDS_MAX[0] - 0.006 if nx < 0 else BOUNDS_MIN[0] + 0.006) if nx != 0 else bx
        b_wall_z = (BOUNDS_MIN[2] + 0.006 if nz > 0 else BOUNDS_MAX[2] - 0.006) if nz != 0 else bz
        quads.append(make_quad(0.42, 0.68, b_wall_x, by - 0.14, b_wall_z, rot_y, math.pi))

    # Right-wall torch holder bracket contact shadow
    quads.append(make_quad(0.36, 0.56, BOUNDS_MAX[0] - 0.006, -2.18, -67.05, -math.pi * 0.5, math.pi))

    all_pos, all_norms, all_uv, all_idx = [], [], [], []
    offset = 0
    for p, n, u, ix in quads:
        all_pos.append(p)
        all_norms.append(n)
        all_uv.append(u)
        all_idx.append(ix + offset)
        offset += p.shape[0]

    pos = np.concatenate(all_pos, axis=0)
    norms = np.concatenate(all_norms, axis=0)
    uv = np.concatenate(all_uv, axis=0)
    idx = np.concatenate(all_idx, axis=0)

    glb_path = OUT_DIR / "torch_soot_plumes.glb"
    write_glb(glb_path, pos, norms, uv, idx)
    map_path = build_soot_texture(OUT_DIR)

    total = 0
    for p in (glb_path, map_path):
        sz = os.path.getsize(p)
        total += sz
        print(f"{p.relative_to(REPO_ROOT)}  bytes={sz}  sha256={sha256_file(p)}")
    print(f"verts={pos.shape[0]} tris={idx.shape[0] // 3} total_bytes={total}")


if __name__ == "__main__":
    main()
