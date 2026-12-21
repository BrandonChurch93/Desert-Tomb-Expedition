#!/usr/bin/env python3
"""Deterministic Blender 4.5.17 generator for Gallery lit air motes (parts row gallery.lit-air-motes).

Builds public/assets/gallery/air/lit_air_motes.glb with a single Blender point-cloud mesh
(gallery_lit_air_motes, 16 torches * 48 motes = 768 points, mode=POINTS) carrying exact anchor
positions and per-mote attributes matching src/world/gallery/fire/litAir.ts bit-for-bit.

Usage:
  blender --background --factory-startup --python pipeline/blender/gallery_kings/make_lit_air_motes.py
"""

from __future__ import annotations

import hashlib
import math
from pathlib import Path

import bpy

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_GLB = REPO_ROOT / "public" / "assets" / "gallery" / "air" / "lit_air_motes.glb"

DEFAULT_SEED = 1922
MOTES_PER_POOL = 48
PILLAR_ZS = (-77.35, -80.85, -84.35, -87.85, -91.35, -94.85, -98.35, -101.85)


def imul(a: int, b: int) -> int:
    v = (a * b) & 0xFFFFFFFF
    return v - 0x100000000 if v >= 0x80000000 else v


def hash01(a: int, b: int, c: int) -> float:
    h = (imul(a & 0xFFFFFFFF, 374761393) + imul(b & 0xFFFFFFFF, 668265263) + imul(c & 0xFFFFFFFF, 2147483647)) & 0xFFFFFFFF
    h = imul(h ^ (h >> 13), 1274126177) & 0xFFFFFFFF
    h = (h ^ (h >> 16)) & 0xFFFFFFFF
    return h / 4294967296.0


def build_torches() -> list[tuple[int, str, tuple[float, float, float]]]:
    torches = []
    for i, z in enumerate(PILLAR_ZS):
        torches.append((i, "left", (-3.4, -1.0, z)))
    for i, z in enumerate(PILLAR_ZS):
        torches.append((8 + i, "right", (3.4, -1.0, z)))
    return torches


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    torches = build_torches()
    total = len(torches) * MOTES_PER_POOL

    verts_bl: list[tuple[float, float, float]] = []
    params_xy: list[tuple[float, float]] = []
    params_zw: list[tuple[float, float]] = []
    torch_idx: list[float] = []

    for idx, side, fp in torches:
        inward = 1.0 if side == "left" else -1.0
        ax = fp[0] + inward * 0.85
        ay = fp[1] - 0.65
        az = fp[2]
        for k in range(MOTES_PER_POOL):
            # glTF (ax, ay, az) -> Blender Z-up (ax, -az, ay)
            verts_bl.append((ax, -az, ay))
            p0 = 0.25 + 2.25 * math.sqrt(hash01(DEFAULT_SEED, idx * 131 + k, 7))
            p1 = -1.85 + 3.15 * hash01(DEFAULT_SEED, idx * 131 + k, 19)
            p2 = hash01(DEFAULT_SEED, idx * 131 + k, 31) * math.pi * 2.0
            p3 = hash01(DEFAULT_SEED, idx * 131 + k, 47)
            params_xy.append((p0, p1))
            params_zw.append((p2, p3))
            torch_idx.append(float(idx))

    mesh = bpy.data.meshes.new("gallery_lit_air_motes")
    mesh.from_pydata(verts_bl, [], [])
    mesh.update()

    for attr_name, vals in (
        ("_MOTE_P0", [p[0] for p in params_xy]),
        ("_MOTE_P1", [p[1] for p in params_xy]),
        ("_MOTE_P2", [p[0] for p in params_zw]),
        ("_MOTE_P3", [p[1] for p in params_zw]),
        ("_MOTE_TORCH_IDX", torch_idx),
    ):
        attr = mesh.attributes.new(name=attr_name, type="FLOAT", domain="POINT")
        attr.data.foreach_set("value", vals)

    obj = bpy.data.objects.new("gallery_lit_air_motes", mesh)
    bpy.context.scene.collection.objects.link(obj)

    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format="GLB",
        export_yup=True,
        export_texcoords=False,
        export_normals=False,
        export_tangents=False,
        export_materials="NONE",
        export_vertex_color="NONE",
        export_attributes=True,
        use_mesh_vertices=True,
        export_animations=False,
    )
    data = OUT_GLB.read_bytes()
    sha = hashlib.sha256(data).hexdigest()
    print(f"Wrote {OUT_GLB.relative_to(REPO_ROOT)}: {len(data):,} B | sha256={sha}")


if __name__ == "__main__":
    main()
