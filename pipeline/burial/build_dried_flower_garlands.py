#!/usr/bin/env python3
"""
Deterministic pure-Python builder for the Area 8 Burial Chamber dried flower garlands
(part id: burial.dried-flower-garlands).

Outputs under public/assets/burial/garlands/:
  - dried_flower_garlands.glb         (two continuous woven dried lotus & persea-leaf funerary leis, 1 draw call, KHR_mesh_quantization)
  - dried_flower_garlands_albedo.webp (512x512 RGB sRGB botanical atlas, WebP q95)
  - dried_flower_garlands_normal.webp (512x512 RGB linear Y-up tangent-space normal atlas, WebP q95)
  - dried_flower_garlands_orm.webp    (512x512 RGB linear AO / Roughness / Metalness atlas, WebP q95)
  - manifest.json                     (bytes, sha256, triangles, drawCalls, bounds, originWorld)

Zero bpy imports; requires only numpy and Pillow. Two consecutive runs produce
byte-identical SHA-256 hashes on every output file.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
MUMMY_GLB_PATH = REPO_ROOT / "public" / "assets" / "burial" / "mummy" / "mummy.glb"
OUT_DIR = REPO_ROOT / "public" / "assets" / "burial" / "garlands"
MANIFEST_PATH = OUT_DIR / "manifest.json"

# Exact BURIAL_MUMMY_ORIGIN (centre of sarcophagus cavity floor, world/layout.json area 8)
ORIGIN_WORLD = [0.0, -2.86, -110.25]
BAKE_MAP_SIZE = 1024
MAP_SIZE = 512
WEBP_QUALITY = 95


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save_webp(img: Image.Image, path: Path) -> None:
    if img.size != (MAP_SIZE, MAP_SIZE):
        img = img.resize((MAP_SIZE, MAP_SIZE), Image.Resampling.LANCZOS)
    img.save(path, format="WEBP", quality=WEBP_QUALITY, method=6)


def hash_f(n: float) -> float:
    s = math.sin(n * 127.1 + 311.7) * 43758.5453123
    return s - math.floor(s)


def load_mummy_triangles() -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Load exact triangles (v0, v1, v2) from public/assets/burial/mummy/mummy.glb."""
    data = MUMMY_GLB_PATH.read_bytes()
    jlen = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20 : 20 + jlen].decode("utf-8"))
    bin_off = 20 + jlen + 8

    prim = gltf["meshes"][0]["primitives"][0]

    def read_accessor(acc_idx: int) -> np.ndarray:
        acc = gltf["accessors"][acc_idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        offset = bin_off + bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        count = acc["count"]
        comp = acc["componentType"]
        atype = acc["type"]
        ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[atype]
        dtype = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[comp]
        arr = np.frombuffer(data, dtype=dtype, count=count * ncomp, offset=offset)
        return arr.reshape((count, ncomp)) if ncomp > 1 else arr

    pos = read_accessor(prim["attributes"]["POSITION"]).astype(np.float64)
    idx = read_accessor(prim["indices"]).astype(np.int64).reshape(-1, 3)
    return pos[idx[:, 0]], pos[idx[:, 1]], pos[idx[:, 2]]


def pillow_surface_y(x: float, zl: float) -> float | None:
    """Exact draped crumpled antique linen pillow bolster surface from mummyLoader.ts."""
    px = x - 0.0
    pz = zl - (-0.940)
    if abs(px) > 0.37 or abs(pz) > 0.27:
        return None
    nx = px / 0.37
    nz = pz / 0.27
    angle = math.atan2(nz, nx)
    ruffle = 1.0 + 0.060 * math.sin(angle * 5.0 + 0.8) + 0.038 * math.cos(angle * 8.0 - 0.5)
    rad = math.hypot(nx, nz) / ruffle
    pull = 1.0 - 0.20 * min(1.0, (rad - 0.74) / 0.55) if rad > 0.74 else 1.0
    rx = px * pull
    rz = pz * pull
    dome = max(0.0, 1.0 - rad * rad * 0.80)
    edge_drop = -0.115 * (min(1.2, (rad - 0.70) / 0.48) ** 1.65) if rad > 0.70 else 0.0
    head_cradle = math.exp(-(rx * rx) / 0.028 - (rz * rz) / 0.024) * 0.038
    radial_fold = math.sin(angle * 7.0 + rad * 6.5) * 0.0085 * min(1.0, rad * 1.6)
    crumple = (
        math.sin(rx * 44.0 + math.cos(rz * 29.0) * 1.9) * 0.0068
        + math.cos(rz * 39.0 - rx * 23.0) * 0.0055
        + math.sin((rx + rz) * 68.0) * 0.0028
    )
    py = 0.012 + dome * 0.052 + edge_drop - head_cradle + (radial_fold + crumple) * (0.35 + 0.65 * dome)
    return 0.354 + py


class SurfaceSampler:
    """Exact downward raycaster onto mummy.glb + crumpled pillow bolster."""

    def __init__(self) -> None:
        self.v0, self.v1, self.v2 = load_mummy_triangles()
        self.e1 = self.v1 - self.v0
        self.e2 = self.v2 - self.v0
        self.tri_min_x = np.minimum(np.minimum(self.v0[:, 0], self.v1[:, 0]), self.v2[:, 0])
        self.tri_max_x = np.maximum(np.maximum(self.v0[:, 0], self.v1[:, 0]), self.v2[:, 0])
        self.tri_min_z = np.minimum(np.minimum(self.v0[:, 2], self.v1[:, 2]), self.v2[:, 2])
        self.tri_max_z = np.maximum(np.maximum(self.v0[:, 2], self.v1[:, 2]), self.v2[:, 2])

    def sample_y(self, x: float, zl: float) -> float:
        best_y = -1e9
        mask = (
            (self.tri_min_x <= x)
            & (self.tri_max_x >= x)
            & (self.tri_min_z <= zl)
            & (self.tri_max_z >= zl)
        )
        idxs = np.nonzero(mask)[0]
        if idxs.size > 0:
            # Ray origin (x, 1.0, zl), direction (0, -1, 0)
            v0 = self.v0[idxs]
            e1 = self.e1[idxs]
            e2 = self.e2[idxs]
            # pvec = dir x e2 = (0, -1, 0) x (e2x, e2y, e2z) = (-e2z, 0, e2x)
            px = -e2[:, 2]
            pz = e2[:, 0]
            det = e1[:, 0] * px + e1[:, 2] * pz
            valid = np.abs(det) > 1e-10
            if np.any(valid):
                det = det[valid]
                v0 = v0[valid]
                e1 = e1[valid]
                e2 = e2[valid]
                px = px[valid]
                pz = pz[valid]
                inv_det = 1.0 / det
                tx = x - v0[:, 0]
                ty = 1.0 - v0[:, 1]
                tz = zl - v0[:, 2]
                u = (tx * px + tz * pz) * inv_det
                # qvec = tvec x e1
                qx = ty * e1[:, 2] - tz * e1[:, 1]
                qy = tz * e1[:, 0] - tx * e1[:, 2]
                qz = tx * e1[:, 1] - ty * e1[:, 0]
                v = (-qy) * inv_det
                t = (e2[:, 0] * qx + e2[:, 1] * qy + e2[:, 2] * qz) * inv_det
                hit = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1.0 + 1e-6) & (t > 0.0)
                if np.any(hit):
                    ys = 1.0 - t[hit]
                    best_y = max(best_y, float(np.max(ys)))

        py = pillow_surface_y(x, zl)
        if py is not None:
            best_y = max(best_y, py)

        if best_y < -1e8:
            base = 0.435 if zl < -0.76 else (0.550 if zl < -0.52 else 0.495)
            best_y = base - 1.48 * x * x
        return best_y


