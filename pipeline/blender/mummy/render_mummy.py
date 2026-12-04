"""Stills of the wrapped body and the two offering mounds from the runtime files, in work.

Run:  blender --background --python pipeline/blender/mummy/render_mummy.py -- <clay|beauty> <out.png> [samples]

clay   : plain grey, geometry only, the body bare-headed.
beauty : the maps on, warm light, dark ground; the hero mask (if out/work/mummy/mask.glb and its maps are there,
         copied from agent/mask-blender) lies on the head where the world puts it.
For the still only, the two mounds are moved in from the dais edges to stand behind the body.
Stills are unmarked, 2720x1530; they go under out/work/ (git-ignored) and are never committed.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
SRC = os.path.join(ROOT, "public", "assets", "burial", "mummy")
MASK = os.path.join(ROOT, "out", "work", "mummy")
argv = sys.argv[sys.argv.index("--") + 1:]
MODE, OUTP = argv[0], os.path.abspath(argv[1])
SAMPLES = int(argv[2]) if len(argv) > 2 else 48

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def load(path):
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.context.selected_objects if o.type == "MESH"][0]


def material(ob, folder, stem):
    mat = bpy.data.materials.new(stem)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    if MODE == "clay":
        bsdf.inputs["Base Color"].default_value = (0.55, 0.55, 0.55, 1)
        bsdf.inputs["Roughness"].default_value = 0.6
        return

    def tex(name, cs):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(os.path.join(folder, name))
        n.image.colorspace_settings.name = cs
        return n
    a, n, o = tex(stem + "_albedo.png", "sRGB"), tex(stem + "_normal.png", "Non-Color"), tex(stem + "_orm.png", "Non-Color")
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(o.outputs["Color"], sep.inputs["Color"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    nt.links.new(a.outputs["Color"], mix.inputs["A"])
    nt.links.new(sep.outputs["Red"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(n.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])


mummy = load(os.path.join(SRC, "mummy.glb"))
material(mummy, SRC, "mummy")
piles = load(os.path.join(SRC, "treasure_piles.glb"))
material(piles, SRC, "treasure_piles")
# the two mounds, each moved in behind the body (still only)
other = piles.copy()
other.data = piles.data.copy()
scene.collection.objects.link(other)
for ob, keep, shift in ((piles, -1.0, (1.44, 0.72, 0.0)), (other, 1.0, (-3.44, -0.95, 0.0))):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x * keep < 0], context="VERTS")
    bm.to_mesh(ob.data)
    bm.free()
    ob.location = Vector(ob.location) + Vector(shift)
if MODE == "beauty" and os.path.exists(os.path.join(MASK, "mask.glb")):
    mask = load(os.path.join(MASK, "mask.glb"))
    material(mask, MASK, "mask")
    mask.location = (0.0, 0.938, 0.385)          # BURIAL_MASK.centre minus the body's origin, in Blender's axes

scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 2720, 1530
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "Standard"
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
AIM = Vector((-0.42, 0.25, 0.22))


def area(name, loc, energy, size, colour=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy, ld.size, ld.color = energy, size, colour
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    scene.collection.objects.link(lo)
    lo.rotation_euler = (AIM - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


cd = bpy.data.cameras.new("c")
cd.lens = 45
co = bpy.data.objects.new("c", cd)
co.location = (3.55, 0.12, 2.75)
scene.collection.objects.link(co)
co.rotation_euler = (AIM - Vector(co.location)).to_track_quat("-Z", "Y").to_euler()
scene.camera = co

bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.001))
gm = bpy.data.materials.new("g")
gm.use_nodes = True
gb = gm.node_tree.nodes["Principled BSDF"]
bpy.context.object.data.materials.append(gm)
if MODE == "clay":
    gb.inputs["Base Color"].default_value = (0.16, 0.16, 0.16, 1)
    gb.inputs["Roughness"].default_value = 0.8
    bg.inputs[0].default_value = (0.05, 0.05, 0.05, 1)
    area("key", (2.2, -2.2, 3.0), 170, 2.0)
    area("fill", (2.5, 2.6, 1.2), 45, 2.5)
    area("rim", (-2.6, 0.5, 2.4), 80, 2.0)
else:
    gb.inputs["Base Color"].default_value = (0.09, 0.075, 0.06, 1)
    gb.inputs["Roughness"].default_value = 0.85
    bg.inputs[0].default_value = (0.10, 0.085, 0.07, 1)
    area("key", (2.2, -2.2, 3.0), 200, 2.2, (1.0, 0.86, 0.66))
    area("fill", (2.5, 2.6, 1.2), 55, 3.0, (0.80, 0.86, 1.0))
    area("rim", (-1.9, 0.6, 4.6), 170, 2.0, (1.0, 0.75, 0.5))   # high, so the mounds behind cast no shadow on the body
    area("top", (0.0, 0.2, 4.0), 340, 4.0, (1.0, 0.9, 0.78))
bg.inputs[1].default_value = 1.0
scene.render.filepath = OUTP
bpy.ops.render.render(write_still=True)
print("[mummy] still", OUTP)
