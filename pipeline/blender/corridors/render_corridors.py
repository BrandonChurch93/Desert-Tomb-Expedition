# Clay still of the corridors kit: every portal and sconce of out/work/corridors/corridors.blend stood in one row
# (a sheet of the kit, not a view of the world), each portal in a plain block of wall as thick as its wall in
# world/layout.json, one grey material, no maps. Nothing is drawn over the picture.
# Run: blender --background out/work/corridors/corridors.blend --python pipeline/blender/corridors/render_corridors.py -- <out.png>
# env: CORRIDORS_SAMPLES (default 48)
import bpy, sys, os, math, json
from mathutils import Vector

out = sys.argv[sys.argv.index('--') + 1]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
man = json.load(open(os.path.join(REPO, 'public', 'assets', 'corridors', 'manifest.json')))
sc = bpy.context.scene
PORT = {p['id']: p for p in man['portals']}
ORDER = [1, 2, 6, 4, 3, 5]; GAP = 0.35
def margins(p): return (0.75, 1.3) if (p['frame_a'] or p['frame_b']) else (0.4, 0.45)
widths = [PORT[i]['width'] + 2 * margins(PORT[i])[0] for i in ORDER] + [2.4]
total = sum(widths) + GAP * (len(widths) - 1); xl = total / 2; TX = {}
for i, w in zip(ORDER + ['board'], widths): TX[i] = xl - w / 2; xl -= w + GAP

def slab(x0, x1, y0, y1, z0, z1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); bpy.context.active_object.scale = (x1 - x0, y1 - y0, z1 - z0)

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for ob in meshes:
    me = ob.data; por = me.attributes['portal'].data; groups = {}
    for p in me.polygons: groups.setdefault(por[p.index].value, set()).update(p.vertices)
    for pid, vs in groups.items():
        if pid in PORT:
            p = PORT[pid]; floor = p['centre'][1] - p['height'] / 2
            if p['axis'] == 'x':
                for v in vs: c = me.vertices[v].co; me.vertices[v].co = Vector((-c.y, c.x, c.z))
                cx, yb = p['centre'][2], p['to']
            else: cx, yb = p['centre'][0], -p['to']
            off = Vector((TX[pid] - cx, -yb, -floor))
        else:
            sdef = man['sconces'][pid - 10]; n = sdef['wall_normal']; f = Vector((sdef['p'][0], -sdef['p'][2], sdef['p'][1]))
            ang = math.pi / 2 - math.atan2(-n[2], n[0]); ca, sa = math.cos(ang), math.sin(ang)
            for v in vs:
                c = me.vertices[v].co - f; me.vertices[v].co = Vector((ca * c.x - sa * c.y, sa * c.x + ca * c.y, c.z))
            off = Vector((TX['board'] + 0.8 - 0.4 * (pid - 10), sdef['to_wall'], 1.75))
        for v in vs: me.vertices[v].co += off
    me.update()
for pid in ORDER:
    p = PORT[pid]; m, mt = margins(p); hw = p['width'] / 2; H = p['height']; D = abs(p['from'] - p['to']); tx = TX[pid]
    slab(tx - hw - m, tx - hw, -D + 0.002, -0.002, 0, H + mt); slab(tx + hw, tx + hw + m, -D + 0.002, -0.002, 0, H + mt); slab(tx - hw, tx + hw, -D + 0.002, -0.002, H, H + mt)
slab(TX['board'] - 1.2, TX['board'] + 1.2, -0.12, 0.0, 0, 2.3)
bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, -0.02))
clay = bpy.data.materials.new('clay'); clay.use_nodes = True
clay.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.55, 0.55, 0.55, 1); clay.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.85
bpy.context.view_layer.material_override = clay
cam = bpy.data.cameras.new('cam'); cam.lens = 50; cam.sensor_width = 36; co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co)
co.location = (9.0, 30.5, 4.6); co.rotation_euler = (Vector((0.0, 0.0, 2.5)) - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.4; sun.angle = math.radians(3); so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
so.rotation_euler = Vector((-0.62, -0.50, -0.60)).to_track_quat('-Z', 'Y').to_euler()
sc.world = bpy.data.worlds.new('sky'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.8, 0.85, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.5
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = int(os.environ.get('CORRIDORS_SAMPLES', '48')); sc.cycles.use_denoising = True
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
sc.render.resolution_x = 2720; sc.render.resolution_y = 1530; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = out
bpy.ops.render.render(write_still=True)
open(out + '.done', 'w').write('done')