def catmull_rom_point(pts: List[np.ndarray], t: float) -> np.ndarray:
    """Centripetal-like uniform Catmull-Rom spline evaluation matching Three.js CatmullRomCurve3."""
    n = len(pts) - 1
    p = n * max(0.0, min(1.0, t))
    idx = min(int(math.floor(p)), n - 1)
    w = p - idx
    p0 = pts[max(0, idx - 1)]
    p1 = pts[idx]
    p2 = pts[min(n, idx + 1)]
    p3 = pts[min(n, idx + 2)]
    w2 = w * w
    w3 = w2 * w
    return 0.5 * (
        (2.0 * p1)
        + (-p0 + p2) * w
        + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * w2
        + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * w3
    )


def euler_yxz_matrix(pitch: float, yaw: float, roll: float) -> np.ndarray:
    """Rotation matrix matching Three.js Euler(pitch, yaw, roll, 'YXZ')."""
    cx, sx = math.cos(pitch), math.sin(pitch)
    cy, sy = math.cos(yaw), math.sin(yaw)
    cz, sz = math.cos(roll), math.sin(roll)
    # R = Ry * Rx * Rz
    ry = np.array([[cy, 0.0, sy], [0.0, 1.0, 0.0], [-sy, 0.0, cy]], dtype=np.float64)
    rx = np.array([[1.0, 0.0, 0.0], [0.0, cx, -sx], [0.0, sx, cx]], dtype=np.float64)
    rz = np.array([[cz, -sz, 0.0], [sz, cz, 0.0], [0.0, 0.0, 1.0]], dtype=np.float64)
    return ry @ rx @ rz


def euler_xyz_matrix(rx_a: float, ry_a: float, rz_a: float) -> np.ndarray:
    cx, sx = math.cos(rx_a), math.sin(rx_a)
    cy, sy = math.cos(ry_a), math.sin(ry_a)
    cz, sz = math.cos(rz_a), math.sin(rz_a)
    rx = np.array([[1.0, 0.0, 0.0], [0.0, cx, -sx], [0.0, sx, cx]], dtype=np.float64)
    ry = np.array([[cy, 0.0, sy], [0.0, 1.0, 0.0], [-sy, 0.0, cy]], dtype=np.float64)
    rz = np.array([[cz, -sz, 0.0], [sz, cz, 0.0], [0.0, 0.0, 1.0]], dtype=np.float64)
    return rx @ ry @ rz


# UV atlas quadrant bounds (with safe bleed padding):
#   Q0 (bottom-left):  Outer dried lotus petal — bleached parchment / toasted ochre
#   Q1 (bottom-right): Inner upright dried petal — sepia ochre / faded antique dried-rose
#   Q2 (top-left):     Dried persea leaf bract — desiccated olive-sepia / umber
#   Q3 (top-right):    Dried calyx / bud core — dark woody umber seed scales
UV_PATCHES = {
    "outer_0": (0.02, 0.02, 0.23, 0.48),
    "outer_1": (0.26, 0.02, 0.48, 0.48),
    "inner_0": (0.52, 0.02, 0.73, 0.48),
    "inner_1": (0.76, 0.02, 0.98, 0.48),
    "leaf": (0.02, 0.52, 0.48, 0.98),
    "calyx": (0.52, 0.52, 0.98, 0.98),
}


