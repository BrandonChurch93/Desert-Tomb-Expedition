#!/usr/bin/env python3
"""Deterministic Blender 4.5.17 generator for Gallery rolling floor dust (parts row gallery.rolling-floor-dust).

Builds public/assets/gallery/air/rolling_floor_dust.glb with the 3 horizontal rolling dust sheets
(gallery_rolling_floor_dust_0..2, 7.2 m x 24.0 m each, 6 triangles total) at exact world-space
coordinates (0, -3.5 + [0.06, 0.24, 0.46][i], -81.5) and UVs matching Three.js
PlaneGeometry(7.2, 24.0, 1, 1).rotateX(-PI/2) bit-for-bit.

Usage:
  blender --background --factory-startup --python pipeline/blender/gallery_kings/make_rolling_floor_dust.py
"""

from __future__ import annotations

import hashlib
from pathlib import Path

import bmesh
import bpy

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_GLB = REPO_ROOT / "public" / "assets" / "gallery" / "air" / "rolling_floor_dust.glb"

WIDTH_X = 7.2
LENGTH_Z = 24.0
FLOOR_Y = -3.5
CENTER_Z = -81.5
HEIGHTS_Y = (0.06, 0.24, 0.46)


def make_sheet(index: int, height_above_floor: float) -> bpy.types.Object:
    name = f"gallery_rolling_floor_dust_{index}"
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    hx = WIDTH_X * 0.5
    hz = LENGTH_Z * 0.5

    # In Blender Z-up -> glTF Y-up: Blender (x, y, z) exports to glTF (x, z, -y).
    # So glTF (x, y=0, z_gltf) corresponds to Blender (x, -z_gltf, 0).
    # Desired glTF corners + Three.js UVs (matching PlaneGeometry.rotateX(-PI/2)):
    #   (-hx, 0, -hz) -> uv=(0, 1)  => Blender (-hx, +hz, 0), uv_bl=(0, 0) [glTF flips V: 1 - v_bl = 1]
    #   (+hx, 0, -hz) -> uv=(1, 1)  => Blender (+hx, +hz, 0), uv_bl=(1, 0)
    #   (+hx, 0, +hz) -> uv=(1, 0)  => Blender (+hx, -hz, 0), uv_bl=(1, 1)
    #   (-hx, 0, +hz) -> uv=(0, 0)  => Blender (-hx, -hz, 0), uv_bl=(0, 1)
    # Counter-clockwise viewed from +Z (Blender up = glTF +Y up):
    v0 = bm.verts.new((-hx, -hz, 0.0))  # glTF (-hx, 0, +hz), three uv=(0, 0) -> bl uv=(0, 1)
    v1 = bm.verts.new((+hx, -hz, 0.0))  # glTF (+hx, 0, +hz), three uv=(1, 0) -> bl uv=(1, 1)
    v2 = bm.verts.new((+hx, +hz, 0.0))  # glTF (+hx, 0, -hz), three uv=(1, 1) -> bl uv=(1, 0)
    v3 = bm.verts.new((-hx, +hz, 0.0))  # glTF (-hx, 0, -hz), three uv=(0, 1) -> bl uv=(0, 0)

    face = bm.faces.new((v0, v1, v2, v3))
    uvs = [(0.0, 1.0), (1.0, 1.0), (1.0, 0.0), (0.0, 0.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv

    bmesh.ops.triangulate(bm, faces=[face])
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    # glTF world position (0, FLOOR_Y + height_above_floor, CENTER_Z) -> Blender (0, -CENTER_Z, FLOOR_Y + height_above_floor)
    obj.location = (0.0, -CENTER_Z, FLOOR_Y + height_above_floor)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, h in enumerate(HEIGHTS_Y):
        make_sheet(i, h)

    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format="GLB",
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_materials="NONE",
        export_vertex_color="NONE",
        export_animations=False,
    )
    data = OUT_GLB.read_bytes()
    sha = hashlib.sha256(data).hexdigest()
    print(f"Wrote {OUT_GLB.relative_to(REPO_ROOT)}: {len(data):,} B | sha256={sha}")


if __name__ == "__main__":
    main()
