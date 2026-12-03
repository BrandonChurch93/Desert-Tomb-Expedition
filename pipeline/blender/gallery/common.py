"""Shared headless Blender 4.5.17 utilities for Gallery Bay Left 1.

Reads coordinates directly from world/layout.json (Area 7).
Stays on agent/blender-gallery-bay1 under pipeline/blender/ (imports bpy).
"""
import json
import math
import os
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
LAYOUT_PATH = os.path.join(REPO_ROOT, "world", "layout.json")
OUT_WORK_DIR = os.path.join(REPO_ROOT, "out", "work")
PUBLIC_BAY1_DIR = os.path.join(REPO_ROOT, "public", "assets", "gallery", "bay1")
PUBLIC_MAPS_DIR = os.path.join(PUBLIC_BAY1_DIR, "maps")
SOURCES_DIR = os.path.join(REPO_ROOT, "pipeline", "blender", "look", "sources")

# Bay Left 1 bounds in Three.js Y-up coordinates (meters), measured from world/layout.json Area 7.
# Pillar left 1 is at z=-73.85, King left 1 at z=-75.4, Pillar left 2 (with lit torch) at z=-77.35.
BAY1_Z_NEAR = -73.85
BAY1_Z_FAR = -77.35
BAY1_X_WALL = -4.4
BAY1_X_CENTER = 0.0
BAY1_Y_FLOOR = -3.5
BAY1_Y_CEIL = 3.0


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
    """Get or create a collection linked to scene root or parent."""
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
    """Link obj exclusively to col."""
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def set_smooth(obj, angle_deg=None):
    """Enable smooth shading on all polygons of a mesh object."""
    mesh = obj.data
    n = len(mesh.polygons)
    if n > 0:
        mesh.polygons.foreach_set("use_smooth", [True] * n)
    mesh.update()


def make_object_from_bmesh(name, bm, col, smooth=True, recalc_normals=True):
    """Create a mesh object from a bmesh, link to col, and free the bmesh."""
    if recalc_normals:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    link_to_collection(obj, col)
    if smooth:
        set_smooth(obj)
    return obj


def smart_uv_unwrap(obj, uv_name="UVMap", angle_limit=66.0, island_margin=0.015):
    """Create or select a UV layer and run Blender's smart UV project headlessly."""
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


def pack_shared_lightmap_uvs(objs, uv_name="UVLightmap", margin=0.012):
    """Pack all bay objects into non-overlapping regions of a single shared [0, 1] lightmap atlas.

    Each object gets a dedicated tile in a 3x2 grid (6 parts) with padding so baked light
    never bleeds across meshes and every mesh samples the single fires_left2.png lightmap.
    """
    # 3 columns x 2 rows = 6 dedicated tiles
    # Give larger tiles to floor/wall/pillar/king and compact tiles to plinth/torch
    # Layout in [0,1]x[0,1]:
    # Row 0 (v: 0.00..0.50): floor [0.00..0.44], wall [0.44..0.80], plinth [0.80..1.00]
    # Row 1 (v: 0.50..1.00): king [0.00..0.44], pillar [0.44..0.84], torch [0.84..1.00]
    tiles = {
        "floor_bay1": (0.00, 0.00, 0.44, 0.50),
        "wall_left_bay1": (0.44, 0.00, 0.80, 0.50),
        "plinth_left1": (0.80, 0.00, 1.00, 0.50),
        "king_left1": (0.00, 0.50, 0.44, 1.00),
        "pillar_left2": (0.44, 0.50, 0.84, 1.00),
        "torch_left2": (0.84, 0.50, 1.00, 1.00),
    }

    for obj in objs:
        smart_uv_unwrap(obj, uv_name=uv_name, angle_limit=60.0, island_margin=0.025)
        u0, v0, u1, v1 = tiles[obj.name]
        pad = margin
        su = (u1 - u0) - 2.0 * pad
        sv = (v1 - v0) - 2.0 * pad
        uv_layer = obj.data.uv_layers[uv_name]
        for loop in uv_layer.data:
            u, v = loop.uv.x, loop.uv.y
            loop.uv.x = u0 + pad + u * su
            loop.uv.y = v0 + pad + v * sv
        # Keep primary UVMap active for PBR baking; UVLightmap is index 1 (TEXCOORD_1 in glTF)
        if "UVMap" in obj.data.uv_layers:
            obj.data.uv_layers.active = obj.data.uv_layers["UVMap"]


def displace_bmesh_fbm(bm, amp=0.004, scale=3.5, seed=1, normal_only=True, mask_fn=None):
    """Deterministic multi-octave sculptural surface displacement on a bmesh."""
    rng = random.Random(seed)
    offsets = [
        (rng.uniform(-10, 10), rng.uniform(-10, 10), rng.uniform(-10, 10))
        for _ in range(3)
    ]

    def hash3(x, y, z):
        # Smooth trigonometric pseudo-fBm (100% deterministic across platforms)
        v = 0.0
        w = 0.55
        freq = scale
        for ox, oy, oz in offsets:
            px = x * freq + ox
            py = y * freq + oy
            pz = z * freq + oz
            v += w * (
                math.sin(px * 1.13 + math.cos(py * 0.97 + pz * 0.71))
                * math.cos(py * 1.27 - math.sin(pz * 1.09 + px * 0.63))
            )
            freq *= 2.07
            w *= 0.48
        return v

    bm.verts.ensure_lookup_table()
    bm.normal_update()
    for v in bm.verts:
        m = 1.0 if mask_fn is None else mask_fn(v.co, v.normal)
        if m <= 0.0:
            continue
        d = hash3(v.co.x, v.co.y, v.co.z) * amp * m
        if normal_only:
            v.co += v.normal * d
        else:
            v.co.x += d
            v.co.y += d * 0.7
            v.co.z += d * 0.5


def export_glb(obj, filepath):
    """Export a single mesh object as a binary .glb with both UVMap (TEXCOORD_0) and UVLightmap (TEXCOORD_1)."""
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
    # Count triangles in exported mesh
    mesh = obj.data
    tris = sum(max(0, len(p.vertices) - 2) for p in mesh.polygons)
    return tris
