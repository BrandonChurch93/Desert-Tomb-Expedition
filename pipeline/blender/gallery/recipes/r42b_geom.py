#!/usr/bin/env python3
"""Round 42B Geometry Builder (no bpy):
1. pillar.glb: Sculptural flared Egyptian papyrus bell capital matching LOOK's ~1.8x flare ratio
   (neck pinch r=0.425m at y=4.16m -> concave bell sweeping out to r=0.79m lip at y=5.32m -> abacus to y=5.50m),
   5 molded neck collar rings (y=3.95..4.18m), subtly dented/aged gold shaft (r=0.445m, y=0.35..3.95m),
   and flared molded foot torus (r=0.56m at y=0.00m). Preserves exact y=[0, 5.50] and v = 1 - y/5.5 UV mapping.
2. plinth.glb: Preserves exact bounding box x=[-0.78, 0.34], y=[-0.37, 0.35], z=[-0.46, 0.46] and flat statue
   contact pad at y=0.35, while carving authentic chipped stone corners and weathered rough arrises.
"""
import json
import struct
from pathlib import Path
import numpy as np

import sys
sys.path.insert(0, str(Path("out/work").resolve()))
from r34b_pass1 import update_manifest

ARCH = Path("public/assets/gallery/architecture")


def write_glb(path: Path, positions: np.ndarray, normals: np.ndarray, uvs: np.ndarray, indices: np.ndarray, name: str):
    pos = np.ascontiguousarray(positions, dtype=np.float32)
    nrm = np.ascontiguousarray(normals, dtype=np.float32)
    uv = np.ascontiguousarray(uvs, dtype=np.float32)
    idx = np.ascontiguousarray(indices, dtype=np.uint32)

    def pad4(b: bytes) -> bytes:
        r = len(b) % 4
        return b if r == 0 else b + b"\x00" * (4 - r)

    b_pos = pad4(pos.tobytes())
    b_nrm = pad4(nrm.tobytes())
    b_uv = pad4(uv.tobytes())
    b_idx = pad4(idx.tobytes())

    off_pos = 0
    off_nrm = off_pos + len(b_pos)
    off_uv = off_nrm + len(b_nrm)
    off_idx = off_uv + len(b_uv)
    bin_blob = b_pos + b_nrm + b_uv + b_idx

    p_min = pos.min(axis=0).tolist()
    p_max = pos.max(axis=0).tolist()

    gltf = {
        "asset": {"version": "2.0", "generator": "r42b_geom.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": name}],
        "meshes": [{
            "name": name,
            "primitives": [{
                "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                "indices": 3,
                "mode": 4,
            }],
        }],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": off_pos, "byteLength": len(pos.tobytes()), "target": 34962},
            {"buffer": 0, "byteOffset": off_nrm, "byteLength": len(nrm.tobytes()), "target": 34962},
            {"buffer": 0, "byteOffset": off_uv,  "byteLength": len(uv.tobytes()),  "target": 34962},
            {"buffer": 0, "byteOffset": off_idx, "byteLength": len(idx.tobytes()), "target": 34963},
        ],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": len(pos), "type": "VEC3", "min": p_min, "max": p_max},
            {"bufferView": 1, "componentType": 5126, "count": len(nrm), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uv),  "type": "VEC2"},
            {"bufferView": 3, "componentType": 5125, "count": len(idx), "type": "SCALAR"},
        ],
    }

    j_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(j_bytes) % 4 != 0:
        j_bytes += b" "

    total_len = 12 + 8 + len(j_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    j_chunk = struct.pack("<II", len(j_bytes), 0x4E4F534A) + j_bytes
    b_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    path.write_bytes(header + j_chunk + b_chunk)


def compute_smooth_normals(pos: np.ndarray, idx: np.ndarray) -> np.ndarray:
    nrm = np.zeros_like(pos, dtype=np.float64)
    tris = idx.reshape(-1, 3)
    v0 = pos[tris[:, 0]]
    v1 = pos[tris[:, 1]]
    v2 = pos[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    np.add.at(nrm, tris[:, 0], fn)
    np.add.at(nrm, tris[:, 1], fn)
    np.add.at(nrm, tris[:, 2], fn)
    ln = np.linalg.norm(nrm, axis=1, keepdims=True)
    ln = np.where(ln < 1e-10, 1.0, ln)
    return (nrm / ln).astype(np.float32)


def build_pillar_r42():
    """Sculptural Egyptian lotus/papyrus bell-capital pillar (y in [0.0, 5.50], r_shaft=0.445m, r_rim=0.795m)."""
    # Profile (y, r) from base (y=0) to top abacus (y=5.50)
    # LOOK measured flare: capital rim / shaft = ~1.80-1.88x; here 0.795 / 0.445 = 1.79x!
    prof = [
        (0.000, 0.565),
        (0.050, 0.575),
        (0.115, 0.555),
        (0.175, 0.500),
        (0.240, 0.468),
        (0.320, 0.455),
        # Lower painted zigzag dado zone (y = 0.32..1.05, ~18% of height from y=0..1.00)
        (0.500, 0.450),
        (0.750, 0.448),
        (0.960, 0.447),
        (1.000, 0.456),  # subtle collar ring at top of lower dado
        (1.045, 0.446),
        # Main gold shaft (y = 1.05..3.92, ~52% of height)
        (1.400, 0.445),
        (1.800, 0.445),
        (2.200, 0.444),
        (2.600, 0.444),
        (3.000, 0.443),
        (3.400, 0.442),
        (3.780, 0.440),
        # Upper neck collar rings (y = 3.92..4.18, ~5% of height, authentic 3-band Egyptian neck tie)
        (3.920, 0.436),
        (3.960, 0.466),
        (4.000, 0.436),
        (4.040, 0.466),
        (4.080, 0.434),
        (4.120, 0.462),
        (4.165, 0.425),  # crisp neck pinch right under the flaring bell!
        # Flared Egyptian papyrus/lotus bell capital (y = 4.165..5.35, sweeping out to r=0.795m!)
        (4.240, 0.442),
        (4.340, 0.474),
        (4.460, 0.518),
        (4.600, 0.576),
        (4.750, 0.642),
        (4.900, 0.708),
        (5.040, 0.760),
        (5.160, 0.790),
        (5.260, 0.800),  # wide bell lip rim (1.80x shaft radius!)
        (5.325, 0.788),  # rolled upper lip curve
        (5.365, 0.735),
        # Top abacus block seating cleanly into beam soffit at y=5.50
        (5.385, 0.625),
        (5.500, 0.625),
    ]

    segs = 56
    n_rings = len(prof)
    rng = np.random.default_rng(4207)

    # Subtle sculptural fluting on the bell capital (24 gentle lotus petals) + very gentle hammered denting on shaft
    verts = []
    uvs = []
    for ri, (y, r_base) in enumerate(prof):
        v = 1.0 - y / 5.50
        for si in range(segs + 1):
            u = si / segs
            ang = u * 2.0 * np.pi
            r = r_base
            # Gentle lotus-petal fluting on the bell flare (y in 4.24..5.28)
            if 4.24 <= y <= 5.28:
                bell_t = np.sin(np.clip((y - 4.24) / (5.28 - 4.24), 0.0, 1.0) * np.pi)
                r += 0.011 * bell_t * np.cos(ang * 24.0)
            # Subtle hand-beaten organic dents on gold shaft (y in 1.1..3.85)
            elif 1.10 <= y <= 3.85:
                r += 0.0045 * np.sin(ang * 5.0 + y * 2.3) * np.cos(ang * 3.0 - y * 1.7)
            x = r * np.cos(ang)
            z = r * np.sin(ang)
            verts.append((x, y, z))
            uvs.append((u, v))

    pos = np.array(verts, dtype=np.float32)
    uv = np.array(uvs, dtype=np.float32)

    indices = []
    stride = segs + 1
    for ri in range(n_rings - 1):
        for si in range(segs):
            a = ri * stride + si
            b = a + 1
            c = (ri + 1) * stride + si
            d = c + 1
            indices.extend([a, c, b, b, c, d])

    # Top cap at y=5.50 and bottom cap at y=0.00
    top_c = len(pos)
    pos = np.vstack([pos, [[0.0, 5.50, 0.0]]]).astype(np.float32)
    uv = np.vstack([uv, [[0.5, 0.0]]]).astype(np.float32)
    top_ring = (n_rings - 1) * stride
    for si in range(segs):
        indices.extend([top_c, top_ring + si + 1, top_ring + si])

    bot_c = len(pos)
    pos = np.vstack([pos, [[0.0, 0.0, 0.0]]]).astype(np.float32)
    uv = np.vstack([uv, [[0.5, 1.0]]]).astype(np.float32)
    for si in range(segs):
        indices.extend([bot_c, si, si + 1])

    idx = np.array(indices, dtype=np.uint32)
    nrm = compute_smooth_normals(pos, idx)

    out_path = ARCH / "pillar.glb"
    write_glb(out_path, pos, nrm, uv, idx, "pillar")
    print(f"pillar.glb rebuilt: verts={len(pos)}, tris={len(idx)//3}, r_shaft=0.445m, r_rim=0.800m (1.80x flare), size={out_path.stat().st_size/1024:.1f} KiB")


def build_plinth_r42():
    """Chipped rough stone plinth block preserving exact bounds x=[-0.78,0.34], y=[-0.37,0.35], z=[-0.46,0.46]."""
    # Exact center and half-extents of original plinth.glb
    cx, cy, cz = -0.220, -0.010, 0.000
    hx, hy, hz = 0.560, 0.360, 0.460  # x:[-0.78,0.34], y:[-0.37,0.35], z:[-0.46,0.46]

    # Build a subdivided beveled stone block (14x10x14 grid per face) with chipped corners & rough edges!
    def hash_noise(x, y, z):
        return (
            0.50 * np.sin(x * 7.3 + y * 5.1 + z * 6.7)
            + 0.30 * np.cos(x * 13.9 - y * 11.3 + z * 9.7)
            + 0.20 * np.sin(x * 23.1 + y * 19.7 - z * 17.3)
        )

    N = 16
    verts = []
    uvs = []
    indices = []

    def add_face(u_axis, v_axis, n_axis, flip=False):
        base_i = len(verts)
        for j in range(N + 1):
            v = j / N
            sv = v * 2.0 - 1.0
            for i in range(N + 1):
                u = i / N
                su = u * 2.0 - 1.0
                # Position on unit cube face
                p = u_axis * su + v_axis * sv + n_axis
                px, py, pz = p[0], p[1], p[2]

                # Distance to nearest edge & corner on the unit cube
                ax, ay, az = abs(px), abs(py), abs(pz)
                # Edge bevel + irregular stone chipping near corners & top arris
                # Keep statue contact pad in center of top face (py > 0.98 and ax<0.72 and az<0.72) flat at y=+hy!
                e_xy = max(0.0, ax + ay - 1.84) / 0.16
                e_yz = max(0.0, ay + az - 1.84) / 0.16
                e_xz = max(0.0, ax + az - 1.84) / 0.16
                edge = max(e_xy, e_yz, e_xz)
                corner = max(0.0, ax + ay + az - 2.68) / 0.32

                hn = hash_noise(px * hx, py * hy, pz * hz)
                # Deeper authentic stone chips on corners & upper arrises
                chip = (0.042 * edge + 0.085 * corner) * (0.65 + 0.55 * max(0.0, hn))
                rough = 0.008 * hn * (1.0 - 0.85 * (1.0 if (py > 0.96 and ax < 0.72 and az < 0.72) else 0.0))

                sx = px * (1.0 - chip) * hx + cx + (0.0 if ax < 0.95 else np.sign(px) * rough)
                sy = py * (1.0 - chip * 0.75) * hy + cy + (0.0 if (py > 0.96 and ax < 0.72 and az < 0.72) else np.sign(py) * rough)
                sz = pz * (1.0 - chip) * hz + cz + (0.0 if az < 0.95 else np.sign(pz) * rough)

                # Clamp strictly inside original bounding box
                sx = float(np.clip(sx, cx - hx, cx + hx))
                sy = float(np.clip(sy, cy - hy, cy + hy))
                sz = float(np.clip(sz, cz - hz, cz + hz))

                verts.append((sx, sy, sz))
                # UV: v=0 at top, v=1 at bottom for side faces so foot_sand stays at bottom!
                uvs.append((u, 1.0 - v))

        for j in range(N):
            for i in range(N):
                a = base_i + j * (N + 1) + i
                b = a + 1
                c = a + (N + 1)
                d = c + 1
                if not flip:
                    indices.extend([a, b, c, b, d, c])
                else:
                    indices.extend([a, c, b, b, c, d])

    X = np.array([1.0, 0.0, 0.0])
    Y = np.array([0.0, 1.0, 0.0])
    Z = np.array([0.0, 0.0, 1.0])
    add_face(X, Y,  Z, flip=False)  # +Z front
    add_face(-X, Y, -Z, flip=False) # -Z back
    add_face(Z, Y, -X, flip=False)  # -X left
    add_face(-Z, Y, X, flip=False)  # +X right
    add_face(X, -Z, Y, flip=False)  # +Y top
    add_face(X, Z, -Y, flip=False)  # -Y bottom

    pos = np.array(verts, dtype=np.float32)
    uv = np.array(uvs, dtype=np.float32)
    idx = np.array(indices, dtype=np.uint32)
    nrm = compute_smooth_normals(pos, idx)

    out_path = ARCH / "plinth.glb"
    write_glb(out_path, pos, nrm, uv, idx, "plinth")
    print(f"plinth.glb rebuilt: verts={len(pos)}, tris={len(idx)//3}, x=[{pos[:,0].min():.3f},{pos[:,0].max():.3f}] y=[{pos[:,1].min():.3f},{pos[:,1].max():.3f}] z=[{pos[:,2].min():.3f},{pos[:,2].max():.3f}], size={out_path.stat().st_size/1024:.1f} KiB")


if __name__ == "__main__":
    build_pillar_r42()
    build_plinth_r42()
    update_manifest()