def build_petal_template() -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Sculpted pointed, cupped, curled dried lotus petal (8 triangles)."""
    verts = np.array(
        [
            [0.0, 0.0, 0.0],               # 0: stem base
            [-0.0046, 0.0019, 0.0068],     # 1: lower-mid left
            [0.0, 0.0005, 0.0072],         # 2: lower-mid trough
            [0.0046, 0.0019, 0.0068],      # 3: lower-mid right
            [-0.0034, 0.0046, 0.0138],     # 4: upper-mid left
            [0.0, 0.0031, 0.0144],         # 5: upper-mid trough
            [0.0034, 0.0046, 0.0138],      # 6: upper-mid right
            [0.0, 0.0084, 0.0198],         # 7: pointed curled tip
        ],
        dtype=np.float64,
    )
    uvs = np.array(
        [
            [0.50, 0.04],
            [0.06, 0.36],
            [0.50, 0.38],
            [0.94, 0.36],
            [0.14, 0.72],
            [0.50, 0.74],
            [0.86, 0.72],
            [0.50, 0.97],
        ],
        dtype=np.float64,
    )
    tris = np.array(
        [
            [0, 2, 1],
            [0, 3, 2],
            [1, 2, 5],
            [1, 5, 4],
            [2, 3, 6],
            [2, 6, 5],
            [4, 5, 7],
            [5, 6, 7],
        ],
        dtype=np.int32,
    )
    return verts, uvs, tris


def build_leaf_bract_template() -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Narrow pointed dried persea-leaf bract (4 triangles)."""
    verts = np.array(
        [
            [0.0, 0.0, 0.0],
            [-0.0034, 0.0012, 0.0072],
            [0.0, 0.0003, 0.0076],
            [0.0034, 0.0012, 0.0072],
            [0.0, 0.0026, 0.0165],
        ],
        dtype=np.float64,
    )
    uvs = np.array(
        [
            [0.50, 0.05],
            [0.10, 0.46],
            [0.50, 0.48],
            [0.90, 0.46],
            [0.50, 0.96],
        ],
        dtype=np.float64,
    )
    tris = np.array(
        [
            [0, 2, 1],
            [0, 3, 2],
            [1, 2, 4],
            [2, 3, 4],
        ],
        dtype=np.int32,
    )
    return verts, uvs, tris


