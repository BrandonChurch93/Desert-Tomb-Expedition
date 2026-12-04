"""Re-render unmarked 2720x1530 beauty still directly from the baked mechanism GLBs."""

from __future__ import annotations

import math
from pathlib import Path
from typing import Tuple

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

REPO_ROOT = Path(__file__).resolve().parents[3]
GLB_DIR = REPO_ROOT / "public" / "assets" / "mechanisms"
BEAUTY_PATH = REPO_ROOT / "out" / "work" / "mechanisms" / "mechanisms_beauty_r1.png"


def import_glb(filename: str) -> bpy.types.Object:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(GLB_DIR / filename))
    added = [o for o in bpy.data.objects if o not in before]
    roots = [o for o in added if o.parent is None]
    if len(roots) == 1:
        return roots[0]
    wrapper = bpy.data.objects.new(filename.replace(".glb", "_root"), None)
    bpy.context.collection.objects.link(wrapper)
    for r in roots:
        r.parent = wrapper
    return wrapper


def add_box_obj(name: str, size: Tuple[float, float, float], center: Tuple[float, float, float],
                color: Tuple[float, float, float, float], rough: float = 0.85) -> bpy.types.Object:
    bm = bmesh.new()
    mat = Matrix.Translation(center) @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    m = bpy.data.materials.new(f"Mat_{name}")
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = rough
    obj.data.materials.append(m)
    return obj


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "None"

    # Dark desert museum floor & backdrop
    add_box_obj("StageFloor", (18.0, 14.0, 0.2), (0.0, 0.0, -0.1), (0.09, 0.075, 0.058, 1.0), 0.88)
    add_box_obj("StageBack", (18.0, 0.2, 10.0), (0.0, 4.2, 4.8), (0.065, 0.055, 0.045, 1.0), 0.92)

    # 1. Monumental Gilded Double Tomb Door (left + mirrored right leaf)
    door_left = import_glb("gilded_tomb_door.glb")
    door_left.location = (-0.72, 1.55, 2.45)

    door_right = import_glb("gilded_tomb_door.glb")
    door_right.location = (0.72, 1.55, 2.45)
    door_right.scale = (-1.0, 1.0, 1.0)

    # 2. Standing Brazier (full tripod lion-paw legs visible left foreground)
    brazier = import_glb("standing_brazier.glb")
    brazier.location = (-2.35, -0.55, 0.0)
    brazier.rotation_euler = (0.0, 0.0, math.radians(22.0))

    # 3. Key Room Gears + Forged Chain + Carved Stone Counterweight (full assembly right foreground)
    gears = import_glb("keyroom_gears.glb")
    gears.location = (2.35, -0.35, 1.25)
    gears.rotation_euler = (0.0, 0.0, math.radians(-82.0))

    # 4. Ornate Tomb Key displayed prominently front-center on carved sandstone pedestal
    add_box_obj("KeyPedestal", (1.05, 0.56, 0.62), (0.0, -1.75, 0.31), (0.28, 0.21, 0.13, 1.0), 0.86)
    key = import_glb("tomb_key.glb")
    key.location = (0.0, -1.80, 0.72)
    key.scale = (2.4, 2.4, 2.4)
    key.rotation_euler = (math.radians(52.0), 0.0, math.radians(-8.0))

    # Warm museum 3-point lighting
    def add_area(name: str, loc: Tuple[float, float, float], rot_deg: Tuple[float, float, float],
                 energy: float, size: float, color: Tuple[float, float, float]) -> None:
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)

    add_area("KeyLight", (-4.8, -6.0, 5.8), (54.0, 0.0, -38.0), 1450.0, 3.2, (1.0, 0.86, 0.66))
    add_area("FillLight", (5.4, -4.4, 3.6), (64.0, 0.0, 46.0), 520.0, 3.8, (0.72, 0.84, 1.0))
    add_area("RimLight", (0.0, 3.2, 6.8), (-46.0, 0.0, 0.0), 750.0, 4.0, (1.0, 0.78, 0.48))
    add_area("KeySpot", (-0.8, -3.5, 2.4), (58.0, 0.0, -18.0), 180.0, 0.9, (1.0, 0.90, 0.72))

    world = bpy.data.worlds.new("BeautyWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.025, 0.022, 0.018, 1.0)
    bg.inputs["Strength"].default_value = 0.55

    cam_data = bpy.data.cameras.new("BeautyCam")
    cam_data.lens = 35.0
    cam_obj = bpy.data.objects.new("BeautyCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -7.85, 2.35)
    direction = Vector((0.0, 0.35, 1.98)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    scene.camera = cam_obj
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(BEAUTY_PATH)
    bpy.ops.render.render(write_still=True)
    print(f"[mechanisms] Re-rendered unmarked 2720x1530 beauty still: {BEAUTY_PATH}")


if __name__ == "__main__":
    main()
