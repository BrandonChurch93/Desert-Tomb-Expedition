# Beauty render of the Blender-made parts of the blade bridge or the key room, with the baked maps on.
# Run after build_bridge_keyroom.py (it reads out/work/bridge_keyroom/bk.blend and the maps under
# public/assets/bridge_keyroom/):
#   blender --background --python pipeline/blender/bridge_keyroom/render_beauty.py -- bridge out.png [samples]
#   blender --background --python pipeline/blender/bridge_keyroom/render_beauty.py -- keyroom out.png [samples]
# The camera is the layout's (P06 for the bridge, P07 for the key room). The blades stand at the layout's shown
# swing, the spiked slab 0.7 m down as P07 shows it. The only lights are fires: a plain bowl or torch head with a
# flame at each fire place of the layout. Those bowls, torch heads and flames are for this picture alone; they
# are not exported (the runtime has its own). Nothing is drawn over the picture.
import bpy, json, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
MAPS = os.path.join(ROOT, "public", "assets", "bridge_keyroom")
WORK = os.path.join(ROOT, "out", "work", "bridge_keyroom")
argv = sys.argv[sys.argv.index("--") + 1:]
WHICH, OUT_PNG = argv[0], os.path.abspath(argv[1])
SAMPLES = int(argv[2]) if len(argv) > 2 else 64
W_PX, H_PX = (int(v) for v in os.environ.get("BK_SIZE", "2720x1530").split("x"))

LAYOUT = json.load(open(os.path.join(ROOT, "world", "layout.json")))
AREA = {a["id"]: a for a in LAYOUT["areas"]}
MANIFEST = json.load(open(os.path.join(MAPS, "manifest.json")))


def W(x, y, z):
    return Vector((x, -z, y))


def solid(area, name):
    for s in AREA[area]["solids"]:
        if s["name"] == name:
            return s
    raise KeyError(name)


bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, "bk.blend"))
scene = bpy.context.scene


# ---- the baked maps go on ----------------------------------------------------------------------------------------
def baked(mat, set_name, vertex_colour):
    nt = mat.node_tree
    nt.nodes.clear()
    def tex(kind, space):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(os.path.join(MAPS, "%s_%s.png" % (set_name, kind)))
        n.image.colorspace_settings.name = space
        n.extension = "REPEAT"
        return n
    alb, nor, orm = tex("albedo", "sRGB"), tex("normal", "Non-Color"), tex("orm", "Non-Color")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(orm.outputs["Color"], sep.inputs[0])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(nor.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(sep.outputs[1], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs[2], bsdf.inputs["Metallic"])
    colour = alb.outputs["Color"]
    if vertex_colour:
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Col"
        mul = nt.nodes.new("ShaderNodeMixRGB")
        mul.blend_type = "MULTIPLY"
        mul.inputs[0].default_value = 1.0
        nt.links.new(colour, mul.inputs[1])
        nt.links.new(vc.outputs["Color"], mul.inputs[2])
        colour = mul.outputs[0]
    nt.links.new(colour, bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])


for name, d in MANIFEST["materials"].items():
    baked(bpy.data.materials[name], d["set"], d["vertexColour"])


# ---- fires: a thing and its flame at each fire place; nothing else gives light ------------------------------------
def simple_mat(name, colour, rough, metal, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit > 0:
        b.inputs["Emission Color"].default_value = (1.0, 0.42, 0.10, 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


M_BOWL = simple_mat("render_bowl_bronze", (0.10, 0.065, 0.03), 0.55, 1.0)
M_FLAME = simple_mat("render_flame", (1.0, 0.45, 0.12), 0.5, 0.0, emit=22.0)


def fire(pos, watts, bowl_r, flame_h):
    x, y, z = pos
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=bowl_r * 0.45, radius2=bowl_r, depth=bowl_r * 0.7, location=W(x, y - bowl_r * 0.35, z))
    bpy.context.object.data.materials.append(M_BOWL)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1.0, location=W(x, y + flame_h * 0.5, z))
    f = bpy.context.object
    f.scale = (bowl_r * 0.55, bowl_r * 0.55, flame_h * 0.5)
    f.data.materials.append(M_FLAME)
    f.visible_shadow = False
    ld = bpy.data.lights.new("fire_light", "POINT")
    ld.energy = watts
    ld.color = (1.0, 0.56, 0.24)
    ld.shadow_soft_size = bowl_r * 0.6
    lo = bpy.data.objects.new("fire_light", ld)
    lo.location = W(x, y + flame_h * 0.6, z)
    scene.collection.objects.link(lo)


