"""Step 4c: one unmarked render of the hall, made by ADDING stored sheets of light together
and multiplying by the surfaces' colours. No path-traced light is used: every surface is an
emitter whose colour is (sum of the stored sheets) x (its plain colour), which is what the
app does with stored light groups.

Run:  blender -b out/work/bake/hall.blend --python beauty.py -- --size 2048 --samples 16 --fires 0,2,4,9,11,13
"""
import argparse
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import encode  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--size", type=int, default=2048)
ap.add_argument("--samples", type=int, default=16)
ap.add_argument("--fires", default="")
ap.add_argument("--form", default="dn")
ap.add_argument("--tags", default="", help="run tags to add together instead of the fires' own sheets, e.g. t1024_s64 (for comparing bakes of one fire)")
ap.add_argument("--json", default="beauty.json")
ap.add_argument("--white", type=float, default=0.0, help="stored-light value shown as white; 0 = measure")
ap.add_argument("--out", default=os.path.join(C.OUT, "Desert Tomb Expedition - Bake Test Hall Six Fires - 1280x720.png"))
a = ap.parse_args(C.script_args())
cfg = C.load_config()
layout = C.load_layout()
area = C.gallery_area(layout)
if a.fires:
    lit_fires = [int(x) for x in a.fires.split(",")]
else:
    # the first six fires on the performer's planned path, in order down the hall
    on_path = [i for i, f in enumerate(area["fires"]) if f.get("on_planned_path")]
    on_path.sort(key=lambda i: -area["fires"][i]["p"][2])
    lit_fires = on_path[:6]

paths = []
total = None
tags = [t for t in a.tags.split(",") if t] or ["f%02d_%d_s%d" % (i, a.size, a.samples) for i in lit_fires]
if a.tags:
    lit_fires = sorted({json.load(open(os.path.join(C.RUNS, t + ".json")))["fire"] for t in tags})
for tag in tags:
    rec = json.load(open(os.path.join(C.RUNS, tag + ".json")))
    grp = rec["denoised"] if a.form == "dn" else rec["raw"]
    p = os.path.join(C.RUNS, grp["files_kept"]["half_zip"])
    paths.append(p)
    arr = encode._read(p, "float")[..., :3].astype(np.float64)
    total = arr if total is None else total + arr
lit = total.max(axis=2)
white = a.white or float(np.percentile(lit[lit > 0], 99.0)) * 0.6
exposure = 1.0 / white

scene = bpy.context.scene
ob = bpy.data.objects["HallFixed"]
images = []
for p in paths:
    im = bpy.data.images.load(p)
    im.colorspace_settings.name = "Non-Color"
    images.append(im)
for slot in ob.material_slots:
    mat = slot.material
    kind = mat.name.replace("bake_", "")
    nt = mat.node_tree
    nt.nodes.clear()
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "Lightmap"
    acc = None
    for im in images:                       # the stored sheets, ADDED together
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = im
        tex.interpolation = "Linear"
        tex.extension = "EXTEND"
        nt.links.new(uv.outputs["UV"], tex.inputs["Vector"])
        if acc is None:
            acc = tex.outputs["Color"]
        else:
            add = nt.nodes.new("ShaderNodeVectorMath")
            add.operation = "ADD"
            nt.links.new(acc, add.inputs[0])
            nt.links.new(tex.outputs["Color"], add.inputs[1])
            acc = add.outputs["Vector"]
    mul = nt.nodes.new("ShaderNodeVectorMath")   # x the surface's plain colour
    mul.operation = "MULTIPLY"
    nt.links.new(acc, mul.inputs[0])
    mul.inputs[1].default_value = C.ALBEDO[kind]
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = exposure
    nt.links.new(mul.outputs["Vector"], em.inputs["Color"])
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])

# every stored light comes from a thing: a small bright flame at each lit fire
for o in list(bpy.data.objects):
    if o.type == "LIGHT":
        bpy.data.objects.remove(o)
fm = bpy.data.materials.new("flame")
fm.use_nodes = True
fnt = fm.node_tree
fnt.nodes.clear()
fe = fnt.nodes.new("ShaderNodeEmission")
fe.inputs["Color"].default_value = (*C.FIRE_COLOUR, 1.0)
fe.inputs["Strength"].default_value = 40.0
fo = fnt.nodes.new("ShaderNodeOutputMaterial")
fnt.links.new(fe.outputs["Emission"], fo.inputs["Surface"])
bm = bmesh.new()
for i in lit_fires:
    m = Matrix.Translation(C.to_blender(area["fires"][i]["p"])) @ Matrix.Diagonal((0.035, 0.035, 0.075, 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=1.0,
                              matrix=Matrix.Translation((0, 0, 0.04)) @ m)
fme = bpy.data.meshes.new("Flames")
bm.to_mesh(fme)
bm.free()
fme.materials.append(fm)
scene.collection.objects.link(bpy.data.objects.new("Flames", fme))

# the camera: in the door from the key room, at the walker's eye height, looking down the aisle
door = [o for o in area["openings"] if abs(o["centre"][2] - area["bounds"]["max"][2]) < 1e-6][0]
eye = (door["centre"][0], area["floor_level"] + layout["eye_height_m"], door["centre"][2] - 0.3)
cam_data = bpy.data.cameras.new("DoorCam")
cam_data.sensor_fit = "VERTICAL"
cam_data.angle_y = math.radians(cfg["formats"]["captureFovDegrees"])
cam_data.clip_start = 0.05
cam_data.clip_end = 200
cam = bpy.data.objects.new("DoorCam", cam_data)
cam.location = C.to_blender(eye)
cam.rotation_euler = (math.radians(90), 0, 0)      # looks along Blender +y = into the hall
scene.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = "CYCLES"
cy = scene.cycles
cy.device = "CPU"
cy.samples = 32
cy.use_adaptive_sampling = False
cy.use_denoising = False
cy.seed = int(cfg["seed"])
cy.max_bounces = 0
scene.render.threads_mode = "FIXED"
scene.render.threads = 4
scene.render.resolution_x = cfg["formats"]["preview"]["width"]
scene.render.resolution_y = cfg["formats"]["preview"]["height"]
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "None"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
scene.render.use_file_extension = False
scene.render.filepath = a.out
bpy.ops.render.render(write_still=True)
info = {"fires_lit": lit_fires, "fire_names": [area["fires"][i]["name"] for i in lit_fires],
        "sheets": [os.path.basename(p) for p in paths], "white_value": white,
        "camera_layout_xyz": eye, "fov_vertical_deg": cfg["formats"]["captureFovDegrees"],
        "view_transform": "AgX", "size": [scene.render.resolution_x, scene.render.resolution_y],
        "file": os.path.basename(a.out), "bytes": os.path.getsize(a.out),
        "how": "each surface emits (sum of the stored sheets) x (its plain colour); no light is traced"}
with open(os.path.join(C.OUT, a.json), "w") as f:
    json.dump(info, f, indent=1)
print("BEAUTY", json.dumps(info))
