"""Makes the Gallery hall's shell liner as a model file and its one map, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_shell_liner.py -- OUT_DIR

Writes
  OUT_DIR/shell_liner.glb               26 triangles: 13 four-cornered faces, positions in the world's own metres
                                        (glTF axes, y up), one UV set, no normals, no material
  OUT_DIR/maps/shell_liner_dark.png     8 x 8, RGB 0,0,0 on every texel: the liner's one colour

What it is. Lead's order of Status 484 (Dec 14 2026): the liner (a plain dark box standing 10 cm behind the hall's stone
sheets, so that a pin-hole between two sheets shows dark and nothing else) was until now a mesh written by the page's own
code at run time (src/world/gallery/architecture/shellLiner.ts, createShellLiner) with a black colour set in code: a run-time
code mesh, so a stand-in by the lead's reading of Rule 56. Here the same 13 faces are written to a model file and the black
to an image file; the page loads both.

The map is not painted, photographed or baked from light: it is one flat value written by this script (a map synthesised by
an offline script), because the liner is by design the same black in every light.

Where the faces stand is the hall as it stands at join/candidate-480 a760263d9be7d0aa136104acc9a7ecb6cc00e9ee: the numbers
below are those of src/world/gallery/spec.ts (GALLERY_BOUNDS) and of shellLiner.ts, and the sums are done in the same order
as shellLinerQuads() does them, so that each corner comes out as the same 32-bit number the page's code gave. The page's
test src/world/gallery/architecture/shellLinerMade.test.ts reads the model file and holds every corner against shellLinerQuads().
"""
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_shell_liner.py -- OUT_DIR')
OUT = os.path.abspath(argv[0])

# ---- the hall (src/world/gallery/spec.ts, GALLERY_BOUNDS)
MIN = (-4.4, -3.5, -104.5)
MAX = (4.4, 3.0, -70.2)
FLOOR_LEVEL = -3.5
# ---- the liner (src/world/gallery/architecture/shellLiner.ts)
GAP_M = 0.1
SOUTH_PLATE_Z = -70.12
STRIP_Z = -70.11
DOOR = dict(minX=-0.505, maxX=0.505, minY=FLOOR_LEVEL - 0.01, maxY=FLOOR_LEVEL + 2.015)
NORTH_PLATE_Z = -104.7
NORTH_STRIP_Z = -104.69
NORTH_DOOR = dict(minX=-1.11, maxX=1.11, minY=FLOOR_LEVEL - 0.015, maxY=FLOOR_LEVEL + 2.615)
NORTH_SILL_Y = FLOOR_LEVEL - 0.008
NORTH_SILL_MIN_Z = -105.08
NORTH_SILL_MAX_Z = -104.45
OVERRUN_M = 0.1
STRIP_OVERRUN_M = 0.5
NORTH_OVERRUN_M = 0.07
SOUTH_OVERRUN_M = 0.07

west = MIN[0] - GAP_M
east = MAX[0] + GAP_M
floor = FLOOR_LEVEL - GAP_M
lid = MAX[1] + GAP_M
north = NORTH_PLATE_Z - NORTH_OVERRUN_M
south = SOUTH_PLATE_Z + SOUTH_OVERRUN_M
low = floor - OVERRUN_M
high = lid + OVERRUN_M


def across_x(x):
    return [(x, low, north), (x, low, south), (x, high, south), (x, high, north)]


def across_y(y):
    return [(west - OVERRUN_M, y, north), (east + OVERRUN_M, y, north), (east + OVERRUN_M, y, south), (west - OVERRUN_M, y, south)]


def across_z(z, x0, x1, y0, y1):
    return [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]


