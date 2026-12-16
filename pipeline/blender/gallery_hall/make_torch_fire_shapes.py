"""Makes the shapes of a gallery wall torch's fire (parts row gallery.wall-torches-in-holders) as one model, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_torch_fire_shapes.py -- OUT_DIR [--no-glow]

Writes
  OUT_DIR/torch_fire_shapes.glb   one mesh a shape, each at the model's origin with no turn and no scale, each with
                                  its place, its facing and one UV set, and no material:
    gallery_torch_flame_outer     the five shells of the flame, one inside another: a tongue with three lobes that
    gallery_torch_flame_mid         turn as it rises, closed to a point at its foot (the origin, the torch's cup)
    gallery_torch_flame_lick        and at its tip (0.78 m to 1.04 m up)
    gallery_torch_flame_lick2
    gallery_torch_flame_core
    gallery_torch_smoke           the smoke's column, a tube 1.35 m tall that widens as it rises, open at both ends
    gallery_torch_haze            the hot air's column over the flame, 0.85 m tall, the same way
    gallery_torch_soot_arc        the soot on the pillar behind the torch: a strip of the pillar's round face, 1.38 m
                                  tall and 1.02 rad wide, facing glTF +z
    gallery_torch_glow_ball       the ball the flame's glow is laid on, 0.56 m in radius (left out with --no-glow)

What it is. Lead's Ruling 538x item 5 (Dec 15 2026). Until now these shapes were written in the page
(src/world/gallery/fire/torchFire.ts: createSculptedFlameGeometry, createPlumeColumnGeometry,
createPillarSootArcGeometry and a SphereGeometry), which makes them stand-ins by the stand-in rule (no exported
model). Here the script works each shape out, builds it as a mesh in Blender and exports it (and then writes each
point's facing and UV into the file in full, which Blender's exporter rounds: see the end of the script); the page
holds no shape of its own and hangs the model's shapes on each of the 16 torches. What is drawn on them stays where it was: the shared flame, glow and smoke maps
(pipeline/shared/bake_flame_maps.py) and the soot map (soot_arc_rgba.png), moved and blended by the page's programs.

The shapes are the page's own, as it stood at f96a5048c1c5d3eab5c09464b0423a1f829805e9 (read Dec 15 2026), point for
point and triangle for triangle, so that the fire looks as it did:
  a flame shell (r the widest radius, h the height, n round, m up): rings of n + 1 points from the tip down to the
    foot (the first and last of a ring on one seam); at the share s of the height (0 the foot, 1 the tip) and the
    angle a round the axis, the radius is r * sin(s^0.56 * pi)^0.78 * (1 - 0.44 s) * (1 + 0.26 cos(3 a + 3.2 s) sin(pi s));
    its facing is the mean of its triangles' facings, weighted by their size, a point at a time
  a column (foot radius, top radius, h, n, m): the same rings, on a straight-sided tube
  the soot arc: the same, on a tube of one radius, over 1.02 rad only
  the glow ball: 12 bands by 16 segments, no triangle at a pole that would be a line, and without the two points
    (one at each pole) that no triangle used
The two flat end caps that the page's flame shell carried are left out. Every point of them lay at the foot or at
the tip, within 0.2 mm of the axis: the foot's cap was a disc under 0.4 mm across lying in the torch's cup, the
tip's a thousand times smaller, each far less than one pixel from anywhere the eye can stand.
src/world/gallery/torchFireShapes.test.ts holds the model to these numbers.
"""
import json
import math
import os
import struct
import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_torch_fire_shapes.py -- OUT_DIR [--no-glow]')
OUT = os.path.abspath(argv[0])
WITH_GLOW = '--no-glow' not in argv

# name, widest radius, height, points round, rings up
FLAMES = [
    ('gallery_torch_flame_outer', 0.148, 0.96, 22, 22),
    ('gallery_torch_flame_mid', 0.132, 0.84, 20, 20),
    ('gallery_torch_flame_lick', 0.098, 1.04, 18, 18),
    ('gallery_torch_flame_lick2', 0.090, 0.92, 18, 16),
    ('gallery_torch_flame_core', 0.138, 0.78, 20, 18),
]
# name, foot radius, top radius, height, points round, rings up
COLUMNS = [
    ('gallery_torch_smoke', 0.042, 0.175, 1.35, 14, 18),
    ('gallery_torch_haze', 0.105, 0.215, 0.85, 14, 14),
]
SOOT = ('gallery_torch_soot_arc', 0.456, 1.38, 1.02, 14, 12)  # name, radius, height, arc (rad), round, up
GLOW = ('gallery_torch_glow_ball', 0.56, 16, 12)  # name, radius, segments round, bands


def f32(a):
    return np.asarray(a, dtype=np.float32)


