"""Render an unmarked 2720x1530 Blender Cycles beauty showcase of the 6 Escape Sequence & Tomb Collapse
hero assets arranged in a dramatic collapsed-doorway vignette (combining SR3 12 & SR4 13a motifs).

Run:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/escape/escape_hero.blend --python pipeline/blender/escape/render_showcase.py
"""

import math
import os
import bpy
from mathutils import Euler, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "out", "work", "escape")


def make_desert_ground():
    mat = bpy.data.materials.new("mat_showcase_ground")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.90
    bsdf.inputs["Metallic"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 3.2
    wave.inputs["Distortion"].default_value = 3.5
    nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.2
    ramp.color_ramp.elements[0].color = (0.14, 0.12, 0.09, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.30, 0.25, 0.18, 1.0)
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.28
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    bpy.ops.mesh.primitive_plane_add(size=40.0, location=(0.0, -4.0, -0.82))
    floor = bpy.context.active_object
    floor.name = "showcase_sand_floor"
    floor.data.materials.append(mat)

    # Deep moonlit sandstone canyon cliff behind the tomb doorway
    wall_mat = bpy.data.materials.new("mat_showcase_canyon_wall")
    wall_mat.use_nodes = True
    bsdf_w = wall_mat.node_tree.nodes.get("Principled BSDF")
    bsdf_w.inputs["Base Color"].default_value = (0.042, 0.034, 0.026, 1.0)
    bsdf_w.inputs["Roughness"].default_value = 0.94

    bpy.ops.mesh.primitive_plane_add(size=24.0, location=(0.0, 1.35, 5.0), rotation=(math.radians(90), 0.0, 0.0))
    wall = bpy.context.active_object
    wall.name = "showcase_tomb_wall"
    wall.data.materials.append(wall_mat)

    return floor, wall


def stage_vignette():
    """Pull the foreground hero pieces into a single dramatic Tomb Front collapse vignette
    so all 6 baked assets (lintels, doorway frame, doorway masonry, sand mounds, falling star-ceiling chunks,
    and cracked pillar drum) are visible in one 2720x1530 beauty render.
    """
    # Move falling_blocks into dramatic tumbling motion near the upper collapse & foreground rubble
    falling = bpy.data.objects["escape_falling_blocks"]
    falling.location = Vector((-1.90, -2.35, 2.35))
    falling.rotation_euler = Euler((math.radians(32), math.radians(-20), math.radians(24)), "XYZ")

    # Duplicate a second falling star-ceiling slab tumbling on the right side showing the indigo-gold star plaster
    falling2 = falling.copy()
    falling2.data = falling.data
    bpy.context.scene.collection.objects.link(falling2)
    falling2.location = Vector((2.10, -2.15, 2.55))
    falling2.rotation_euler = Euler((math.radians(-68), math.radians(18), math.radians(-16)), "XYZ")
    falling2.scale = (0.88, 0.88, 0.88)

    # Place the new sculpted toppling_column tilted dramatically in the left foreground court
    if "escape_toppling_column" in bpy.data.objects:
        col = bpy.data.objects["escape_toppling_column"]
        col.location = Vector((-2.85, -3.55, -0.78))
        col.rotation_euler = Euler((math.radians(14), math.radians(52), math.radians(-22)), "XYZ")

    # Place a showcase copy of broken_pillar_drums in the right foreground court
    drums = bpy.data.objects["escape_broken_pillar_drums"]
    drums_fg = drums.copy()
    drums_fg.data = drums.data
    bpy.context.scene.collection.objects.link(drums_fg)
    # Offset so the gallery left-flank drum (-2.65, 92.5, -3.12) sits cleanly at (2.85, -4.3, -0.32)
    drums_fg.location = Vector((5.50, -96.8, 2.80))


def setup_camera_and_lights():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 28
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -0.10

    # Starlit deep desert night sky (matching SR4 13a!)
    w = bpy.data.worlds.new("EscapeNightWorld")
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.018, 0.028, 0.055, 1.0)
        bg.inputs["Strength"].default_value = 0.32
    scene.world = w

    # Camera in canyon court looking straight at the collapsed Tomb Front doorway (like SR4 13a!)
    cam_data = bpy.data.cameras.new("EscapeShowcaseCam")
    cam_data.lens = 34.0
    cam_obj = bpy.data.objects.new("EscapeShowcaseCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = Vector((-0.25, -9.8, 1.85))
    target = Vector((0.0, -1.2, 1.60))
    direction = (target - cam_obj.location).normalized()
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    # 1. Warm desert moonlight + amber key (brings out golden-ochre tomb sandstone & chiseled bevels)
    moon_d = bpy.data.lights.new("MoonKey", type="AREA")
    moon_d.energy = 440.0
    moon_d.color = (0.95, 0.88, 0.78)
    moon_d.size = 4.2
    moon_o = bpy.data.objects.new("MoonKey", moon_d)
    scene.collection.objects.link(moon_o)
    moon_o.location = Vector((-3.5, -7.5, 9.5))
    moon_o.rotation_euler = (target - moon_o.location).normalized().to_track_quat("-Z", "Y").to_euler()

    # 2. Warm interior torchlight spilling out from behind the collapsing doorway (SR3 12 -> SR4 13a transition!)
    warm_d = bpy.data.lights.new("InteriorTorchSpill", type="POINT")
    warm_d.energy = 780.0
    warm_d.color = (1.0, 0.56, 0.18)
    warm_d.shadow_soft_size = 0.75
    warm_o = bpy.data.objects.new("InteriorTorchSpill", warm_d)
    scene.collection.objects.link(warm_o)
    warm_o.location = Vector((0.0, 0.35, 1.95))

    # 3. Warm golden desert bounce rim from right-front to model ashlar bevels & star-frieze relief
    rim_d = bpy.data.lights.new("DesertRim", type="AREA")
    rim_d.energy = 210.0
    rim_d.color = (1.0, 0.78, 0.48)
    rim_d.size = 3.0
    rim_o = bpy.data.objects.new("DesertRim", rim_d)
    scene.collection.objects.link(rim_o)
    rim_o.location = Vector((6.0, -6.5, 4.8))
    rim_o.rotation_euler = (target - rim_o.location).normalized().to_track_quat("-Z", "Y").to_euler()


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    make_desert_ground()
    stage_vignette()
    setup_camera_and_lights()

    beauty_path = os.path.join(OUT_DIR, "escape_beauty_r2_2720x1530.png")
    bpy.context.scene.render.filepath = beauty_path
    bpy.ops.render.render(write_still=True)
    print(f"[escape showcase] rendered beauty: {beauty_path}")


if __name__ == "__main__":
    main()
