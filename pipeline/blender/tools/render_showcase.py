"""Render unmarked 2720x1530 Blender clay and beauty stills of all three Hero Interactive Tools
arranged together on ancient tomb limestone (matching the studio composition of DS T1, DS P1, DS D1).

Run:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/tools/tools_hero.blend --python pipeline/blender/tools/render_showcase.py
"""

import math
import os
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "out", "work", "tools")


def make_stone_table():
    """Dark weathered tomb sandstone slab tabletop + subtle carved back wall."""
    mat = bpy.data.materials.new("mat_showcase_stone")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")

    # Large natural sandstone mottling (no small repeating bricks)
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 4.5
    n1.inputs["Detail"].default_value = 9.0
    n1.inputs["Roughness"].default_value = 0.65
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"])

    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 28.0
    n2.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.042, 0.036, 0.029, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.095, 0.080, 0.062, 1.0)
    nt.links.new(n1.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.88
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = 0.005
    nt.links.new(n2.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # Floor slab
    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(0.0, 0.0, 0.0))
    floor = bpy.context.active_object
    floor.name = "showcase_flagstone"
    floor.data.materials.append(mat)

    # Backdrop wall so there is no abrupt black horizon line
    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(0.0, 0.85, 1.4), rotation=(math.radians(90), 0.0, 0.0))
    wall = bpy.context.active_object
    wall.name = "showcase_backwall"
    wall.data.materials.append(mat)

    # Low weathered stone block propping up the torch neck (like DS T1)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.27, 0.09, 0.028))
    prop_block = bpy.context.active_object
    prop_block.name = "showcase_stone_prop"
    prop_block.scale = (0.14, 0.11, 0.056)
    prop_block.rotation_euler = (0.0, 0.0, math.radians(14))
    prop_block.data.materials.append(mat)

    # Low stone block behind the solar disc so it leans upright naturally (like DS D1)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.30, 0.13, 0.055))
    disc_prop = bpy.context.active_object
    disc_prop.name = "showcase_disc_prop"
    disc_prop.scale = (0.13, 0.09, 0.11)
    disc_prop.rotation_euler = (0.0, 0.0, math.radians(-16))
    disc_prop.data.materials.append(mat)

    return floor, wall, prop_block, disc_prop


def stage_tools():
    """Arrange all three hero tools cleanly with zero overlap and 100% visibility inside frame."""
    torch = bpy.data.objects["hero_torch"]
    prybar = bpy.data.objects["hero_prybar"]
    disc = bpy.data.objects["hero_disc"]

    # 1. Held Torch on upper-left, resting diagonally across the stone prop (full cage head + grip + ring visible)
    torch.location = (-0.16, 0.09, 0.068)
    torch.rotation_euler = Euler((math.radians(-6), math.radians(-78), math.radians(14)), "XYZ")

    # 2. Bronze Pry Bar in foreground left-center, full gooseneck hook + cord wrap + chisel tip visible
    prybar.location = (-0.08, -0.15, 0.044)
    prybar.rotation_euler = Euler((math.radians(84), math.radians(-82), math.radians(14)), "XYZ")

    # 3. Solar Disc Key on right, standing upright leaning slightly back toward camera
    disc.location = (0.28, 0.03, 0.152)
    disc.rotation_euler = Euler((math.radians(-10), math.radians(0), math.radians(-20)), "XYZ")

    return torch, prybar, disc


def verify_framing(scene, cam_obj, tools):
    bpy.context.view_layer.update()
    u_min, u_max = 1.0, 0.0
    v_min, v_max = 1.0, 0.0
    for obj in tools:
        ou_min, ou_max = 1.0, 0.0
        ov_min, ov_max = 1.0, 0.0
        for corner in obj.bound_box:
            w = obj.matrix_world @ Vector(corner)
            co = world_to_camera_view(scene, cam_obj, w)
            ou_min, ou_max = min(ou_min, co.x), max(ou_max, co.x)
            ov_min, ov_max = min(ov_min, co.y), max(ov_max, co.y)
        u_min, u_max = min(u_min, ou_min), max(u_max, ou_max)
        v_min, v_max = min(v_min, ov_min), max(v_max, ov_max)
        print(f"[framing] {obj.name}: u=[{ou_min:.3f}, {ou_max:.3f}] v=[{ov_min:.3f}, {ov_max:.3f}]")
    print(f"[framing] COMBINED: u=[{u_min:.3f}, {u_max:.3f}] v=[{v_min:.3f}, {v_max:.3f}]")


