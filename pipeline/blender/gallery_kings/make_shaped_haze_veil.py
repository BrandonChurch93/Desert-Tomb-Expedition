#!/usr/bin/env python3
"""Deterministic Blender 4.5.17 generator for Gallery shaped haze veils (parts row gallery.shaped-haze-veil).

Builds public/assets/gallery/air/shaped_haze_veil.glb with the 5 vertical mid-hall dust veil sheets
(gallery_shaped_haze_veil_0..4, 7.4 m x 1.46 m each, 10 triangles total) at exact world-space
coordinates (0, -3.5 + 1.46 / 2, [-78.5, -80.5, -82.5, -84.5, -86.5][i]) and UVs matching Three.js
PlaneGeometry(7.4, 1.46, 1, 1) bit-for-bit.

Usage:
  blender --background --factory-startup --python pipeline/blender/gallery_kings/make_shaped_haze_veil.py
"""

from __future__ import annotations

import hashlib
from pathlib import Path

import bmesh
import bpy

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_GLB = REPO_ROOT / "public" / "assets" / "gallery" / "air" / "shaped_haze_veil.glb"

WIDTH_X = 7.4
HEIGHT_Y = 1.46
FLOOR_Y = -3.5
VEIL_ZS = (-78.5, -80.5, -82.5, -84.5, -86.5)


def make_veil(index: int, z_world: float) -> bpy.types.Object:
    name = f"gallery_shaped_haze_veil_{index}"
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    hx = WIDTH_X * 0.5
    hy = HEIGHT_Y * 0.5

    # In Blender Z-up -> glTF Y-up: Blender (x, y, z) exports to glTF (x, z, -y).
    # Desired glTF vertical XY plane (x, y, 0) corresponds to Blender (x, 0, y).
    # Desired Three.js PlaneGeometry(7.4, 1.46, 1, 1) corners + UVs:
    #   (-hx, -hy, 0) -> uv=(0, 0)  => Blender (-hx, 0, -hy), uv_bl=(0, 1) [glTF flips V: 1 - v_bl = 0]
    #   (+hx, -hy, 0) -> uv=(1, 0)  => Blender (+hx, 0, -hy), uv_bl=(1, 1)
    #   (+hx, +hy, 0) -> uv=(1, 1)  => Blender (+hx, 0, +hy), uv_bl=(1, 0)
    #   (-hx, +hy, 0) -> uv=(0, 1)  => Blender (-hx, 0, +hy), uv_bl=(0, 0)
    # Exact Three.js PlaneGeometry(7.4, 1.46, 1, 1) vertex order (0=TL, 1=TR, 2=BL, 3=BR)
    # so skipCardInsideItsNearFade's cyclic order [0, 1, 3, 2] works unchanged:
    #   0: (-hx, +hy, 0) -> uv=(0, 1) => Blender (-hx, 0, +hy), uv_bl=(0, 0)
    #   1: (+hx, +hy, 0) -> uv=(1, 1) => Blender (+hx, 0, +hy), uv_bl=(1, 0)
    #   2: (-hx, -hy, 0) -> uv=(0, 0) => Blender (-hx, 0, -hy), uv_bl=(0, 1)
    #   3: (+hx, -hy, 0) -> uv=(1, 0) => Blender (+hx, 0, -hy), uv_bl=(1, 1)
    v0 = bm.verts.new((-hx, 0.0, +hy))
    v1 = bm.verts.new((+hx, 0.0, +hy))
    v2 = bm.verts.new((-hx, 0.0, -hy))
    v3 = bm.verts.new((+hx, 0.0, -hy))

    # Counter-clockwise viewed from +Z glTF (Blender -Y): BL(2) -> BR(3) -> TR(1) -> TL(0)
    face = bm.faces.new((v2, v3, v1, v0))
    uvs = [(0.0, 1.0), (1.0, 1.0), (1.0, 0.0), (0.0, 0.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv

    bmesh.ops.triangulate(bm, faces=[face])
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    # glTF world position (0, FLOOR_Y + hy, z_world) -> Blender (0, -z_world, FLOOR_Y + hy)
    obj.location = (0.0, -z_world, FLOOR_Y + hy)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, z in enumerate(VEIL_ZS):
        make_veil(i, z)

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