def build_calyx_template() -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Compact woody dried calyx / seed-bud core (8 triangles, octahedron-cup)."""
    rx, ry, rz = 0.0050, 0.0035, 0.0056
    verts = np.array(
        [
            [0.0, ry, 0.0],
            [rx, 0.0, 0.0],
            [0.0, 0.0, rz],
            [-rx, 0.0, 0.0],
            [0.0, 0.0, -rz],
            [0.0, -ry * 0.7, 0.0],
        ],
        dtype=np.float64,
    )
    uvs = np.array(
        [
            [0.50, 0.92],
            [0.88, 0.50],
            [0.50, 0.52],
            [0.12, 0.50],
            [0.50, 0.14],
            [0.50, 0.08],
        ],
        dtype=np.float64,
    )
    tris = np.array(
        [
            [0, 1, 2],
            [0, 2, 3],
            [0, 3, 4],
            [0, 4, 1],
            [5, 2, 1],
            [5, 3, 2],
            [5, 4, 3],
            [5, 1, 4],
        ],
        dtype=np.int32,
    )
    return verts, uvs, tris


def build_garlands_geometry(sampler: SurfaceSampler) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build both dried flower garlands as one merged mesh in BURIAL_MUMMY_ORIGIN local space."""
    petal_v, petal_uv, petal_t = build_petal_template()
    leaf_v, leaf_uv, leaf_t = build_leaf_bract_template()
    calyx_v, calyx_uv, calyx_t = build_calyx_template()

    all_pos: List[np.ndarray] = []
    all_uv: List[np.ndarray] = []
    all_idx: List[np.ndarray] = []
    vert_offset = 0

    def append_part(
        verts: np.ndarray,
        uvs: np.ndarray,
        tris: np.ndarray,
        pos: np.ndarray,
        rot: np.ndarray,
        scale: np.ndarray,
        patch_key: str,
    ) -> None:
        nonlocal vert_offset
        v_world = (verts * scale) @ rot.T + pos
        u0, v0, u1, v1 = UV_PATCHES[patch_key]
        uv_mapped = np.empty_like(uvs)
        uv_mapped[:, 0] = u0 + uvs[:, 0] * (u1 - u0)
        uv_mapped[:, 1] = v0 + uvs[:, 1] * (v1 - v0)
        all_pos.append(v_world)
        all_uv.append(uv_mapped)
        all_idx.append(tris + vert_offset)
        vert_offset += len(verts)

    for side in (-1, 1):
        path_pts: List[np.ndarray] = []
        steps = 20
        for k in range(steps + 1):
            t = k / steps
            zl = -0.91 + t * 0.65
            wave = 0.011 * math.sin(t * math.pi * 3.4 + side * 0.7)
            x = side * (0.156 + 0.036 * math.sin(t * math.pi * 0.85)) + wave
            y = sampler.sample_y(x, zl) + 0.005
            path_pts.append(np.array([x, y, zl], dtype=np.float64))

        # 40 densely overlapping 3D dried lotus rosettes per side (80 total -> 7,680 tris)
        rosette_count = 40
        for c in range(rosette_count):
            t = c / (rosette_count - 1)
            pt = catmull_rom_point(path_pts, t)
            seed = c * 37 + (101 if side < 0 else 211)
            jx = (hash_f(seed + 1) - 0.5) * 0.016
            jz = (hash_f(seed + 2) - 0.5) * 0.014
            cx = float(pt[0]) + jx
            cz = float(pt[2]) + jz
            cy = sampler.sample_y(cx, cz) + 0.004 + hash_f(seed + 3) * 0.005
            rosette_scale = 0.84 + hash_f(seed + 4) * 0.44

            # Calyx / bud center
            append_part(
                calyx_v,
                calyx_uv,
                calyx_t,
                np.array([cx, cy + 0.004, cz]),
                euler_xyz_matrix(hash_f(seed + 5) * 0.6, hash_f(seed + 6) * math.tau, hash_f(seed + 7) * 0.6),
                np.array([rosette_scale * 1.15, rosette_scale * 0.90, rosette_scale * 1.15]),
                "calyx",
            )

            # 2 nestled dried persea-leaf bracts per rosette
            for b in range(2):
                ba = hash_f(seed + 9 + b * 3) * math.tau
                append_part(
                    leaf_v,
                    leaf_uv,
                    leaf_t,
                    np.array([cx + math.cos(ba) * 0.008, cy + 0.002, cz + math.sin(ba) * 0.008]),
                    euler_yxz_matrix(
                        -0.06 - hash_f(seed + 10 + b) * 0.22,
                        ba,
                        (hash_f(seed + 11 + b) - 0.5) * 0.32,
                    ),
                    np.array([rosette_scale * 0.90, rosette_scale * 0.85, rosette_scale * 1.12]),
                    "leaf",
                )

            # Outer ring: 6 splayed cupped curled dried petals
            for p in range(6):
                ang = (p / 6.0) * math.tau + (hash_f(seed + 20 + p) - 0.5) * 0.40
                pitch = -0.10 - hash_f(seed + 30 + p) * 0.28
                sc = rosette_scale * (0.86 + hash_f(seed + 40 + p) * 0.34)
                patch_key = "outer_0" if hash_f(seed + 70 + p) < 0.55 else "outer_1"
                append_part(
                    petal_v,
                    petal_uv,
                    petal_t,
                    np.array([cx + math.cos(ang) * 0.003, cy + 0.002, cz + math.sin(ang) * 0.003]),
                    euler_yxz_matrix(pitch, ang, (hash_f(seed + 50 + p) - 0.5) * 0.30),
                    np.array([sc * (0.88 + hash_f(seed + 60 + p) * 0.32), sc, sc]),
                    patch_key,
                )

            # Inner ring: 4 upright cupped petals
            for p in range(4):
                ang = (p / 4.0) * math.tau + 0.35 + (hash_f(seed + 80 + p) - 0.5) * 0.42
                pitch = -0.52 - hash_f(seed + 90 + p) * 0.36
                sc = rosette_scale * (0.62 + hash_f(seed + 100 + p) * 0.26)
                patch_key = "inner_0" if hash_f(seed + 120 + p) < 0.50 else "inner_1"
                append_part(
                    petal_v,
                    petal_uv,
                    petal_t,
                    np.array([cx, cy + 0.004, cz]),
                    euler_yxz_matrix(pitch, ang, (hash_f(seed + 110 + p) - 0.5) * 0.28),
                    np.array([sc, sc, sc]),
                    patch_key,
                )

    positions = np.vstack(all_pos).astype(np.float32)
    uvs = np.vstack(all_uv).astype(np.float32)
    indices = np.vstack(all_idx).astype(np.uint32).reshape(-1)

    normals, tangents = compute_normals_and_tangents(positions, uvs, indices)
    return positions, normals, tangents, uvs, indices