def setup_camera_and_lights(tools):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.25

    w = bpy.data.worlds.new("ShowcaseWorld")
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.014, 0.015, 0.020, 1.0)
        bg.inputs["Strength"].default_value = 0.30
    scene.world = w

    # Pulled back to cleanly frame all three tools with generous breathing room
    cam_data = bpy.data.cameras.new("ShowcaseCam")
    cam_data.lens = 42.0
    cam_obj = bpy.data.objects.new("ShowcaseCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = Vector((-0.02, -1.52, 0.64))
    target = Vector((-0.02, -0.02, 0.08))
    direction = (target - cam_obj.location).normalized()
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    verify_framing(scene, cam_obj, tools)

    # 1. Warm torchlight key (left-front-high)
    key_d = bpy.data.lights.new("KeyLight", type="AREA")
    key_d.energy = 58.0
    key_d.color = (1.0, 0.74, 0.45)
    key_d.size = 0.65
    key_o = bpy.data.objects.new("KeyLight", key_d)
    scene.collection.objects.link(key_o)
    key_o.location = Vector((-0.78, -0.62, 0.82))
    key_o.rotation_euler = (target - key_o.location).normalized().to_track_quat("-Z", "Y").to_euler()

    # 2. Warm gold kicker (right-front) to gleam across the Solar Disc & pry bar bezel
    kick_d = bpy.data.lights.new("GoldKicker", type="AREA")
    kick_d.energy = 36.0
    kick_d.color = (1.0, 0.85, 0.64)
    kick_d.size = 0.55
    kick_o = bpy.data.objects.new("GoldKicker", kick_d)
    scene.collection.objects.link(kick_o)
    kick_o.location = Vector((0.80, -0.68, 0.62))
    kick_o.rotation_euler = (target - kick_o.location).normalized().to_track_quat("-Z", "Y").to_euler()

    # 3. Cool tomb rim light from behind-top to separate silhouettes from dark limestone
    rim_d = bpy.data.lights.new("RimLight", type="AREA")
    rim_d.energy = 42.0
    rim_d.color = (0.72, 0.84, 1.0)
    rim_d.size = 1.10
    rim_o = bpy.data.objects.new("RimLight", rim_d)
    scene.collection.objects.link(rim_o)
    rim_o.location = Vector((0.02, 0.65, 0.88))
    rim_o.rotation_euler = (target - rim_o.location).normalized().to_track_quat("-Z", "Y").to_euler()


def make_clay_mat():
    mat = bpy.data.materials.new("mat_studio_clay")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.58, 0.55, 0.51, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.62
    bsdf.inputs["Metallic"].default_value = 0.0
    return mat


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    make_stone_table()
    tools = stage_tools()
    setup_camera_and_lights(tools)

    # 1. Beauty render (using baked 1024x1024 PBR maps)
    beauty_path = os.path.join(OUT_DIR, "tools_beauty_2720x1530.png")
    bpy.context.scene.render.filepath = beauty_path
    bpy.ops.render.render(write_still=True)
    print(f"[showcase] rendered beauty: {beauty_path}")

    # 2. Clay render (override all three tools with neutral matte clay)
    clay_mat = make_clay_mat()
    saved_mats = []
    for obj in tools:
        saved_mats.append((obj, list(obj.data.materials)))
        obj.data.materials.clear()
        obj.data.materials.append(clay_mat)

    bpy.context.scene.cycles.samples = 24
    clay_path = os.path.join(OUT_DIR, "tools_clay_2720x1530.png")
    bpy.context.scene.render.filepath = clay_path
    bpy.ops.render.render(write_still=True)
    print(f"[showcase] rendered clay: {clay_path}")

    for obj, mats in saved_mats:
        obj.data.materials.clear()
        for m in mats:
            obj.data.materials.append(m)


if __name__ == "__main__":
    main()
