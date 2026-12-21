#!/usr/bin/env python3
"""
Deterministic pure-Python builder for the Area 8 Burial Chamber sarcophagus foot lock
and cast-bronze PBR surface maps (part id: burial.lock-at-the-foot-of-the-sarcophagus).

Outputs:
  - public/assets/burial/chamber/burial_sarcophagus_lock.glb   (cast-bronze escutcheon, collar, rivets & keyhole)
  - public/assets/burial/chamber/burial_bronze_albedo.png      (512x512 RGB sRGB)
  - public/assets/burial/chamber/burial_bronze_normal.png      (512x512 RGB linear Y-up)
  - public/assets/burial/chamber/burial_bronze_orm.png         (512x512 RGB linear AO/Rough/Metal)
  - Updates public/assets/burial/chamber/manifest.json (bytes, sha256, triangles, totals).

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
CHAMBER_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"
MANIFEST_PATH = CHAMBER_DIR / "manifest.json"

# Exact world bounds matching the sarcophagus south foot face (z = -108.874)
LOCK_CX = 0.0
LOCK_CY = -2.562
LOCK_Z_BACK = -108.874
LOCK_Z_FRONT = -108.825

# Exact UV1 lightmap patch from burial_light_fires.png
UV1_U0, UV1_U1 = 0.8491333, 0.8528666
UV1_V0, UV1_V1 = 0.4031111, 0.4068889


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save_png(img: Image.Image, path: Path) -> None:
    img.save(path, format="PNG", optimize=True, compress_level=9)


def tileable_value_noise(h: int, w: int, fy: int, fx: int, seed: int) -> np.ndarray:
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
    v00 = grid[np.ix_(y0, x0)]
    v10 = grid[np.ix_(y0, x1)]
    v01 = grid[np.ix_(y1, x0)]
    v11 = grid[np.ix_(y1, x1)]
    top = v00 * (1.0 - u)[None, :] + v10 * u[None, :]
    bot = v01 * (1.0 - u)[None, :] + v11 * u[None, :]
    return top * (1.0 - v)[:, None] + bot * v[:, None]


def tileable_fbm(h: int, w: int, base_f: int, octaves: int, seed: int) -> np.ndarray:
    out = np.zeros((h, w), dtype=np.float64)
    amp = 1.0
    norm = 0.0
    for i in range(octaves):
        f = base_f * (2 ** i)
        out += amp * tileable_value_noise(h, w, f, f, seed + i * 97)
        norm += amp
        amp *= 0.52
    return out / norm


def height_to_normal(height: np.ndarray, strength: float) -> np.ndarray:
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * strength
    nx = -dx
    ny = dy  # Y-up OpenGL tangent space
    nz = np.ones_like(height)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack([(nx * inv) * 0.5 + 0.5, (ny * inv) * 0.5 + 0.5, (nz * inv) * 0.5 + 0.5], axis=-1)
    return np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)


def build_bronze_maps() -> None:
    size = 512
    macro = tileable_fbm(size, size, 4, 4, seed=8411)
    hammer = tileable_fbm(size, size, 12, 3, seed=8423)
    pits = tileable_fbm(size, size, 32, 3, seed=8447)
    brush = tileable_value_noise(size, size, 64, 16, seed=8461)

    # Heightfield: cast-bronze subtle hammer dimples + fine foundry pitting + burnish streaks
    pit_mask = np.clip((0.36 - pits) / 0.36, 0.0, 1.0) ** 1.6
    height = 0.50 * hammer + 0.25 * macro + 0.12 * brush - 0.38 * pit_mask

    # Albedo: warm burnished Egyptian cast bronze matching chamber mean ~[161, 117, 65]
    burnish = np.clip(0.55 * macro + 0.45 * hammer, 0.0, 1.0)
    r = 122.0 + 96.0 * burnish - 36.0 * pit_mask
    g = 86.0 + 76.0 * burnish - 24.0 * pit_mask
    b = 46.0 + 44.0 * burnish - 6.0 * pit_mask
    # Subtle warm verdigris/oxide darkening in deepest cast pits
    r = np.clip(r - 12.0 * (pit_mask ** 2), 88.0, 229.0)
    g = np.clip(g + 4.0 * (pit_mask ** 2), 60.0, 171.0)
    b = np.clip(b + 6.0 * (pit_mask ** 2), 35.0, 93.0)
    albedo = np.stack([r, g, b], axis=-1)
    albedo_u8 = np.clip(np.round(albedo), 0, 255).astype(np.uint8)

    normal_u8 = height_to_normal(height, strength=3.4)

    # ORM: AO (R ~233), Roughness (G ~110 -> 0.43), Metalness (B ~163 -> 0.64)
    ao = np.clip(242.0 - 24.0 * pit_mask - 8.0 * (1.0 - hammer), 218.0, 248.0)
    rough = np.clip(92.0 + 36.0 * (1.0 - burnish) + 26.0 * pit_mask, 80.0, 144.0)
    metal = np.clip(174.0 - 24.0 * pit_mask - 12.0 * (1.0 - burnish), 142.0, 184.0)
    orm_u8 = np.clip(np.round(np.stack([ao, rough, metal], axis=-1)), 0, 255).astype(np.uint8)

    save_png(Image.fromarray(albedo_u8, mode="RGB"), CHAMBER_DIR / "burial_bronze_albedo.png")
    save_png(Image.fromarray(normal_u8, mode="RGB"), CHAMBER_DIR / "burial_bronze_normal.png")
    save_png(Image.fromarray(orm_u8, mode="RGB"), CHAMBER_DIR / "burial_bronze_orm.png")


class MeshBuilder:
    def __init__(self) -> None:
        self.positions: List[Tuple[float, float, float]] = []
        self.normals: List[Tuple[float, float, float]] = []
        self.uv0: List[Tuple[float, float]] = []
        self.uv1: List[Tuple[float, float]] = []
        self.indices: List[int] = []

    def _uv_for(self, x: float, y: float, z: float) -> Tuple[Tuple[float, float], Tuple[float, float]]:
        nx = (x - (LOCK_CX - 0.084)) / 0.168
        ny = (y - (LOCK_CY - 0.085)) / 0.170
        nz = (z - LOCK_Z_BACK) / (LOCK_Z_FRONT - LOCK_Z_BACK)
        u0 = 0.16 + 0.68 * max(0.0, min(1.0, nx + 0.12 * nz))
        v0 = 0.16 + 0.68 * max(0.0, min(1.0, ny + 0.08 * nz))
        u1 = UV1_U0 + (UV1_U1 - UV1_U0) * max(0.0, min(1.0, nx))
        v1 = UV1_V0 + (UV1_V1 - UV1_V0) * max(0.0, min(1.0, ny))
        return (u0, v0), (u1, v1)

    def add_tri(
        self,
        a: Tuple[float, float, float],
        b: Tuple[float, float, float],
        c: Tuple[float, float, float],
    ) -> None:
        ax, ay, az = a
        bx, by, bz = b
        cx, cy, cz = c
        ux, uy, uz = bx - ax, by - ay, bz - az
        vx, vy, vz = cx - ax, cy - ay, cz - az
        nx = uy * vz - uz * vy
        ny = uz * vx - ux * vz
        nz = ux * vy - uy * vx
        ln = math.sqrt(nx * nx + ny * ny + nz * nz)
        if ln < 1e-12:
            return
        n = (nx / ln, ny / ln, nz / ln)
        base = len(self.positions)
        for p in (a, b, c):
            u0, u1 = self._uv_for(*p)
            self.positions.append(p)
            self.normals.append(n)
            self.uv0.append(u0)
            self.uv1.append(u1)
        self.indices.extend([base, base + 1, base + 2])

    def add_quad(
        self,
        a: Tuple[float, float, float],
        b: Tuple[float, float, float],
        c: Tuple[float, float, float],
        d: Tuple[float, float, float],
    ) -> None:
        self.add_tri(a, b, c)
        self.add_tri(a, c, d)

    def add_beveled_prism(
        self,
        poly_xy: List[Tuple[float, float]],
        z0: float,
        z1: float,
        bevel_scale: float = 0.90,
        bevel_dz: float = 0.004,
        cx: float = LOCK_CX,
        cy: float = LOCK_CY,
        cap_front: bool = True,
    ) -> None:
        n = len(poly_xy)
        z_mid = z1 - bevel_dz
        ring0 = [(x, y, z0) for x, y in poly_xy]
        ring1 = [(x, y, z_mid) for x, y in poly_xy]
        ring2 = [(cx + (x - cx) * bevel_scale, cy + (y - cy) * bevel_scale, z1) for x, y in poly_xy]
        for i in range(n):
            j = (i + 1) % n
            self.add_quad(ring0[i], ring0[j], ring1[j], ring1[i])
            self.add_quad(ring1[i], ring1[j], ring2[j], ring2[i])
        if cap_front:
            center = (cx, cy, z1)
            for i in range(n):
                j = (i + 1) % n
                self.add_tri(center, ring2[i], ring2[j])

    def add_ring_collar(
        self,
        cx: float,
        cy: float,
        r_outer: float,
        r_inner: float,
        z0: float,
        z1: float,
        segs: int = 24,
        bevel: float = 0.004,
    ) -> None:
        def circle(r: float, z: float) -> List[Tuple[float, float, float]]:
            pts = []
            for i in range(segs):
                ang = (2.0 * math.pi * i) / segs
                pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang), z))
            return pts

        o0 = circle(r_outer, z0)
        o1 = circle(r_outer, z1 - bevel)
        o2 = circle(r_outer - bevel * 0.7, z1)
        i2 = circle(r_inner + bevel * 0.5, z1)
        i1 = circle(r_inner, z1 - bevel * 0.8)
        i0 = circle(r_inner, z0)
        for k in range(segs):
            nk = (k + 1) % segs
            self.add_quad(o0[k], o0[nk], o1[nk], o1[k])
            self.add_quad(o1[k], o1[nk], o2[nk], o2[k])
            self.add_quad(o2[k], o2[nk], i2[nk], i2[k])
            self.add_quad(i2[k], i2[nk], i1[nk], i1[k])
            self.add_quad(i1[k], i1[nk], i0[nk], i0[k])

    def add_dome_rivet(
        self,
        cx: float,
        cy: float,
        z_base: float,
        radius: float = 0.0085,
        height: float = 0.0065,
        segs: int = 10,
    ) -> None:
        r0 = [(cx + radius * math.cos(2 * math.pi * i / segs), cy + radius * math.sin(2 * math.pi * i / segs), z_base) for i in range(segs)]
        r1 = [(cx + radius * 0.62 * math.cos(2 * math.pi * i / segs), cy + radius * 0.62 * math.sin(2 * math.pi * i / segs), z_base + height * 0.72) for i in range(segs)]
        apex = (cx, cy, z_base + height)
        for i in range(segs):
            j = (i + 1) % segs
            self.add_quad(r0[i], r0[j], r1[j], r1[i])
            self.add_tri(r1[i], r1[j], apex)


def octagonal_plate(cx: float, cy: float, hx: float, hy: float, cham: float) -> List[Tuple[float, float]]:
    return [
        (cx - hx + cham, cy - hy),
        (cx + hx - cham, cy - hy),
        (cx + hx, cy - hy + cham),
        (cx + hx, cy + hy - cham),
        (cx + hx - cham, cy + hy),
        (cx - hx + cham, cy + hy),
        (cx - hx, cy + hy - cham),
        (cx - hx, cy - hy + cham),
    ]


def build_lock_glb() -> int:
    mb = MeshBuilder()

    # 1. Stepped octagonal bronze escutcheon backplate flush to z = -108.874
    outer = octagonal_plate(LOCK_CX, LOCK_CY, 0.084, 0.085, 0.022)
    mb.add_beveled_prism(outer, z0=-108.874, z1=-108.859, bevel_scale=0.92, bevel_dz=0.004)

    # 2. Raised inner cartouche sub-plate with decorative horizontal wings
    inner = octagonal_plate(LOCK_CX, LOCK_CY, 0.064, 0.065, 0.017)
    mb.add_beveled_prism(inner, z0=-108.860, z1=-108.847, bevel_scale=0.90, bevel_dz=0.0035)

    # Decorative top & bottom lock-bar flanges (ancient Egyptian latch-bar silhouette)
    for dy in (-0.056, 0.056):
        bar = [
            (LOCK_CX - 0.044, LOCK_CY + dy - 0.008),
            (LOCK_CX + 0.044, LOCK_CY + dy - 0.008),
            (LOCK_CX + 0.044, LOCK_CY + dy + 0.008),
            (LOCK_CX - 0.044, LOCK_CY + dy + 0.008),
        ]
        mb.add_beveled_prism(bar, z0=-108.850, z1=-108.841, bevel_scale=0.86, bevel_dz=0.0025, cy=LOCK_CY + dy)

    # 3. Four corner cast-bronze dome rivets on the backplate
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            mb.add_dome_rivet(LOCK_CX + sx * 0.061, LOCK_CY + sy * 0.062, z_base=-108.859)

    # 4. Central beveled bronze lock collar & recessed keyhole barrel (extends to z = -108.825)
    mb.add_ring_collar(LOCK_CX, LOCK_CY, r_outer=0.036, r_inner=0.021, z0=-108.848, z1=-108.831, segs=24, bevel=0.004)
    mb.add_ring_collar(LOCK_CX, LOCK_CY, r_outer=0.023, r_inner=0.010, z0=-108.836, z1=-108.825, segs=20, bevel=0.0025)

    # Recessed keyhole back wall + ward slot ridges
    slot_w = 0.0055
    for sx in (-1.0, 1.0):
        ward = [
            (LOCK_CX + sx * slot_w, LOCK_CY - 0.011),
            (LOCK_CX + sx * 0.011, LOCK_CY - 0.011),
            (LOCK_CX + sx * 0.011, LOCK_CY + 0.011),
            (LOCK_CX + sx * slot_w, LOCK_CY + 0.011),
        ]
        if sx < 0:
            ward = list(reversed(ward))
        mb.add_beveled_prism(ward, z0=-108.847, z1=-108.835, bevel_scale=0.92, bevel_dz=0.0015, cx=LOCK_CX + sx * 0.008)

    # Pack GLB 2.0 binary
    pos = np.asarray(mb.positions, dtype=np.float32)
    nrm = np.asarray(mb.normals, dtype=np.float32)
    uv0 = np.asarray(mb.uv0, dtype=np.float32)
    uv1 = np.asarray(mb.uv1, dtype=np.float32)
    idx = np.asarray(mb.indices, dtype=np.uint16)

    chunks = [pos.tobytes(), nrm.tobytes(), uv0.tobytes(), uv1.tobytes(), idx.tobytes()]
    offsets = []
    cur = 0
    padded_chunks = []
    for c in chunks:
        offsets.append((cur, len(c)))
        pad = (4 - (len(c) % 4)) % 4
        padded_chunks.append(c + b"\x00" * pad)
        cur += len(c) + pad
    bin_blob = b"".join(padded_chunks)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_sarcophagus_lock.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_sarcophagus_lock", "mesh": 0}],
        "materials": [{"name": "burial_bronze"}],
        "meshes": [
            {
                "name": "burial_sarcophagus_lock",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TEXCOORD_0": 2,
                            "TEXCOORD_1": 3,
                        },
                        "indices": 4,
                        "material": 0,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0][0], "byteLength": offsets[0][1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1][0], "byteLength": offsets[1][1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2][0], "byteLength": offsets[2][1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3][0], "byteLength": offsets[3][1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4][0], "byteLength": offsets[4][1], "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(pos),
                "type": "VEC3",
                "min": [float(v) for v in pos.min(axis=0)],
                "max": [float(v) for v in pos.max(axis=0)],
            },
            {"bufferView": 1, "componentType": 5126, "count": len(nrm), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uv0), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5126, "count": len(uv1), "type": "VEC2"},
            {"bufferView": 4, "componentType": 5123, "count": len(idx), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * json_pad
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)

    out_path = CHAMBER_DIR / "burial_sarcophagus_lock.glb"
    with out_path.open("wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_blob), 0x004E4942))
        f.write(bin_blob)

    return len(idx) // 3


def update_manifest(lock_tris: int) -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    manifest["meshes"]["burial_sarcophagus_lock"]["triangles"] = lock_tris

    updated_paths = {
        "public/assets/burial/chamber/burial_sarcophagus_lock.glb",
        "public/assets/burial/chamber/burial_bronze_albedo.png",
        "public/assets/burial/chamber/burial_bronze_normal.png",
        "public/assets/burial/chamber/burial_bronze_orm.png",
    }
    total_bytes = 0
    total_tris = 0
    for entry in manifest["files"]:
        p = REPO_ROOT / entry["path"]
        if entry["path"] in updated_paths:
            entry["bytes"] = p.stat().st_size
            entry["sha256"] = sha256_file(p)
            if entry["path"].endswith("burial_sarcophagus_lock.glb"):
                entry["triangles"] = lock_tris
        total_bytes += entry["bytes"]
        if entry.get("kind") == "model":
            total_tris += entry.get("triangles", 0)

    manifest["totals"]["triangles"] = total_tris
    manifest["totals"]["bytes"] = total_bytes
    manifest["totals"]["megabytes"] = round(total_bytes / (1024 * 1024), 3)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    build_bronze_maps()
    tris = build_lock_glb()
    update_manifest(tris)
    print(f"Built burial_sarcophagus_lock.glb ({tris} tris) + burial_bronze_{{albedo,normal,orm}}.png")


if __name__ == "__main__":
    main()
