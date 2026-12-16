"""Makes the gallery's drifting dust motes (parts row gallery.lit-air-motes) as one model of small cards, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_lit_air_mote_cards.py -- OUT_DIR

Writes
  OUT_DIR/lit_air_mote_cards.glb   one mesh, gallery_lit_air_mote_cards, at the model's origin with no turn and no
                                   scale and no material: 768 square cards (16 torches x 48 motes), each of four
                                   points and two triangles, each with one UV set

What it is. Until now the motes were a cloud of 768 bare points (lit_air_motes.glb, made by
pipeline/blender/gallery_kings/make_lit_air_motes.py) that the page drew as points: a point has no UV, so the
stand-in rule counted every mote as a stand-in. Here each mote is a card with four corners and a UV set, so the dust
map (maps/lit_air_dust.png, the mote tile, made by make_lit_air_dust.py) is laid on a made shape. The page
(src/world/gallery/fire/litAir.ts) drifts each card, turns it square to the eye and sizes it on screen exactly as it
did the point, so the hall looks as it did.

A card, for torch i (0 to 15) and mote k (0 to 47), with h(c) = hash01(1922, i * 131 + k, c), the page's own hash:
  anchor   the middle of the torch's pool of light: the torch's fire point moved 0.85 m toward the aisle and 0.65 m down
  p0       how far out from the anchor it rests, 0.25 + 2.25 * sqrt(h(7)) m
  p1       how far up, -1.85 + 3.15 * h(19) m
  p2       the angle round the anchor, h(31) * 2 pi
  p3       h(47): its speed and size number
  middle   anchor + (cos(p2) * p0, p1, sin(p2) * p0), held to the hall as the page holds it (x within 3.55 m of
           the axis, y between -3.42 m and 1.65 m): where the mote rests before it drifts
  side     0.026 + 0.032 * fract(p3 * 7.13) m: the page's size number for the mote
  corners  middle + (+-side / 2, +-side / 2, 0): the card stands upright, facing glTF +z (back up the hall)
  UV       (0, 0) at the top left corner, (1, 1) at the bottom right, as glTF counts them
Each point also carries, as the numbers the page moves it by: _MOTE_ANCHOR (three numbers, in the file's own axes:
the exporter does not turn a custom attribute, so the script writes them already turned), _MOTE_P0 to _MOTE_P3 and
_MOTE_TORCH_IDX (the torch, 0 to 15). The anchors, p0 to p3 and the torch numbers are the old cloud's, value for
value. src/world/gallery/litAirMoteCards.test.ts holds the model to these numbers.
"""
import hashlib
import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_lit_air_mote_cards.py -- OUT_DIR')
OUT = os.path.abspath(argv[0])

SEED = 1922
MOTES_PER_POOL = 48
PILLAR_ZS = (-77.35, -80.85, -84.35, -87.85, -91.35, -94.85, -98.35, -101.85)
NAME = 'gallery_lit_air_mote_cards'


def imul(a, b):
    v = (a * b) & 0xFFFFFFFF
    return v - 0x100000000 if v >= 0x80000000 else v


def hash01(a, b, c):
    """The page's hash01 (src/world/gallery/fire/flicker.ts), bit for bit."""
    h = (imul(a & 0xFFFFFFFF, 374761393) + imul(b & 0xFFFFFFFF, 668265263) + imul(c & 0xFFFFFFFF, 2147483647)) & 0xFFFFFFFF
    h = imul(h ^ (h >> 13), 1274126177) & 0xFFFFFFFF
    h = (h ^ (h >> 16)) & 0xFFFFFFFF
    return h / 4294967296.0


def torches():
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
    anchors, p0s, p1s, p2s, p3s, idxs = [], [], [], [], [], []
    # a card's corners in glTF axes, counter-clockwise seen from +z, with Blender's UV (v up) for each
    corner = ((-1.0, -1.0, 0.0, 0.0), (1.0, -1.0, 1.0, 0.0), (1.0, 1.0, 1.0, 1.0), (-1.0, 1.0, 0.0, 1.0))
    for idx, inward, fp in torches():
        anchor = (fp[0] + inward * 0.85, fp[1] - 0.65, fp[2])
        for k in range(MOTES_PER_POOL):
            p0 = 0.25 + 2.25 * math.sqrt(hash01(SEED, idx * 131 + k, 7))
            p1 = -1.85 + 3.15 * hash01(SEED, idx * 131 + k, 19)
            p2 = hash01(SEED, idx * 131 + k, 31) * math.pi * 2.0
            p3 = hash01(SEED, idx * 131 + k, 47)
            mid = (
                min(3.55, max(-3.55, anchor[0] + math.cos(p2) * p0)),
                min(1.65, max(-3.42, anchor[1] + p1)),
                anchor[2] + math.sin(p2) * p0,
            )
            half = 0.5 * (0.026 + 0.032 * math.modf(p3 * 7.13)[0])
            first = len(verts)
            for cx, cy, u, v in corner:
                verts.append(to_blender((mid[0] + cx * half, mid[1] + cy * half, mid[2])))
                uvs.append((u, v))
                anchors.append(anchor)
                p0s.append(p0)
                p1s.append(p1)
                p2s.append(p2)
                p3s.append(p3)
                idxs.append(float(idx))
            faces.append((first, first + 1, first + 2, first + 3))

    mesh = bpy.data.meshes.new(NAME)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    layer = mesh.uv_layers.new(name='UVMap')
    for poly in mesh.polygons:
        for loop in poly.loop_indices:
            layer.data[loop].uv = uvs[mesh.loops[loop].vertex_index]

    attr = mesh.attributes.new(name='_MOTE_ANCHOR', type='FLOAT_VECTOR', domain='POINT')
    attr.data.foreach_set('vector', [c for a in anchors for c in a])
    for name, vals in (('_MOTE_P0', p0s), ('_MOTE_P1', p1s), ('_MOTE_P2', p2s), ('_MOTE_P3', p3s), ('_MOTE_TORCH_IDX', idxs)):
        attr = mesh.attributes.new(name=name, type='FLOAT', domain='POINT')
        attr.data.foreach_set('value', vals)

    obj = bpy.data.objects.new(NAME, mesh)
    bpy.context.scene.collection.objects.link(obj)

    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, 'lit_air_mote_cards.glb')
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
    print('MADE lit_air_mote_cards.glb %d B sha256 %s cards %d points %d' % (len(data), hashlib.sha256(data).hexdigest(), len(faces), len(verts)))


main()
