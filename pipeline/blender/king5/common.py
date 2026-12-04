"""Shared headless Blender 4.5.17 utilities for King 5 (Gallery of Kings, right 4)."""
import json
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
LAYOUT_PATH = os.path.join(REPO_ROOT, "world", "layout.json")
OUT_WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "king5")
PUBLIC_KING5_DIR = os.path.join(REPO_ROOT, "public", "assets", "gallery", "kings", "king5")


def load_gallery_layout():
    """Load Area 7 ('The gallery of kings') from world/layout.json."""
    with open(LAYOUT_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    for area in data["areas"]:
        if area["id"] == "7":
            return area
    raise RuntimeError("Area 7 not found in world/layout.json")


def clear_scene():
    """Reset the Blender scene to a clean empty state."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def ensure_collection(name, parent=None):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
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


def make_object_from_bmesh(name, bm, col, smooth=True, recalc_normals=True):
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


def append_loft(bm, rings, mat_idx=0, cap_bottom=False, cap_top=False):
    v_rings = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings]
    n_r = len(v_rings[0])
    faces = []
    for iz in range(len(v_rings) - 1):
        r0, r1 = v_rings[iz], v_rings[iz + 1]
        for i in range(n_r):
            j = (i + 1) % n_r
            f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
            f.material_index = mat_idx
            faces.append(f)
    if cap_bottom and len(v_rings[0]) >= 3:
        f = bm.faces.new(list(reversed(v_rings[0])))
        f.material_index = mat_idx
        faces.append(f)
    if cap_top and len(v_rings[-1]) >= 3:
        f = bm.faces.new(v_rings[-1])
        f.material_index = mat_idx
        faces.append(f)
    return faces


def append_cylinder(bm, p0, p1, r0, r1, segs=16, mat_idx=0, cap=True):
    p0 = Vector(p0)
    p1 = Vector(p1)
    axis = p1 - p0
    if axis.length < 1e-6:
        return []
    z_dir = axis.normalized()
    ref = Vector((1.0, 0.0, 0.0)) if abs(z_dir.x) < 0.9 else Vector((0.0, 1.0, 0.0))
    x_dir = z_dir.cross(ref).normalized()
    y_dir = z_dir.cross(x_dir).normalized()
    r_bot, r_top = [], []
    for i in range(segs):
        a = 2.0 * math.pi * i / segs
        ca, sa = math.cos(a), math.sin(a)
        r_bot.append(p0 + (x_dir * ca + y_dir * sa) * r0)
        r_top.append(p1 + (x_dir * ca + y_dir * sa) * r1)
    return append_loft(bm, [r_bot, r_top], mat_idx=mat_idx, cap_bottom=cap, cap_top=cap)


def append_ellipsoid(bm, center, radii, u_segs=16, v_segs=10, mat_idx=0):
    cx, cy, cz = center
    rx, ry, rz = radii
    rings = []
    for iv in range(1, v_segs):
        phi = math.pi * iv / v_segs - 0.5 * math.pi
        cp, sp = math.cos(phi), math.sin(phi)
        ring = []
        for iu in range(u_segs):
            th = 2.0 * math.pi * iu / u_segs
            ring.append(Vector((cx + rx * cp * math.cos(th), cy + ry * cp * math.sin(th), cz + rz * sp)))
        rings.append(ring)
    return append_loft(bm, rings, mat_idx=mat_idx, cap_bottom=True, cap_top=True)


def rotate_pose_bone_world(rig, bone_name, world_quat):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[bone_name]
    pb.rotation_mode = "QUATERNION"
    bone_world_mat = (rig.matrix_world @ pb.matrix).to_3x3().normalized()
    bone_world_q = bone_world_mat.to_quaternion()
    local_delta = bone_world_q.inverted() @ world_quat @ bone_world_q
    pb.rotation_quaternion = (pb.rotation_quaternion @ local_delta).normalized()
    bpy.context.view_layer.update()


def aim_pose_bone_to_point(rig, bone_name, target_world_pt):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[bone_name]
    head_w = rig.matrix_world @ pb.head
    tail_w = rig.matrix_world @ pb.tail
    cur_dir = (tail_w - head_w).normalized()
    want_dir = (Vector(target_world_pt) - head_w).normalized()
    q_world = cur_dir.rotation_difference(want_dir)
    rotate_pose_bone_world(rig, bone_name, q_world)


def smart_uv_unwrap(obj, uv_name="UVMap", angle_limit=66.0, island_margin=0.004):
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
    return sum(max(0, len(p.vertices) - 2) for p in mesh.polygons)
