# Clay still of the corridors kit: every portal and sconce of out/work/corridors/corridors.blend stood side by side
# (a sheet of the kit, not a view of the world), one grey material, no maps. Nothing is drawn over the picture.
# Run: blender --background out/work/corridors/corridors.blend --python pipeline/blender/corridors/render_corridors.py -- <out.png>
# env: CORRIDORS_SAMPLES (default 48)
import bpy, sys, os, math
from mathutils import Vector, Matrix

out = sys.argv[sys.argv.index('--') + 1]
sc = bpy.context.scene
# where each part stands on the sheet: (x, y toward the camera)
SPOT = {1: (-2.3, 0.0), 2: (3.5, 0.0), 6: (-4.4, 4.2), 4: (-1.9, 4.2), 3: (0.1, 4.2), 5: (1.9, 4.2)}
for i in range(5): SPOT[10 + i] = (3.3 + 0.5 * i, 4.2)
for ob in [o for o in bpy.data.objects if o.type == 'MESH']:
    me = ob.data; por = me.attributes['portal'].data
    groups = {}
    for p in me.polygons: groups.setdefault(por[p.index].value, set()).update(p.vertices)
    for pid, vs in groups.items():
        if pid == 3:
            for v in vs: c = me.vertices[v].co; me.vertices[v].co = Vector((-c.y, c.x, c.z))
        cs = [me.vertices[v].co for v in vs]
        cx = (min(c.x for c in cs) + max(c.x for c in cs)) / 2; ymax = max(c.y for c in cs); zmin = min(c.z for c in cs)
        tx, ty = SPOT[pid]; lift = 1.0 if pid >= 10 else 0.0
        for v in vs: me.vertices[v].co += Vector((tx - cx, ty - ymax, lift - zmin))
    me.update()
clay = bpy.data.materials.new('clay'); clay.use_nodes = True
clay.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.55, 0.55, 0.55, 1); clay.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.85
bpy.context.view_layer.material_override = clay
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.02))
bpy.ops.mesh.primitive_cube_add(size=1, location=(4.3, 4.2 - 0.07, 1.25)); bpy.context.active_object.scale = (2.9, 0.1, 1.5)   # board behind the sconces
cam = bpy.data.cameras.new('cam'); cam.lens = 40; cam.sensor_width = 36; co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co)
co.location = (0.4, 16.5, 3.1); d = Vector((0.5, 1.5, 2.3)) - co.location; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sc.camera = co
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.2; sun.angle = math.radians(4); so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
so.rotation_euler = (math.radians(-52), 0, math.radians(-38))
sc.world = bpy.data.worlds.new('sky'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.8, 0.85, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.45
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = int(os.environ.get('CORRIDORS_SAMPLES', '48')); sc.cycles.use_denoising = True
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
sc.render.resolution_x = 2720; sc.render.resolution_y = 1530; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = out
bpy.ops.render.render(write_still=True)
open(out + '.done', 'w').write('done')
