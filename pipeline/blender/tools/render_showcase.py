"""Render unmarked 2720x1530 Blender clay and beauty stills of all three Hero Interactive Tools
arranged together on ancient tomb flagstones (matching the studio composition of DS T1, DS P1, DS D1).

Run:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/tools/tools_hero.blend --python pipeline/blender/tools/render_showcase.py
"""

import math
import os
import bpy
from mathutils import Euler, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "out", "work", "tools")


def make_stone_table():
    """Weathered sandstone flagstone tabletop + dark stone backdrop (matching DS T1/P1/D1)."""
    bpy.ops.mesh.primitive_plane_add(size=4.0, location=(0.0, 0.0, 0.0))
    floor = bpy.context.active_object
    floor.name = "showcase_flagstone"

    mat = bpy.data.materials.new("mat_showcase_stone")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.inputs["Scale"].default_value = 3.2
    brick.inputs["Mortar Size"].default_value = 0.015
    brick.inputs["Mortar Smooth"].default_value = 0.25
    brick.inputs["Color1"].default_value = (0.11, 0.095, 0.075, 1.0)
    brick.inputs["Color2"].default_value = (0.16, 0.135, 0.105, 1.0)
    brick.inputs["Mortar"].default_value = (0.04, 0.032, 0.025, 1.0)
    nt.links.new(tc.outputs["Object"], brick.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18.0
    noise.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 0.35
    nt.links.new(brick.outputs["Color"], mix.inputs["A"])
    nt.links.new(noise.outputs["Fac"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.84
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(brick.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    floor.data.materials.append(mat)

    # Small rough stone prop block to prop up the torch head & solar disc (like DS T1 & DS D1!)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.30, -0.02, 0.036))
    prop_block = bpy.context.active_object
    prop_block.name = "showcase_stone_prop"
    prop_block.scale = (0.14, 0.10, 0.072)
    prop_block.rotation_euler = (0.0, 0.0, math.radians(12))
    prop_block.data.materials.append(mat)

    # Second low stone prop behind the solar disc so it leans naturally upright
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.24, 0.06, 0.055))
    disc_prop = bpy.context.active_object
    disc_prop.name = "showcase_disc_prop"
    disc_prop.scale = (0.13, 0.09, 0.11)
    disc_prop.rotation_euler = (0.0, 0.0, math.radians(-18))
    disc_prop.data.materials.append(mat)

    return floor, prop_block, disc_prop


def stage_tools():
    """Arrange all three hero tools cleanly side-by-side with zero overlap, matching DS T1/P1/D1 poses."""
    torch = bpy.data.objects["hero_torch"]
    prybar = bpy.data.objects["hero_prybar"]
    disc = bpy.data.objects["hero_disc"]

    # 1. Held Torch on left, resting diagonally across the stone prop (like DS T1!)
    torch.location = (-0.21, -0.08, 0.064)
    torch.rotation_euler = Euler((math.radians(-6), math.radians(-78), math.radians(18)), "XYZ")

    # 2. Bronze Pry Bar in center-foreground, gooseneck hook arched up on the left (like DS P1!)
    prybar.location = (-0.01, -0.22, 0.044)
    prybar.rotation_euler = Euler((math.radians(82), math.radians(-82), math.radians(-16)), "XYZ")

    # 3. Solar Disc Key on right, standing upright tilted back slightly against stone prop (like DS D1!)
    disc.location = (0.24, -0.02, 0.152)
    disc.rotation_euler = Euler((math.radians(-10), math.radians(0), math.radians(-18)), "XYZ")

    return torch, prybar, disc


def setup_camera_and_lights():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.015
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.15

    # Dark tomb studio world
    w = bpy.data.worlds.new("ShowcaseWorld")
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.016, 0.020, 1.0)
        bg.inputs["Strength"].default_value = 0.35
    scene.world = w

    # Camera framing all three tools heroically at 16:9 (2720x1530)
    cam_data = bpy.data.cameras.new("ShowcaseCam")
    cam_data.lens = 58.0
    cam_obj = bpy.data.objects.new("ShowcaseCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = Vector((-0.02, -0.92, 0.34))
    target = Vector((0.00, -0.08, 0.10))
    direction = (target - cam_obj.location).normalized()
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    # 1. Warm torchlight key (left-front-high)
    key_d = bpy.data.lights.new("KeyLight", type="AREA")
    key_d.energy = 38.0
    key_d.color = (1.0, 0.72, 0.42)
    key_d.size = 0.55
    key_o = bpy.data.objects.new("KeyLight", key_d)
    scene.collection.objects.link(key_o)
    key_o.location = Vector((-0.68, -0.58, 0.72))
    key_o.rotation_euler = (target - key_o.location).normalized().to_track_quat("-Z", "Y").to_euler()

    # 2. Warm gold kicker (right-front) to catch the Solar Disc rays & boss
    kick_d = bpy.data.lights.new("GoldKicker", type="AREA")
    kick_d.energy = 24.0
    kick_d.color = (1.0, 0.84, 0.62)
    kick_d.size = 0.45
    kick_o = bpy.data.objects.new("GoldKicker", kick_d)
    scene.collection.objects.link(kick_o)
    kick_o.location = Vector((0.68, -0.62, 0.56))
    kick_o.rotation_euler = (target - kick_o.location).normalized().to_track_quat("-Z", "Y").to_euler()

    # 3. Cool tomb rim light from behind-top so silhouettes & rivets gleam
    rim_d = bpy.data.lights.new("RimLight", type="AREA")
    rim_d.energy = 30.0
    rim_d.color = (0.70, 0.82, 1.0)
    rim_d.size = 0.90
    rim_o = bpy.data.objects.new("RimLight", rim_d)
    scene.collection.objects.link(rim_o)
    rim_o.location = Vector((0.05, 0.78, 0.78))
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
    setup_camera_and_lights()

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

    bpy.context.scene.cycles.samples = 32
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