QUADS = [
    across_x(west),
    across_x(east),
    across_y(floor),
    across_y(lid),
    # the south plate: its two sides, then the strips over and under the Key Room doorway
    across_z(SOUTH_PLATE_Z, west - OVERRUN_M, DOOR['minX'], low, high),
    across_z(SOUTH_PLATE_Z, DOOR['maxX'], east + OVERRUN_M, low, high),
    across_z(STRIP_Z, DOOR['minX'] - STRIP_OVERRUN_M, DOOR['maxX'] + STRIP_OVERRUN_M, DOOR['maxY'], high),
    across_z(STRIP_Z, DOOR['minX'] - STRIP_OVERRUN_M, DOOR['maxX'] + STRIP_OVERRUN_M, low, DOOR['minY']),
    # the north plate: its two sides, then the strips over and under the Burial Chamber doorway
    across_z(NORTH_PLATE_Z, west - OVERRUN_M, NORTH_DOOR['minX'], low, high),
    across_z(NORTH_PLATE_Z, NORTH_DOOR['maxX'], east + OVERRUN_M, low, high),
    across_z(NORTH_STRIP_Z, NORTH_DOOR['minX'] - STRIP_OVERRUN_M, NORTH_DOOR['maxX'] + STRIP_OVERRUN_M, NORTH_DOOR['maxY'], high),
    across_z(NORTH_STRIP_Z, NORTH_DOOR['minX'] - STRIP_OVERRUN_M, NORTH_DOOR['maxX'] + STRIP_OVERRUN_M, low, NORTH_DOOR['minY']),
    # the plate under the north threshold's seam
    [
        (NORTH_DOOR['minX'] - 0.05, NORTH_SILL_Y, NORTH_SILL_MIN_Z),
        (NORTH_DOOR['maxX'] + 0.05, NORTH_SILL_Y, NORTH_SILL_MIN_Z),
        (NORTH_DOOR['maxX'] + 0.05, NORTH_SILL_Y, NORTH_SILL_MAX_Z),
        (NORTH_DOOR['minX'] - 0.05, NORTH_SILL_Y, NORTH_SILL_MAX_Z),
    ],
]

# wound so that the front of each face (counter-clockwise) is the side the hall's inside is on
INSIDE = ((MIN[0] + MAX[0]) / 2, (MIN[1] + MAX[1]) / 2, (MIN[2] + MAX[2]) / 2)


def sub(p, q):
    return (p[0] - q[0], p[1] - q[1], p[2] - q[2])


def cross(p, q):
    return (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])


def dot(p, q):
    return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]


verts, tris, uvs = [], [], []
for a, b, c, d in QUADS:
    if dot(cross(sub(b, a), sub(c, a)), sub(INSIDE, a)) <= 0:
        b, d = d, b
    at = len(verts)
    for p in (a, b, c, d):
        verts.append((p[0], -p[2], p[1]))  # glTF (x, y up, z) is Blender (x, -z, y)
    uvs += [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    tris += [(at, at + 1, at + 2), (at, at + 2, at + 3)]

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
scene = bpy.context.scene
model = bpy.data.meshes.new('gallery_shell_liner')
model.from_pydata(verts, [], tris)
layer = model.uv_layers.new(name='UVMap')
for loop in model.loops:
    layer.data[loop.index].uv = uvs[loop.vertex_index]
model.update()
mob = bpy.data.objects.new('gallery_shell_liner', model)
scene.collection.objects.link(mob)
for o in scene.objects:
    o.select_set(o is mob)
bpy.context.view_layer.objects.active = mob
os.makedirs(os.path.join(OUT, 'maps'), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'shell_liner.glb'), export_format='GLB', use_selection=True, export_yup=True,
    export_apply=True, export_normals=False, export_tangents=False, export_materials='NONE', export_animations=False,
    export_cameras=False, export_lights=False, export_extras=False,
)

# ---- the map: one flat value, black
SIDE = 8
img = bpy.data.images.new('shell_liner_dark', SIDE, SIDE, alpha=False, float_buffer=False)
img.colorspace_settings.name = 'Non-Color'  # the numbers are written as they stand
img.pixels.foreach_set([0.0, 0.0, 0.0, 1.0] * (SIDE * SIDE))
img.file_format = 'PNG'
img.filepath_raw = os.path.join(OUT, 'maps', 'shell_liner_dark.png')
img.save()
print(f'LINER model: {len(QUADS)} faces, {len(verts)} corners, {len(tris)} triangles; map {SIDE}x{SIDE} black -> {OUT}')