def compute_normals_and_tangents(
    positions: np.ndarray, uvs: np.ndarray, indices: np.ndarray
) -> Tuple[np.ndarray, np.ndarray]:
    n_verts = len(positions)
    tris = indices.reshape(-1, 3)
    p0 = positions[tris[:, 0]].astype(np.float64)
    p1 = positions[tris[:, 1]].astype(np.float64)
    p2 = positions[tris[:, 2]].astype(np.float64)
    e1 = p1 - p0
    e2 = p2 - p0
    fn = np.cross(e1, e2)

    normals = np.zeros((n_verts, 3), dtype=np.float64)
    np.add.at(normals, tris[:, 0], fn)
    np.add.at(normals, tris[:, 1], fn)
    np.add.at(normals, tris[:, 2], fn)
    nlen = np.linalg.norm(normals, axis=1, keepdims=True)
    normals = np.where(nlen > 1e-12, normals / np.maximum(nlen, 1e-12), np.array([0.0, 1.0, 0.0]))

    uv0 = uvs[tris[:, 0]].astype(np.float64)
    uv1 = uvs[tris[:, 1]].astype(np.float64)
    uv2 = uvs[tris[:, 2]].astype(np.float64)
    du1 = uv1[:, 0] - uv0[:, 0]
    dv1 = uv1[:, 1] - uv0[:, 1]
    du2 = uv2[:, 0] - uv0[:, 0]
    dv2 = uv2[:, 1] - uv0[:, 1]
    det = du1 * dv2 - du2 * dv1
    inv_det = np.where(np.abs(det) > 1e-12, 1.0 / np.where(np.abs(det) > 1e-12, det, 1.0), 0.0)
    tdir = (e1 * dv2[:, None] - e2 * dv1[:, None]) * inv_det[:, None]
    bdir = (e2 * du1[:, None] - e1 * du2[:, None]) * inv_det[:, None]

    tan1 = np.zeros((n_verts, 3), dtype=np.float64)
    tan2 = np.zeros((n_verts, 3), dtype=np.float64)
    np.add.at(tan1, tris[:, 0], tdir)
    np.add.at(tan1, tris[:, 1], tdir)
    np.add.at(tan1, tris[:, 2], tdir)
    np.add.at(tan2, tris[:, 0], bdir)
    np.add.at(tan2, tris[:, 1], bdir)
    np.add.at(tan2, tris[:, 2], bdir)

    # Gram-Schmidt orthogonalize
    dot_nt = np.sum(normals * tan1, axis=1, keepdims=True)
    t_orth = tan1 - normals * dot_nt
    tlen = np.linalg.norm(t_orth, axis=1, keepdims=True)
    fallback = np.where(np.abs(normals[:, 1:2]) < 0.9, np.array([0.0, 1.0, 0.0]), np.array([1.0, 0.0, 0.0]))
    t_fb = np.cross(fallback, normals)
    t_fb /= np.maximum(np.linalg.norm(t_fb, axis=1, keepdims=True), 1e-12)
    t_unit = np.where(tlen > 1e-10, t_orth / np.maximum(tlen, 1e-10), t_fb)
    handed = np.where(np.sum(np.cross(normals, t_unit) * tan2, axis=1, keepdims=True) < 0.0, -1.0, 1.0)
    tangents = np.hstack([t_unit, handed]).astype(np.float32)
    return normals.astype(np.float32), tangents


