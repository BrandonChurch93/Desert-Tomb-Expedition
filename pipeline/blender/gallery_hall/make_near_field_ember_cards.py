"""Makes the gallery's low drifting embers (parts row gallery.near-field-embers) as one model of small cards, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_near_field_ember_cards.py -- OUT_DIR

Writes
  OUT_DIR/near_field_ember_cards.glb   one mesh, gallery_near_field_ember_cards, at the model's origin with no turn,
                                       no scale and no material: 230 square cards, each of four points and two
                                       triangles, each with one UV set

What it is. Until now the embers were a cloud of 230 bare points (near_field_embers.glb, written by
pipeline/gallery/build_near_field_embers.py, which is plain Python and not Blender) that the page drew as points: a
point has no shape of its own and no UV, so the ember's core and halo (maps/lit_air_dust.png, the two ember tiles,
made by make_lit_air_dust.py) were laid on a square the page drew. Here each ember is a card with four corners and a
UV set, made in Blender, so the map is laid on a made shape. The page (src/world/gallery/fire/litAir.ts) lifts and
sways each card, turns it square to the eye and sizes it on screen exactly as it did the point, so the embers look
and move as they did.

An ember, for i from 0 to 229, with h(b, c) = hash01(1922, b, c), the page's own hash:
  base     where it starts its rise: x = (h(i * 97 + 13, 101) * 2 - 1) * 3.75 m, y = -3.5 + 0.08 +
           h(i * 97 + 29, 103) * 1.20 m, z = -71.2 - h(i * 97 + 43, 107) ** 1.10 * 12.8 m
  speed    h(i * 97 + 61, 109): how fast it rises
  phase    h(i * 97 + 79, 113): where in its rise it starts
  size     0.042 + 0.068 * h(i * 53 + 7, 127): the page's size number for the ember
  drift    0.14 + 0.24 * h(i * 71 + 11, 131) m: how far it sways
  side     size * (0.4 + 1.5 * big * big) m, with big = fract(p * 7.31) and p = phase * 23.17 + 698.2118 * 1.13 (the
           page's own number for the ember, with the page's seed number for seed 1922): no two embers the same size
  corners  base + (+-side / 2, +-side / 2, 0): the card stands upright, facing glTF +z (back up the hall)
  UV       (0, 0) at the top left corner, (1, 1) at the bottom right, as glTF counts them
Each point also carries, as the numbers the page moves it by: _EMBER_BASE (three numbers, in the file's own axes: the
exporter does not turn a custom attribute, so the script writes them already turned), _EMBER_SPEED, _EMBER_PHASE,
_EMBER_SIZE and _EMBER_DRIFT_AMP. The bases and the four numbers are the old cloud's, value for value.
src/world/gallery/nearFieldEmberCards.test.ts holds the model to these numbers.
"""
import hashlib
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_near_field_ember_cards.py -- OUT_DIR')
OUT = os.path.abspath(argv[0])

SEED = 1922
EMBERS = 230
FLOOR_Y = -3.5
PAGE_SEED = (SEED % 1000) * 0.7319 + 23.4
NAME = 'gallery_near_field_ember_cards'


def imul(a, b):
    v = (a * b) & 0xFFFFFFFF
    return v - 0x100000000 if v >= 0x80000000 else v


def hash01(a, b, c):
    """The page's hash01 (src/world/gallery/fire/flicker.ts), bit for bit."""
    h = (imul(a & 0xFFFFFFFF, 374761393) + imul(b & 0xFFFFFFFF, 668265263) + imul(c & 0xFFFFFFFF, 2147483647)) & 0xFFFFFFFF
    h = imul(h ^ (h >> 13), 1274126177) & 0xFFFFFFFF
    h = (h ^ (h >> 16)) & 0xFFFFFFFF
    return h / 4294967296.0


def to_blender(p):
    """glTF (x, y, z), y up, to Blender (x, -z, y), z up."""
    return (p[0], -p[2], p[1])


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    verts, faces, uvs = [], [], []
    bases, speeds, phases, sizes, drifts = [], [], [], [], []
    # a card's corners in glTF axes, counter-clockwise seen from +z, with Blender's UV (v up) for each
    corner = ((-1.0, -1.0, 0.0, 0.0), (1.0, -1.0, 1.0, 0.0), (1.0, 1.0, 1.0, 1.0), (-1.0, 1.0, 0.0, 1.0))
    for i in range(EMBERS):
        base = (
            (hash01(SEED, i * 97 + 13, 101) * 2.0 - 1.0) * 3.75,
            FLOOR_Y + 0.08 + hash01(SEED, i * 97 + 29, 103) * 1.20,
            -71.2 - math.pow(hash01(SEED, i * 97 + 43, 107), 1.10) * 12.8,
        )
        speed = hash01(SEED, i * 97 + 61, 109)
        phase = hash01(SEED, i * 97 + 79, 113)
        size = 0.042 + 0.068 * hash01(SEED, i * 53 + 7, 127)
        drift = 0.14 + 0.24 * hash01(SEED, i * 71 + 11, 131)
        big = math.modf((phase * 23.17 + PAGE_SEED * 1.13) * 7.31)[0]
        half = 0.5 * size * (0.4 + 1.5 * big * big)
        first = len(verts)
        for cx, cy, u, v in corner:
            verts.append(to_blender((base[0] + cx * half, base[1] + cy * half, base[2])))
            uvs.append((u, v))
            bases.append(base)
            speeds.append(speed)
            phases.append(phase)
            sizes.append(size)
            drifts.append(drift)
        faces.append((first, first + 1, first + 2, first + 3))

    mesh = bpy.data.meshes.new(NAME)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    layer = mesh.uv_layers.new(name='UVMap')
    for poly in mesh.polygons:
        for loop in poly.loop_indices:
            layer.data[loop].uv = uvs[mesh.loops[loop].vertex_index]

    attr = mesh.attributes.new(name='_EMBER_BASE', type='FLOAT_VECTOR', domain='POINT')
    attr.data.foreach_set('vector', [c for b in bases for c in b])
    for name, vals in (('_EMBER_SPEED', speeds), ('_EMBER_PHASE', phases), ('_EMBER_SIZE', sizes), ('_EMBER_DRIFT_AMP', drifts)):
        attr = mesh.attributes.new(name=name, type='FLOAT', domain='POINT')
        attr.data.foreach_set('value', vals)

    obj = bpy.data.objects.new(NAME, mesh)
    bpy.context.scene.collection.objects.link(obj)

    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, 'near_field_ember_cards.glb')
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
    print('MADE near_field_ember_cards.glb %d B sha256 %s cards %d points %d' % (len(data), hashlib.sha256(data).hexdigest(), len(faces), len(verts)))


main()