def hide(names):
    for ob in bpy.data.objects:
        if ob.name in names or any(ob.name.startswith(n) for n in names):
            ob.hide_render = True


def copy_of(ob, name):
    c = ob.copy()
    c.name = name
    scene.collection.objects.link(c)
    return c


if WHICH == "bridge":
    cam_p, cam_at, vfov = (0.023, -1.817, -50.4), (0.006, -2.762, -60.355), 29.42      # P06, world/layout.json
    hide(["bk_keyroom"])
    blade = bpy.data.objects["bk_bridge_blade"]
    blade.hide_render = True
    L_CHAIN, PIVOT_Y = 7.45, AREA["5"]["bounds"]["max"][1]
    for i in range(4):
        s = solid("5", "Bronze blade %d" % (i + 1))
        shown = s.get("shown", {})
        th = math.radians(-shown.get("tilt_z_deg", 0.0))          # plumb where the layout shows no swing
        cx = shown.get("centre", s["centre"])[0]
        th = math.copysign(abs(th), cx) if cx else 0.0
        c = copy_of(blade, "render_blade_%d" % i)
        c.hide_render = False
        c.location = W(L_CHAIN * math.sin(th), PIVOT_Y - L_CHAIN * math.cos(th), s["centre"][2])
        c.rotation_euler = (0.0, -th, 0.0)
    fire((-2.1, -2.8, -64.2), 300.0, 0.30, 0.42)
    fire((2.1, -2.8, -64.2), 300.0, 0.30, 0.42)
    fire((-2.3, -3.05, -55.2), 240.0, 0.34, 0.40)
else:
    cam_p, cam_at, vfov = (-0.081, -1.973, -65.749), (-2.651, -2.565, -75.395), 48.59   # P07, world/layout.json
    hide(["bk_bridge"])
    SL = solid("6", "Spiked ceiling slab")
    under = SL["centre"][1] - SL["size"][1] / 2 - 0.7            # 0.7 m down, as P07 shows it
    slab = bpy.data.objects["bk_keyroom_slab"]
    slab.location = W(SL["centre"][0], under, SL["centre"][2])
    spike = bpy.data.objects["bk_keyroom_spike"]
    spike.hide_render = True
    cols, rows, fw, fd = 9, 5, 2.72, 2.22                        # the runtime's field (src/world/keyroom/spec.ts)
    k = 0
    for r in range(rows):
        for c in range(cols):
            vx, vz = c / (cols - 1) - 0.5, r / (rows - 1) - 0.5
            ln = 0.54 + 0.10 * (((k * 2654435761) >> 7) % 97) / 96.0
            s = copy_of(spike, "render_spike_%d" % k)
            s.hide_render = False
            s.location = W(SL["centre"][0] + vx * fw, under, SL["centre"][2] + vz * fd)
            s.scale = (1.0, 1.0, ln)
            s.rotation_euler = (0.0, 0.0, k * 1.7)
            k += 1
    fire((-1.49, -1.3, -69.82), 150.0, 0.085, 0.24)
    fire((1.3, -1.3, -67.4), 150.0, 0.085, 0.24)

# ---- camera, world, render ---------------------------------------------------------------------------------------
cd = bpy.data.cameras.new("cam")
cd.sensor_fit = "VERTICAL"
cd.angle_y = math.radians(vfov)
cd.clip_start, cd.clip_end = 0.05, 200.0
co = bpy.data.objects.new("cam", cd)
co.location = W(*cam_p)
co.rotation_euler = (W(*cam_at) - W(*cam_p)).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(co)
scene.camera = co

world = bpy.data.worlds.new("dark")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
scene.world = world

scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.render.resolution_x, scene.render.resolution_y = W_PX, H_PX
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.view_settings.view_transform = "Filmic" if "Filmic" in [v.name for v in type(scene.view_settings).bl_rna.properties["view_transform"].enum_items] else "Standard"
scene.view_settings.exposure = float(os.environ.get("BK_EXPOSURE", "0.0"))
scene.render.filepath = OUT_PNG
bpy.ops.render.render(write_still=True)
print("BK beauty", WHICH, OUT_PNG, W_PX, H_PX, SAMPLES)
