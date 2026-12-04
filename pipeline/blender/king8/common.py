"""Shared headless Blender 4.5.17 utilities for King 8 (Gallery of Kings, right 3).

Reads coordinates directly from world/layout.json (Area 7).
Stays on agent/king8-mpfb under pipeline/blender/king8/ (imports bpy).
"""
import hashlib
import json
import math
import os

import bmesh
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
LAYOUT_PATH = os.path.join(REPO_ROOT, "world", "layout.json")
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "king8")
PUBLIC_DIR = os.path.join(REPO_ROOT, "public", "assets", "gallery", "kings", "king8")


def load_gallery_layout():
    """Load Area 7 ('The gallery of kings') from world/layout.json."""
    with open(LAYOUT_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    for area in data["areas"]:
        if area["id"] == "7":
            return area
    raise RuntimeError("Area 7 not found in world/layout.json")


def find_solid(area, name):
    """Find a solid dict by exact name in Area 7."""
    for s in area["solids"]:
        if s["name"] == name:
            return s
    raise RuntimeError(f"Solid not found in Area 7: {name}")


def three_to_blender(x, y, z):
    """Convert Three.js (X right, Y up, Z toward viewer) to Blender (X right, Y forward, Z up).

    Blender glTF exporter with export_yup=True maps Blender (x, y, z) -> glTF (x, z, -y).
    Therefore, Three.js (x, y, z) corresponds to Blender (x, -z, y).
    """
    return Vector((float(x), float(-z), float(y)))


def clear_scene():
    """Reset the Blender scene to a clean empty state."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def ensure_collection(name, parent=None):
    if name in bpy.data.collections:
        col = bpy.data.collections[name]
    else:
        col = bpy.data.collections.new(name)
        if parent is None:
            bpy.context.scene.collection.children.link(col)
        else:
            parent.children.link(col)
    return col


def link_to_collection(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def set_smooth(obj):
    mesh = obj.data
    n = len(mesh.polygons)
    if n > 0:
        mesh.polygons.foreach_set("use_smooth", [True] * n)
    mesh.update()


def smart_uv_unwrap(obj, uv_name="UVMap", angle_limit=60.0, island_margin=0.015):
    mesh = obj.data
    if uv_name not in mesh.uv_layers:
        mesh.uv_layers.new(name=uv_name)
    mesh.uv_layers.active = mesh.uv_layers[uv_name]

    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(angle_limit),
        island_margin=island_margin,
        area_weight=0.0,
        correct_aspect=True,
        scale_to_bounds=True,
    )
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)


def export_glb(obj, filepath):
    """Export a single mesh object as binary .glb with UVMap (TEXCOORD_0) and UVLightmap (TEXCOORD_1)."""
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=True,
        export_materials="PLACEHOLDER",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )
    obj.select_set(False)
    mesh = obj.data
    tris = sum(max(0, len(p.vertices) - 2) for p in mesh.polygons)
    return tris


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()
