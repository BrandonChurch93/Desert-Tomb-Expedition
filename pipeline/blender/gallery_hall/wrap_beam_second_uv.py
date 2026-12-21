"""Wraps the second UV set of the carved aisle beam's underside (beam.glb) across its width, as the light sheets were baked.

  python3 pipeline/blender/gallery_hall/wrap_beam_second_uv.py BEAM_IN.glb BEAM_OUT.glb

Run from the repo's root. Needs numpy. No Blender. Attribute change only: TEXCOORD_1's v on the faces that look down.
Triangles, positions, normals, the first UV set, the second set's u, every other vertex and the file's length are
untouched; the script proves it before it writes.

WHY. The beams' torch light was baked (Dec 3-4) on the first beam (commit fa1d9413), whose second UV set went round
the girth: the face to the aisle in the upper 30 % of the beam's rectangle of the light sheets, the 2.4 m underside in
the lower 68 % (v = 0.3207 at the aisle edge, 0.9980 at the wall). The carved beam that replaced it (Dec 6) carries a
second set that only follows height, so its whole underside read the last three rows of the rectangle (v over 0.9618),
which trial 17 filled with the underside's mean light: lit, but the same from the aisle edge to the wall.

WHAT. On the faces that look down, v now runs with the distance from the aisle edge exactly as on the first beam
(0.3207 at the edge, 0.9980 at the wall), so the underside reads the light baked for it across its width: brightest
toward the aisle and the torches, shaded where the beam meets the wall and round the heads of the pillars. Two things
are added to that:
- it is held at 0.9400 over the last 20 cm at the wall, so that no texel of the three rows trial 17 wrote is read by
  the underside (they stay as the foot of the face to the aisle, which keeps its second UV and its look);
- a point that lies above the beam's foot (the dished panels between the ribs, to 2 cm) reads DEPTH_V per metre
  further toward the wall, where the baked light is lower, so a panel stays darker than the ribs round it, as it was
  under the second set that followed height.
The light sheets are not touched.
"""
import sys, os, json, struct, hashlib
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
UNDER_AISLE_V, UNDER_WALL_V = 0.3207, 0.9980     # first beam, underside: v at x = +1.2 (aisle edge) and at x = -1.2 (wall)
UNDER_HELD_V = 0.9400                            # the underside reads no further: beyond lie the rows trial 17 wrote
DEPTH_V = 9.0                                    # v per metre a point of the underside lies above the beam's foot (the dished panels, to 2 cm)
HALF_W, HEIGHT = 1.2, 1.0

b = open(src, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + jl])
bin_at = 20 + jl + 8
pr = j['meshes'][0]['primitives'][0]
assert len(j['meshes']) == 1 and len(j['meshes'][0]['primitives']) == 1


def span(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    assert not bv.get('byteStride')
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; dt = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
    off = bin_at + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return off, a['count'], n, dt


def read(i):
    off, count, n, dt = span(i)
    return np.frombuffer(b, dt, count * n, off).reshape(-1, n)


pos, nor, uv1 = read(pr['attributes']['POSITION']), read(pr['attributes']['NORMAL']), read(pr['attributes']['TEXCOORD_1']).copy()
assert abs(pos[:, 0]).max() <= HALF_W + 1e-4 and pos[:, 1].min() >= -1e-4 and pos[:, 1].max() <= HEIGHT + 1e-4
aisle = nor[:, 0] > 0.5
down = nor[:, 1] < -0.5
assert not (aisle & down).any() and aisle.sum() > 100 and down.sum() > 100
was = uv1.copy()
across = UNDER_AISLE_V + (UNDER_WALL_V - UNDER_AISLE_V) * ((HALF_W - pos[down, 0]) / (2 * HALF_W))
uv1[down, 1] = np.minimum(UNDER_HELD_V, across + DEPTH_V * pos[down, 1])
assert (uv1[:, 0] == was[:, 0]).all() and uv1[:, 1].min() >= 0.0019 and uv1[:, 1].max() <= 0.9981

off, count, n, dt = span(pr['attributes']['TEXCOORD_1'])
out = bytearray(b)
out[off:off + count * 8] = uv1.astype('<f4').tobytes()
acc = j['accessors'][pr['attributes']['TEXCOORD_1']]
assert 'min' not in acc and 'max' not in acc, 'the accessor carries min/max: the JSON would have to change too'
assert len(out) == len(b)
changed = [k for k in range(len(b)) if out[k] != b[k]]
assert changed and changed[0] >= off and changed[-1] < off + count * 8, 'a byte outside TEXCOORD_1 changed'
tmp = dst + '.tmp'
open(tmp, 'wb').write(bytes(out)); os.replace(tmp, dst)
print('beam.glb %d bytes -> %d bytes; %d vertices, %d triangles' % (len(b), len(out), len(pos), j['accessors'][pr['indices']]['count'] // 3))
print('faces to the aisle: %d vertices, kept (v %.4f..%.4f)' % (aisle.sum(), uv1[aisle, 1].min(), uv1[aisle, 1].max()))
assert (uv1[~down] == was[~down]).all()
print('faces that look down: %d vertices, v %.4f..%.4f -> %.4f..%.4f' % (down.sum(), was[down, 1].min(), was[down, 1].max(), uv1[down, 1].min(), uv1[down, 1].max()))
print('top and wall side: %d vertices, kept' % (~(aisle | down)).sum())
print('bytes changed %d, all inside TEXCOORD_1 (%d..%d); sha256 %s -> %s' % (len(changed), off, off + count * 8 - 1, hashlib.sha256(b).hexdigest()[:16], hashlib.sha256(bytes(out)).hexdigest()[:16]))