def tube(top_r, foot_r, h, n, m, start=0.0, length=2.0 * math.pi):
    """A straight-sided tube about the up axis, centred on the origin: rings from the top down, n + 1 points a ring.
    Returns places, facings, UVs (u round, v 1 at the top) and triangles, in glTF's axes (y up)."""
    places, facings, uvs, tris = [], [], [], []
    slope = (foot_r - top_r) / h
    for y in range(m + 1):
        v = y / m
        radius = v * (foot_r - top_r) + top_r
        for x in range(n + 1):
            u = x / n
            theta = u * length + start
            s, c = math.sin(theta), math.cos(theta)
            places.append((radius * s, -v * h + h / 2, radius * c))
            ln = math.sqrt(s * s + slope * slope + c * c)
            facings.append((s / ln, slope / ln, c / ln))
            uvs.append((u, 1 - v))
    row = n + 1
    for x in range(n):
        for y in range(m):
            a, b, c, d = y * row + x, (y + 1) * row + x, (y + 1) * row + x + 1, y * row + x + 1
            if top_r > 0 or y != 0:
                tris.append((a, b, d))
            if foot_r > 0 or y != m - 1:
                tris.append((b, c, d))
    return f32(places), f32(facings), f32(uvs), tris


def mean_facings(places, tris):
    """Each point's facing: the sum of its triangles' facings, each as long as twice its triangle's size, made one
    long (kept in 32-bit numbers as the sums are made, as the page kept them)."""
    total = np.zeros_like(places)
    exact = places.astype(np.float64)
    for a, b, c in tris:
        cross = np.cross(exact[c] - exact[b], exact[a] - exact[b])
        for i in (a, b, c):
            total[i] = f32(total[i].astype(np.float64) + cross)
    out = np.zeros_like(total)
    for i, t in enumerate(total.astype(np.float64)):
        ln = math.sqrt(float(t[0] * t[0] + t[1] * t[1] + t[2] * t[2]))
        out[i] = f32(t / (ln or 1.0))
    return out


def flame(r_max, h, n, m):
    """A flame shell: a tube's rings, each point moved to the tongue's own radius at its height and angle."""
    places, _, uvs, tris = tube(0.0015, 0.002, h, n, m)
    for i in range(len(places)):
        x, y, z = (float(q) for q in places[i])
        s = max(0.0, min(1.0, (y + h * 0.5) / h))
        ang = math.atan2(z, x)
        profile = math.pow(math.sin(math.pow(s, 0.56) * math.pi), 0.78) * (1.0 - 0.44 * s)
        lobe = 1.0 + 0.26 * math.cos(ang * 3.0 + s * 3.2) * math.sin(s * math.pi)
        r = r_max * profile * lobe
        places[i] = (r * math.cos(ang), s * h, r * math.sin(ang))
    return places, mean_facings(places, tris), uvs, tris


def lifted(places, h):
    """The tube stood on the origin (moved up by half its height, as 32-bit numbers, as the page moved it)."""
    out = places.copy()
    out[:, 1] = f32(out[:, 1].astype(np.float64) + h * 0.5)
    return out


def ball(radius, n, m):
    places, facings, uvs, tris = [], [], [], []
    for iy in range(m + 1):
        v = iy / m
        theta = v * math.pi
        y = radius * math.cos(theta)
        ring = math.sqrt(max(0.0, radius * radius - y * y))
        off = 0.5 / n if iy == 0 else (-0.5 / n if iy == m else 0.0)
        for ix in range(n + 1):
            u = ix / n
            phi = u * 2.0 * math.pi
            p = (-ring * math.cos(phi), y, ring * math.sin(phi))
            ln = math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2])
            places.append(p)
            facings.append((p[0] / ln, p[1] / ln, p[2] / ln))
            uvs.append((u + off, 1 - v))
    row = n + 1
    for iy in range(m):
        for ix in range(n):
            a, b, c, d = iy * row + ix + 1, iy * row + ix, (iy + 1) * row + ix, (iy + 1) * row + ix + 1
            if iy != 0:
                tris.append((a, b, d))
            if iy != m - 1:
                tris.append((b, c, d))
    # a point at each pole's seam is in no triangle (the page's ball carried the two, unused): they are left out
    used = sorted({i for t in tris for i in t})
    at = {i: k for k, i in enumerate(used)}
    tris = [(at[a], at[b], at[c]) for a, b, c in tris]
    return f32(places)[used], f32(facings)[used], f32(uvs)[used], tris


shapes = []
for name, r_max, h, n, m in FLAMES:
    shapes.append((name,) + flame(r_max, h, n, m))
for name, foot_r, top_r, h, n, m in COLUMNS:
    places, facings, uvs, tris = tube(top_r, foot_r, h, n, m)
    shapes.append((name, lifted(places, h), facings, uvs, tris))
