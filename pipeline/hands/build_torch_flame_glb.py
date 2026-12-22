#!/usr/bin/env python3
"""Build deterministic torch flame & spark envelope GLB for `hands.in-the-hand-torch`.

Generates:
  - public/assets/tools/torch/torch_flame.glb
    Nodes / meshes:
      - torch_flame_outer  (6 sculpted leaning flame tongues)
      - torch_flame_core   (incandescent inner flame core envelope)
      - torch_smoke_plume  (2 rising smoke wisp envelopes)
      - torch_sparks       (spark sphere envelope for the 8-instance spark rig)

Reuses the existing Blender-rendered flame maps in `public/assets/shared/flame/`
(`flame_tongue.png`, `flame_glow.png`, `flame_smoke.png`).
Deterministic, zero bpy, pure Python + numpy.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path

import numpy as np


REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_GLB = REPO_ROOT / "public" / "assets" / "tools" / "torch" / "torch_flame.glb"


def compute_vertex_normals(positions: np.ndarray, indices: np.ndarray) -> np.ndarray:
    """Compute area-weighted smooth vertex normals matching Three.js computeVertexNormals()."""
    normals = np.zeros_like(positions, dtype=np.float64)
    tris = indices.reshape(-1, 3)
    p0 = positions[tris[:, 0]].astype(np.float64)
    p1 = positions[tris[:, 1]].astype(np.float64)
    p2 = positions[tris[:, 2]].astype(np.float64)
    fn = np.cross(p1 - p0, p2 - p0)
    np.add.at(normals, tris[:, 0], fn)
    np.add.at(normals, tris[:, 1], fn)
    np.add.at(normals, tris[:, 2], fn)
    lengths = np.linalg.norm(normals, axis=1, keepdims=True)
    safe = np.where(lengths > 1e-12, lengths, 1.0)
    normals = normals / safe
    # Fallback +Y normal for any degenerate pole vertex
    deg = (lengths[:, 0] <= 1e-12)
    normals[deg] = np.array([0.0, 1.0, 0.0], dtype=np.float64)
    return normals.astype(np.float32)


def make_flame_envelope(
    radius: float,
    height: float,
    lean_x: float,
    lean_z: float,
    phase: float,
    twist: float,
    radial_segs: int = 28,
    height_segs: int = 28,
    base_wrap: float = 0.72,
    translate: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build one sculpted leaning flame envelope matching buildPitchTorch createFlameEnvelope()."""
    # Open-ended cylinder topology matching THREE.CylinderGeometry(..., openEnded=true):
    # y goes from +height/2 (row 0) down to -height/2 (row height_segs),
    # theta goes from 0 to 2*pi across (radial_segs + 1) columns.
    rows = height_segs + 1
    cols = radial_segs + 1
    n_verts = rows * cols
    positions = np.zeros((n_verts, 3), dtype=np.float32)
    uvs = np.zeros((n_verts, 2), dtype=np.float32)

    tx, ty, tz = translate
    half_h = height * 0.5
    idx = 0
    for iy in range(rows):
        v = iy / height_segs
        raw_y = -v * height + half_h
        h = max(0.0, min(1.0, (raw_y + half_h) / height))

        foot_wrap = base_wrap + (1.0 - base_wrap) * (min(1.0, h / 0.18) ** 0.65)
        belly = (math.sin((max(0.02, h) ** 0.64) * math.pi)) ** 0.72
        tip_taper = (1.0 - h) ** 1.05
        sway_x = lean_x * (h ** 1.32) + 0.011 * math.sin(h * 5.4 + phase) * (h ** 0.85)
        sway_z = lean_z * (h ** 1.32) + 0.007 * math.cos(h * 4.8 + phase * 0.9) * (h ** 0.85)
        y_out = h * height - 0.010 + ty

        for ix in range(cols):
            u = ix / radial_segs
            theta = u * math.tau
            # THREE.CylinderGeometry places x = r*sin(theta), z = r*cos(theta), so atan2(z, x) = pi/2 - theta
            raw_x = 0.0005 * math.sin(theta)
            raw_z = 0.0005 * math.cos(theta)
            ang = math.atan2(raw_z, raw_x)

            organic_flute = (
                1.0
                + 0.16 * math.cos(ang * 2.0 + h * 3.8 + phase) * math.sin(h * math.pi)
                + 0.11 * math.sin(ang * 3.0 - h * 5.2 + phase * 1.4) * (h ** 0.45)
            )
            r = max(
                0.0004,
                radius * foot_wrap * (0.24 + 0.88 * belly) * (0.14 + 0.92 * tip_taper) * organic_flute,
            )
            a_twist = ang + twist * h * h
            positions[idx, 0] = r * math.cos(a_twist) + sway_x + tx
            positions[idx, 1] = y_out
            positions[idx, 2] = r * math.sin(a_twist) + sway_z + tz
            uvs[idx, 0] = phase
            uvs[idx, 1] = h
            idx += 1

    tri_indices: list[int] = []
    for ix in range(radial_segs):
        for iy in range(height_segs):
            a = iy * cols + ix
            b = (iy + 1) * cols + ix
            c = (iy + 1) * cols + (ix + 1)
            d = iy * cols + (ix + 1)
            # Match THREE.CylinderGeometry winding (front-facing outward)
            tri_indices.extend((a, b, d, b, c, d))

    indices = np.array(tri_indices, dtype=np.uint32)
    normals = compute_vertex_normals(positions, indices)
    return positions, normals, uvs, indices


