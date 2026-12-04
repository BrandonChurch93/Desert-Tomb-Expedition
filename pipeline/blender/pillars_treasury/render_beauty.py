# Blender beauty stills of the built assets, seen through the layout's own cameras (P04 hall, P05 treasury).
# Run: blender -b --python pipeline/blender/pillars_treasury/render_beauty.py -- hall|treasury [width height samples]
# Writes out/work/pillars_treasury/stills/beauty-<which>.png (never committed). The room shell, trough fire strips and
# lamps here are plain stand-ins from world/layout.json for this still only; they are not exported.
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ptlib import OUT, WORK, AREA
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
which = argv[0]; W_, H_ = (int(argv[1]), int(argv[2])) if len(argv) > 2 else (2720, 1530); SMP = int(argv[3]) if len(argv) > 3 else 48
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
Wd = lambda p: Vector((p[0], -p[2], p[1]))


def pbr(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    def tex(kind, cs):
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(OUT, f'{name}_{kind}.png'))
        n.image.colorspace_settings.name = cs; return n
    a, nm, orm = tex('albedo', 'sRGB'), tex('normal', 'Non-Color'), tex('orm', 'Non-Color')
    sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(orm.outputs['Color'], sep.inputs['Color'])
    mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 0.85
    nt.links.new(a.outputs['Color'], mul.inputs['A']); nt.links.new(sep.outputs['Red'], mul.inputs['B'])
    nt.links.new(mul.outputs['Result'], bs.inputs['Base Color'])
    nt.links.new(sep.outputs['Green'], bs.inputs['Roughness']); nt.links.new(sep.outputs['Blue'], bs.inputs['Metallic'])
    nn = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(nm.outputs['Color'], nn.inputs['Color']); nt.links.new(nn.outputs['Normal'], bs.inputs['Normal'])
    return m


for name in ('hall_pillars', 'treasury'):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, name + '.glb'))
    mat = pbr(name)
    for o in set(bpy.data.objects) - before:
        if o.type == 'MESH':
            o.data.materials.clear(); o.data.materials.append(mat)

plain = bpy.data.materials.new('shell'); plain.use_nodes = True
plain.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.20, 0.15, 0.10, 1)
plain.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
fire = bpy.data.materials.new('fire'); fire.use_nodes = True
fire.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1.0, 0.42, 0.10, 1)
fire.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 14.0


def box(c, s, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=Wd(c)); o = bpy.context.object
    o.scale = (s[0], s[2], s[1]); o.data.materials.append(mat); return o


for aid in ('4', '4a'):
    for s in AREA[aid]['solids']:
        if s['shape'] != 'box':
            continue
        if s['kind'] in ('wall', 'ceiling', 'floor'):
            c = list(s['centre']); z = list(s['size'])
            if aid == '4' and s['kind'] == 'ceiling':                      # leave the roof hole open
                hole = next(v for v in AREA['4']['solids'] if v['kind'] == 'void')
                hz = hole['centre'][2]; hw = hole['size'][0] / 2
                zf, zb = c[2] + z[2] / 2, c[2] - z[2] / 2
                box((0, c[1], (zf + hz + hw) / 2), (z[0], z[1], zf - hz - hw), plain); box((0, c[1], (zb + hz - hw) / 2), (z[0], z[1], hz - hw - zb), plain)
                for sd in (-1, 1):
                    box((sd * (hw + (z[0] / 2 - hw) / 2), c[1], hz), (z[0] / 2 - hw, z[1], 2 * hw), plain)
                continue
            box(c, z, plain)
        elif 'Oil trough' in s['name']:
            box(s['centre'], s['size'], plain)
            c = s['centre']; box((c[0], c[1] + s['size'][1] / 2 + 0.06, c[2]), (0.3, 0.1, s['size'][2] - 0.4), fire)


def lamp(kind, p, energy, color, size=0.3, aim=None, spot=None):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = color
    if kind == 'SPOT':
        d.spot_size = math.radians(spot); d.shadow_soft_size = 0.2; d.spot_blend = 0.4
    elif kind == 'POINT':
        d.shadow_soft_size = size
    o = bpy.data.objects.new('l', d); sc.collection.objects.link(o); o.location = Wd(p)
    if aim is not None:
        o.rotation_euler = (Wd(aim) - Wd(p)).to_track_quat('-Z', 'Y').to_euler()
    return o


for z in (-30.5, -36.0, -41.5, -47.0, -51.5):
    for x in (-2.55, 2.55):
        lamp('POINT', (x, -1.9, z), 85, (1.0, 0.55, 0.22), 0.35)
hole = next(v for v in AREA['4']['solids'] if v['kind'] == 'void')
lamp('SPOT', (hole['centre'][0], 9.0, hole['centre'][2] - 1.2), 26000, (1.0, 0.93, 0.80), aim=(1.6, -3.5, -33.5), spot=14)
lamp('POINT', (6.02, -1.72, -38.6), 240, (1.0, 0.55, 0.22), 0.08)          # the treasury sconce flame
lamp('POINT', (6.5, -2.0, -38.6), 130, (1.0, 0.62, 0.30), 0.10)            # the walker's torch, held to the left of the eye

cam_spec = AREA['4' if which == 'hall' else '4a']['cameras'][0]
cd = bpy.data.cameras.new('cam'); cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(cam_spec['vfov_deg']); cd.clip_start = 0.05; cd.clip_end = 200
cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); cam.location = Wd(cam_spec['p'])
cam.rotation_euler = (Wd(cam_spec['look_at']) - Wd(cam_spec['p'])).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam

sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.9, 0.85, 0.75, 1)
sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.12 if which == 'hall' else 0.0
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SMP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 5; sc.render.resolution_x = W_; sc.render.resolution_y = H_; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Filmic' if 'Filmic' in [i.identifier for i in type(sc.view_settings).bl_rna.properties['view_transform'].enum_items] else 'AgX'
sc.view_settings.exposure = -0.35 if which == 'hall' else 0.0
out = os.path.join(WORK, 'stills', f'beauty-{which}.png'); os.makedirs(os.path.dirname(out), exist_ok=True)
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print('RENDERED', out)
