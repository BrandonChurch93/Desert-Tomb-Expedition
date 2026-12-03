"""Render an unmarked 2720x1530 Cycles still of Bay Left 1 from the exact gallery.look camera.

Reads camera position, look_at, and vfov_deg by code from config/showcase.json and
world/layout.json. Lit ONLY by the bay's own torch (areas[7].fires[0]) and a physically
emissive flame mesh inside its cup, with a black world.

Output:
  out/work/bay1_blender_gallery_look_2720x1530.png

Run via:
  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/look/render_bay1_still.py
"""
import hashlib
import json
import math
import os
import sys
import time

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "gallery")))
from common import (
    OUT_WORK_DIR,
    PUBLIC_MAPS_DIR,
    REPO_ROOT,
    load_gallery_layout,
    three_to_blender,
)

PARTS = [
    "king_left1",
    "plinth_left1",
    "pillar_left2",
    "torch_left2",
    "wall_left_bay1",
    "floor_bay1",
]


def load_gallery_look_camera(area):
    """Read gallery.look camera position, look_at, vfov_deg by code from config/showcase.json & world/layout.json."""
    cfg_path = os.path.join(REPO_ROOT, "config", "showcase.json")
    with open(cfg_path, "r", encoding="utf-8") as f:
        cfg = json.load(f)
    view = cfg["views"]["gallery.look"]
    pic_key = view["beside"]  # "LOOK"
    for cam in area["cameras"]:
        if cam.get("picture") == pic_key:
            return cam
    raise RuntimeError(f"Camera for picture {pic_key!r} not found in Area 7 cameras")


