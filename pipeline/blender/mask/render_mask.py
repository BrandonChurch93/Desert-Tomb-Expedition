"""Stills of the burial mask from the runtime files (mask.glb and the three maps), in work.

Run:  blender --background --python pipeline/blender/mask/render_mask.py -- <clay|beauty> <out.png> [samples]

clay   : front view, plain grey, geometry only.
beauty : three-quarter view, the three maps on, warm key light, dark ground.
Stills are unmarked, 2720x1530.  They go under out/work/ (git-ignored) and are never committed.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
SRC = os.path.join(ROOT, "public", "assets", "burial", "mask")
argv = sys.argv[sys.argv.index("--") + 1:]
MODE, OUTP = argv[0], os.path.abspath(argv[1])
SAMPLES = int(argv[2]) if len(argv) > 2 else 48

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, "mask.glb"))
ob = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
# the file lies face-up; stand it up again: face to -Y, crown to +Z
ob.rotation_mode = "XYZ"
ob.rotation_euler = (math.radians(90.0), 0.0, 0.0)
bpy.context.view_layer.update()
zs = [(ob.matrix_world @ Vector(c))[2] for c in ob.bound_box]
z0, z1 = min(zs), max(zs)

scene = bpy.context.scene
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

mat = bpy.data.materials.new("m")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
ob.data.materials.clear()
ob.data.materials.append(mat)


def area(name, loc, energy, size, colour=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy, ld.size, ld.color = energy, size, colour
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    scene.collection.objects.link(lo)
    d = Vector((0, 0, 0.5 * (z0 + z1))) - Vector(loc)
    lo.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return lo


def camera(loc, target, lens):
    cd = bpy.data.cameras.new("c")
    cd.lens = lens
    co = bpy.data.objects.new("c", cd)
    co.location = loc
    scene.collection.objects.link(co)
    co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = co


mid = 0.5 * (z0 + z1)
if MODE == "clay":
    bsdf.inputs["Base Color"].default_value = (0.55, 0.55, 0.55, 1)
    bsdf.inputs["Roughness"].default_value = 0.6
    bg.inputs[0].default_value = (0.05, 0.05, 0.05, 1)
    bg.inputs[1].default_value = 1.0
    area("key", (-0.9, -1.4, mid + 0.8), 30, 0.9)
    area("fill", (1.2, -1.0, mid + 0.1), 8, 1.2)
    area("rim", (0.3, 1.2, mid + 0.7), 14, 0.8)
    camera((0.0, -2.45, mid + 0.01), (0, 0, mid), 85)
else:
    def tex(name, cs):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(os.path.join(SRC, name))
        n.image.colorspace_settings.name = cs
        return n
    a, n, o = tex("mask_albedo.png", "sRGB"), tex("mask_normal.png", "Non-Color"), tex("mask_orm.png", "Non-Color")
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
    # dark ground and a soft warm room for the gold to mirror
    bg.inputs[0].default_value = (0.10, 0.085, 0.07, 1)
    bg.inputs[1].default_value = 1.0
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, z0 + 0.004))
    gm = bpy.data.materials.new("g")
    gm.use_nodes = True
    gm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.09, 0.075, 0.06, 1)
    gm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.85
    bpy.context.object.data.materials.append(gm)
    area("key", (-1.0, -1.1, mid + 0.75), 34, 1.1, (1.0, 0.86, 0.66))
    area("fill", (1.3, -0.7, mid + 0.15), 10, 1.6, (0.80, 0.86, 1.0))
    area("rim", (0.9, 1.1, mid + 0.6), 24, 0.8, (1.0, 0.75, 0.5))
    area("top", (0.0, -0.4, mid + 1.6), 60, 3.0, (1.0, 0.9, 0.78))
    camera((1.20, -1.95, mid + 0.42), (0, 0, mid - 0.01), 85)

scene.render.filepath = OUTP
bpy.ops.render.render(write_still=True)
print("[mask] still", OUTP)
