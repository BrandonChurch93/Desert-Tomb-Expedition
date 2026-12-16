#!/usr/bin/env python3
"""
Deterministic Python builder for the Burial Chamber floor rubble & charcoal
scatter (`burial_floor_rubble_scatter`, part `burial.platform-with-two-steps`).

Replaces the procedural OctahedronGeometry + mergeGeometries + untextured
MeshLambertMaterial in `src/world/burial/chamber/loader.ts` with a prebuilt GLB
and baked 128x128 WebP PBR maps (albedo + ORM). No bpy required.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"


def js_hash(n: float) -> float:
    s = math.sin(n * 127.1 + 311.7) * 43758.5453123
    return s - math.floor(s)


def euler_xyz_matrix(rx: float, ry: float, rz: float) -> np.ndarray:
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], dtype=np.float64)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float64)
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], dtype=np.float64)
    return Rx @ Ry @ Rz


def build_octahedron() -> tuple[np.ndarray, np.ndarray]:
    # Unit octahedron matching Three.js OctahedronGeometry(1, 0)
    verts = np.array(
        [
            [1.0, 0.0, 0.0],
            [-1.0, 0.0, 0.0],
            [0.0, 1.0, 0.0],
            [0.0, -1.0, 0.0],
            [0.0, 0.0, 1.0],
            [0.0, 0.0, -1.0],
        ],
        dtype=np.float64,
    )
    faces = np.array(
        [
            [0, 2, 4],
            [0, 4, 3],
            [0, 3, 5],
            [0, 5, 2],
            [1, 2, 5],
            [1, 5, 3],
            [1, 3, 4],
            [1, 4, 2],
        ],
        dtype=np.int32,
    )
    return verts, faces


def build_rubble_mesh() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    base_verts, base_faces = build_octahedron()
    # Indexed 6-vertex octahedron per chunk (1,080 verts, 1,440 tris total -> ~45 KB GLB)
    base_uvs = np.array(
        [
            [0.0, 0.5],
            [1.0, 0.5],
            [0.5, 1.0],
            [0.5, 0.0],
            [0.25, 0.5],
            [0.75, 0.5],
        ],
        dtype=np.float32,
    )

    all_pos = []
    all_nrm = []
    all_uv = []
    all_idx = []

    count = 180
    v_offset = 0
    for i in range(count):
        x = 0.0
        z = 0.0
        y = -3.5
        size_boost = 1.0
        if i < 44:
            x = (js_hash(i * 3.1 + 1.7) - 0.5) * 3.5
            z = -108.10 - js_hash(i * 5.3 + 2.1) * 3.50
            if abs(x) < 0.88 and z < -108.82 and z > -111.68:
                x = (1.0 if x >= 0 else -1.0) * (0.94 + js_hash(i * 7.1) * 0.80)
            y = -3.0
        elif i < 68:
            x = (js_hash(i * 3.7 + 5.1) - 0.5) * 3.5
            z = -107.53 - js_hash(i * 5.9 + 1.3) * 0.44
            y = -3.25
        elif i < 130:
            x = (js_hash(i * 4.3 + 7.7) - 0.5) * 4.4
            z = -107.48 + (js_hash(i * 6.7 + 2.3) ** 1.6) * 0.70
            if abs(x) > 0.58 and abs(x) < 1.06:
                x = (1.0 if x >= 0 else -1.0) * (0.46 if abs(x) < 0.82 else 1.18)
            y = -3.5
            size_boost = 0.95
        else:
            x = (js_hash(i * 4.7 + 9.3) - 0.5) * 5.0
            z = -105.15 - js_hash(i * 6.1 + 3.9) * 2.25
            if abs(x) > 0.58 and abs(x) < 1.06:
                x = (1.0 if x >= 0 else -1.0) * (0.42 if abs(x) < 0.82 else 1.24)
            y = -3.5
            size_boost = 0.90

        sx = (0.013 + js_hash(i * 11.3) * 0.026) * size_boost
        sy = (0.004 + js_hash(i * 13.7) * 0.009) * size_boost
        sz = (0.013 + js_hash(i * 17.9) * 0.026) * size_boost

        rx = js_hash(i * 19.1) * math.pi
        ry = js_hash(i * 23.3) * math.pi * 2.0
        rz = js_hash(i * 29.7) * math.pi
        R = euler_xyz_matrix(rx, ry, rz)
        scale = np.array([sx, sy, sz], dtype=np.float64)
        pos_t = np.array([x, y + sy * 0.35, z], dtype=np.float64)

        v_world = (base_verts * scale) @ R.T + pos_t
        # Outward normals from inverse-transpose scale + rotation
        n_world = (base_verts / scale) @ R.T
        n_world /= np.linalg.norm(n_world, axis=1, keepdims=True)

        u0 = js_hash(i * 31.3 + 0.5) * 0.65
        v0 = js_hash(i * 37.7 + 0.9) * 0.65
        uv_scale = 0.30

        for k in range(6):
            all_pos.append(v_world[k].astype(np.float32))
            all_nrm.append(n_world[k].astype(np.float32))
            all_uv.append(np.array([u0 + base_uvs[k, 0] * uv_scale, v0 + base_uvs[k, 1] * uv_scale], dtype=np.float32))

        for f in base_faces:
            all_idx.extend([v_offset + int(f[0]), v_offset + int(f[1]), v_offset + int(f[2])])
        v_offset += 6

    return (
        np.asarray(all_pos, dtype=np.float32),
        np.asarray(all_nrm, dtype=np.float32),
        np.asarray(all_uv, dtype=np.float32),
        np.asarray(all_idx, dtype=np.uint16),
    )


def build_textures() -> None:
    size = 128
    rng = np.random.default_rng(53810)

    # Multi-frequency stone & charcoal grain centered on #3a2f26 (58, 47, 38)
    coarse = rng.normal(0.0, 1.0, (16, 16))
    med = rng.normal(0.0, 1.0, (32, 32))
    fine = rng.normal(0.0, 1.0, (size, size))

    def upsample(arr: np.ndarray) -> np.ndarray:
        img = Image.fromarray(((arr - arr.min()) / max(1e-6, arr.max() - arr.min()) * 255).astype(np.uint8))
        up = np.asarray(img.resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0
        return up * 2.0 - 1.0

    n_coarse = upsample(coarse)
    n_med = upsample(med)
    n_fine = np.clip(fine * 0.33, -1.0, 1.0)
    field = 0.50 * n_coarse + 0.32 * n_med + 0.18 * n_fine

    # Albedo centered at (58, 47, 38) with subtle sandstone dust highlights & charcoal pits
    r = np.clip(58.0 + field * 14.0 + n_med * 4.0, 26, 92).astype(np.uint8)
    g = np.clip(47.0 + field * 11.5 + n_med * 3.0, 22, 76).astype(np.uint8)
    b = np.clip(38.0 + field * 9.0, 18, 62).astype(np.uint8)
    albedo = np.stack([r, g, b], axis=-1)
    albedo_path = OUT_DIR / "floor_rubble_albedo.webp"
    Image.fromarray(albedo, mode="RGB").save(albedo_path, format="WEBP", quality=88, method=6)

    # ORM: R=AO (0.80..0.96), G=Roughness (0.86..0.97), B=Metalness (0.0)
    ao = np.clip((0.88 + field * 0.08) * 255.0, 195, 248).astype(np.uint8)
    rough = np.clip((0.92 - field * 0.05) * 255.0, 215, 250).astype(np.uint8)
    metal = np.zeros((size, size), dtype=np.uint8)
    orm = np.stack([ao, rough, metal], axis=-1)
    orm_path = OUT_DIR / "floor_rubble_orm.webp"
    Image.fromarray(orm, mode="RGB").save(orm_path, format="WEBP", quality=90, method=6)

    for p in (albedo_path, orm_path):
        data = p.read_bytes()
        print(f"{p.name}: {len(data)} B sha256={hashlib.sha256(data).hexdigest()}")


def write_glb(pos: np.ndarray, nrm: np.ndarray, uv: np.ndarray, idx: np.ndarray, out_path: Path) -> None:
    buf = bytearray()
    views = []
    accessors = []

    def append_chunk(arr: np.ndarray, target: int, comp_type: int, acc_type: str, include_minmax: bool = False) -> int:
        while len(buf) % 4 != 0:
            buf.append(0)
        offset = len(buf)
        raw = arr.tobytes()
        buf.extend(raw)
        bv_idx = len(views)
        views.append(
            {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(raw),
                "target": target,
            }
        )
        acc = {
            "bufferView": bv_idx,
            "componentType": comp_type,
            "count": int(arr.shape[0]),
            "type": acc_type,
        }
        if include_minmax:
            acc["min"] = [float(x) for x in arr.min(axis=0)]
            acc["max"] = [float(x) for x in arr.max(axis=0)]
        acc_idx = len(accessors)
        accessors.append(acc)
        return acc_idx

    pos_acc = append_chunk(pos, 34962, 5126, "VEC3", include_minmax=True)
    nrm_acc = append_chunk(nrm, 34962, 5126, "VEC3")
    uv_acc = append_chunk(uv, 34962, 5126, "VEC2")
    idx_acc = append_chunk(idx, 34963, 5123, "SCALAR")

    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_floor_rubble.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_floor_rubble_scatter", "mesh": 0}],
        "meshes": [
            {
                "name": "burial_floor_rubble_scatter",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": pos_acc,
                            "NORMAL": nrm_acc,
                            "TEXCOORD_0": uv_acc,
                        },
                        "indices": idx_acc,
                        "material": 0,
                    }
                ],
            }
        ],
        "materials": [
            {
                "name": "burial_floor_rubble_stone",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.92,
                },
            }
        ],
        "buffers": [{"byteLength": len(buf)}],
        "bufferViews": views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)

    out_path.write_bytes(header + json_chunk + bin_chunk)
    data = out_path.read_bytes()
    print(f"{out_path.name}: {len(data)} B ({len(pos)} verts, {len(idx)//3} tris) sha256={hashlib.sha256(data).hexdigest()}")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_textures()
    pos, nrm, uv, idx = build_rubble_mesh()
    write_glb(pos, nrm, uv, idx, OUT_DIR / "floor_rubble.glb")


if __name__ == "__main__":
    main()