def make_spark_sphere(radius: float = 0.0025, width_segs: int = 6, height_segs: int = 5) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build a UV-mapped sphere matching THREE.SphereGeometry(radius, 6, 5)."""
    rows = height_segs + 1
    cols = width_segs + 1
    positions = np.zeros((rows * cols, 3), dtype=np.float32)
    normals = np.zeros((rows * cols, 3), dtype=np.float32)
    uvs = np.zeros((rows * cols, 2), dtype=np.float32)

    idx = 0
    for iy in range(rows):
        v = iy / height_segs
        theta = v * math.pi
        sin_t = math.sin(theta)
        cos_t = math.cos(theta)
        for ix in range(cols):
            u = ix / width_segs
            phi = u * math.tau
            nx = -math.cos(phi) * sin_t
            ny = cos_t
            nz = math.sin(phi) * sin_t
            positions[idx] = (radius * nx, radius * ny, radius * nz)
            normals[idx] = (nx, ny, nz)
            uvs[idx] = (u, 1.0 - v)
            idx += 1

    tri_indices: list[int] = []
    for iy in range(height_segs):
        for ix in range(width_segs):
            a = iy * cols + (ix + 1)
            b = iy * cols + ix
            c = (iy + 1) * cols + ix
            d = (iy + 1) * cols + (ix + 1)
            if iy != 0:
                tri_indices.extend((a, b, d))
            if iy != height_segs - 1:
                tri_indices.extend((b, c, d))

    return positions, normals, uvs, np.array(tri_indices, dtype=np.uint32)


def merge_parts(
    parts: list[tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]],
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    pos_list: list[np.ndarray] = []
    norm_list: list[np.ndarray] = []
    uv_list: list[np.ndarray] = []
    idx_list: list[np.ndarray] = []
    offset = 0
    for pos, norm, uv, idx in parts:
        pos_list.append(pos)
        norm_list.append(norm)
        uv_list.append(uv)
        idx_list.append(idx + offset)
        offset += len(pos)
    return (
        np.concatenate(pos_list, axis=0),
        np.concatenate(norm_list, axis=0),
        np.concatenate(uv_list, axis=0),
        np.concatenate(idx_list, axis=0),
    )


def build_glb(named_meshes: list[tuple[str, np.ndarray, np.ndarray, np.ndarray, np.ndarray]]) -> bytes:
    """Pack multiple named meshes into one deterministic glTF 2.0 binary (.glb)."""
    bin_chunks: list[bytes] = []
    buffer_views: list[dict] = []
    accessors: list[dict] = []
    meshes: list[dict] = []
    nodes: list[dict] = []
    byte_offset = 0

    def append_chunk(raw: bytes, target: int) -> int:
        nonlocal byte_offset
        pad = (4 - (len(raw) % 4)) % 4
        view_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": byte_offset,
                "byteLength": len(raw),
                "target": target,
            }
        )
        bin_chunks.append(raw + (b"\x00" * pad))
        byte_offset += len(raw) + pad
        return view_idx

    for name, pos, norm, uv, idx in named_meshes:
        pos_f32 = np.ascontiguousarray(pos, dtype="<f4")
        norm_f32 = np.ascontiguousarray(norm, dtype="<f4")
        uv_f32 = np.ascontiguousarray(uv, dtype="<f4")
        use_u16 = int(pos_f32.shape[0]) < 65535
        idx_arr = np.ascontiguousarray(idx, dtype="<u2" if use_u16 else "<u4")

        bv_pos = append_chunk(pos_f32.tobytes(), 34962)
        bv_norm = append_chunk(norm_f32.tobytes(), 34962)
        bv_uv = append_chunk(uv_f32.tobytes(), 34962)
        bv_idx = append_chunk(idx_arr.tobytes(), 34963)

        acc_pos = len(accessors)
        accessors.append(
            {
                "bufferView": bv_pos,
                "componentType": 5126,
                "count": int(pos_f32.shape[0]),
                "type": "VEC3",
                "min": [float(v) for v in pos_f32.min(axis=0)],
                "max": [float(v) for v in pos_f32.max(axis=0)],
            }
        )
        acc_norm = len(accessors)
        accessors.append(
            {
                "bufferView": bv_norm,
                "componentType": 5126,
                "count": int(norm_f32.shape[0]),
                "type": "VEC3",
            }
        )
        acc_uv = len(accessors)
        accessors.append(
            {
                "bufferView": bv_uv,
                "componentType": 5126,
                "count": int(uv_f32.shape[0]),
                "type": "VEC2",
            }
        )
        acc_idx = len(accessors)
        accessors.append(
            {
                "bufferView": bv_idx,
                "componentType": 5123 if use_u16 else 5125,
                "count": int(idx_arr.shape[0]),
                "type": "SCALAR",
            }
        )

        mesh_idx = len(meshes)
        meshes.append(
            {
                "name": name,
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": acc_pos,
                            "NORMAL": acc_norm,
                            "TEXCOORD_0": acc_uv,
                        },
                        "indices": acc_idx,
                        "mode": 4,
                    }
                ],
            }
        )
        nodes.append({"name": name, "mesh": mesh_idx})

    bin_blob = b"".join(bin_chunks)
    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/hands/build_torch_flame_glb.py"},
        "scene": 0,
        "scenes": [{"name": "torch_flame", "nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_chunk = json_bytes + (b" " * json_pad)

    total_len = 12 + 8 + len(json_chunk) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    chunk0 = struct.pack("<II", len(json_chunk), 0x4E4F534A) + json_chunk
    chunk1 = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    return header + chunk0 + chunk1


def main() -> None:
    outer = merge_parts(
        [
            make_flame_envelope(0.036, 0.315, -0.048, 0.006, 0.0, 1.35, 26, 26, 0.72, (0.0, -0.014, 0.0)),
            make_flame_envelope(0.023, 0.232, -0.072, 0.012, 2.1, -1.55, 20, 20, 0.64, (-0.014, -0.018, 0.006)),
            make_flame_envelope(0.022, 0.215, -0.014, -0.010, 4.3, 1.65, 20, 20, 0.62, (0.014, -0.020, -0.005)),
            make_flame_envelope(0.016, 0.104, -0.022, 0.004, 1.2, -0.95, 16, 16, 0.72, (-0.023, -0.026, 0.024)),
            make_flame_envelope(0.016, 0.102, 0.014, 0.004, 3.4, 1.05, 16, 16, 0.72, (0.022, -0.026, 0.024)),
            make_flame_envelope(0.018, 0.088, -0.008, 0.006, 5.1, 0.65, 16, 16, 0.74, (-0.001, -0.022, 0.026)),
        ]
    )
    core = make_flame_envelope(0.022, 0.205, -0.036, 0.005, 0.4, 0.85, 22, 22, 0.66)
    smoke = merge_parts(
        [
            make_flame_envelope(0.046, 0.255, -0.032, 0.008, 0.7, 2.05, 22, 24, 0.52, (0.0, 0.088, 0.0)),
            make_flame_envelope(0.036, 0.230, 0.018, -0.006, 2.9, -2.15, 20, 22, 0.48, (0.0, 0.088, 0.0)),
        ]
    )
    sparks = make_spark_sphere(0.0025, 6, 5)

    glb = build_glb(
        [
            ("torch_flame_outer", *outer),
            ("torch_flame_core", *core),
            ("torch_smoke_plume", *smoke),
            ("torch_sparks", *sparks),
        ]
    )
    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    OUT_GLB.write_bytes(glb)
    sha = hashlib.sha256(glb).hexdigest()
    print(f"wrote {OUT_GLB.relative_to(REPO_ROOT)}: {len(glb)} bytes, sha256={sha}")
    for name, (pos, _, _, idx) in (
        ("torch_flame_outer", outer),
        ("torch_flame_core", core),
        ("torch_smoke_plume", smoke),
        ("torch_sparks", sparks),
    ):
        print(f"  {name}: {len(pos)} verts, {len(idx) // 3} tris")


if __name__ == "__main__":
    main()