name, radius, h, arc, n, m = SOOT
places, facings, uvs, tris = tube(radius, radius, h, n, m, -arc * 0.5, arc)
shapes.append((name, lifted(places, h), facings, uvs, tris))
if WITH_GLOW:
    name, radius, n, m = GLOW
    shapes.append((name,) + ball(radius, n, m))

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)
made = []
for name, places, facings, uvs, tris in shapes:
    model = bpy.data.meshes.new(name)
    # glTF (x, y up, z) is Blender (x, -z, y)
    model.from_pydata([(float(p[0]), -float(p[2]), float(p[1])) for p in places], [], [tuple(t) for t in tris])
    layer = model.uv_layers.new(name='UVMap')
    for loop in model.loops:
        # the page reads glTF's v as it stands, and the exporter writes glTF's v as 1 less Blender's
        u, v = uvs[loop.vertex_index]
        layer.data[loop.index].uv = (float(u), 1.0 - float(v))
    # each point's own facing, as worked out above
    own = [(float(f[0]), -float(f[2]), float(f[1])) for f in facings]
    for poly in model.polygons:
        poly.use_smooth = True
    # kept as plain numbers, a point at a time (Blender 4.5's free normals), not worked back from the triangles
    free = model.attributes.new('custom_normal', 'FLOAT_VECTOR', 'POINT')
    free.data.foreach_set('vector', [q for f in own for q in f])
    model.update()
    shape = bpy.data.objects.new(name, model)
    scene.collection.objects.link(shape)
    made.append(shape)
    print(f'TORCH FIRE shape {name}: {len(places)} points, {len(tris)} triangles')
for o in scene.objects:
    o.select_set(o in made)
bpy.context.view_layer.objects.active = made[0]
os.makedirs(OUT, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'torch_fire_shapes.glb'), export_format='GLB', use_selection=True, export_yup=True,
    export_apply=False, export_normals=True, export_tangents=False, export_materials='NONE', export_animations=False,
    export_cameras=False, export_lights=False, export_extras=False,
)

# Blender's exporter keeps a facing to four places only and turns a UV's v over and back. The page's shapes carried
# both in full, and the flames' rim light reads the facing, so each shape's facings and UVs are written into the
# file as they were worked out above: the same points in the same order, the file no longer and no shorter. One
# point at the foot of the second lick, where every triangle round it is a line, has no facing: the page kept
# nought there and so does the file. The script stops if the file's points or triangles are not the ones it made.
path = os.path.join(OUT, 'torch_fire_shapes.glb')
raw = bytearray(open(path, 'rb').read())
head = struct.unpack_from('<I', raw, 12)[0]
doc = json.loads(bytes(raw[20:20 + head]).decode('utf-8'))
start = 20 + head + 8
by_name = {node['name']: doc['meshes'][node['mesh']]['primitives'] for node in doc['nodes']}
if sorted(by_name) != sorted(shape[0] for shape in shapes):
    raise SystemExit(f'TORCH FIRE: the file holds {sorted(by_name)}')


def kept(index, kind, width):
    acc = doc['accessors'][index]
    view = doc['bufferViews'][acc['bufferView']]
    if 'byteStride' in view or acc.get('sparse'):
        raise SystemExit('TORCH FIRE: the file keeps its numbers in a way this script does not write')
    at = start + view.get('byteOffset', 0) + acc.get('byteOffset', 0)
    return at, np.frombuffer(bytes(raw[at:at + acc['count'] * width * np.dtype(kind).itemsize]), dtype=kind)


for name, places, facings, uvs, tris in shapes:
    if len(by_name[name]) != 1:
        raise SystemExit(f'TORCH FIRE: {name} is in {len(by_name[name])} pieces')
    part = by_name[name][0]
    _, was_places = kept(part['attributes']['POSITION'], '<f4', 3)
    index_kind = {5123: '<u2', 5125: '<u4'}[doc['accessors'][part['indices']]['componentType']]
    _, was_tris = kept(part['indices'], index_kind, 1)
    if not np.array_equal(was_places, places.reshape(-1)) or not np.array_equal(was_tris, np.asarray(tris).reshape(-1)):
        raise SystemExit(f'TORCH FIRE: {name} did not come out of Blender point for point')
    for key, full, width, slack in (('NORMAL', facings, 3, 2e-4), ('TEXCOORD_0', uvs, 2, 2e-7)):
        at, was = kept(part['attributes'][key], '<f4', width)
        full = f32(full)
        has = np.linalg.norm(full.astype(np.float64), axis=1) > 0.5 if key == 'NORMAL' else np.ones(len(full), bool)
        if was.size != full.size or np.abs(was.reshape(full.shape)[has] - full[has]).max() > slack:
            raise SystemExit(f'TORCH FIRE: {name} {key} is not what was sent to Blender')
        raw[at:at + full.size * 4] = full.astype('<f4').tobytes()
        print(f'TORCH FIRE {name} {key}: {int((was.reshape(full.shape) != full).any(axis=1).sum())} of {len(full)} '
              f'written in full ({int((~has).sum())} without a facing)')
with open(path, 'wb') as out_file:
    out_file.write(raw)
print(f'TORCH FIRE shapes: {len(made)} -> {path} ({len(raw)} B)')
