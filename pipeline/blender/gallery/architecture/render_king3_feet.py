"""A close still at King 3's feet on the broken plinth at left 3: a Blender render (Cycles), not the world's film tier.

King 3 is another builder's and is not on this branch: his model and maps are read from copies under out/work/
(git show origin/agent/king3-mpfb:public/assets/gallery/kings/king3/king3.glb > out/work/arch/k3/king3.glb, and
maps/king3_albedo.png, maps/king3_orm.png likewise). He is placed as his own manifest's `footing.placing` says
(world = Ry(90) * Rz(18) * model + (-3.85, -2.80, -82.4) + (0, 0.0821, -0.2678)); he is not moved. The hall's parts
stand where placement.json puts them, with their own albedo and orm maps. Light: one warm point light at each of the
two torches beside him (left 3 and left 4) and a low grey fill, set for this still alone so that the stone under the
soles can be seen; it is not the hall's baked light.

  blender -b --python pipeline/blender/gallery/architecture/render_king3_feet.py -- out/work/arch/k3/feet.png [width height samples]
"""
import bpy, json, math, os, sys
from mathutils import Matrix, Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
ASSETS = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture'); K3 = os.path.join(REPO, 'out', 'work', 'arch', 'k3')
argv = sys.argv[sys.argv.index('--') + 1:]
OUT = os.path.abspath(argv[0]); W = int(argv[1]) if len(argv) > 1 else 2720; H = int(argv[2]) if len(argv) > 2 else 1530; SPP = int(argv[3]) if len(argv) > 3 else 48
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))          # three.js (x, y, z) -> Blender (x, -z, y)


def b(p):
    return Vector((p[0], -p[2], p[1]))


def material(name, albedo, orm):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    ta = nt.nodes.new('ShaderNodeTexImage'); ta.image = bpy.data.images.load(albedo); nt.links.new(ta.outputs['Color'], bs.inputs['Base Color'])
    if orm and os.path.exists(orm):
        to = nt.nodes.new('ShaderNodeTexImage'); to.image = bpy.data.images.load(orm); to.image.colorspace_settings.name = 'Non-Color'
        sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(to.outputs['Color'], sp.inputs['Color'])
        nt.links.new(sp.outputs['Green'], bs.inputs['Roughness']); nt.links.new(sp.outputs['Blue'], bs.inputs['Metallic'])
    return m


def load(glb, mat, world):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=glb)
    for o in set(bpy.data.objects) - before:
        if o.type == 'MESH':
            o.data.materials.clear(); o.data.materials.append(mat)
        if o.parent is None:
            o.matrix_world = C @ world @ C.inverted() @ o.matrix_world


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
P = json.load(open(os.path.join(ASSETS, 'placement.json')))
mats = {}
for q in P['placements']:
    part = P['parts'][q['part']]
    if q['part'] in ('ceiling', 'ceiling_crack', 'beam', 'cobweb', 'end_wall', 'torch_holder'):
        continue
    if q['part'] in ('pillar', 'plinth', 'plinth_broken', 'torch') and (abs(q['position'][2] + 82.4) > 4.0 or q['position'][0] > 0):
        continue
    mo = part.get('mapsOf', q['part'])
    if mo not in mats:
        mats[mo] = material(mo, os.path.join(ASSETS, 'maps', mo + '_albedo.png'), os.path.join(ASSETS, 'maps', mo + '_orm.png'))
    world = Matrix.Translation(Vector(q['position'])) @ Matrix.Rotation(math.radians(q.get('turnYDeg', 0)), 4, 'Y')
    load(os.path.join(ASSETS, part['glb']), mats[mo], world)
king = material('king3', os.path.join(K3, 'king3_albedo.png'), os.path.join(K3, 'king3_orm.png'))
kw = Matrix.Translation(Vector((-3.85, -2.80, -82.4)) + Vector((0.0, 0.0821, -0.2678))) @ Matrix.Rotation(math.radians(90), 4, 'Y') @ Matrix.Rotation(math.radians(18), 4, 'Z')
load(os.path.join(K3, 'king3.glb'), king, kw)

for z in (-80.85, -84.35):
    l = bpy.data.lights.new('fire', 'POINT'); l.color = (1.0, 0.60, 0.28); l.energy = 420; l.shadow_soft_size = 0.12
    o = bpy.data.objects.new('fire', l); o.location = b((-3.05, -1.0, z)); sc.collection.objects.link(o)
w = bpy.data.worlds.new('fill'); w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.5, 0.5, 0.55, 1); bg.inputs['Strength'].default_value = 0.06
sc.world = w

cam = bpy.data.cameras.new('feet'); cam.lens = 42; cam.sensor_width = 36; cam.clip_start = 0.05
co = bpy.data.objects.new('feet', cam); sc.collection.objects.link(co); sc.camera = co
eye = b((-1.75, -2.22, -81.95)); aim = b((-3.52, -2.76, -82.62))
co.location = eye; co.rotation_euler = (aim - eye).to_track_quat('-Z', 'Y').to_euler()

sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0.0
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('feet still', OUT, W, H, SPP)