def bind_baked_pbr(obj):
    """Bind the exported baked PBR maps (albedo sRGB, normal linear, ORM linear) to low-poly obj."""
    obj.data.uv_layers.active = obj.data.uv_layers["UVMap"]
    mat = bpy.data.materials.new(name=f"pbr_{obj.name}")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "UVMap"

    tex_alb = nt.nodes.new("ShaderNodeTexImage")
    img_alb = bpy.data.images.load(os.path.join(PUBLIC_MAPS_DIR, f"{obj.name}_albedo.png"), check_existing=True)
    img_alb.colorspace_settings.name = "sRGB"
    tex_alb.image = img_alb
    nt.links.new(uv.outputs["UV"], tex_alb.inputs["Vector"])

    tex_orm = nt.nodes.new("ShaderNodeTexImage")
    img_orm = bpy.data.images.load(os.path.join(PUBLIC_MAPS_DIR, f"{obj.name}_orm.png"), check_existing=True)
    img_orm.colorspace_settings.name = "Non-Color"
    tex_orm.image = img_orm
    nt.links.new(uv.outputs["UV"], tex_orm.inputs["Vector"])

    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(tex_orm.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

    # Multiply albedo subtly by baked AO (R channel)
    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.65
    nt.links.new(tex_alb.outputs["Color"], mix_ao.inputs[6])
    nt.links.new(sep.outputs["Red"], mix_ao.inputs[7])
    nt.links.new(mix_ao.outputs[2], bsdf.inputs["Base Color"])

    tex_nor = nt.nodes.new("ShaderNodeTexImage")
    img_nor = bpy.data.images.load(os.path.join(PUBLIC_MAPS_DIR, f"{obj.name}_normal.png"), check_existing=True)
    img_nor.colorspace_settings.name = "Non-Color"
    tex_nor.image = img_nor
    nt.links.new(uv.outputs["UV"], tex_nor.inputs["Vector"])
    nmap = nt.nodes.new("ShaderNodeNormalMap")
    nmap.uv_map = "UVMap"
    nmap.inputs["Strength"].default_value = 1.0
    nt.links.new(tex_nor.outputs["Color"], nmap.inputs["Color"])
    nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    obj.data.materials.clear()
    obj.data.materials.append(mat)


def add_torch_flame_mesh(fire_bl):
    """Add an emissive sculpted flame tongue sitting in Torch Left 2's cup."""
    bm = bmesh.new()
    rings = []
    segs = 16
    for iz in range(11):
        t = iz / 10.0  # 0 base -> 1 tip
        z = fire_bl.z - 0.03 + t * 0.44
        rad = 0.095 * math.sin(math.pi * (0.12 + 0.88 * t)) * (1.0 - 0.55 * t)
        rad = max(0.004, rad)
        sway_x = 0.025 * math.sin(t * 4.2) * t
        sway_y = 0.018 * math.cos(t * 3.5) * t
        ring = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            lick = 1.0 + 0.16 * math.sin(3.0 * a + t * 5.0)
            ring.append(
                bm.verts.new(
                    Vector((fire_bl.x + sway_x + rad * lick * math.cos(a), fire_bl.y + sway_y + rad * lick * math.sin(a), z))
                )
            )
        rings.append(ring)
    for iz in range(len(rings) - 1):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((rings[iz][i], rings[iz][j], rings[iz + 1][j], rings[iz + 1][i]))
    mesh = bpy.data.meshes.new("torch_left2_flame")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("torch_left2_flame", mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.visible_shadow = False

    mat = bpy.data.materials.new("torch_flame_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 28.0
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Position"], sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.clamp = True
    mr.inputs["From Min"].default_value = fire_bl.z - 0.03
    mr.inputs["From Max"].default_value = fire_bl.z + 0.40
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (1.0, 0.92, 0.55, 1.0)
    ramp.color_ramp.elements[1].position = 0.55
    ramp.color_ramp.elements[1].color = (1.0, 0.42, 0.06, 1.0)
    e2 = ramp.color_ramp.elements.new(0.95)
    e2.color = (0.75, 0.12, 0.01, 1.0)
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    obj.data.materials.append(mat)
    return obj


def main():
    t0 = time.perf_counter()
    blend_path = os.path.join(OUT_WORK_DIR, "bay1_scene.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    area = load_gallery_layout()
    cam_cfg = load_gallery_look_camera(area)

    # Show only the 6 game-ready bay meshes with their baked PBR maps
    low_objs = [bpy.data.objects[name] for name in PARTS]
    for o in bpy.data.objects:
        vis = o in low_objs
        o.hide_viewport = not vis
        o.hide_render = not vis
    for o in low_objs:
        bind_baked_pbr(o)

    # Black world (only the bay's own torch lights the scene)
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Bay1RenderWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bg.inputs["Strength"].default_value = 0.0
    scene.world = world

    # Single torch light at exact areas[7].fires[0] + visible flame mesh
    fire_three = area["fires"][0]["p"]
    fire_bl = three_to_blender(fire_three[0], fire_three[1], fire_three[2])
    ldata = bpy.data.lights.new(name="TorchLeft2Fire", type="POINT")
    ldata.color = (1.0, 0.56, 0.20)
    ldata.energy = 520.0
    ldata.shadow_soft_size = 0.12
    lobj = bpy.data.objects.new(name="TorchLeft2Fire", object_data=ldata)
    lobj.location = (fire_bl.x, fire_bl.y, fire_bl.z + 0.10)
    scene.collection.objects.link(lobj)
    add_torch_flame_mesh(fire_bl)

    # Exact gallery.look camera from config/showcase.json
    p_three = cam_cfg["p"]
    t_three = cam_cfg["look_at"]
    vfov_deg = float(cam_cfg["vfov_deg"])

    cam_pos = three_to_blender(p_three[0], p_three[1], p_three[2])
    cam_tgt = three_to_blender(t_three[0], t_three[1], t_three[2])

    cdata = bpy.data.cameras.new("GalleryLookCam")
    cdata.sensor_fit = "VERTICAL"
    cdata.sensor_height = 24.0
    cdata.lens = 24.0 / (2.0 * math.tan(math.radians(vfov_deg) * 0.5))
    cdata.clip_start = 0.05
    cdata.clip_end = 200.0
    cobj = bpy.data.objects.new("GalleryLookCam", cdata)
    cobj.location = cam_pos
    direction = (cam_tgt - cam_pos).normalized()
    cobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cobj)
    scene.camera = cobj

    # 2720x1530 Cycles render with AgX filmic tone mapping & OpenImageDenoise
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 64
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 4
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"

    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.80

    out_path = os.path.join(OUT_WORK_DIR, "bay1_blender_gallery_look_2720x1530.png")
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)

    elapsed = time.perf_counter() - t0
    h = hashlib.sha256()
    with open(out_path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    print(f"Rendered {out_path} (2720x1530, 64 samples, {elapsed/60.0:.2f} min) sha256={h.hexdigest()}")


if __name__ == "__main__":
    main()
