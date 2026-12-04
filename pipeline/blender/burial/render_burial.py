# Stills of the burial chamber from the working .blend that build_burial.py leaves under out/work/burial/.
# Run: blender --background --python pipeline/blender/burial/render_burial.py -- <clay|beauty> <room|raised|sarcophagus> <out.png>
# room: the walker's still of S10's camera (same place in plan and heading, at eye height, since the layout's raised
# camera looks over the 2.6 m doorway's lintel); raised: S10's camera as solved; sarcophagus: CHOSEN, inside the chamber.
# Unmarked: nothing is drawn on the picture. Stills are never committed.
import bpy, sys, os, json, math
from mathutils import Vector
mode, view, out = sys.argv[sys.argv.index('--') + 1:][:3]
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
bpy.ops.wm.open_mainfile(filepath=os.path.join(REPO, 'out', 'work', 'burial', 'burial.blend'))
L = json.load(open(os.path.join(REPO, 'world', 'layout.json')))
A = next(a for a in L['areas'] if a.get('unit') == 'burial'); C = A['cameras'][0]
def P(x, y, z): return Vector((x, -z, y))
sc = bpy.context.scene
bpy.data.objects['burial_all'].hide_render = False
EYE_M = 1.65   # walk.eyeHeightM above the floor
if view == 'raised': eye, at, vfov = C['p'], C['look_at'], C['vfov_deg']            # the camera of S10 as the layout solves it
elif view == 'room':                                                               # the walker's still: same place in plan, same heading
    eye = [C['p'][0], A['floor_level'] + EYE_M, C['p'][2]]; at = [C['look_at'][0], A['floor_level'] + 1.2, C['look_at'][2]]; vfov = C['vfov_deg']
else: eye, at, vfov = [-1.9, -1.55, -106.9], [0.1, -2.55, -110.1], 42.0
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = P(*eye); cam.rotation_euler = (P(*at) - P(*eye)).to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_fit = 'VERTICAL'; cam.data.angle_y = math.radians(vfov); cam.data.clip_start = 0.05
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 2720, 1530, 100
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'None'
if mode == 'clay':
    for o in [o for o in bpy.data.objects if o.name.startswith('fire_')]: bpy.data.objects.remove(o, do_unlink=True)
    clay = bpy.data.materials.new('clay'); clay.use_nodes = True
    clay.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.55, 0.55, 0.55, 1)
    clay.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.7
    bpy.context.view_layer.material_override = clay
    def area(loc, at_, size, watts):
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); sc.collection.objects.link(l)
        l.data.size = size; l.data.energy = watts; l.location = P(*loc); l.rotation_euler = (P(*at_) - P(*loc)).to_track_quat('-Z', 'Y').to_euler()
    area((-1.5, 0.3, -107.0), (0.5, -3.0, -110.5), 2.5, 70); area((2.2, -0.6, -106.0), (0, -2.6, -110.2), 2.0, 28); area(eye, at, 1.0, 14)
    if view != 'sarcophagus': area((eye[0], eye[1] + 0.6, eye[2] + 0.4), (0.0, -1.6, -105.0), 2.0, 22)   # the passage side of the near wall
    sc.cycles.samples = int(os.environ.get('BURIAL_SAMPLES', '24')); sc.view_settings.view_transform = 'Standard'
else:
    sc.cycles.samples = int(os.environ.get('BURIAL_SAMPLES', '32')); sc.view_settings.exposure = float(os.environ.get('BURIAL_EXPOSURE', '0.0'))
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'; sc.render.filepath = out
bpy.ops.render.render(write_still=True)
open(out + '.done', 'w').write('ok\n')