def value_noise_2d(h: int, w: int, fy: int, fx: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    grid = rng.random((fy, fx), dtype=np.float64)
    y = np.linspace(0.0, fy, h, endpoint=False)
    x = np.linspace(0.0, fx, w, endpoint=False)
    xi = np.floor(x).astype(np.int32)
    yi = np.floor(y).astype(np.int32)
    xf = x - xi
    yf = y - yi
    u = xf * xf * (3.0 - 2.0 * xf)
    v = yf * yf * (3.0 - 2.0 * yf)
    x0 = xi % fx
    x1 = (xi + 1) % fx
    y0 = yi % fy
    y1 = (yi + 1) % fy
    c00 = grid[np.ix_(y0, x0)]
    c10 = grid[np.ix_(y0, x1)]
    c01 = grid[np.ix_(y1, x0)]
    c11 = grid[np.ix_(y1, x1)]
    top = c00 * (1.0 - u)[None, :] + c10 * u[None, :]
    bot = c01 * (1.0 - u)[None, :] + c11 * u[None, :]
    return top * (1.0 - v)[:, None] + bot * v[:, None]


def fbm_2d(h: int, w: int, base_f: int, octaves: int, seed: int) -> np.ndarray:
    acc = np.zeros((h, w), dtype=np.float64)
    amp = 0.5
    norm = 0.0
    for o in range(octaves):
        f = base_f * (1 << o)
        acc += amp * value_noise_2d(h, w, f, f, seed + o * 97)
        norm += amp
        amp *= 0.5
    return acc / norm


def generate_pbr_maps(size: int = MAP_SIZE) -> Tuple[Image.Image, Image.Image, Image.Image]:
    """Generate 1024x1024 dried-botanical PBR atlas (albedo, normal, ORM)."""
    # glTF UV v=0 is bottom of image; PIL row 0 is top (v=1). Build in UV space (row 0 = v=0) then flip vertically.
    u_grid = np.linspace(0.0, 1.0, size, endpoint=False)[None, :]
    v_grid = np.linspace(0.0, 1.0, size, endpoint=False)[:, None]

    albedo = np.zeros((size, size, 3), dtype=np.float64)
    height = np.zeros((size, size), dtype=np.float64)
    ao = np.ones((size, size), dtype=np.float64)
    rough = np.full((size, size), 0.94, dtype=np.float64)
    metal = np.zeros((size, size), dtype=np.float64)

    n_fine = fbm_2d(size, size, 16, 4, seed=4101)
    n_med = fbm_2d(size, size, 8, 3, seed=4201)
    n_paper = value_noise_2d(size, size, 128, 128, seed=4301)

    def paint_petal_patch(
        u0: float,
        v0: float,
        u1: float,
        v1: float,
        base_col: np.ndarray,
        mid_col: np.ndarray,
        tip_col: np.ndarray,
        edge_brown_col: np.ndarray,
        vein_freq: float,
        seed_shift: float,
    ) -> None:
        # Paint with generous bleed margin around patch
        pad = 0.015
        mask = (
            (u_grid >= u0 - pad)
            & (u_grid <= u1 + pad)
            & (v_grid >= v0 - pad)
            & (v_grid <= v1 + pad)
        )
        lu = np.clip((u_grid - u0) / (u1 - u0), 0.0, 1.0)
        lv = np.clip((v_grid - v0) / (v1 - v0), 0.0, 1.0)
        edge_t = np.abs(lu - 0.5) * 2.0  # 0 at center trough, 1 at petal rims

        # Fanning longitudinal botanical veins
        fan_x = (lu - 0.5) / (0.35 + 0.65 * np.sqrt(lv + 0.04))
        vein = 0.5 + 0.5 * np.cos(fan_x * math.pi * vein_freq + (n_med - 0.5) * 2.2 + seed_shift)
        vein_sharp = np.power(vein, 1.6)
        fine_rib = 0.5 + 0.5 * np.sin(fan_x * math.pi * vein_freq * 2.5 + lv * 9.0)

        # Base-to-tip dried botanical color gradient
        t1 = np.clip(lv / 0.45, 0.0, 1.0)
        t2 = np.clip((lv - 0.45) / 0.55, 0.0, 1.0)
        col = base_col[None, None, :] * (1.0 - t1[:, :, None]) + mid_col[None, None, :] * t1[:, :, None]
        col = col * (1.0 - t2[:, :, None]) + tip_col[None, None, :] * t2[:, :, None]

        # Cupped trough shading & dried papery mottle
        trough_shade = 1.0 - 0.24 * (1.0 - edge_t) * np.clip(lv * 1.4, 0.0, 1.0)
        mottle = 0.84 + 0.26 * n_fine + 0.08 * (n_paper - 0.5)
        vein_mod = 0.82 + 0.26 * vein_sharp
        col = col * trough_shade[:, :, None] * mottle[:, :, None] * vein_mod[:, :, None]

        # Toasted browned papery margins & tips
        rim_brown = np.clip((edge_t - 0.62) / 0.38, 0.0, 1.0) * np.clip((lv - 0.30) / 0.65, 0.0, 1.0)
        tip_brown = np.clip((lv - 0.86) / 0.14, 0.0, 1.0)
        brown_mix = np.clip(rim_brown * 0.65 + tip_brown * 0.45, 0.0, 0.80)
        col = col * (1.0 - brown_mix[:, :, None]) + edge_brown_col[None, None, :] * brown_mix[:, :, None]

        # Height for normal map: ribs + curled trough + papery micro-crinkle
        h_val = 0.50 + 0.24 * vein_sharp + 0.10 * fine_rib + 0.14 * (n_fine - 0.5) + 0.08 * (edge_t ** 2)
        ao_val = np.clip(0.32 + 0.68 * np.clip(lv / 0.42, 0.0, 1.0) * (0.82 + 0.18 * edge_t) * (0.88 + 0.12 * vein_sharp), 0.22, 1.0)
        r_val = np.clip(0.89 + 0.08 * n_fine + 0.03 * brown_mix, 0.85, 0.98)

        albedo[mask] = col[mask]
        height[mask] = h_val[mask]
        ao[mask] = ao_val[mask]
        rough[mask] = r_val[mask]

    # Outer petal variant 0: weathered antique parchment-straw (SR1 11 dominant outer petals)
    paint_petal_patch(
        *UV_PATCHES["outer_0"],
        base_col=np.array([0.10, 0.065, 0.042]),
        mid_col=np.array([0.33, 0.245, 0.158]),
        tip_col=np.array([0.48, 0.39, 0.265]),
        edge_brown_col=np.array([0.16, 0.10, 0.06]),
        vein_freq=18.0,
        seed_shift=0.2,
    )
    # Outer petal variant 1: warmer toasted ochre-sepia
    paint_petal_patch(
        *UV_PATCHES["outer_1"],
        base_col=np.array([0.09, 0.055, 0.036]),
        mid_col=np.array([0.27, 0.19, 0.12]),
        tip_col=np.array([0.41, 0.31, 0.20]),
        edge_brown_col=np.array([0.14, 0.085, 0.05]),
        vein_freq=20.0,
        seed_shift=1.7,
    )
    # Inner petal variant 0: deep dried-sepia ochre
    paint_petal_patch(
        *UV_PATCHES["inner_0"],
        base_col=np.array([0.075, 0.045, 0.03]),
        mid_col=np.array([0.23, 0.15, 0.095]),
        tip_col=np.array([0.36, 0.26, 0.165]),
        edge_brown_col=np.array([0.12, 0.065, 0.04]),
        vein_freq=16.0,
        seed_shift=3.1,
    )
    # Inner petal variant 1: faded antique dried-rose / russet umber accent
    paint_petal_patch(
        *UV_PATCHES["inner_1"],
        base_col=np.array([0.08, 0.04, 0.032]),
        mid_col=np.array([0.22, 0.12, 0.082]),
        tip_col=np.array([0.33, 0.21, 0.135]),
        edge_brown_col=np.array([0.11, 0.058, 0.038]),
        vein_freq=15.0,
        seed_shift=4.8,
    )

    # Top-left: Dried persea leaf bract (central midrib + lateral veins)
    u0, v0, u1, v1 = UV_PATCHES["leaf"]
    pad = 0.018
    lmask = (u_grid >= u0 - pad) & (u_grid <= u1 + pad) & (v_grid >= v0 - pad) & (v_grid <= v1 + pad)
    lu = np.clip((u_grid - u0) / (u1 - u0), 0.0, 1.0)
    lv = np.clip((v_grid - v0) / (v1 - v0), 0.0, 1.0)
    midrib = np.exp(-((lu - 0.5) / 0.045) ** 2)
    lat_vein = 0.5 + 0.5 * np.cos((lv * 16.0 - np.abs(lu - 0.5) * 14.0) * math.pi + n_med * 1.6)
    leaf_base = np.array([0.15, 0.11, 0.07])[None, None, :]
    leaf_tip = np.array([0.27, 0.21, 0.13])[None, None, :]
    lcol = (leaf_base * (1.0 - lv[:, :, None]) + leaf_tip * lv[:, :, None]) * (0.78 + 0.30 * n_fine[:, :, None])
    lcol = lcol * (0.86 + 0.22 * lat_vein[:, :, None]) + np.array([0.05, 0.04, 0.02])[None, None, :] * midrib[:, :, None]
    albedo[lmask] = lcol[lmask]
    height[lmask] = (0.42 + 0.32 * midrib + 0.16 * lat_vein + 0.12 * (n_fine - 0.5))[lmask]
    ao[lmask] = np.clip(0.36 + 0.58 * lv * (0.85 + 0.15 * lat_vein), 0.25, 0.96)[lmask]
    rough[lmask] = np.clip(0.91 + 0.07 * n_fine, 0.88, 0.98)[lmask]

    # Top-right: Dried calyx / woody seed-bud core
    u0, v0, u1, v1 = UV_PATCHES["calyx"]
    cmask = (u_grid >= u0 - pad) & (u_grid <= u1 + pad) & (v_grid >= v0 - pad) & (v_grid <= v1 + pad)
    lu = np.clip((u_grid - u0) / (u1 - u0), 0.0, 1.0)
    lv = np.clip((v_grid - v0) / (v1 - v0), 0.0, 1.0)
    scales = 0.5 + 0.5 * np.sin(lu * math.pi * 14.0 + np.sin(lv * math.pi * 10.0) * 1.5) * np.cos(lv * math.pi * 12.0)
    ccol = np.array([0.14, 0.08, 0.05])[None, None, :] * (0.65 + 0.55 * n_fine[:, :, None]) * (0.80 + 0.35 * scales[:, :, None])
    albedo[cmask] = ccol[cmask]
    height[cmask] = (0.40 + 0.36 * scales + 0.22 * (n_fine - 0.5))[cmask]
    ao[cmask] = np.clip(0.28 + 0.52 * scales * (0.75 + 0.25 * lv), 0.22, 0.88)[cmask]
    rough[cmask] = np.clip(0.93 + 0.06 * n_fine, 0.90, 0.99)[cmask]

    # Flip vertically so UV v=0 is at bottom of PNG
    albedo = np.flipud(np.clip(albedo, 0.0, 1.0))
    height = np.flipud(height)
    ao = np.flipud(np.clip(ao, 0.0, 1.0))
    rough = np.flipud(np.clip(rough, 0.0, 1.0))
    metal = np.flipud(np.clip(metal, 0.0, 1.0))

    # Convert linear albedo to sRGB PNG
    srgb = np.where(albedo <= 0.0031308, albedo * 12.92, 1.055 * np.power(np.maximum(albedo, 1e-8), 1.0 / 2.4) - 0.055)
    albedo_img = Image.fromarray(np.round(np.clip(srgb, 0.0, 1.0) * 255.0).astype(np.uint8), mode="RGB")

    # Sobel tangent-space Y-up normal map
    dh_dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5
    dh_dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5
    strength = 4.2
    nx = -dh_dx * strength
    ny = dh_dy * strength  # Y-up OpenGL tangent space (image row increases downward)
    nz = np.ones_like(height)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_rgb = np.stack([(nx / nlen) * 0.5 + 0.5, (ny / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1)
    normal_img = Image.fromarray(np.round(np.clip(normal_rgb, 0.0, 1.0) * 255.0).astype(np.uint8), mode="RGB")

    # ORM map: R = AO, G = Roughness, B = Metalness
    orm_rgb = np.stack([ao, rough, metal], axis=-1)
    orm_img = Image.fromarray(np.round(np.clip(orm_rgb, 0.0, 1.0) * 255.0).astype(np.uint8), mode="RGB")
    return albedo_img, normal_img, orm_img


def write_glb(
    path: Path,
    positions: np.ndarray,
    normals: np.ndarray,
    tangents: np.ndarray,
    uvs: np.ndarray,
    indices: np.ndarray,
) -> None:
    """Write minimal, valid, deterministic glTF 2.0 binary (.glb), 1 mesh, 1 draw call, no images, no emissive."""
    # Use uint16 indices when vertex count < 65535 for smaller GLB
    use_u16 = len(positions) < 65535
    idx_arr = indices.astype(np.uint16) if use_u16 else indices.astype(np.uint32)
    idx_comp = 5123 if use_u16 else 5125

    # Quantize attributes via KHR_mesh_quantization without cutting any triangles (all 7,680 tris preserved).
    pos_f64 = positions.astype(np.float64)
    pmin = pos_f64.min(axis=0)
    pmax = pos_f64.max(axis=0)
    center = (pmin + pmax) * 0.5
    half = float(np.max(pmax - pmin) * 0.5)
    scale = half / 32767.0
    pos_q = np.clip(np.round((pos_f64 - center) / scale), -32767, 32767).astype(np.int16)
    pos_pad = np.zeros((len(pos_q), 4), dtype=np.int16)
    pos_pad[:, :3] = pos_q

    nrm_q = np.clip(np.round(normals.astype(np.float64) * 127.0), -127, 127).astype(np.int8)
    nrm_pad = np.zeros((len(nrm_q), 4), dtype=np.int8)
    nrm_pad[:, :3] = nrm_q

    tan_q = np.clip(np.round(tangents.astype(np.float64) * 127.0), -127, 127).astype(np.int8)
    uv_q = np.clip(np.round(uvs.astype(np.float64) * 65535.0), 0, 65535).astype(np.uint16)

    chunks = [
        pos_pad.tobytes(),
        nrm_pad.tobytes(),
        tan_q.tobytes(),
        uv_q.tobytes(),
        idx_arr.tobytes(),
    ]

    buffer_views = []
    bin_parts = []
    offset = 0
    targets = [34962, 34962, 34962, 34962, 34963]
    strides = [8, 4, 4, 4, None]
    for raw, target, stride in zip(chunks, targets, strides):
        pad = (4 - (len(raw) % 4)) % 4
        bv = {
            "buffer": 0,
            "byteOffset": offset,
            "byteLength": len(raw),
            "target": target,
        }
        if stride is not None:
            bv["byteStride"] = stride
        buffer_views.append(bv)
        bin_parts.append(raw + b"\x00" * pad)
        offset += len(raw) + pad

    bin_bytes = b"".join(bin_parts)
    pos_min = [int(x) for x in pos_q.min(axis=0)]
    pos_max = [int(x) for x in pos_q.max(axis=0)]

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_dried_flower_garlands.py"},
        "extensionsUsed": ["KHR_mesh_quantization"],
        "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0,
        "scenes": [{"name": "BurialDriedFlowerGarlands", "nodes": [0]}],
        "nodes": [
            {
                "name": "burial_dried_flower_garlands",
                "mesh": 0,
                "translation": [round(float(x), 7) for x in center],
                "scale": [round(scale, 9)] * 3,
            }
        ],
        "materials": [
            {
                "name": "burial_dried_flower_garlands_mat",
                "doubleSided": True,
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 1.0,
                },
            }
        ],
        "meshes": [
            {
                "name": "burial_dried_flower_garlands",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TANGENT": 2,
                            "TEXCOORD_0": 3,
                        },
                        "indices": 4,
                        "material": 0,
                    }
                ],
            }
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5122,
                "count": int(len(pos_q)),
                "type": "VEC3",
                "min": pos_min,
                "max": pos_max,
            },
            {
                "bufferView": 1,
                "componentType": 5120,
                "normalized": True,
                "count": int(len(nrm_q)),
                "type": "VEC3",
            },
            {
                "bufferView": 2,
                "componentType": 5120,
                "normalized": True,
                "count": int(len(tan_q)),
                "type": "VEC4",
            },
            {
                "bufferView": 3,
                "componentType": 5123,
                "normalized": True,
                "count": int(len(uv_q)),
                "type": "VEC2",
            },
            {
                "bufferView": 4,
                "componentType": idx_comp,
                "count": int(len(idx_arr)),
                "type": "SCALAR",
            },
        ],
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_bytes)}],
    }

    json_raw = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_raw) % 4)) % 4
    json_chunk = json_raw + b" " * json_pad

    total_len = 12 + 8 + len(json_chunk) + 8 + len(bin_bytes)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    j_hdr = struct.pack("<II", len(json_chunk), 0x4E4F534A)
    b_hdr = struct.pack("<II", len(bin_bytes), 0x004E4942)
    path.write_bytes(header + j_hdr + json_chunk + b_hdr + bin_bytes)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sampler = SurfaceSampler()
    positions, normals, tangents, uvs, indices = build_garlands_geometry(sampler)

    glb_path = OUT_DIR / "dried_flower_garlands.glb"
    albedo_path = OUT_DIR / "dried_flower_garlands_albedo.webp"
    normal_path = OUT_DIR / "dried_flower_garlands_normal.webp"
    orm_path = OUT_DIR / "dried_flower_garlands_orm.webp"

    write_glb(glb_path, positions, normals, tangents, uvs, indices)
    albedo_img, normal_img, orm_img = generate_pbr_maps(BAKE_MAP_SIZE)
    save_webp(albedo_img, albedo_path)
    save_webp(normal_img, normal_path)
    save_webp(orm_img, orm_path)

    files_meta = {}
    total_bytes = 0
    for p in (glb_path, albedo_path, normal_path, orm_path):
        sz = p.stat().st_size
        files_meta[p.name] = {"bytes": sz, "sha256": sha256_file(p)}
        total_bytes += sz

    manifest = {
        "id": "burial_dried_flower_garlands",
        "state": "built",
        "mapSize": MAP_SIZE,
        "emissive": False,
        "source": "built by pipeline/burial/build_dried_flower_garlands.py (deterministic pure-Python, zero bpy)",
        "asset": {
            "model": glb_path.name,
            "maps": [albedo_path.name, normal_path.name, orm_path.name],
            "triangles": int(len(indices) // 3),
            "drawCalls": 1,
            "materials": 1,
            "originWorld": ORIGIN_WORLD,
            "bounds": {
                "min": [round(float(x), 5) for x in positions.min(axis=0)],
                "max": [round(float(x), 5) for x in positions.max(axis=0)],
            },
        },
        "files": files_meta,
        "totalBytes": total_bytes,
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    print(f"Wrote {glb_path.name}: {len(positions)} verts, {len(indices)//3} tris, {files_meta[glb_path.name]['bytes']:,} B")
    for k, v in files_meta.items():
        print(f"  {k}: {v['bytes']:,} B  sha256={v['sha256'][:16]}...")
    print(f"Total bytes: {total_bytes:,} B")


if __name__ == "__main__":
    main()
