"""Makes the gallery wall torches' rising sparks (parts row gallery.wall-torches-in-holders) as one model of small
cards, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_torch_spark_cards.py -- OUT_DIR

Writes
  OUT_DIR/torch_spark_cards.glb   one mesh, gallery_torch_spark_cards, at the model's origin with no turn, no scale
                                  and no material: 512 square cards (16 torches x 32 sparks), each of four points
                                  and two triangles, each with one UV set

What it is. Until now the sparks were 512 bare points the page drew as points: a point has no shape of its own and no
UV, so the spark's glow (the shared flame-and-glow map set's glow map) was laid on a square the page drew. Here each
spark is a card with four corners and a UV set, made in Blender, so the map is laid on a made shape. The page
(src/world/gallery/fire/torchFire.ts) lifts and swirls each card, turns it square to the eye and sizes it on screen
exactly as it did the point, so the sparks look and move as they did.

A card, for torch i (0 to 15; 0 to 7 on the left wall, 8 to 15 on the right, on pillars 2 to 9) and spark k (0 to 31):
  cup      where the torch's sparks come from: the torch's fire point (x = -3.4 m on the left and 3.4 m on the right,
           y = -1.0 m, z = the pillar's) moved 0.008 m toward the wall and 0.08 m down
  middle   where a spark starts its rise: cup + (cos(a) * 0.018, 0.06, sin(a) * 0.018) m with a = 2 pi k / 32, so a
           torch's 32 cards stand in a ring round its cup, 0.018 m out (as far out as the page starts a spark) and
           0.06 m up
  side     0.042 m: the middle of the page's size number for a spark (0.028 to 0.056)
  corners  middle + (+-side / 2, +-side / 2, 0): the card stands upright, facing glTF +z (back up the hall)
  UV       (0, 0) at the top left corner, (1, 1) at the bottom right, as glTF counts them
Each point also carries, as the numbers the page moves it by: _SPARK_ORIGIN (the cup; three numbers, in the file's own
axes: the exporter does not turn a custom attribute, so the script writes them already turned), _SPARK_TORCH_IDX (the
torch, 0 to 15) and _SPARK_K (the spark, 0 to 31). The page works out each spark's own phase, speed, drift and size
from its seed with these two numbers, as it always did.
src/world/gallery/torchSparkCards.test.ts holds the model to these numbers.
"""
import hashlib
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_torch_spark_cards.py -- OUT_DIR')
OUT = os.path.abspath(argv[0])

SPARKS_PER_TORCH = 32
PILLAR_ZS = (-77.35, -80.85, -84.35, -87.85, -91.35, -94.85, -98.35, -101.85)
RING_M = 0.018
RISE_START_M = 0.06
SIDE_M = 0.042
NAME = 'gallery_torch_spark_cards'


def torches():
    """(torch number, +1 where the aisle lies toward +x and -1 where toward -x, fire point)."""
    out = []
    for i, z in enumerate(PILLAR_ZS):
        out.append((i, 1.0, (-3.4, -1.0, z)))
    for i, z in enumerate(PILLAR_ZS):
        out.append((8 + i, -1.0, (3.4, -1.0, z)))
    return out


def to_blender(p):
    """glTF (x, y, z), y up, to Blender (x, -z, y), z up."""
    return (p[0], -p[2], p[1])


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts, faces, uvs = [], [], []
    origins, idxs, ks = [], [], []
    # a card's corners in glTF axes, counter-clockwise seen from +z, with Blender's UV (v up) for each
    corner = ((-1.0, -1.0, 0.0, 0.0), (1.0, -1.0, 1.0, 0.0), (1.0, 1.0, 1.0, 1.0), (-1.0, 1.0, 0.0, 1.0))
    half = 0.5 * SIDE_M
    for idx, inward, fp in torches():
        cup = (fp[0] - inward * 0.008, fp[1] - 0.08, fp[2])
        for k in range(SPARKS_PER_TORCH):
            a = 2.0 * math.pi * k / SPARKS_PER_TORCH
            mid = (cup[0] + math.cos(a) * RING_M, cup[1] + RISE_START_M, cup[2] + math.sin(a) * RING_M)
            first = len(verts)
            for cx, cy, u, v in corner:
                verts.append(to_blender((mid[0] + cx * half, mid[1] + cy * half, mid[2])))
                uvs.append((u, v))
                origins.append(cup)
                idxs.append(float(idx))
                ks.append(float(k))
            faces.append((first, first + 1, first + 2, first + 3))

    mesh = bpy.data.meshes.new(NAME)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    layer = mesh.uv_layers.new(name='UVMap')
    for poly in mesh.polygons:
        for loop in poly.loop_indices:
            layer.data[loop].uv = uvs[mesh.loops[loop].vertex_index]

    attr = mesh.attributes.new(name='_SPARK_ORIGIN', type='FLOAT_VECTOR', domain='POINT')
    attr.data.foreach_set('vector', [c for o in origins for c in o])
    for name, vals in (('_SPARK_TORCH_IDX', idxs), ('_SPARK_K', ks)):
        attr = mesh.attributes.new(name=name, type='FLOAT', domain='POINT')
        attr.data.foreach_set('value', vals)

    obj = bpy.data.objects.new(NAME, mesh)
    bpy.context.scene.collection.objects.link(obj)

    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, 'torch_spark_cards.glb')
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_yup=True,
        export_texcoords=True,
        export_normals=False,
        export_tangents=False,
        export_materials='NONE',
        export_vertex_color='NONE',
        export_attributes=True,
        export_animations=False,
    )
    data = open(path, 'rb').read()
    print('MADE torch_spark_cards.glb %d B sha256 %s cards %d points %d' % (len(data), hashlib.sha256(data).hexdigest(), len(faces), len(verts)))


main()
